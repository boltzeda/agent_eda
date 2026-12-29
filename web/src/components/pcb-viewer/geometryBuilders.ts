import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {
  PCBData,
  SurfaceFinish,
  SolderMaskColor,
  Point2D,
  SceneDiagnostics,
} from './types';
import { MaterialCache } from './materials';
import { buildMeshBVH, disposeMeshBVH } from './spatialIndex';
import {
  classifyCopperLayer,
  classifySilkscreenLayer,
  tessellateArc,
  tessellateCircle,
  transformLocalPoint,
} from './pcbGeometry';
import {
  loadAndValidateFootprintModel,
  type ModelSearchConfig,
} from './modelLoader';
import { buildIntelligentFallbackComponent3D } from './fallbackModels';

export interface BuiltPCBScene {
  rootGroup: THREE.Group;
  layers: {
    board: THREE.Group;
    topCopper: THREE.Group;
    bottomCopper: THREE.Group;
    innerCopper: THREE.Group;
    pads: THREE.Group;
    vias: THREE.Group;
    silkscreen: THREE.Group;
    copperZones: THREE.Group;
    components: THREE.Group;
    ratsnest: THREE.Group;
    labels: THREE.Group;
  };
  interactableMeshes: THREE.Mesh[];
  netMeshMap: Map<number, THREE.Mesh[]>;
  footprintMeshMap: Map<string, THREE.Object3D>;
  diagnostics: SceneDiagnostics;
  dispose: () => void;
}

function ensureOuterCCW(pts: THREE.Vector2[]): THREE.Vector2[] {
  return THREE.ShapeUtils.isClockWise(pts) ? [...pts].reverse() : pts;
}

function ensureHoleCW(pts: THREE.Vector2[]): THREE.Vector2[] {
  return THREE.ShapeUtils.isClockWise(pts) ? pts : [...pts].reverse();
}

function createPad2DShape(
  shapeType: string,
  w: number,
  h: number,
  roundrectRatio = 0.25
): THREE.Shape {
  const padShape = new THREE.Shape();
  if (shapeType === 'circle') {
    padShape.absarc(0, 0, Math.max(w, h) / 2, 0, Math.PI * 2, false);
  } else if (shapeType === 'oval') {
    const r = Math.min(w, h) / 2;
    if (w >= h) {
      const straight = Math.max(0, w / 2 - r);
      padShape.moveTo(-straight, -r);
      padShape.lineTo(straight, -r);
      padShape.absarc(straight, 0, r, -Math.PI / 2, Math.PI / 2, false);
      padShape.lineTo(-straight, r);
      padShape.absarc(-straight, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
    } else {
      const straight = Math.max(0, h / 2 - r);
      padShape.moveTo(-r, -straight);
      padShape.absarc(0, -straight, r, Math.PI, Math.PI * 2, false);
      padShape.lineTo(r, straight);
      padShape.absarc(0, straight, r, 0, Math.PI, false);
      padShape.closePath();
    }
  } else if (shapeType === 'roundrect') {
    const r = Math.min(w, h) * roundrectRatio;
    const hw = w / 2;
    const hh = h / 2;
    padShape.moveTo(-hw + r, -hh);
    padShape.lineTo(hw - r, -hh);
    padShape.quadraticCurveTo(hw, -hh, hw, -hh + r);
    padShape.lineTo(hw, hh - r);
    padShape.quadraticCurveTo(hw, hh, hw - r, hh);
    padShape.lineTo(-hw + r, hh);
    padShape.quadraticCurveTo(-hw, hh, -hw, hh - r);
    padShape.lineTo(-hw, -hh + r);
    padShape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  } else {
    const hw = w / 2;
    const hh = h / 2;
    padShape.moveTo(-hw, -hh);
    padShape.lineTo(hw, -hh);
    padShape.lineTo(hw, hh);
    padShape.lineTo(-hw, hh);
    padShape.closePath();
  }
  return padShape;
}

function createSilkscreenTextPlane(
  text: string,
  textColor = '#FFFFFF',
  fontSizeMm = 1.0
): THREE.Mesh | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 256);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = textColor;
  ctx.font = '700 150px "JetBrains Mono", "Segoe UI", Roboto, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const planeH = Math.max(0.6, Math.min(2.2, fontSizeMm * 1.1));
  const planeW = Math.max(planeH * 0.9, Math.min(12.0, text.length * planeH * 0.65 + 0.3));
  const geom = new THREE.PlaneGeometry(planeW, planeH);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.userData = { isSilkscreenText: true };
  return mesh;
}

export function buildPCB3DScene(
  pcbData: PCBData,
  options: {
    solderMaskColor: SolderMaskColor;
    surfaceFinish: SurfaceFinish;
    modelSearchConfig?: ModelSearchConfig;
  }
): BuiltPCBScene {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'PCB_ROOT';

  const layers = {
    board: new THREE.Group(),
    topCopper: new THREE.Group(),
    bottomCopper: new THREE.Group(),
    innerCopper: new THREE.Group(),
    pads: new THREE.Group(),
    vias: new THREE.Group(),
    silkscreen: new THREE.Group(),
    copperZones: new THREE.Group(),
    components: new THREE.Group(),
    ratsnest: new THREE.Group(),
    labels: new THREE.Group(),
  };

  Object.values(layers).forEach((g) => rootGroup.add(g));

  const { bounds, boardThickness } = pcbData;
  const bt = boardThickness && boardThickness > 0 ? boardThickness : 1.6;

  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;

  const mapX = (x: number) => x - cx;
  const mapY = (y: number) => -(y - cy);

  const interactableMeshes: THREE.Mesh[] = [];
  const netMeshMap = new Map<number, THREE.Mesh[]>();
  const footprintMeshMap = new Map<string, THREE.Object3D>();
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const diagnostics: SceneDiagnostics = {
    fallbacks: [],
    unresolvedModels: [],
    rejectedModels: [],
  };

  const finishMat = MaterialCache.getFinishMaterial(options.surfaceFinish);
  const solderMaskMat = MaterialCache.getSolderMaskMaterial(options.solderMaskColor);
  const fr4Mat = MaterialCache.getFR4Material();
  const drillMat = MaterialCache.getDrillMaterial();
  const silkColorKey = options.solderMaskColor === 'white' ? 'black' : 'white';
  const silkColorHex = silkColorKey === 'black' ? '#0F172A' : '#FFFFFF';
  const silkMat = MaterialCache.getSilkscreenMaterial(silkColorKey);
  const traceUnderMaskMat = MaterialCache.getTraceMaterial(options.solderMaskColor);

  const polygons = pcbData.polygons && pcbData.polygons.length > 0 ? pcbData.polygons : [];
  let boardShape: THREE.Shape;
  const existingHoleCenters: Point2D[] = [];

  if (polygons.length > 0) {

    const outerVecs = ensureOuterCCW(
      polygons[0].map((pt) => new THREE.Vector2(mapX(pt.x), mapY(pt.y)))
    );
    boardShape = new THREE.Shape(outerVecs);

    const cutouts = pcbData.cutouts && pcbData.cutouts.length > 0 ? pcbData.cutouts : polygons.slice(1);
    for (const cutout of cutouts) {
      if (cutout.length < 3) continue;
      const holeVecs = ensureHoleCW(
        cutout.map((pt) => new THREE.Vector2(mapX(pt.x), mapY(pt.y)))
      );
      const holePath = new THREE.Path(holeVecs);
      boardShape.holes.push(holePath);

      const hcx = cutout.reduce((s, p) => s + p.x, 0) / cutout.length;
      const hcy = cutout.reduce((s, p) => s + p.y, 0) / cutout.length;
      existingHoleCenters.push({ x: hcx, y: hcy });
    }
  } else {
    const minX = mapX(bounds.minX);
    const maxX = mapX(bounds.maxX);
    const maxY = mapY(bounds.minY);
    const minY = mapY(bounds.maxY);
    const rad = Math.min(1.5, (maxX - minX) * 0.04, (maxY - minY) * 0.04);

    boardShape = new THREE.Shape();
    boardShape.moveTo(minX + rad, minY);
    boardShape.lineTo(maxX - rad, minY);
    boardShape.quadraticCurveTo(maxX, minY, maxX, minY + rad);
    boardShape.lineTo(maxX, maxY - rad);
    boardShape.quadraticCurveTo(maxX, maxY, maxX - rad, maxY);
    boardShape.lineTo(minX + rad, maxY);
    boardShape.quadraticCurveTo(minX, maxY, minX, maxY - rad);
    boardShape.lineTo(minX, minY + rad);
    boardShape.quadraticCurveTo(minX, minY, minX + rad, minY);
  }

  for (const fp of pcbData.footprints) {
    const ref = (fp.reference || '').toUpperCase();
    const fpName = (fp.footprintName || '').toLowerCase();
    const isMH = ref.startsWith('MH') || fpName.includes('mountinghole') || fpName.includes('mounting_hole');

    for (const pad of fp.pads) {
      const shouldPunch =
        pad.type === 'np_thru_hole' ||
        (pad.type === 'thru_hole' && (pad.drill || 0) >= 0.65) ||
        (isMH && (pad.drill || 0) > 0);
      if (!shouldPunch) continue;

      const gp = transformLocalPoint(fp.x, fp.y, fp.rotation, pad.x, pad.y);
      const alreadyCutout = existingHoleCenters.some(
        (hc) => Math.hypot(hc.x - gp.x, hc.y - gp.y) < 0.2
      );
      if (alreadyCutout) continue;

      const drillR = (pad.drill || (isMH ? 2.5 : 0)) / 2;
      if (drillR <= 0.1) continue;
      const holePath = new THREE.Path();
      holePath.absarc(mapX(gp.x), mapY(gp.y), drillR, 0, Math.PI * 2, true);
      boardShape.holes.push(holePath);
      existingHoleCenters.push(gp);
    }

    if (isMH && fp.pads.length === 0) {
      const alreadyCutout = existingHoleCenters.some(
        (hc) => Math.hypot(hc.x - fp.x, hc.y - fp.y) < 0.2
      );
      if (!alreadyCutout) {
        const holePath = new THREE.Path();
        holePath.absarc(mapX(fp.x), mapY(fp.y), 1.25, 0, Math.PI * 2, true);
        boardShape.holes.push(holePath);
        existingHoleCenters.push({ x: fp.x, y: fp.y });
      }
    }
  }

  const boardGeom = new THREE.ExtrudeGeometry(boardShape, {
    depth: bt,
    bevelEnabled: false,
  });
  geometriesToDispose.push(boardGeom);

  const boardMesh = new THREE.Mesh(boardGeom, [solderMaskMat, fr4Mat]);
  boardMesh.position.set(0, 0, -bt);
  boardMesh.castShadow = true;
  boardMesh.receiveShadow = true;
  layers.board.add(boardMesh);

  const topTraceGeoms: THREE.BufferGeometry[] = [];
  const botTraceGeoms: THREE.BufferGeometry[] = [];

  const addTraceSegmentGeom = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    width: number,
    targetList: THREE.BufferGeometry[]
  ) => {
    const p1x = mapX(x1);
    const p1y = mapY(y1);
    const p2x = mapX(x2);
    const p2y = mapY(y2);

    const dx = p2x - p1x;
    const dy = p2y - p1y;
    const len = Math.hypot(dx, dy);
    if (len < 0.005 || !Number.isFinite(len)) return;

    const angle = Math.atan2(dy, dx);
    const hw = Math.max(0.08, width) / 2;

    const shape = new THREE.Shape();
    shape.moveTo(-len / 2, -hw);
    shape.lineTo(len / 2, -hw);
    shape.absarc(len / 2, 0, hw, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(-len / 2, hw);
    shape.absarc(-len / 2, 0, hw, Math.PI / 2, (3 * Math.PI) / 2, false);

    const geom = new THREE.ShapeGeometry(shape);
    geom.rotateZ(angle);
    geom.translate((p1x + p2x) / 2, (p1y + p2y) / 2, 0);

    targetList.push(geom);
    geometriesToDispose.push(geom);
  };

  for (const seg of pcbData.segments) {
    const side = classifyCopperLayer(seg.layer);
    if (side === 'front') {
      addTraceSegmentGeom(seg.x1, seg.y1, seg.x2, seg.y2, seg.width || 0.25, topTraceGeoms);
    } else if (side === 'back') {
      addTraceSegmentGeom(seg.x1, seg.y1, seg.x2, seg.y2, seg.width || 0.25, botTraceGeoms);
    }
    // Inner layers (In1.Cu .. In4.Cu) are never placed on external faces
  }

  for (const arc of pcbData.arcs) {
    const side = classifyCopperLayer(arc.layer);
    if (side !== 'front' && side !== 'back') continue;
    const target = side === 'front' ? topTraceGeoms : botTraceGeoms;

    const pts = tessellateArc(arc.startX, arc.startY, arc.midX, arc.midY, arc.endX, arc.endY, 16);
    for (let i = 0; i < pts.length - 1; i++) {
      addTraceSegmentGeom(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, arc.width || 0.25, target);
    }
  }

  if (topTraceGeoms.length > 0) {
    const mergedTop = mergeGeometries(topTraceGeoms, false);
    if (mergedTop) {
      buildMeshBVH(mergedTop);
      geometriesToDispose.push(mergedTop);
      const topMesh = new THREE.Mesh(mergedTop, traceUnderMaskMat);
      topMesh.position.set(0, 0, 0.008);
      topMesh.receiveShadow = true;
      layers.topCopper.add(topMesh);
      interactableMeshes.push(topMesh);
    }
  }

  if (botTraceGeoms.length > 0) {
    const mergedBot = mergeGeometries(botTraceGeoms, false);
    if (mergedBot) {
      buildMeshBVH(mergedBot);
      geometriesToDispose.push(mergedBot);
      const botMesh = new THREE.Mesh(mergedBot, traceUnderMaskMat);

      botMesh.position.set(0, 0, -bt - 0.008);
      botMesh.receiveShadow = true;
      layers.bottomCopper.add(botMesh);
      interactableMeshes.push(botMesh);
    }
  }

  const topZoneGeoms: THREE.BufferGeometry[] = [];
  const botZoneGeoms: THREE.BufferGeometry[] = [];

  for (const zone of pcbData.zones) {
    const filledList = zone.filledPolygons && zone.filledPolygons.length > 0
      ? zone.filledPolygons
      : (zone.filledPoints || []).map((pts) => ({ layer: zone.layer, points: pts }));

    for (const filled of filledList) {
      if (!filled.points || filled.points.length < 3) continue;
      const side = classifyCopperLayer(filled.layer || zone.layer);
      if (side !== 'front' && side !== 'back') continue;

      const shape = new THREE.Shape();
      shape.moveTo(mapX(filled.points[0].x), mapY(filled.points[0].y));
      for (let i = 1; i < filled.points.length; i++) {
        shape.lineTo(mapX(filled.points[i].x), mapY(filled.points[i].y));
      }
      shape.closePath();

      const geom = new THREE.ShapeGeometry(shape);
      geometriesToDispose.push(geom);
      if (side === 'front') topZoneGeoms.push(geom);
      else botZoneGeoms.push(geom);
    }
  }

  if (topZoneGeoms.length > 0) {
    const mergedTopZones = mergeGeometries(topZoneGeoms, false);
    if (mergedTopZones) {
      geometriesToDispose.push(mergedTopZones);
      const mesh = new THREE.Mesh(mergedTopZones, traceUnderMaskMat);
      mesh.position.set(0, 0, 0.006);
      mesh.userData = { copperSide: 'front' };
      layers.copperZones.add(mesh);
    }
  }

  if (botZoneGeoms.length > 0) {
    const mergedBotZones = mergeGeometries(botZoneGeoms, false);
    if (mergedBotZones) {
      geometriesToDispose.push(mergedBotZones);
      const mesh = new THREE.Mesh(mergedBotZones, traceUnderMaskMat);
      mesh.position.set(0, 0, -bt - 0.006);
      mesh.userData = { copperSide: 'back' };
      layers.copperZones.add(mesh);
    }
  }

  const viaRingGeoms: THREE.BufferGeometry[] = [];
  const viaBarrelGeoms: THREE.BufferGeometry[] = [];

  for (const via of pcbData.vias) {
    const rOuter = Math.max(0.15, (via.size || 0.8) / 2);
    const rDrill = Math.min(rOuter * 0.85, Math.max(0.08, (via.drill || 0.4) / 2));
    const vx = mapX(via.x);
    const vy = mapY(via.y);

    const topRing = new THREE.RingGeometry(rDrill, rOuter, 24);
    topRing.translate(vx, vy, 0.015);
    viaRingGeoms.push(topRing);
    geometriesToDispose.push(topRing);

    const botRing = new THREE.RingGeometry(rDrill, rOuter, 24);
    botRing.translate(vx, vy, -bt - 0.015);
    viaRingGeoms.push(botRing);
    geometriesToDispose.push(botRing);

    const barrelWall = new THREE.CylinderGeometry(rDrill, rDrill, bt + 0.03, 16, 1, true);
    barrelWall.rotateX(Math.PI / 2);
    barrelWall.translate(vx, vy, -bt / 2);
    viaBarrelGeoms.push(barrelWall);
    geometriesToDispose.push(barrelWall);
  }

  if (viaRingGeoms.length > 0) {
    const mergedViaRings = mergeGeometries(viaRingGeoms, false);
    if (mergedViaRings) {
      buildMeshBVH(mergedViaRings);
      geometriesToDispose.push(mergedViaRings);
      const viaMesh = new THREE.Mesh(mergedViaRings, finishMat);
      viaMesh.receiveShadow = true;
      layers.vias.add(viaMesh);
      interactableMeshes.push(viaMesh);
    }
  }

  if (viaBarrelGeoms.length > 0) {
    const mergedBarrels = mergeGeometries(viaBarrelGeoms, false);
    if (mergedBarrels) {
      geometriesToDispose.push(mergedBarrels);
      const barrelMesh = new THREE.Mesh(mergedBarrels, drillMat);
      layers.vias.add(barrelMesh);
    }
  }

  const topPadGeoms: THREE.BufferGeometry[] = [];
  const botPadGeoms: THREE.BufferGeometry[] = [];
  const thRingGeoms: THREE.BufferGeometry[] = [];
  const padBarrelGeoms: THREE.BufferGeometry[] = [];

  for (const fp of pcbData.footprints) {
    for (const pad of fp.pads) {
      const gp = transformLocalPoint(fp.x, fp.y, fp.rotation, pad.x, pad.y);
      const gx = mapX(gp.x);
      const gy = mapY(gp.y);

      const padAbsRotRad = ((pad.rotation || 0) * Math.PI) / 180;

      const w = pad.width || 1;
      const h = pad.height || 1;

      if (pad.type === 'thru_hole' || pad.type === 'np_thru_hole') {
        const drillR = (pad.drill || 0.8) / 2;

        if (pad.type === 'thru_hole') {
          const padShapeTop = createPad2DShape(pad.shape, w, h, pad.roundrectRatio || 0.25);
          if (drillR > 0.05) {
            const holePath = new THREE.Path();
            holePath.absarc(0, 0, Math.min(drillR, Math.min(w, h) * 0.48), 0, Math.PI * 2, true);
            padShapeTop.holes.push(holePath);
          }

          const topGeom = new THREE.ShapeGeometry(padShapeTop);
          topGeom.rotateZ(padAbsRotRad);
          topGeom.translate(gx, gy, 0.018);
          thRingGeoms.push(topGeom);
          geometriesToDispose.push(topGeom);

          const botGeom = topGeom.clone();
          botGeom.translate(0, 0, -bt - 0.036);
          thRingGeoms.push(botGeom);
          geometriesToDispose.push(botGeom);

          if (drillR > 0) {
            const platedBarrel = new THREE.CylinderGeometry(drillR, drillR, bt + 0.036, 20, 1, true);
            platedBarrel.rotateX(Math.PI / 2);
            platedBarrel.translate(gx, gy, -bt / 2);
            thRingGeoms.push(platedBarrel);
            geometriesToDispose.push(platedBarrel);
          }
        } else if (drillR > 0) {
          const barrelGeom = new THREE.CylinderGeometry(drillR, drillR, bt + 0.04, 20, 1, true);
          barrelGeom.rotateX(Math.PI / 2);
          barrelGeom.translate(gx, gy, -bt / 2);
          padBarrelGeoms.push(barrelGeom);
          geometriesToDispose.push(barrelGeom);
        }
      } else {
        const onFront = pad.layers.some(
          (l) => classifyCopperLayer(l) === 'front' || l === '*.Cu'
        );
        const onBack = pad.layers.some(
          (l) => classifyCopperLayer(l) === 'back' || l === '*.Cu'
        );
        if (!onFront && !onBack) continue;

        const buildPadGeom = () => {
          const padShape = createPad2DShape(pad.shape, w, h, pad.roundrectRatio || 0.25);
          const g = new THREE.ShapeGeometry(padShape);
          g.rotateZ(padAbsRotRad);
          g.translate(gx, gy, 0);
          return g;
        };

        if (onFront) {
          const geom = buildPadGeom();
          topPadGeoms.push(geom);
          geometriesToDispose.push(geom);
        }
        if (onBack) {
          const geom = buildPadGeom();
          botPadGeoms.push(geom);
          geometriesToDispose.push(geom);
        }
      }
    }
  }

  if (topPadGeoms.length > 0) {
    const mergedTopPads = mergeGeometries(topPadGeoms, false);
    if (mergedTopPads) {
      buildMeshBVH(mergedTopPads);
      geometriesToDispose.push(mergedTopPads);
      const topPadMesh = new THREE.Mesh(mergedTopPads, finishMat);
      topPadMesh.position.set(0, 0, 0.02);
      topPadMesh.receiveShadow = true;
      layers.pads.add(topPadMesh);
      interactableMeshes.push(topPadMesh);
    }
  }

  if (botPadGeoms.length > 0) {
    const mergedBotPads = mergeGeometries(botPadGeoms, false);
    if (mergedBotPads) {
      buildMeshBVH(mergedBotPads);
      geometriesToDispose.push(mergedBotPads);
      const botPadMesh = new THREE.Mesh(mergedBotPads, finishMat);
      botPadMesh.position.set(0, 0, -bt - 0.02);
      botPadMesh.receiveShadow = true;
      layers.pads.add(botPadMesh);
      interactableMeshes.push(botPadMesh);
    }
  }

  if (thRingGeoms.length > 0) {
    const mergedTH = mergeGeometries(thRingGeoms, false);
    if (mergedTH) {
      buildMeshBVH(mergedTH);
      geometriesToDispose.push(mergedTH);
      const thMesh = new THREE.Mesh(mergedTH, finishMat);
      thMesh.receiveShadow = true;
      layers.pads.add(thMesh);
      interactableMeshes.push(thMesh);
    }
  }

  if (padBarrelGeoms.length > 0) {
    const mergedPadBarrels = mergeGeometries(padBarrelGeoms, false);
    if (mergedPadBarrels) {
      geometriesToDispose.push(mergedPadBarrels);
      const drillMesh = new THREE.Mesh(mergedPadBarrels, drillMat);
      layers.pads.add(drillMesh);
    }
  }

  const silkTopGeoms: THREE.BufferGeometry[] = [];
  const silkBotGeoms: THREE.BufferGeometry[] = [];

  const addWorldSilkSegment = (
    gx1: number,
    gy1: number,
    gx2: number,
    gy2: number,
    width: number,
    side: 'front' | 'back'
  ) => {
    const p1x = mapX(gx1);
    const p1y = mapY(gy1);
    const p2x = mapX(gx2);
    const p2y = mapY(gy2);

    const dx = p2x - p1x;
    const dy = p2y - p1y;
    const len = Math.hypot(dx, dy);
    if (len < 0.01 || !Number.isFinite(len)) return;

    const angle = Math.atan2(dy, dx);
    const hw = Math.max(0.08, width || 0.15) / 2;

    const shape = new THREE.Shape();
    shape.moveTo(-len / 2, -hw);
    shape.lineTo(len / 2, -hw);
    shape.lineTo(len / 2, hw);
    shape.lineTo(-len / 2, hw);
    shape.closePath();

    const geom = new THREE.ShapeGeometry(shape);
    geom.rotateZ(angle);
    geom.translate((p1x + p2x) / 2, (p1y + p2y) / 2, 0);

    if (side === 'front') silkTopGeoms.push(geom);
    else silkBotGeoms.push(geom);
    geometriesToDispose.push(geom);
  };

  for (const fp of pcbData.footprints) {
    for (const line of fp.lines) {
      const side = classifySilkscreenLayer(line.layer);
      if (!side) continue;
      const gp1 = transformLocalPoint(fp.x, fp.y, fp.rotation, line.x1, line.y1);
      const gp2 = transformLocalPoint(fp.x, fp.y, fp.rotation, line.x2, line.y2);
      addWorldSilkSegment(gp1.x, gp1.y, gp2.x, gp2.y, line.width, side);
    }

    for (const arc of fp.arcs) {
      const side = classifySilkscreenLayer(arc.layer);
      if (!side) continue;
      const gp1 = transformLocalPoint(fp.x, fp.y, fp.rotation, arc.startX, arc.startY);
      const gpm = transformLocalPoint(fp.x, fp.y, fp.rotation, arc.midX, arc.midY);
      const gp2 = transformLocalPoint(fp.x, fp.y, fp.rotation, arc.endX, arc.endY);
      const pts = tessellateArc(gp1.x, gp1.y, gpm.x, gpm.y, gp2.x, gp2.y, 12);
      for (let i = 0; i < pts.length - 1; i++) {
        addWorldSilkSegment(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, arc.width, side);
      }
    }

    for (const circle of fp.circles) {
      const side = classifySilkscreenLayer(circle.layer);
      if (!side || circle.radius <= 0) continue;
      const gc = transformLocalPoint(fp.x, fp.y, fp.rotation, circle.cx, circle.cy);
      const pts = tessellateCircle(gc.x, gc.y, circle.radius, 24);
      for (let i = 0; i < pts.length; i++) {
        const nxt = pts[(i + 1) % pts.length];
        addWorldSilkSegment(pts[i].x, pts[i].y, nxt.x, nxt.y, circle.width, side);
      }
    }

    for (const rect of fp.rectangles) {
      const side = classifySilkscreenLayer(rect.layer);
      if (!side) continue;
      const corners = [
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x1, rect.y1),
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x2, rect.y1),
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x2, rect.y2),
        transformLocalPoint(fp.x, fp.y, fp.rotation, rect.x1, rect.y2),
      ];
      for (let i = 0; i < 4; i++) {
        const nxt = corners[(i + 1) % 4];
        addWorldSilkSegment(corners[i].x, corners[i].y, nxt.x, nxt.y, rect.width, side);
      }
    }

    for (const poly of fp.polygons) {
      const side = classifySilkscreenLayer(poly.layer);
      if (!side || poly.points.length < 3) continue;
      const worldPts = poly.points.map((pt) => transformLocalPoint(fp.x, fp.y, fp.rotation, pt.x, pt.y));
      if (poly.fill) {
        const shape = new THREE.Shape();
        shape.moveTo(mapX(worldPts[0].x), mapY(worldPts[0].y));
        for (let i = 1; i < worldPts.length; i++) {
          shape.lineTo(mapX(worldPts[i].x), mapY(worldPts[i].y));
        }
        shape.closePath();
        const geom = new THREE.ShapeGeometry(shape);
        geometriesToDispose.push(geom);
        if (side === 'front') silkTopGeoms.push(geom);
        else silkBotGeoms.push(geom);
      } else {
        for (let i = 0; i < worldPts.length; i++) {
          const nxt = worldPts[(i + 1) % worldPts.length];
          addWorldSilkSegment(worldPts[i].x, worldPts[i].y, nxt.x, nxt.y, poly.width, side);
        }
      }
    }

    for (const t of fp.texts) {
      if (!t.visible || !t.text || t.text.startsWith('REF?')) continue;
      const side = classifySilkscreenLayer(t.layer);
      if (!side) continue;
      const textMesh = createSilkscreenTextPlane(t.text, silkColorHex, t.size || 1.0);
      if (!textMesh) continue;
      const gp = transformLocalPoint(fp.x, fp.y, fp.rotation, t.x, t.y);
      textMesh.position.set(mapX(gp.x), mapY(gp.y), side === 'front' ? 0.035 : -bt - 0.035);
      textMesh.rotation.z = ((t.rotation || 0) * Math.PI) / 180;
      if (side === 'back') textMesh.scale.x = -1;
      layers.silkscreen.add(textMesh);
    }
  }

  for (const bg of pcbData.boardGraphics || []) {
    const side = classifySilkscreenLayer(bg.layer);
    if (!side) continue;
    const w = bg.width || 0.15;
    if (bg.kind === 'line' && bg.x1 !== undefined && bg.y1 !== undefined && bg.x2 !== undefined && bg.y2 !== undefined) {
      addWorldSilkSegment(bg.x1, bg.y1, bg.x2, bg.y2, w, side);
    } else if (bg.kind === 'arc' && bg.x1 !== undefined && bg.y1 !== undefined && bg.x2 !== undefined && bg.y2 !== undefined) {
      const pts = tessellateArc(bg.x1, bg.y1, bg.midX ?? (bg.x1 + bg.x2) / 2, bg.midY ?? (bg.y1 + bg.y2) / 2, bg.x2, bg.y2, 12);
      for (let i = 0; i < pts.length - 1; i++) {
        addWorldSilkSegment(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, w, side);
      }
    } else if (bg.kind === 'circle' && bg.cx !== undefined && bg.cy !== undefined && bg.radius) {
      const pts = tessellateCircle(bg.cx, bg.cy, bg.radius, 24);
      for (let i = 0; i < pts.length; i++) {
        const nxt = pts[(i + 1) % pts.length];
        addWorldSilkSegment(pts[i].x, pts[i].y, nxt.x, nxt.y, w, side);
      }
    } else if (bg.kind === 'rect' && bg.x1 !== undefined && bg.y1 !== undefined && bg.x2 !== undefined && bg.y2 !== undefined) {
      addWorldSilkSegment(bg.x1, bg.y1, bg.x2, bg.y1, w, side);
      addWorldSilkSegment(bg.x2, bg.y1, bg.x2, bg.y2, w, side);
      addWorldSilkSegment(bg.x2, bg.y2, bg.x1, bg.y2, w, side);
      addWorldSilkSegment(bg.x1, bg.y2, bg.x1, bg.y1, w, side);
    } else if (bg.kind === 'poly' && bg.points && bg.points.length >= 3) {
      if (bg.fill) {
        const shape = new THREE.Shape();
        shape.moveTo(mapX(bg.points[0].x), mapY(bg.points[0].y));
        for (let i = 1; i < bg.points.length; i++) {
          shape.lineTo(mapX(bg.points[i].x), mapY(bg.points[i].y));
        }
        shape.closePath();
        const geom = new THREE.ShapeGeometry(shape);
        geometriesToDispose.push(geom);
        if (side === 'front') silkTopGeoms.push(geom);
        else silkBotGeoms.push(geom);
      } else {
        for (let i = 0; i < bg.points.length; i++) {
          const nxt = bg.points[(i + 1) % bg.points.length];
          addWorldSilkSegment(bg.points[i].x, bg.points[i].y, nxt.x, nxt.y, w, side);
        }
      }
    } else if (bg.kind === 'text' && bg.visible !== false && bg.text && bg.x1 !== undefined && bg.y1 !== undefined) {
      const textMesh = createSilkscreenTextPlane(bg.text, silkColorHex, bg.size || 1.2);
      if (textMesh) {
        textMesh.position.set(mapX(bg.x1), mapY(bg.y1), side === 'front' ? 0.035 : -bt - 0.035);
        textMesh.rotation.z = ((bg.rotation || 0) * Math.PI) / 180;
        if (side === 'back') textMesh.scale.x = -1;
        layers.silkscreen.add(textMesh);
      }
    }
  }

  if (silkTopGeoms.length > 0) {
    const mergedSilkTop = mergeGeometries(silkTopGeoms, false);
    if (mergedSilkTop) {
      geometriesToDispose.push(mergedSilkTop);
      const silkTopMesh = new THREE.Mesh(mergedSilkTop, silkMat);
      silkTopMesh.position.set(0, 0, 0.03);
      layers.silkscreen.add(silkTopMesh);
    }
  }

  if (silkBotGeoms.length > 0) {
    const mergedSilkBot = mergeGeometries(silkBotGeoms, false);
    if (mergedSilkBot) {
      geometriesToDispose.push(mergedSilkBot);
      const silkBotMesh = new THREE.Mesh(mergedSilkBot, silkMat);
      silkBotMesh.position.set(0, 0, -bt - 0.03);
      layers.silkscreen.add(silkBotMesh);
    }
  }

  for (const fp of pcbData.footprints) {
    const isFront = !(fp.layer || '').startsWith('B.');
    const compZ = isFront ? 0.03 : -bt - 0.03;

    const modelOutcome = loadAndValidateFootprintModel(fp, options.modelSearchConfig);
    let innerLocalGroup: THREE.Group;

    if (!modelOutcome.usedFallback && modelOutcome.group) {
      innerLocalGroup = modelOutcome.group;
    } else {
      const originalModelPath =
        fp.models && fp.models.length > 0 ? fp.models[0].path : '(none)';
      const fallback = buildIntelligentFallbackComponent3D(fp, !isFront);

      const fpLocalGroup = new THREE.Group();
      fpLocalGroup.name = 'FALLBACK_FP_LOCAL';
      if (!isFront) {
        fpLocalGroup.rotation.y = Math.PI;
      }
      fpLocalGroup.add(fallback.group);
      innerLocalGroup = fpLocalGroup;

      if (fallback.dimensions.height > 0 || (fp.models && fp.models.length > 0)) {
        const reason = modelOutcome.reason || 'No 3D model specified';
        diagnostics.fallbacks.push({
          reference: fp.reference,
          footprintName: fp.footprintName,
          modelPath: originalModelPath,
          reason,
          fallbackDimensions: fallback.dimensions,
        });

        if (fp.models && fp.models.length > 0) {
          if (modelOutcome.validation && !modelOutcome.validation.valid) {
            diagnostics.rejectedModels.push({
              reference: fp.reference,
              footprintName: fp.footprintName,
              modelPath: originalModelPath,
              reason,
            });
          } else {
            diagnostics.unresolvedModels.push({
              reference: fp.reference,
              footprintName: fp.footprintName,
              originalPath: originalModelPath,
              searchedPaths: modelOutcome.searchedPaths,
              reason,
            });
          }

          console.warn(
            `[KiCad 3D Fallback] ref=${fp.reference} footprint="${fp.footprintName}" model="${originalModelPath}" reason="${reason}" fallbackDims=${fallback.dimensions.width.toFixed(2)}x${fallback.dimensions.depth.toFixed(2)}x${fallback.dimensions.height.toFixed(2)}mm`
          );
        }
      }
    }

    const compGroup = new THREE.Group();
    compGroup.name = `COMP_${fp.reference || fp.id}`;
    compGroup.position.set(mapX(fp.x), mapY(fp.y), compZ);
    compGroup.rotation.order = 'ZYX';
    compGroup.rotation.set(0, 0, ((fp.rotation || 0) * Math.PI) / 180);
    compGroup.add(innerLocalGroup);

    compGroup.updateMatrixWorld(true);
    const compBox = new THREE.Box3().setFromObject(compGroup);
    if (!compBox.isEmpty()) {
      const bMin = compBox.min;
      const bMax = compBox.max;
      const validFinite =
        Number.isFinite(bMin.x) && Number.isFinite(bMin.y) && Number.isFinite(bMin.z) &&
        Number.isFinite(bMax.x) && Number.isFinite(bMax.y) && Number.isFinite(bMax.z);

      const boardHalfW = (bounds.maxX - bounds.minX) / 2 + 50;
      const boardHalfH = (bounds.maxY - bounds.minY) / 2 + 50;
      const withinScene =
        validFinite &&
        Math.abs(bMin.x) <= boardHalfW &&
        Math.abs(bMax.x) <= boardHalfW &&
        Math.abs(bMin.y) <= boardHalfH &&
        Math.abs(bMax.y) <= boardHalfH;

      if (!withinScene) {
        console.warn(
          `[KiCad 3D Scene] Rejected out-of-bounds component ${fp.reference} (${fp.footprintName}) bbox=(${bMin.x.toFixed(2)},${bMin.y.toFixed(2)})..(${bMax.x.toFixed(2)},${bMax.y.toFixed(2)})`
        );
        continue;
      }
    }

    compGroup.userData = {
      isComponent: true,
      footprint: fp,
      reference: fp.reference,
      value: fp.value,
    };

    compGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.userData = compGroup.userData;
        interactableMeshes.push(child);
      }
    });

    footprintMeshMap.set(fp.reference || fp.id, compGroup);
    layers.components.add(compGroup);
  }

  if (pcbData.ratsnest && pcbData.ratsnest.length > 0) {
    const ratsnestMat = MaterialCache.getRatsnestMaterial();
    const positions: number[] = [];

    for (const r of pcbData.ratsnest) {
      positions.push(mapX(r.x1), mapY(r.y1), 0.05);
      positions.push(mapX(r.x2), mapY(r.y2), 0.05);
    }

    const ratsGeom = new THREE.BufferGeometry();
    ratsGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometriesToDispose.push(ratsGeom);

    const ratsMesh = new THREE.LineSegments(ratsGeom, ratsnestMat);
    layers.ratsnest.add(ratsMesh);
  }

  const dispose = () => {
    geometriesToDispose.forEach((g) => {
      disposeMeshBVH(g);
      g.dispose();
    });
    rootGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry) obj.geometry.dispose();
      }
    });
    MaterialCache.clear();
  };

  return {
    rootGroup,
    layers,
    interactableMeshes,
    netMeshMap,
    footprintMeshMap,
    diagnostics,
    dispose,
  };
}
