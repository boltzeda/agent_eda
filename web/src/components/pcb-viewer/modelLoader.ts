import * as THREE from 'three';
import { VRMLLoader } from 'three/examples/jsm/loaders/VRMLLoader.js';
import type { BoundingBox2D, Footprint, Footprint3DModel } from './types';
import { computeFootprintLocalBounds } from './pcbGeometry';

export interface ModelSearchConfig {
  projectDir?: string;
  kicad3dModelDir?: string;
  additionalLibraryDirs?: string[];

  libraryBaseUrl?: string;
  envVars?: Record<string, string>;

  modelAssets?: Map<string, string> | Record<string, string>;

  readTextFile?: (resolvedPath: string) => string | null;

  fetchTextFile?: (url: string, signal?: AbortSignal) => Promise<string | null>;
}

export interface ResolvedModelPathResult {
  resolvedPath: string | null;
  searchedPaths: string[];
  missingVars: string[];
  format: 'wrl' | 'step' | 'unknown';
}

export interface ModelValidationResult {
  valid: boolean;
  reason?: string;
  modelBoundsLocal?: {
    min: { x: number; y: number; z: number };
    max: { x: number; y: number; z: number };
    width: number;
    depth: number;
    height: number;
    centerX: number;
    centerY: number;
    centerZ: number;
  };
  expectedBoundsLocal?: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    depth: number;
    centerX: number;
    centerY: number;
  };
}

export interface LoadedModelOutcome {
  group: THREE.Group | null;
  usedFallback: boolean;
  resolvedPath: string | null;
  searchedPaths: string[];
  reason?: string;
  validation?: ModelValidationResult;
}

const KNOWN_KICAD_MODEL_VARS = [
  'KIPRJMOD',
  'KICAD5_3DMODEL_DIR',
  'KICAD6_3DMODEL_DIR',
  'KICAD7_3DMODEL_DIR',
  'KICAD8_3DMODEL_DIR',
  'KICAD9_3DMODEL_DIR',
  'KICAD10_3DMODEL_DIR',
  'KISYS3DMOD',
];

function joinPosix(base: string, rel: string): string {
  const b = base.replace(/\\/g, '/').replace(/\/+$/, '');
  const r = rel.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!b) return r;
  if (!r) return b;
  return `${b}/${r}`;
}

export function detectModelFormat(modelPath: string): 'wrl' | 'step' | 'unknown' {
  const lower = (modelPath || '').toLowerCase().trim();
  if (lower.endsWith('.wrl') || lower.endsWith('.vrml')) return 'wrl';
  if (lower.endsWith('.step') || lower.endsWith('.stp')) return 'step';
  return 'unknown';
}

export function resolveModelCandidatePaths(
  rawModelPath: string,
  config: ModelSearchConfig = {}
): { candidates: string[]; missingVars: string[] } {
  const normalizedRaw = (rawModelPath || '').replace(/\\/g, '/').trim();
  if (!normalizedRaw) return { candidates: [], missingVars: [] };

  const envMap: Record<string, string> = { ...(config.envVars || {}) };
  if (config.projectDir && !envMap.KIPRJMOD) {
    envMap.KIPRJMOD = config.projectDir;
  }
  if (config.kicad3dModelDir) {
    for (const v of KNOWN_KICAD_MODEL_VARS) {
      if (v !== 'KIPRJMOD' && !envMap[v]) {
        envMap[v] = config.kicad3dModelDir;
      }
    }
  }

  const missingVars: string[] = [];
  const varRegex = /\$\{([^}]+)\}|\$\(([^)]+)\)/g;
  let strippedRel = normalizedRaw;
  let usedProjectVar = false;

  const expanded = normalizedRaw.replace(varRegex, (full, brVar, parVar) => {
    const varName = (brVar || parVar || '').trim();
    if (varName === 'KIPRJMOD') usedProjectVar = true;
    const replacement = envMap[varName];
    if (replacement) {
      return replacement.replace(/\\/g, '/').replace(/\/+$/, '');
    }
    if (!missingVars.includes(varName)) {
      missingVars.push(varName);
    }
    return full;
  });

  strippedRel = normalizedRaw.replace(varRegex, '').replace(/^\/+/, '');

  const candidates: string[] = [];
  const addCandidate = (p: string) => {
    const normalized = p.replace(/\\/g, '/');
    const protoMatch = normalized.match(/^(https?:\/\/)(.*)$/i);
    const clean = protoMatch
      ? `${protoMatch[1]}${protoMatch[2].replace(/\/+/g, '/')}`
      : normalized.replace(/\/+/g, '/');
    if (clean && !candidates.includes(clean)) {
      candidates.push(clean);
    }
  };

  if (!/\$\{[^}]+\}|\$\([^)]+\)/.test(expanded)) {
    addCandidate(expanded);
  }

  if (config.projectDir) {
    addCandidate(joinPosix(config.projectDir, strippedRel));

    const parts = strippedRel.split('/');
    if (parts.length > 1) {
      addCandidate(joinPosix(config.projectDir, parts.slice(-2).join('/')));
    }
  }

  if (config.kicad3dModelDir && !usedProjectVar) {
    addCandidate(joinPosix(config.kicad3dModelDir, strippedRel));
    const shapesIdx = strippedRel.indexOf('.3dshapes/');
    if (shapesIdx !== -1) {
      const before = strippedRel.slice(0, shapesIdx + '.3dshapes/'.length);
      const libStart = before.lastIndexOf('/', shapesIdx - 1);
      const shapeRel = libStart >= 0 ? strippedRel.slice(libStart + 1) : strippedRel;
      addCandidate(joinPosix(config.kicad3dModelDir, shapeRel));
    }
  }

  for (const dir of config.additionalLibraryDirs || []) {
    if (!dir) continue;
    addCandidate(joinPosix(dir, strippedRel));
    const shapesIdx = strippedRel.indexOf('.3dshapes/');
    if (shapesIdx !== -1) {
      const libStart = strippedRel.lastIndexOf('/', shapesIdx - 1);
      const shapeRel = libStart >= 0 ? strippedRel.slice(libStart + 1) : strippedRel;
      addCandidate(joinPosix(dir, shapeRel));
    }
  }

  if (strippedRel && !usedProjectVar) {
    addCandidate(strippedRel);
  }

  const withAlternates: string[] = [...candidates];
  for (const cand of candidates) {
    const lower = cand.toLowerCase();
    if (lower.endsWith('.wrl')) {
      const stem = cand.slice(0, -4);
      if (!withAlternates.includes(`${stem}.step`)) withAlternates.push(`${stem}.step`);
      if (!withAlternates.includes(`${stem}.stp`)) withAlternates.push(`${stem}.stp`);
    } else if (lower.endsWith('.step') || lower.endsWith('.stp')) {
      const stem = cand.slice(0, lower.endsWith('.step') ? -5 : -4);
      if (!withAlternates.includes(`${stem}.wrl`)) withAlternates.push(`${stem}.wrl`);
    }
  }

  return { candidates: withAlternates, missingVars };
}

function lookupAssetContent(
  candidate: string,
  config: ModelSearchConfig
): string | null {
  if (config.modelAssets) {
    const map = config.modelAssets instanceof Map
      ? config.modelAssets
      : new Map(Object.entries(config.modelAssets));

    if (map.has(candidate)) return map.get(candidate) ?? null;

    const normCand = candidate.replace(/\\/g, '/').toLowerCase();
    const candShapesIdx = normCand.indexOf('.3dshapes/');
    const candShapesSuffix = candShapesIdx !== -1 ? normCand.slice(Math.max(0, normCand.lastIndexOf('/', candShapesIdx - 1) + 1)) : null;
    const candBase = normCand.split('/').pop() || '';

    let basenameMatch: string | null = null;
    let basenameCount = 0;

    for (const [key, val] of map.entries()) {
      const normKey = key.replace(/\\/g, '/').toLowerCase();
      if (normKey === normCand || normKey.endsWith(`/${normCand}`) || normCand.endsWith(`/${normKey}`)) {
        return val;
      }
      if (candShapesSuffix && (normKey === candShapesSuffix || normKey.endsWith(`/${candShapesSuffix}`))) {
        return val;
      }
      const keyBase = normKey.split('/').pop() || '';
      if (candBase && keyBase === candBase) {
        basenameMatch = val;
        basenameCount++;
      }
    }

    if (basenameCount === 1 && basenameMatch !== null) {
      return basenameMatch;
    }
  }

  if (config.readTextFile) {
    try {
      const content = config.readTextFile(candidate);
      if (content !== null && content !== undefined) return content;
    } catch {
      // Ignore individual read failures and continue searching
    }
  }

  return null;
}

export async function prefetchFootprintModels(
  footprints: Footprint[],
  config: ModelSearchConfig = {},
  signal?: AbortSignal
): Promise<{
  assets: Map<string, string>;
  loadedCount: number;
  failedPaths: string[];
}> {
  const existing = config.modelAssets instanceof Map
    ? new Map(config.modelAssets)
    : new Map(Object.entries(config.modelAssets || {}));

  const envUrl =
    typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, unknown> }).env?.VITE_KICAD_3DMODEL_URL
      ? String((import.meta as { env?: Record<string, unknown> }).env?.VITE_KICAD_3DMODEL_URL)
      : undefined;
  const baseUrl = config.libraryBaseUrl || envUrl;

  if (!baseUrl && !config.fetchTextFile) {
    return { assets: existing, loadedCount: 0, failedPaths: [] };
  }

  const fetcher = config.fetchTextFile ?? (async (url: string, abortSig?: AbortSignal): Promise<string | null> => {
    if (typeof fetch !== 'function') return null;
    try {
      const res = await fetch(url, { signal: abortSig });
      if (!res.ok) return null;
      return await res.text();
    } catch {
      return null;
    }
  });

  const effectiveConfig: ModelSearchConfig = {
    ...config,
    kicad3dModelDir: config.kicad3dModelDir || baseUrl,
    modelAssets: existing,
  };

  const uniqueModelPaths = new Set<string>();
  for (const fp of footprints) {
    for (const m of fp.models || []) {
      if (m.path) uniqueModelPaths.add(m.path);
    }
  }

  let loadedCount = 0;
  const failedPaths: string[] = [];
  const queue = Array.from(uniqueModelPaths);
  const concurrency = 6;

  const worker = async () => {
    while (queue.length > 0) {
      if (signal?.aborted) return;
      const rawPath = queue.shift()!;
      const { candidates } = resolveModelCandidatePaths(rawPath, effectiveConfig);

      let alreadyLoaded = false;
      for (const c of candidates) {
        if (lookupAssetContent(c, effectiveConfig) !== null) {
          alreadyLoaded = true;
          break;
        }
      }
      if (alreadyLoaded) continue;

      const ordered = [...candidates].sort((a, b) => {
        const aWrl = a.toLowerCase().endsWith('.wrl') ? 0 : 1;
        const bWrl = b.toLowerCase().endsWith('.wrl') ? 0 : 1;
        return aWrl - bWrl;
      });

      let fetched = false;
      for (const cand of ordered) {
        if (signal?.aborted) return;
        if (!/^https?:\/\//i.test(cand) && !cand.startsWith('/')) continue;
        const text = await fetcher(cand, signal);
        if (text && text.trim().length > 0) {
          existing.set(cand, text);
          loadedCount++;
          fetched = true;
          break;
        }
      }

      if (!fetched) {
        failedPaths.push(rawPath);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length || 1) }, () => worker()));
  return { assets: existing, loadedCount, failedPaths };
}

export function parseWRLContent(wrlText: string): THREE.Group {
  if (!wrlText || (!wrlText.includes('#VRML') && !wrlText.includes('Shape') && !wrlText.includes('IndexedFaceSet'))) {
    throw new Error('Invalid VRML/WRL content');
  }
  const loader = new VRMLLoader();
  const scene = loader.parse(wrlText, '');
  const group = new THREE.Group();
  group.name = 'WRL_MODEL';
  while (scene.children.length > 0) {
    const child = scene.children[0];
    scene.remove(child);
    group.add(child);
  }
  return group;
}

interface StepEntity {
  id: number;
  type: string;
  rawArgs: string;
}

function splitStepTopLevelArgs(argStr: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let inString = false;
  let start = 0;

  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i];
    if (ch === "'") {
      if (inString && argStr[i + 1] === "'") {
        i++;
      } else {
        inString = !inString;
      }
    } else if (!inString) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (ch === ',' && depth === 0) {
        args.push(argStr.slice(start, i).trim());
        start = i + 1;
      }
    }
  }
  const tail = argStr.slice(start).trim();
  if (tail) args.push(tail);
  return args;
}

function parseStepRef(tok: string | undefined): number | null {
  if (!tok) return null;
  const m = tok.trim().match(/^#(\d+)$/);
  return m ? parseInt(m[1], 10) : null;
}

function parseStepRefList(tok: string | undefined): number[] {
  if (!tok) return [];
  const refs: number[] = [];
  const re = /#(\d+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tok)) !== null) {
    refs.push(parseInt(m[1], 10));
  }
  return refs;
}

function parseStepTuple3(tok: string | undefined): [number, number, number] | null {
  if (!tok) return null;
  const cleaned = tok.trim().replace(/^\(/, '').replace(/\)$/, '');
  const parts = cleaned.split(',');
  if (parts.length < 3) return null;
  const x = parseFloat(parts[0]);
  const y = parseFloat(parts[1]);
  const z = parseFloat(parts[2]);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  return [x, y, z];
}

function parseStepLengthScaleToMm(stepText: string): number {

  if (/CONVERSION_BASED_UNIT\s*\(\s*'INCH'/i.test(stepText)) return 25.4;
  if (/SI_UNIT\s*\(\s*\.\s*MILLI\s*\.\s*,\s*\.\s*METRE\s*\.\s*\)/i.test(stepText)) return 1.0;
  if (/SI_UNIT\s*\(\s*\$\s*,\s*\.\s*METRE\s*\.\s*\)/i.test(stepText)) return 1000.0;
  if (/SI_UNIT\s*\(\s*\.\s*CENTI\s*\.\s*,\s*\.\s*METRE\s*\.\s*\)/i.test(stepText)) return 10.0;
  return 1.0;
}

export function parseSTEPContent(stepText: string): THREE.Group {
  if (!stepText || !stepText.includes('ISO-10303-21')) {
    throw new Error('Invalid STEP content: missing ISO-10303-21 header');
  }

  const unitScale = parseStepLengthScaleToMm(stepText);

  const dataMatch = stepText.match(/DATA\s*;([\s\S]*?)ENDSEC\s*;/i);
  const body = dataMatch ? dataMatch[1] : stepText;
  const noComments = body.replace(/\/\*[\s\S]*?\*\//g, ' ');

  const entities = new Map<number, StepEntity>();
  const records = noComments.split(';');
  for (const rec of records) {
    const trimmed = rec.trim();
    if (!trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const id = parseInt(trimmed.slice(1, eqIdx).trim(), 10);
    if (!Number.isFinite(id)) continue;

    const rhs = trimmed.slice(eqIdx + 1).trim();
    const openIdx = rhs.indexOf('(');
    const closeIdx = rhs.lastIndexOf(')');
    if (openIdx === -1 || closeIdx <= openIdx) continue;

    const type = rhs.slice(0, openIdx).trim().toUpperCase();
    const rawArgs = rhs.slice(openIdx + 1, closeIdx);
    entities.set(id, { id, type, rawArgs });
  }

  if (entities.size === 0) {
    throw new Error('STEP file contains no entities');
  }

  const pointCache = new Map<number, THREE.Vector3>();
  const getCartesianPoint = (id: number | null): THREE.Vector3 | null => {
    if (id === null) return null;
    if (pointCache.has(id)) return pointCache.get(id)!;
    const ent = entities.get(id);
    if (!ent || ent.type !== 'CARTESIAN_POINT') return null;
    const args = splitStepTopLevelArgs(ent.rawArgs);
    const tup = parseStepTuple3(args[1] ?? args[0]);
    if (!tup) return null;
    const v = new THREE.Vector3(tup[0] * unitScale, tup[1] * unitScale, tup[2] * unitScale);
    pointCache.set(id, v);
    return v;
  };

  const getDirection = (id: number | null): THREE.Vector3 | null => {
    if (id === null) return null;
    const ent = entities.get(id);
    if (!ent || ent.type !== 'DIRECTION') return null;
    const args = splitStepTopLevelArgs(ent.rawArgs);
    const tup = parseStepTuple3(args[1] ?? args[0]);
    if (!tup) return null;
    const v = new THREE.Vector3(tup[0], tup[1], tup[2]);
    return v.lengthSq() > 0 ? v.normalize() : new THREE.Vector3(0, 0, 1);
  };

  const getVertexPoint = (id: number | null): THREE.Vector3 | null => {
    if (id === null) return null;
    const ent = entities.get(id);
    if (!ent) return null;
    if (ent.type === 'VERTEX_POINT') {
      const args = splitStepTopLevelArgs(ent.rawArgs);
      return getCartesianPoint(parseStepRef(args[1]));
    }
    if (ent.type === 'CARTESIAN_POINT') {
      return getCartesianPoint(id);
    }
    return null;
  };

  const getAxis2Placement = (id: number | null) => {
    if (id === null) return null;
    const ent = entities.get(id);
    if (!ent || ent.type !== 'AXIS2_PLACEMENT_3D') return null;
    const args = splitStepTopLevelArgs(ent.rawArgs);
    const origin = getCartesianPoint(parseStepRef(args[1])) || new THREE.Vector3();
    const zAxis = getDirection(parseStepRef(args[2])) || new THREE.Vector3(0, 0, 1);
    let xAxis = getDirection(parseStepRef(args[3]));
    if (!xAxis) {
      const arbitrary = Math.abs(zAxis.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      xAxis = new THREE.Vector3().crossVectors(arbitrary, zAxis).normalize();
    } else {
      xAxis = xAxis.clone().sub(zAxis.clone().multiplyScalar(xAxis.dot(zAxis))).normalize();
    }
    const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
    return { origin, xAxis, yAxis, zAxis };
  };

  const entityColors = new Map<number, number>();
  const resolveColorFromStyle = (id: number, visited = new Set<number>()): number | null => {
    if (visited.has(id)) return null;
    visited.add(id);
    const ent = entities.get(id);
    if (!ent) return null;
    if (ent.type === 'COLOUR_RGB') {
      const args = splitStepTopLevelArgs(ent.rawArgs);
      const r = Math.min(1, Math.max(0, parseFloat(args[1]) || 0));
      const g = Math.min(1, Math.max(0, parseFloat(args[2]) || 0));
      const b = Math.min(1, Math.max(0, parseFloat(args[3]) || 0));
      return new THREE.Color(r, g, b).getHex();
    }
    const refs = parseStepRefList(ent.rawArgs);
    for (const ref of refs) {
      const c = resolveColorFromStyle(ref, visited);
      if (c !== null) return c;
    }
    return null;
  };

  for (const ent of entities.values()) {
    if (ent.type === 'STYLED_ITEM') {
      const args = splitStepTopLevelArgs(ent.rawArgs);
      const styleRefs = parseStepRefList(args[1]);
      const targetId = parseStepRef(args[2]);
      if (targetId !== null) {
        for (const sRef of styleRefs) {
          const c = resolveColorFromStyle(sRef);
          if (c !== null) {
            entityColors.set(targetId, c);
            break;
          }
        }
      }
    }
  }

  const sampleEdgePoints = (orientedEdgeId: number): THREE.Vector3[] => {
    const oe = entities.get(orientedEdgeId);
    if (!oe || oe.type !== 'ORIENTED_EDGE') return [];
    const oeArgs = splitStepTopLevelArgs(oe.rawArgs);
    const oeSense = (oeArgs[4] || '.T.').toUpperCase().includes('.T.');
    const ecId = parseStepRef(oeArgs[3]);
    if (ecId === null) return [];
    const ec = entities.get(ecId);
    if (!ec || ec.type !== 'EDGE_CURVE') return [];
    const ecArgs = splitStepTopLevelArgs(ec.rawArgs);
    const vStart = getVertexPoint(parseStepRef(ecArgs[1]));
    const vEnd = getVertexPoint(parseStepRef(ecArgs[2]));
    const curveId = parseStepRef(ecArgs[3]);
    const sameSense = (ecArgs[4] || '.T.').toUpperCase().includes('.T.');

    if (!vStart || !vEnd) return [];

    let pts: THREE.Vector3[] = [vStart.clone(), vEnd.clone()];
    const curveEnt = curveId !== null ? entities.get(curveId) : undefined;

    if (curveEnt && curveEnt.type === 'CIRCLE') {
      const cArgs = splitStepTopLevelArgs(curveEnt.rawArgs);
      const placement = getAxis2Placement(parseStepRef(cArgs[1]));
      const r = (parseFloat(cArgs[2]) || 0) * unitScale;
      if (placement && r > 1e-6) {
        const toAngle = (p: THREE.Vector3) => {
          const rel = p.clone().sub(placement.origin);
          return Math.atan2(rel.dot(placement.yAxis), rel.dot(placement.xAxis));
        };
        const a1 = toAngle(vStart);
        const a2 = toAngle(vEnd);
        const fullCircle = vStart.distanceTo(vEnd) < 1e-4;
        let sweep = fullCircle ? Math.PI * 2 : a2 - a1;
        if (!fullCircle) {
          if (sameSense) {
            while (sweep <= 0) sweep += Math.PI * 2;
          } else {
            while (sweep >= 0) sweep -= Math.PI * 2;
          }
        } else if (!sameSense) {
          sweep = -Math.PI * 2;
        }
        const steps = Math.max(8, Math.ceil((Math.abs(sweep) / (Math.PI * 2)) * 24));
        pts = [];
        for (let i = 0; i <= steps; i++) {
          const ang = a1 + (i / steps) * sweep;
          const p = placement.origin
            .clone()
            .addScaledVector(placement.xAxis, r * Math.cos(ang))
            .addScaledVector(placement.yAxis, r * Math.sin(ang));
          pts.push(p);
        }
      }
    }

    if (!oeSense) pts.reverse();
    return pts;
  };

  const extractLoopPoints = (loopId: number | null): THREE.Vector3[] => {
    if (loopId === null) return [];
    const loopEnt = entities.get(loopId);
    if (!loopEnt) return [];

    if (loopEnt.type === 'POLY_LOOP') {
      const args = splitStepTopLevelArgs(loopEnt.rawArgs);
      const ptRefs = parseStepRefList(args[1] ?? args[0]);
      const pts: THREE.Vector3[] = [];
      for (const r of ptRefs) {
        const p = getCartesianPoint(r);
        if (p) pts.push(p.clone());
      }
      return pts;
    }

    if (loopEnt.type === 'EDGE_LOOP') {
      const args = splitStepTopLevelArgs(loopEnt.rawArgs);
      const edgeRefs = parseStepRefList(args[1] ?? args[0]);
      const pts: THREE.Vector3[] = [];
      for (const oeRef of edgeRefs) {
        const edgePts = sampleEdgePoints(oeRef);
        for (const p of edgePts) {
          if (pts.length === 0 || pts[pts.length - 1].distanceTo(p) > 1e-5) {
            pts.push(p);
          }
        }
      }
      if (pts.length > 1 && pts[pts.length - 1].distanceTo(pts[0]) < 1e-5) {
        pts.pop();
      }
      return pts;
    }

    return [];
  };

  const buckets = new Map<number, number[]>();
  const pushTriangle = (color: number, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    let arr = buckets.get(color);
    if (!arr) {
      arr = [];
      buckets.set(color, arr);
    }
    arr.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };

  for (const ent of entities.values()) {
    if (ent.type === 'TRIANGULATED_FACE' || ent.type === 'TESSELLATED_SURFACE_SET') {
      const args = splitStepTopLevelArgs(ent.rawArgs);
      const coordRef = parseStepRef(args[1]);
      const coordEnt = coordRef !== null ? entities.get(coordRef) : null;
      if (coordEnt && coordEnt.type === 'COORDINATES_LIST') {
        const cArgs = splitStepTopLevelArgs(coordEnt.rawArgs);
        const tupleMatches = (cArgs[1] || '').matchAll(/\(\s*([-\d.eE+]+)\s*,\s*([-\d.eE+]+)\s*,\s*([-\d.eE+]+)\s*\)/g);
        const verts: THREE.Vector3[] = [];
        for (const m of tupleMatches) {
          verts.push(
            new THREE.Vector3(
              parseFloat(m[1]) * unitScale,
              parseFloat(m[2]) * unitScale,
              parseFloat(m[3]) * unitScale
            )
          );
        }
        const triMatches = ent.rawArgs.matchAll(/\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g);
        const color = entityColors.get(ent.id) ?? 0x334155;
        for (const tm of triMatches) {
          const i1 = parseInt(tm[1], 10) - 1;
          const i2 = parseInt(tm[2], 10) - 1;
          const i3 = parseInt(tm[3], 10) - 1;
          if (verts[i1] && verts[i2] && verts[i3]) {
            pushTriangle(color, verts[i1], verts[i2], verts[i3]);
          }
        }
      }
    }
  }

  const defaultColor = Array.from(entityColors.values())[0] ?? 0x475569;

  for (const ent of entities.values()) {
    if (ent.type !== 'ADVANCED_FACE' && ent.type !== 'FACE_SURFACE') continue;
    const args = splitStepTopLevelArgs(ent.rawArgs);
    const boundRefs = parseStepRefList(args[1]);
    if (boundRefs.length === 0) continue;

    const surfaceId = parseStepRef(args[2]);
    const surfaceEnt = surfaceId !== null ? entities.get(surfaceId) : undefined;
    const faceColor = entityColors.get(ent.id) ?? defaultColor;

    let outerLoop: THREE.Vector3[] = [];
    const holeLoops: THREE.Vector3[][] = [];

    for (const bRef of boundRefs) {
      const bEnt = entities.get(bRef);
      if (!bEnt) continue;
      const bArgs = splitStepTopLevelArgs(bEnt.rawArgs);
      const loopPts = extractLoopPoints(parseStepRef(bArgs[1]));
      if (loopPts.length < 3) continue;
      if (bEnt.type === 'FACE_OUTER_BOUND' || outerLoop.length === 0) {
        if (outerLoop.length > 0) holeLoops.push(outerLoop);
        outerLoop = loopPts;
      } else {
        holeLoops.push(loopPts);
      }
    }

    if (outerLoop.length < 3) continue;

    if (
      surfaceEnt &&
      (surfaceEnt.type === 'CYLINDRICAL_SURFACE' || surfaceEnt.type === 'CONICAL_SURFACE') &&
      holeLoops.length === 1 &&
      outerLoop.length === holeLoops[0].length
    ) {
      const n = outerLoop.length;
      const l2 = holeLoops[0];
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        pushTriangle(faceColor, outerLoop[i], outerLoop[next], l2[next]);
        pushTriangle(faceColor, outerLoop[i], l2[next], l2[i]);
      }
      continue;
    }

    const normal = new THREE.Vector3();
    for (let i = 0; i < outerLoop.length; i++) {
      const cur = outerLoop[i];
      const nxt = outerLoop[(i + 1) % outerLoop.length];
      normal.x += (cur.y - nxt.y) * (cur.z + nxt.z);
      normal.y += (cur.z - nxt.z) * (cur.x + nxt.x);
      normal.z += (cur.x - nxt.x) * (cur.y + nxt.y);
    }
    if (normal.lengthSq() < 1e-10) {

      if (outerLoop.length >= 3) {
        for (let i = 1; i < outerLoop.length - 1; i++) {
          pushTriangle(faceColor, outerLoop[0], outerLoop[i], outerLoop[i + 1]);
        }
      }
      continue;
    }
    normal.normalize();

    const origin = outerLoop[0];
    const refVec = Math.abs(normal.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const uAxis = new THREE.Vector3().crossVectors(refVec, normal).normalize();
    const vAxis = new THREE.Vector3().crossVectors(normal, uAxis).normalize();

    const project2D = (pts: THREE.Vector3[]) =>
      pts.map((p) => {
        const rel = p.clone().sub(origin);
        return new THREE.Vector2(rel.dot(uAxis), rel.dot(vAxis));
      });

    const contour2D = project2D(outerLoop);
    const holes2D = holeLoops.map(project2D);
    const allVerts = [...outerLoop, ...holeLoops.flat()];

    const triangles = THREE.ShapeUtils.triangulateShape(contour2D, holes2D);
    for (const [ia, ib, ic] of triangles) {
      if (allVerts[ia] && allVerts[ib] && allVerts[ic]) {
        pushTriangle(faceColor, allVerts[ia], allVerts[ib], allVerts[ic]);
      }
    }
  }

  if (buckets.size === 0) {
    const allPts: THREE.Vector3[] = [];
    for (const ent of entities.values()) {
      if (ent.type === 'CARTESIAN_POINT') {
        const p = getCartesianPoint(ent.id);
        if (p) allPts.push(p);
      }
    }
    if (allPts.length === 0) {
      throw new Error('STEP file produced no usable 3D geometry');
    }
    const box = new THREE.Box3().setFromPoints(allPts);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const geom = new THREE.BoxGeometry(
      Math.max(0.1, size.x),
      Math.max(0.1, size.y),
      Math.max(0.1, size.z)
    );
    geom.translate(center.x, center.y, center.z);
    const mat = new THREE.MeshStandardMaterial({
      color: defaultColor,
      roughness: 0.45,
      metalness: 0.25,
      side: THREE.DoubleSide,
    });
    const group = new THREE.Group();
    group.name = 'STEP_MODEL_BBOX';
    group.add(new THREE.Mesh(geom, mat));
    return group;
  }

  const group = new THREE.Group();
  group.name = 'STEP_MODEL';
  buckets.forEach((positions, colorHex) => {
    if (positions.length < 9) return;
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.4,
      metalness: 0.25,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });

  return group;
}

export function applyKiCadModelTransform(
  rawModelGroup: THREE.Object3D,
  modelSpec: Footprint3DModel,
  format: 'wrl' | 'step' | 'unknown',
  isBack = false
): THREE.Group {
  const unitScale = format === 'wrl' ? 2.54 : 1.0;

  const scaleGroup = new THREE.Group();
  scaleGroup.name = 'MODEL_SCALE';
  const sx = (modelSpec.scale?.x || 1) * unitScale;
  const sy = (modelSpec.scale?.y || 1) * unitScale;
  const sz = (modelSpec.scale?.z || 1) * unitScale;
  scaleGroup.scale.set(sx, sy, sz);
  scaleGroup.add(rawModelGroup);

  const rotateGroup = new THREE.Group();
  rotateGroup.name = 'MODEL_ROTATE';
  rotateGroup.rotation.order = 'ZYX';
  const rx = -((modelSpec.rotate?.x || 0) * Math.PI) / 180;
  const ry = -((modelSpec.rotate?.y || 0) * Math.PI) / 180;
  const rz = -((modelSpec.rotate?.z || 0) * Math.PI) / 180;
  rotateGroup.rotation.set(rx, ry, rz);
  rotateGroup.add(scaleGroup);

  const offsetGroup = new THREE.Group();
  offsetGroup.name = 'MODEL_OFFSET';
  offsetGroup.position.set(
    modelSpec.at?.x || 0,
    modelSpec.at?.y || 0,
    modelSpec.at?.z || 0
  );
  offsetGroup.add(rotateGroup);

  const fpLocalGroup = new THREE.Group();
  fpLocalGroup.name = 'MODEL_FP_LOCAL';
  if (isBack) {

    fpLocalGroup.rotation.y = Math.PI;
  }
  fpLocalGroup.add(offsetGroup);
  return fpLocalGroup;
}

export function validateModelAgainstFootprint(
  transformedLocalModel: THREE.Object3D,
  fp: Footprint
): ModelValidationResult {
  transformedLocalModel.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(transformedLocalModel);

  if (box.isEmpty()) {
    return { valid: false, reason: 'Loaded 3D model produced an empty bounding box' };
  }

  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  if (
    !Number.isFinite(size.x) || !Number.isFinite(size.y) || !Number.isFinite(size.z) ||
    !Number.isFinite(center.x) || !Number.isFinite(center.y) || !Number.isFinite(center.z)
  ) {
    return { valid: false, reason: 'Loaded 3D model has non-finite bounding box' };
  }

  if (size.x <= 0 && size.y <= 0 && size.z <= 0) {
    return { valid: false, reason: 'Loaded 3D model has zero dimensions' };
  }

  const localBounds = computeFootprintLocalBounds(fp);
  const exp: BoundingBox2D = localBounds.courtyardBounds ?? localBounds.fabBounds ?? localBounds.expectedBounds;

  const expectedW = Math.max(0.4, exp.maxX - exp.minX);
  const expectedD = Math.max(0.4, exp.maxY - exp.minY);
  const expectedCenterX = (exp.minX + exp.maxX) / 2;
  const expectedCenterY = -((exp.minY + exp.maxY) / 2);

  const expectedSpan = Math.max(expectedW, expectedD);
  const modelSpan = Math.max(size.x, size.y);

  const modelBoundsLocal = {
    min: { x: box.min.x, y: box.min.y, z: box.min.z },
    max: { x: box.max.x, y: box.max.y, z: box.max.z },
    width: size.x,
    depth: size.y,
    height: size.z,
    centerX: center.x,
    centerY: center.y,
    centerZ: center.z,
  };

  const expectedBoundsLocal = {
    minX: exp.minX,
    maxX: exp.maxX,
    minY: -exp.maxY,
    maxY: -exp.minY,
    width: expectedW,
    depth: expectedD,
    centerX: expectedCenterX,
    centerY: expectedCenterY,
  };

  if (modelSpan > expectedSpan * 3) {
    return {
      valid: false,
      reason: `Model span (${modelSpan.toFixed(2)}mm) is > 3x larger than expected footprint span (${expectedSpan.toFixed(2)}mm)`,
      modelBoundsLocal,
      expectedBoundsLocal,
    };
  }

  if (modelSpan < expectedSpan / 3) {
    return {
      valid: false,
      reason: `Model span (${modelSpan.toFixed(2)}mm) is > 3x smaller than expected footprint span (${expectedSpan.toFixed(2)}mm)`,
      modelBoundsLocal,
      expectedBoundsLocal,
    };
  }

  const dispXY = Math.hypot(center.x - expectedCenterX, center.y - expectedCenterY);
  if (dispXY > 20 || Math.abs(center.z) > 20) {
    return {
      valid: false,
      reason: `Model center displaced by (${dispXY.toFixed(2)}mm XY, ${Math.abs(center.z).toFixed(2)}mm Z) > 20mm from footprint`,
      modelBoundsLocal,
      expectedBoundsLocal,
    };
  }

  return {
    valid: true,
    modelBoundsLocal,
    expectedBoundsLocal,
  };
}

export function loadAndValidateFootprintModel(
  fp: Footprint,
  config: ModelSearchConfig = {}
): LoadedModelOutcome {
  const models = fp.models || [];
  if (models.length === 0) {
    return {
      group: null,
      usedFallback: true,
      resolvedPath: null,
      searchedPaths: [],
      reason: 'No 3D model path specified on footprint',
    };
  }

  const isBack = (fp.layer || '').startsWith('B.');
  const searchedAll: string[] = [];
  let lastReason = 'Model file not found';

  for (const modelSpec of models) {
    const { candidates, missingVars } = resolveModelCandidatePaths(modelSpec.path, config);
    searchedAll.push(...candidates);

    let foundPath: string | null = null;
    let content: string | null = null;

    for (const cand of candidates) {
      const txt = lookupAssetContent(cand, config);
      if (txt !== null) {
        foundPath = cand;
        content = txt;
        break;
      }
    }

    if (!foundPath || content === null) {
      const varHint =
        missingVars.length > 0
          ? ` (unconfigured library variables: ${missingVars.map((v) => `\${${v}}`).join(', ')})`
          : '';
      lastReason = `Model file not found in search paths${varHint}`;
      continue;
    }

    const fmt = detectModelFormat(foundPath);
    try {
      const rawGroup =
        fmt === 'wrl'
          ? parseWRLContent(content)
          : fmt === 'step'
            ? parseSTEPContent(content)
            : null;

      if (!rawGroup) {
        lastReason = `Unsupported 3D model format: ${foundPath}`;
        continue;
      }

      const transformed = applyKiCadModelTransform(rawGroup, modelSpec, fmt, isBack);
      const validation = validateModelAgainstFootprint(transformed, fp);
      if (!validation.valid) {
        lastReason = validation.reason || 'Model failed courtyard/dimension validation';
        continue;
      }

      return {
        group: transformed,
        usedFallback: false,
        resolvedPath: foundPath,
        searchedPaths: searchedAll,
        validation,
      };
    } catch (err: unknown) {
      lastReason = `Failed to parse 3D model (${foundPath}): ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  return {
    group: null,
    usedFallback: true,
    resolvedPath: null,
    searchedPaths: searchedAll,
    reason: lastReason,
  };
}
