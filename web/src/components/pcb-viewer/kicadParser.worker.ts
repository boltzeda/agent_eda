import type {
  PCBData,
  Footprint,
  Footprint3DModel,
  Pad,
  Segment,
  Arc,
  Via,
  ZonePolygon,
  FilledZonePolygon,
  BoardOutlineSegment,
  BoardGraphic,
  RatsnestLine,
  NetInfo,
  BoundingBox2D,
  Point2D,
  IgnoredGeometryEntry,
  ParserDiagnostics,
  FootprintGraphicLine,
  FootprintGraphicArc,
  FootprintGraphicCircle,
  FootprintGraphicRect,
  FootprintGraphicPoly,
  FootprintGraphicText,
} from './types';
import {
  classifyCopperLayer,
  classifySilkscreenLayer,
  computeFootprintLocalBounds,
  computePointsBounds,
  convertLegacyArcToThreePoint,
  isEdgeCutsLayer,
  reconstructEdgeCutsLoops,
  tessellateArc,
  transformLocalPoint,
} from './pcbGeometry';

export type SExp = string | SExp[];

const OUT_OF_BOUNDS_MARGIN_MM = 50;

export class SExpParser {
  private pos = 0;
  private len: number;
  private src: string;

  constructor(src: string) {
    this.src = src;
    this.len = src.length;
  }

  public parseNext(): SExp | null {
    this.skipWhitespaceAndComments();
    if (this.pos >= this.len) return null;

    const ch = this.src.charCodeAt(this.pos);
    if (ch === 40) { // '('
      return this.parseList();
    } else if (ch === 34) { // '"'
      return this.parseQuotedString();
    } else {
      return this.parseAtom();
    }
  }

  private skipWhitespaceAndComments(): void {
    while (this.pos < this.len) {
      const code = this.src.charCodeAt(this.pos);
      if (code === 32 || code === 9 || code === 10 || code === 13) {
        this.pos++;
      } else if (code === 35 || code === 59) { // '#' or ';'
        while (this.pos < this.len && this.src.charCodeAt(this.pos) !== 10) {
          this.pos++;
        }
      } else {
        break;
      }
    }
  }

  private parseQuotedString(): string {
    this.pos++;
    const start = this.pos;
    let hasEscapes = false;

    while (this.pos < this.len) {
      const code = this.src.charCodeAt(this.pos);
      if (code === 92) { // '\'
        hasEscapes = true;
        this.pos += 2;
      } else if (code === 34) { // '"'
        break;
      } else {
        this.pos++;
      }
    }

    const raw = this.src.slice(start, this.pos);
    if (this.pos < this.len) this.pos++;

    if (hasEscapes) {
      return raw.replace(/\\(.)/g, (_m, ch: string) => {
        if (ch === 'n') return '\n';
        if (ch === 't') return '\t';
        if (ch === 'r') return '\r';
        return ch;
      });
    }
    return raw;
  }

  private parseAtom(): string {
    const start = this.pos;
    while (this.pos < this.len) {
      const code = this.src.charCodeAt(this.pos);
      if (
        code === 32 || code === 9 || code === 10 || code === 13 ||
        code === 40 || code === 41 || code === 34
      ) {
        break;
      }
      this.pos++;
    }
    return this.src.slice(start, this.pos);
  }

  private parseList(): SExp[] {
    this.pos++;
    const rootList: SExp[] = [];
    const stack: SExp[][] = [rootList];

    while (this.pos < this.len && stack.length > 0) {
      this.skipWhitespaceAndComments();
      if (this.pos >= this.len) break;

      const code = this.src.charCodeAt(this.pos);
      if (code === 41) { // ')'
        this.pos++;
        stack.pop();
      } else if (code === 40) { // '('
        this.pos++;
        const child: SExp[] = [];
        stack[stack.length - 1].push(child);
        stack.push(child);
      } else if (code === 34) { // '"'
        stack[stack.length - 1].push(this.parseQuotedString());
      } else {
        stack[stack.length - 1].push(this.parseAtom());
      }
    }
    return rootList;
  }
}

function findChild(node: SExp[], tag: string): SExp[] | null {
  for (let i = 0; i < node.length; i++) {
    const item = node[i];
    if (Array.isArray(item) && item[0] === tag) {
      return item;
    }
  }
  return null;
}

function findAllChildren(node: SExp[], tag: string): SExp[][] {
  const result: SExp[][] = [];
  for (let i = 0; i < node.length; i++) {
    const item = node[i];
    if (Array.isArray(item) && item[0] === tag) {
      result.push(item);
    }
  }
  return result;
}

function parseNumber(val: SExp | undefined, defaultVal = 0): number {
  if (typeof val === 'string') {
    const num = parseFloat(val);
    return Number.isFinite(num) ? num : defaultVal;
  }
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : defaultVal;
  }
  return defaultVal;
}

function parseFiniteXY(node: SExp[] | null): Point2D | null {
  if (!node || node.length < 3) return null;
  const x = parseFloat(String(node[1]));
  const y = parseFloat(String(node[2]));
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y };
}

function parseString(val: SExp | undefined, defaultVal = ''): string {
  return typeof val === 'string' ? val : defaultVal;
}

function parseAt(node: SExp[] | null): { x: number; y: number; rot: number } {
  if (!node || node.length < 3) return { x: 0, y: 0, rot: 0 };
  const x = parseNumber(node[1], 0);
  const y = parseNumber(node[2], 0);
  const rot = node.length > 3 ? parseNumber(node[3], 0) : 0;
  return { x, y, rot };
}


function parseStrokeWidth(node: SExp[], defaultWidth = 0.15): number {
  const strokeNode = findChild(node, 'stroke');
  if (strokeNode) {
    const sw = findChild(strokeNode, 'width');
    if (sw) return parseNumber(sw[1], defaultWidth);
  }
  const widthNode = findChild(node, 'width');
  if (widthNode) return parseNumber(widthNode[1], defaultWidth);
  return defaultWidth;
}

function isTextHidden(textNode: SExp[], effectsNode: SExp[] | null): boolean {
  const checkContainer = (container: SExp[] | null): boolean | null => {
    if (!container) return null;
    for (let i = 1; i < container.length; i++) {
      const item = container[i];
      if (item === 'hide') return true;
      if (Array.isArray(item) && item[0] === 'hide') {
        if (item.length === 1) return true;
        const val = parseString(item[1]).toLowerCase();
        if (val === 'yes' || val === 'true' || val === '1') return true;
        if (val === 'no' || val === 'false' || val === '0') return false;
      }
    }
    return null;
  };

  const onNode = checkContainer(textNode);
  if (onNode !== null) return onNode;
  const onEffects = checkContainer(effectsNode);
  if (onEffects !== null) return onEffects;
  return false;
}

function parseArcGeometry(
  node: SExp[]
): { startX: number; startY: number; midX: number; midY: number; endX: number; endY: number; angle?: number } | null {
  const startNode = findChild(node, 'start') || findChild(node, 'center');
  const midNode = findChild(node, 'mid');
  const endNode = findChild(node, 'end');
  const angleNode = findChild(node, 'angle');

  const pStart = parseFiniteXY(startNode);
  const pEnd = parseFiniteXY(endNode);
  if (!pStart || !pEnd) return null;

  const pMid = parseFiniteXY(midNode);
  if (pMid) {
    return {
      startX: pStart.x,
      startY: pStart.y,
      midX: pMid.x,
      midY: pMid.y,
      endX: pEnd.x,
      endY: pEnd.y,
    };
  }

  if (angleNode && angleNode.length >= 2) {
    const angleDeg = parseNumber(angleNode[1], 0);

    const converted = convertLegacyArcToThreePoint(pStart.x, pStart.y, pEnd.x, pEnd.y, angleDeg);
    return { ...converted, angle: angleDeg };
  }

  return {
    startX: pStart.x,
    startY: pStart.y,
    midX: (pStart.x + pEnd.x) / 2,
    midY: (pStart.y + pEnd.y) / 2,
    endX: pEnd.x,
    endY: pEnd.y,
  };
}

function parseFootprintNode(
  node: SExp[],
  getOrCreateNet: (netNode: SExp[] | null) => { netId: number; netName: string } | null,
  diagnostics: ParserDiagnostics
): Footprint {
  const footprintName = parseString(node[1], 'Unknown');
  let layer = 'F.Cu';
  let at = { x: 0, y: 0, rot: 0 };
  let reference = '';
  let value = '';
  let description = '';
  const tags: string[] = [];
  const pads: Pad[] = [];
  const lines: FootprintGraphicLine[] = [];
  const arcs: FootprintGraphicArc[] = [];
  const circles: FootprintGraphicCircle[] = [];
  const rectangles: FootprintGraphicRect[] = [];
  const polygons: FootprintGraphicPoly[] = [];
  const texts: FootprintGraphicText[] = [];
  let models: Footprint3DModel[] | undefined;

  for (let i = 2; i < node.length; i++) {
    const child = node[i];
    if (!Array.isArray(child) || child.length === 0) continue;
    const tag = child[0];

    try {
      if (tag === 'layer') {
        layer = parseString(child[1], 'F.Cu');
      } else if (tag === 'at') {
        at = parseAt(child);
      } else if (tag === 'descr' || tag === 'description') {
        description = parseString(child[1]);
      } else if (tag === 'tags') {
        for (let t = 1; t < child.length; t++) {
          if (typeof child[t] === 'string') tags.push(child[t] as string);
        }
      } else if (tag === 'fp_text' || tag === 'property') {
        const textTypeRaw = parseString(child[1]).toLowerCase();
        const textVal = parseString(child[2]);
        if (textTypeRaw === 'reference' && textVal) {
          reference = textVal;
        } else if (textTypeRaw === 'value' && textVal) {
          value = textVal;
        }

        const textAt = parseAt(findChild(child, 'at'));
        const textLayerNode = findChild(child, 'layer');
        const textLayer = textLayerNode ? parseString(textLayerNode[1], 'F.SilkS') : 'F.SilkS';
        const effectsNode = findChild(child, 'effects');
        const fontNode = effectsNode ? findChild(effectsNode, 'font') : null;
        const sizeNode = fontNode ? findChild(fontNode, 'size') : null;
        const thicknessNode = fontNode ? findChild(fontNode, 'thickness') : null;
        const size = sizeNode ? parseNumber(sizeNode[1], 1) : 1;
        const thickness = thicknessNode ? parseNumber(thicknessNode[1], 0.15) : 0.15;

        texts.push({
          text: textVal,
          x: textAt.x,
          y: textAt.y,
          rotation: textAt.rot,
          size,
          thickness,
          layer: textLayer,
          visible: !isTextHidden(child, effectsNode),
          type:
            textTypeRaw === 'reference'
              ? 'reference'
              : textTypeRaw === 'value'
                ? 'value'
                : 'user',
        });
      } else if (tag === 'pad') {
        const padNum = parseString(child[1], '');
        const padTypeRaw = parseString(child[2], 'smd');
        const padType =
          padTypeRaw === 'thru_hole' ||
          padTypeRaw === 'smd' ||
          padTypeRaw === 'np_thru_hole' ||
          padTypeRaw === 'connect'
            ? padTypeRaw
            : 'smd';
        const padShape = parseString(child[3], 'rect');

        const padAtNode = findChild(child, 'at');
        const padXY = parseFiniteXY(padAtNode);
        if (!padXY) {
          diagnostics.ignoredObjects.push({
            kind: 'pad',
            reason: 'Missing or non-finite pad coordinates',
            reference: reference || footprintName,
          });
          continue;
        }
        const padAt = parseAt(padAtNode);
        const sizeNode = findChild(child, 'size');
        const width = sizeNode ? parseNumber(sizeNode[1], 1) : 1;
        const height = sizeNode ? parseNumber(sizeNode[2], width) : width;

        const drillNode = findChild(child, 'drill');
        let drill = 0;
        let drillOvalWidth: number | undefined;
        if (drillNode && drillNode.length > 1) {
          if (drillNode[1] === 'oval') {
            drill = parseNumber(drillNode[2], 0);
            drillOvalWidth = parseNumber(drillNode[3], drill);
          } else if (Array.isArray(drillNode[1])) {
            drill = parseNumber(drillNode[2], 0);
          } else {
            drill = parseNumber(drillNode[1], 0);
          }
        }

        const layersNode = findChild(child, 'layers');
        const padLayers: string[] = [];
        if (layersNode) {
          for (let l = 1; l < layersNode.length; l++) {
            if (typeof layersNode[l] === 'string') {
              padLayers.push(layersNode[l] as string);
            }
          }
        }

        const netInfo = getOrCreateNet(findChild(child, 'net'));
        const roundrectNode = findChild(child, 'roundrect_rratio');
        const roundrectRatio = roundrectNode ? parseNumber(roundrectNode[1], 0.25) : 0.25;
        const pinFunctionNode = findChild(child, 'pinfunction');

        pads.push({
          name: padNum,
          type: padType,
          shape: padShape,
          x: padAt.x,
          y: padAt.y,
          rotation: padAt.rot,
          width,
          height,
          drill,
          drillOvalWidth,
          layers: padLayers.length > 0 ? padLayers : [layer, 'F.Mask'],
          roundrectRatio,
          net: netInfo?.netId,
          netName: netInfo?.netName,
          pinFunction: pinFunctionNode ? parseString(pinFunctionNode[1]) : undefined,
        });
      } else if (tag === 'fp_line') {
        const start = parseFiniteXY(findChild(child, 'start'));
        const end = parseFiniteXY(findChild(child, 'end'));
        if (!start || !end) continue;
        const layerNode = findChild(child, 'layer');
        const lineLayer = layerNode ? parseString(layerNode[1], 'F.SilkS') : 'F.SilkS';
        const width = parseStrokeWidth(child, 0.15);

        lines.push({
          x1: start.x,
          y1: start.y,
          x2: end.x,
          y2: end.y,
          width,
          layer: lineLayer,
        });
      } else if (tag === 'fp_arc') {
        const arcGeom = parseArcGeometry(child);
        if (!arcGeom) continue;
        const layerNode = findChild(child, 'layer');
        const arcLayer = layerNode ? parseString(layerNode[1], 'F.SilkS') : 'F.SilkS';
        const width = parseStrokeWidth(child, 0.15);

        arcs.push({
          ...arcGeom,
          width,
          layer: arcLayer,
        });
      } else if (tag === 'fp_circle') {
        const center = parseFiniteXY(findChild(child, 'center'));
        const end = parseFiniteXY(findChild(child, 'end'));
        if (!center || !end) continue;
        const radius = Math.hypot(end.x - center.x, end.y - center.y);
        const layerNode = findChild(child, 'layer');
        const circleLayer = layerNode ? parseString(layerNode[1], 'F.SilkS') : 'F.SilkS';
        const width = parseStrokeWidth(child, 0.15);
        const fillNode = findChild(child, 'fill');
        const fill = fillNode ? parseString(fillNode[1]).toLowerCase() === 'solid' || parseString(fillNode[1]).toLowerCase() === 'yes' : false;

        circles.push({
          cx: center.x,
          cy: center.y,
          radius,
          width,
          layer: circleLayer,
          fill,
        });
      } else if (tag === 'fp_rect') {
        const start = parseFiniteXY(findChild(child, 'start'));
        const end = parseFiniteXY(findChild(child, 'end'));
        if (!start || !end) continue;
        const layerNode = findChild(child, 'layer');
        const rectLayer = layerNode ? parseString(layerNode[1], 'F.SilkS') : 'F.SilkS';
        const width = parseStrokeWidth(child, 0.15);
        const fillNode = findChild(child, 'fill');
        const fill = fillNode ? parseString(fillNode[1]).toLowerCase() === 'solid' || parseString(fillNode[1]).toLowerCase() === 'yes' : false;

        rectangles.push({
          x1: start.x,
          y1: start.y,
          x2: end.x,
          y2: end.y,
          width,
          layer: rectLayer,
          fill,
        });
      } else if (tag === 'fp_poly') {
        const ptsNode = findChild(child, 'pts');
        const points: Point2D[] = [];
        if (ptsNode) {
          const xyNodes = findAllChildren(ptsNode, 'xy');
          for (const xy of xyNodes) {
            const p = parseFiniteXY(xy);
            if (p) points.push(p);
          }
        }
        const layerNode = findChild(child, 'layer');
        const polyLayer = layerNode ? parseString(layerNode[1], 'F.SilkS') : 'F.SilkS';
        const width = parseStrokeWidth(child, 0.15);
        const fillNode = findChild(child, 'fill');
        const fill = fillNode ? parseString(fillNode[1]).toLowerCase() === 'solid' || parseString(fillNode[1]).toLowerCase() === 'yes' : true;
        if (points.length >= 3) {
          polygons.push({ points, width, layer: polyLayer, fill });
        }
      } else if (tag === 'model') {
        const modelPath = parseString(child[1], '');
        const offsetNode = findChild(child, 'offset');
        const atModelNode = findChild(child, 'at');
        const offsetSource: 'offset' | 'at' = offsetNode ? 'offset' : 'at';
        const posNode = offsetNode || atModelNode;
        const scaleNode = findChild(child, 'scale');
        const rotateNode = findChild(child, 'rotate');

        const parseXYZ = (n: SExp[] | null, defVal: number) => {
          if (!n) return { x: defVal, y: defVal, z: defVal };
          const xyz = findChild(n, 'xyz');
          if (xyz && xyz.length >= 4) {
            return {
              x: parseNumber(xyz[1], defVal),
              y: parseNumber(xyz[2], defVal),
              z: parseNumber(xyz[3], defVal),
            };
          }
          return { x: defVal, y: defVal, z: defVal };
        };

        const rawScale = parseXYZ(scaleNode, 1);
        const safeScale = {
          x: rawScale.x !== 0 ? rawScale.x : 1,
          y: rawScale.y !== 0 ? rawScale.y : 1,
          z: rawScale.z !== 0 ? rawScale.z : 1,
        };

        if (!models) models = [];
        models.push({
          path: modelPath,
          at: parseXYZ(posNode, 0),
          scale: safeScale,
          rotate: parseXYZ(rotateNode, 0),
          offsetSource,
        });
      }
    } catch (err: unknown) {
      diagnostics.warnings.push(
        `Malformed child (${String(tag)}) in footprint ${reference || footprintName}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  const fp: Footprint = {
    id: reference || footprintName || Math.random().toString(36).slice(2),
    x: at.x,
    y: at.y,
    rotation: at.rot,
    reference: reference || 'REF?',
    value: value || footprintName,
    footprintName,
    layer,
    pads,
    lines,
    arcs,
    circles,
    rectangles,
    polygons,
    texts,
    models,
    description,
    tags,
  };

  const localBounds = computeFootprintLocalBounds(fp);
  fp.courtyardBounds = localBounds.courtyardBounds ?? undefined;
  fp.fabBounds = localBounds.fabBounds ?? undefined;
  fp.bounds = localBounds.expectedBounds;

  return fp;
}

export function calculateRatsnest(footprints: Footprint[]): RatsnestLine[] {
  interface PadLoc {
    x: number;
    y: number;
    net: number;
    netName?: string;
  }

  const padsByNet = new Map<number, PadLoc[]>();

  for (const fp of footprints) {
    for (const pad of fp.pads) {
      if (!pad.net || pad.net === 0) continue;
      const g = transformLocalPoint(fp.x, fp.y, fp.rotation, pad.x, pad.y);

      if (!padsByNet.has(pad.net)) {
        padsByNet.set(pad.net, []);
      }
      padsByNet.get(pad.net)!.push({
        x: g.x,
        y: g.y,
        net: pad.net,
        netName: pad.netName,
      });
    }
  }

  const ratsnest: RatsnestLine[] = [];

  padsByNet.forEach((pads, net) => {
    if (pads.length < 2) return;

    const connected = new Set<number>();
    connected.add(0);

    while (connected.size < pads.length) {
      let bestDist = Infinity;
      let bestFrom = -1;
      let bestTo = -1;

      connected.forEach((fromIdx) => {
        const pFrom = pads[fromIdx];
        for (let toIdx = 0; toIdx < pads.length; toIdx++) {
          if (connected.has(toIdx)) continue;
          const pTo = pads[toIdx];
          const dist = Math.hypot(pFrom.x - pTo.x, pFrom.y - pTo.y);
          if (dist < bestDist) {
            bestDist = dist;
            bestFrom = fromIdx;
            bestTo = toIdx;
          }
        }
      });

      if (bestTo === -1) break;
      connected.add(bestTo);
      ratsnest.push({
        x1: pads[bestFrom].x,
        y1: pads[bestFrom].y,
        x2: pads[bestTo].x,
        y2: pads[bestTo].y,
        net,
        netName: pads[bestFrom].netName,
      });
    }
  });

  return ratsnest;
}

export function reconstructBoardPolygons(outlineSegments: BoardOutlineSegment[]): Point2D[][] {
  return reconstructEdgeCutsLoops(outlineSegments, 0.01).polygons;
}

function isPointWithinMargin(x: number, y: number, bounds: BoundingBox2D, margin: number): boolean {
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x >= bounds.minX - margin &&
    x <= bounds.maxX + margin &&
    y >= bounds.minY - margin &&
    y <= bounds.maxY + margin
  );
}

export function parseKiCadPCBText(content: string): PCBData {
  const parser = new SExpParser(content);
  const root = parser.parseNext();

  if (!Array.isArray(root) || (root[0] !== 'kicad_pcb' && root[0] !== 'kicad_board')) {
    throw new Error('Invalid KiCad PCB file format: missing (kicad_pcb ...) root');
  }

  let version = 20260000;
  let generator = 'pcbnew';
  let boardThickness = 1.6;
  const layers: string[] = [];
  const copperLayers: string[] = [];
  const nets = new Map<number, string>();
  const netNameToIdMap = new Map<string, number>();
  let nextAutoNetId = 1;

  const diagnostics: ParserDiagnostics = {
    ignoredObjects: [],
    warnings: [],
  };

  function getOrCreateNet(netNode: SExp[] | null): { netId: number; netName: string } | null {
    if (!netNode || netNode.length < 2) return null;
    const v1 = netNode[1];

    if (typeof v1 === 'number' || (typeof v1 === 'string' && /^-?\d+$/.test(v1))) {
      const num = typeof v1 === 'number' ? v1 : parseInt(v1, 10);
      if (num >= nextAutoNetId) nextAutoNetId = num + 1;
      const existing = nets.get(num);
      const explicitName = netNode.length > 2 && typeof netNode[2] === 'string' ? netNode[2] : undefined;
      const name = explicitName !== undefined ? explicitName : (existing ?? `Net-${num}`);
      nets.set(num, name);
      if (name) netNameToIdMap.set(name, num);
      return { netId: num, netName: name };
    }

    if (typeof v1 === 'string') {
      const name = v1;
      if (!netNameToIdMap.has(name)) {
        const newId = nextAutoNetId++;
        netNameToIdMap.set(name, newId);
        nets.set(newId, name);
      }
      const id = netNameToIdMap.get(name)!;
      return { netId: id, netName: name };
    }
    return null;
  }

  const rawFootprints: Footprint[] = [];
  const rawSegments: Segment[] = [];
  const rawArcs: Arc[] = [];
  const rawVias: Via[] = [];
  const rawZones: ZonePolygon[] = [];
  const rawBoardGraphics: BoardGraphic[] = [];
  const boardOutline: BoardOutlineSegment[] = [];

  for (let i = 1; i < root.length; i++) {
    const item = root[i];
    if (!Array.isArray(item) || item.length === 0) continue;
    const tag = item[0];

    try {
      if (tag === 'version') {
        version = parseNumber(item[1], 20260000);
      } else if (tag === 'generator') {
        generator = parseString(item[1], 'pcbnew');
      } else if (tag === 'general') {
        const thicknessNode = findChild(item, 'thickness');
        if (thicknessNode) {
          const parsedThick = parseNumber(thicknessNode[1], 1.6);
          if (parsedThick > 0 && parsedThick < 50) {
            boardThickness = parsedThick;
          }
        }
      } else if (tag === 'layers') {
        for (let l = 1; l < item.length; l++) {
          const layerItem = item[l];
          if (Array.isArray(layerItem) && layerItem.length >= 2) {
            const lName = parseString(layerItem[1]);
            if (lName) {
              layers.push(lName);
              const side = classifyCopperLayer(lName);
              if (side === 'front' || side === 'back' || side === 'inner') {
                copperLayers.push(lName);
              }
            }
          }
        }
      } else if (tag === 'net') {
        getOrCreateNet(item);
      } else if (tag === 'footprint' || tag === 'module') {
        const fp = parseFootprintNode(item, getOrCreateNet, diagnostics);
        rawFootprints.push(fp);

        for (const l of fp.lines) {
          if (isEdgeCutsLayer(l.layer)) {
            const p1 = transformLocalPoint(fp.x, fp.y, fp.rotation, l.x1, l.y1);
            const p2 = transformLocalPoint(fp.x, fp.y, fp.rotation, l.x2, l.y2);
            boardOutline.push({ type: 'line', x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
          }
        }
        for (const a of fp.arcs) {
          if (isEdgeCutsLayer(a.layer)) {
            const p1 = transformLocalPoint(fp.x, fp.y, fp.rotation, a.startX, a.startY);
            const pm = transformLocalPoint(fp.x, fp.y, fp.rotation, a.midX, a.midY);
            const p2 = transformLocalPoint(fp.x, fp.y, fp.rotation, a.endX, a.endY);
            boardOutline.push({ type: 'arc', x1: p1.x, y1: p1.y, midX: pm.x, midY: pm.y, x2: p2.x, y2: p2.y });
          }
        }
        for (const r of fp.rectangles) {
          if (isEdgeCutsLayer(r.layer)) {
            const corners = [
              transformLocalPoint(fp.x, fp.y, fp.rotation, r.x1, r.y1),
              transformLocalPoint(fp.x, fp.y, fp.rotation, r.x2, r.y1),
              transformLocalPoint(fp.x, fp.y, fp.rotation, r.x2, r.y2),
              transformLocalPoint(fp.x, fp.y, fp.rotation, r.x1, r.y2),
            ];
            boardOutline.push({
              type: 'poly',
              x1: corners[0].x,
              y1: corners[0].y,
              x2: corners[2].x,
              y2: corners[2].y,
              points: corners,
            });
          }
        }
        for (const c of fp.circles) {
          if (isEdgeCutsLayer(c.layer)) {
            const center = transformLocalPoint(fp.x, fp.y, fp.rotation, c.cx, c.cy);
            boardOutline.push({
              type: 'circle',
              x1: center.x - c.radius,
              y1: center.y,
              x2: center.x + c.radius,
              y2: center.y,
              cx: center.x,
              cy: center.y,
              radius: c.radius,
            });
          }
        }
        for (const poly of fp.polygons) {
          if (isEdgeCutsLayer(poly.layer) && poly.points.length >= 3) {
            const pts = poly.points.map((pt) => transformLocalPoint(fp.x, fp.y, fp.rotation, pt.x, pt.y));
            boardOutline.push({
              type: 'poly',
              x1: pts[0].x,
              y1: pts[0].y,
              x2: pts[0].x,
              y2: pts[0].y,
              points: pts,
            });
          }
        }
      } else if (tag === 'segment') {
        const start = parseFiniteXY(findChild(item, 'start'));
        const end = parseFiniteXY(findChild(item, 'end'));
        if (!start || !end) {
          diagnostics.ignoredObjects.push({
            kind: 'segment',
            reason: 'Missing or non-finite start/end coordinates',
          });
          continue;
        }
        const layerNode = findChild(item, 'layer');
        const widthNode = findChild(item, 'width');
        const netInfo = getOrCreateNet(findChild(item, 'net'));
        const tstampNode = findChild(item, 'tstamp') || findChild(item, 'uuid');

        rawSegments.push({
          x1: start.x,
          y1: start.y,
          x2: end.x,
          y2: end.y,
          width: widthNode ? parseNumber(widthNode[1], 0.25) : 0.25,
          layer: layerNode ? parseString(layerNode[1], 'F.Cu') : 'F.Cu',
          net: netInfo?.netId,
          netName: netInfo?.netName,
          tstamp: tstampNode ? parseString(tstampNode[1]) : undefined,
        });
      } else if (tag === 'arc') {
        const arcGeom = parseArcGeometry(item);
        if (!arcGeom) {
          diagnostics.ignoredObjects.push({
            kind: 'arc',
            reason: 'Missing or non-finite arc coordinates',
          });
          continue;
        }
        const layerNode = findChild(item, 'layer');
        const widthNode = findChild(item, 'width');
        const netInfo = getOrCreateNet(findChild(item, 'net'));
        const tstampNode = findChild(item, 'tstamp') || findChild(item, 'uuid');

        rawArcs.push({
          startX: arcGeom.startX,
          startY: arcGeom.startY,
          midX: arcGeom.midX,
          midY: arcGeom.midY,
          endX: arcGeom.endX,
          endY: arcGeom.endY,
          width: widthNode ? parseNumber(widthNode[1], 0.25) : 0.25,
          layer: layerNode ? parseString(layerNode[1], 'F.Cu') : 'F.Cu',
          net: netInfo?.netId,
          netName: netInfo?.netName,
          tstamp: tstampNode ? parseString(tstampNode[1]) : undefined,
        });
      } else if (tag === 'via') {
        const atNode = findChild(item, 'at');
        const viaPt = parseFiniteXY(atNode);
        if (!viaPt) {
          diagnostics.ignoredObjects.push({
            kind: 'via',
            reason: 'Missing or non-finite via coordinates',
          });
          continue;
        }
        const sizeNode = findChild(item, 'size');
        const drillNode = findChild(item, 'drill');
        const layersNode = findChild(item, 'layers');
        const netInfo = getOrCreateNet(findChild(item, 'net'));

        const viaLayers: string[] = [];
        if (layersNode) {
          for (let l = 1; l < layersNode.length; l++) {
            if (typeof layersNode[l] === 'string') viaLayers.push(layersNode[l] as string);
          }
        }

        rawVias.push({
          x: viaPt.x,
          y: viaPt.y,
          size: sizeNode ? parseNumber(sizeNode[1], 0.8) : 0.8,
          drill: drillNode ? parseNumber(drillNode[1], 0.4) : 0.4,
          layers: viaLayers.length > 0 ? viaLayers : ['F.Cu', 'B.Cu'],
          net: netInfo?.netId,
          netName: netInfo?.netName,
        });
      } else if (tag === 'zone') {
        const netInfo = getOrCreateNet(findChild(item, 'net'));
        const layerNode = findChild(item, 'layer');
        const layersNode = findChild(item, 'layers');
        const zoneLayers: string[] = [];
        if (layersNode) {
          for (let l = 1; l < layersNode.length; l++) {
            if (typeof layersNode[l] === 'string') zoneLayers.push(layersNode[l] as string);
          }
        }
        const zoneLayer = layerNode
          ? parseString(layerNode[1], 'F.Cu')
          : (zoneLayers[0] || 'F.Cu');

        const polyNode = findChild(item, 'polygon');
        const points: Point2D[] = [];
        if (polyNode) {
          const ptsNode = findChild(polyNode, 'pts');
          if (ptsNode) {
            for (const xy of findAllChildren(ptsNode, 'xy')) {
              const p = parseFiniteXY(xy);
              if (p) points.push(p);
            }
          }
        }

        const filledPolygons: FilledZonePolygon[] = [];
        const filledPoints: Point2D[][] = [];
        const filledNodes = findAllChildren(item, 'filled_polygon');
        for (const fn of filledNodes) {
          const fnLayerNode = findChild(fn, 'layer');
          const fnLayer = fnLayerNode ? parseString(fnLayerNode[1], zoneLayer) : zoneLayer;
          const ptsNode = findChild(fn, 'pts');
          if (ptsNode) {
            const fnPts: Point2D[] = [];
            for (const xy of findAllChildren(ptsNode, 'xy')) {
              const p = parseFiniteXY(xy);
              if (p) fnPts.push(p);
            }
            if (fnPts.length >= 3) {
              filledPolygons.push({ layer: fnLayer, points: fnPts });
              filledPoints.push(fnPts);
            }
          }
        }

        if (points.length >= 3 || filledPolygons.length > 0) {
          rawZones.push({
            points,
            layer: zoneLayer,
            layers: zoneLayers.length > 0 ? zoneLayers : undefined,
            net: netInfo?.netId,
            netName: netInfo?.netName,
            filledPoints: filledPoints.length > 0 ? filledPoints : undefined,
            filledPolygons: filledPolygons.length > 0 ? filledPolygons : undefined,
          });
        }
      } else if (tag === 'gr_line') {
        const start = parseFiniteXY(findChild(item, 'start'));
        const end = parseFiniteXY(findChild(item, 'end'));
        const layerNode = findChild(item, 'layer');
        const layer = layerNode ? parseString(layerNode[1]) : '';
        if (start && end) {
          if (isEdgeCutsLayer(layer)) {
            boardOutline.push({ type: 'line', x1: start.x, y1: start.y, x2: end.x, y2: end.y });
          } else if (classifySilkscreenLayer(layer)) {
            rawBoardGraphics.push({
              kind: 'line',
              layer,
              x1: start.x,
              y1: start.y,
              x2: end.x,
              y2: end.y,
              width: parseStrokeWidth(item, 0.15),
            });
          }
        }
      } else if (tag === 'gr_arc') {
        const arcGeom = parseArcGeometry(item);
        const layerNode = findChild(item, 'layer');
        const layer = layerNode ? parseString(layerNode[1]) : '';
        if (arcGeom) {
          if (isEdgeCutsLayer(layer)) {
            boardOutline.push({
              type: 'arc',
              x1: arcGeom.startX,
              y1: arcGeom.startY,
              midX: arcGeom.midX,
              midY: arcGeom.midY,
              x2: arcGeom.endX,
              y2: arcGeom.endY,
            });
          } else if (classifySilkscreenLayer(layer)) {
            rawBoardGraphics.push({
              kind: 'arc',
              layer,
              x1: arcGeom.startX,
              y1: arcGeom.startY,
              midX: arcGeom.midX,
              midY: arcGeom.midY,
              x2: arcGeom.endX,
              y2: arcGeom.endY,
              width: parseStrokeWidth(item, 0.15),
            });
          }
        }
      } else if (tag === 'gr_rect') {
        const start = parseFiniteXY(findChild(item, 'start'));
        const end = parseFiniteXY(findChild(item, 'end'));
        const layerNode = findChild(item, 'layer');
        const layer = layerNode ? parseString(layerNode[1]) : '';
        if (start && end) {
          if (isEdgeCutsLayer(layer)) {
            boardOutline.push({
              type: 'rect',
              x1: start.x,
              y1: start.y,
              x2: end.x,
              y2: end.y,
            });
          } else if (classifySilkscreenLayer(layer)) {
            const fillNode = findChild(item, 'fill');
            const fill = fillNode ? parseString(fillNode[1]).toLowerCase() === 'solid' || parseString(fillNode[1]).toLowerCase() === 'yes' : false;
            rawBoardGraphics.push({
              kind: 'rect',
              layer,
              x1: start.x,
              y1: start.y,
              x2: end.x,
              y2: end.y,
              width: parseStrokeWidth(item, 0.15),
              fill,
            });
          }
        }
      } else if (tag === 'gr_circle') {
        const center = parseFiniteXY(findChild(item, 'center'));
        const end = parseFiniteXY(findChild(item, 'end'));
        const layerNode = findChild(item, 'layer');
        const layer = layerNode ? parseString(layerNode[1]) : '';
        if (center && end) {
          const radius = Math.hypot(end.x - center.x, end.y - center.y);
          if (radius > 0) {
            if (isEdgeCutsLayer(layer)) {
              boardOutline.push({
                type: 'circle',
                x1: center.x - radius,
                y1: center.y,
                x2: center.x + radius,
                y2: center.y,
                cx: center.x,
                cy: center.y,
                radius,
              });
            } else if (classifySilkscreenLayer(layer)) {
              const fillNode = findChild(item, 'fill');
              const fill = fillNode ? parseString(fillNode[1]).toLowerCase() === 'solid' || parseString(fillNode[1]).toLowerCase() === 'yes' : false;
              rawBoardGraphics.push({
                kind: 'circle',
                layer,
                cx: center.x,
                cy: center.y,
                radius,
                width: parseStrokeWidth(item, 0.15),
                fill,
              });
            }
          }
        }
      } else if (tag === 'gr_poly') {
        const layerNode = findChild(item, 'layer');
        const layer = layerNode ? parseString(layerNode[1]) : '';
        const ptsNode = findChild(item, 'pts');
        const pts: Point2D[] = [];
        if (ptsNode) {
          for (const xy of findAllChildren(ptsNode, 'xy')) {
            const p = parseFiniteXY(xy);
            if (p) pts.push(p);
          }
        }
        if (pts.length >= 3) {
          if (isEdgeCutsLayer(layer)) {
            boardOutline.push({
              type: 'poly',
              x1: pts[0].x,
              y1: pts[0].y,
              x2: pts[0].x,
              y2: pts[0].y,
              points: pts,
            });
          } else if (classifySilkscreenLayer(layer)) {
            const fillNode = findChild(item, 'fill');
            const fill = fillNode ? parseString(fillNode[1]).toLowerCase() === 'solid' || parseString(fillNode[1]).toLowerCase() === 'yes' : true;
            rawBoardGraphics.push({
              kind: 'poly',
              layer,
              points: pts,
              width: parseStrokeWidth(item, 0.15),
              fill,
            });
          }
        }
      } else if (tag === 'gr_text') {
        const textVal = parseString(item[1]);
        const layerNode = findChild(item, 'layer');
        const layer = layerNode ? parseString(layerNode[1]) : '';
        const atNode = findChild(item, 'at');
        const pos = parseFiniteXY(atNode);
        if (textVal && pos && classifySilkscreenLayer(layer)) {
          const textAt = parseAt(atNode);
          const effectsNode = findChild(item, 'effects');
          const fontNode = effectsNode ? findChild(effectsNode, 'font') : null;
          const sizeNode = fontNode ? findChild(fontNode, 'size') : null;
          rawBoardGraphics.push({
            kind: 'text',
            layer,
            text: textVal,
            x1: textAt.x,
            y1: textAt.y,
            rotation: textAt.rot,
            size: sizeNode ? parseNumber(sizeNode[1], 1.2) : 1.2,
            visible: !isTextHidden(item, effectsNode),
          });
        }
      }
    } catch (err: unknown) {
      diagnostics.ignoredObjects.push({
        kind: 'malformed',
        reason: `Malformed ${String(tag)} object: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  }

  const { polygons, outer, cutouts } = reconstructEdgeCutsLoops(boardOutline, 0.01);
  let outlineBounds = outer ? computePointsBounds(outer) : null;

  if (!outlineBounds && boardOutline.length > 0) {

    const rawPts: Point2D[] = [];
    for (const s of boardOutline) {
      rawPts.push({ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 });
      if (s.midX !== undefined && s.midY !== undefined) rawPts.push({ x: s.midX, y: s.midY });
      if (s.points) rawPts.push(...s.points);
    }
    outlineBounds = computePointsBounds(rawPts);
  }

  const segments: Segment[] = [];
  const arcs: Arc[] = [];
  const vias: Via[] = [];
  const footprints: Footprint[] = [];
  const zones: ZonePolygon[] = [];
  const boardGraphics: BoardGraphic[] = [];

  const logIgnored = (entry: IgnoredGeometryEntry) => {
    diagnostics.ignoredObjects.push(entry);
    console.warn(
      `[KiCad Parser] Ignored ${entry.kind}${entry.reference ? ` (${entry.reference})` : ''}: ${entry.reason}`,
      entry.coordinates || ''
    );
  };

  if (outlineBounds) {
    for (const seg of rawSegments) {
      if (
        !isPointWithinMargin(seg.x1, seg.y1, outlineBounds, OUT_OF_BOUNDS_MARGIN_MM) ||
        !isPointWithinMargin(seg.x2, seg.y2, outlineBounds, OUT_OF_BOUNDS_MARGIN_MM)
      ) {
        logIgnored({
          kind: 'segment',
          reason: `Track segment > ${OUT_OF_BOUNDS_MARGIN_MM}mm outside board outline bounding box`,
          layer: seg.layer,
          coordinates: { x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2 },
        });
        continue;
      }
      segments.push(seg);
    }

    for (const arc of rawArcs) {
      if (
        !isPointWithinMargin(arc.startX, arc.startY, outlineBounds, OUT_OF_BOUNDS_MARGIN_MM) ||
        !isPointWithinMargin(arc.midX, arc.midY, outlineBounds, OUT_OF_BOUNDS_MARGIN_MM) ||
        !isPointWithinMargin(arc.endX, arc.endY, outlineBounds, OUT_OF_BOUNDS_MARGIN_MM)
      ) {
        logIgnored({
          kind: 'arc',
          reason: `Track arc > ${OUT_OF_BOUNDS_MARGIN_MM}mm outside board outline bounding box`,
          layer: arc.layer,
          coordinates: {
            startX: arc.startX,
            startY: arc.startY,
            midX: arc.midX,
            midY: arc.midY,
            endX: arc.endX,
            endY: arc.endY,
          },
        });
        continue;
      }
      arcs.push(arc);
    }

    for (const via of rawVias) {
      if (!isPointWithinMargin(via.x, via.y, outlineBounds, OUT_OF_BOUNDS_MARGIN_MM)) {
        logIgnored({
          kind: 'via',
          reason: `Via > ${OUT_OF_BOUNDS_MARGIN_MM}mm outside board outline bounding box`,
          coordinates: { x: via.x, y: via.y },
        });
        continue;
      }
      vias.push(via);
    }

    for (const fp of rawFootprints) {
      const validPads: Pad[] = [];
      for (const pad of fp.pads) {
        const gp = transformLocalPoint(fp.x, fp.y, fp.rotation, pad.x, pad.y);
        if (!isPointWithinMargin(gp.x, gp.y, outlineBounds, OUT_OF_BOUNDS_MARGIN_MM)) {
          logIgnored({
            kind: 'pad',
            reference: `${fp.reference}:${pad.name}`,
            reason: `Pad > ${OUT_OF_BOUNDS_MARGIN_MM}mm outside board outline bounding box`,
            coordinates: { x: gp.x, y: gp.y },
          });
          continue;
        }
        validPads.push(pad);
      }

      const fpInside = isPointWithinMargin(fp.x, fp.y, outlineBounds, OUT_OF_BOUNDS_MARGIN_MM);
      if (!fpInside && validPads.length === 0) {
        logIgnored({
          kind: 'footprint',
          reference: fp.reference,
          reason: `Footprint > ${OUT_OF_BOUNDS_MARGIN_MM}mm outside board outline bounding box`,
          coordinates: { x: fp.x, y: fp.y },
        });
        continue;
      }

      footprints.push({
        ...fp,
        pads: validPads,
      });
    }

    for (const z of rawZones) {
      const validFilled: FilledZonePolygon[] = [];
      for (const fpPoly of z.filledPolygons || []) {
        const anyInside = fpPoly.points.some((pt) =>
          isPointWithinMargin(pt.x, pt.y, outlineBounds!, OUT_OF_BOUNDS_MARGIN_MM)
        );
        if (anyInside) {
          validFilled.push(fpPoly);
        } else {
          logIgnored({
            kind: 'zone',
            layer: fpPoly.layer,
            reason: `Filled zone polygon > ${OUT_OF_BOUNDS_MARGIN_MM}mm outside board outline bounding box`,
            coordinates: fpPoly.points[0] ? { x: fpPoly.points[0].x, y: fpPoly.points[0].y } : undefined,
          });
        }
      }
      zones.push({
        ...z,
        filledPolygons: validFilled.length > 0 ? validFilled : undefined,
        filledPoints: validFilled.length > 0 ? validFilled.map((f) => f.points) : undefined,
      });
    }

    for (const g of rawBoardGraphics) {
      const checkPt = g.cx !== undefined && g.cy !== undefined
        ? { x: g.cx, y: g.cy }
        : g.points && g.points[0]
          ? g.points[0]
          : { x: g.x1 ?? 0, y: g.y1 ?? 0 };
      if (isPointWithinMargin(checkPt.x, checkPt.y, outlineBounds, OUT_OF_BOUNDS_MARGIN_MM)) {
        boardGraphics.push(g);
      }
    }
  } else {
    footprints.push(...rawFootprints);
    segments.push(...rawSegments);
    arcs.push(...rawArcs);
    vias.push(...rawVias);
    zones.push(...rawZones);
    boardGraphics.push(...rawBoardGraphics);
  }

  let bounds: BoundingBox2D;
  if (outlineBounds) {
    bounds = outlineBounds;
  } else {
    const pts: Point2D[] = [];
    for (const fp of footprints) {
      pts.push({ x: fp.x, y: fp.y });
      for (const p of fp.pads) {
        pts.push(transformLocalPoint(fp.x, fp.y, fp.rotation, p.x, p.y));
      }
    }
    for (const s of segments) pts.push({ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 });
    for (const a of arcs) pts.push({ x: a.startX, y: a.startY }, { x: a.endX, y: a.endY });
    for (const v of vias) pts.push({ x: v.x, y: v.y });
    bounds = computePointsBounds(pts) || { minX: -50, maxX: 50, minY: -50, maxY: 50 };
  }

  const ratsnest = calculateRatsnest(footprints);

  const netInfoMap = new Map<number, NetInfo>();
  nets.forEach((name, id) => {
    netInfoMap.set(id, {
      id,
      name,
      padCount: 0,
      viaCount: 0,
      trackCount: 0,
      traceLength: 0,
    });
  });

  footprints.forEach((fp) => {
    fp.pads.forEach((p) => {
      if (p.net && netInfoMap.has(p.net)) {
        netInfoMap.get(p.net)!.padCount++;
      }
    });
  });

  vias.forEach((v) => {
    if (v.net && netInfoMap.has(v.net)) {
      netInfoMap.get(v.net)!.viaCount++;
    }
  });

  segments.forEach((s) => {
    if (s.net && netInfoMap.has(s.net)) {
      const info = netInfoMap.get(s.net)!;
      info.trackCount = (info.trackCount || 0) + 1;
      info.traceLength += Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
    }
  });

  arcs.forEach((a) => {
    if (a.net && netInfoMap.has(a.net)) {
      const info = netInfoMap.get(a.net)!;
      info.trackCount = (info.trackCount || 0) + 1;
      const pts = tessellateArc(a.startX, a.startY, a.midX, a.midY, a.endX, a.endY, 8);
      for (let k = 0; k < pts.length - 1; k++) {
        info.traceLength += Math.hypot(pts[k + 1].x - pts[k].x, pts[k + 1].y - pts[k].y);
      }
    }
  });

  let totalPads = 0;
  let smdPads = 0;
  let thPads = 0;

  footprints.forEach((fp) => {
    totalPads += fp.pads.length;
    fp.pads.forEach((p) => {
      if (p.type === 'thru_hole' || p.type === 'np_thru_hole') thPads++;
      else smdPads++;
    });
  });

  const stats = {
    footprintCount: footprints.length,
    padCount: totalPads,
    smdPadCount: smdPads,
    thPadCount: thPads,
    viaCount: vias.length,
    segmentCount: segments.length + arcs.length,
    netCount: nets.size,
    zoneCount: zones.length,
    boardAreaMm2: (bounds.maxX - bounds.minX) * (bounds.maxY - bounds.minY),
  };

  return {
    version,
    generator,
    boardThickness,
    layers: layers.length > 0 ? layers : ['F.Cu', 'B.Cu', 'F.SilkS', 'B.SilkS', 'Edge.Cuts'],
    copperLayers: copperLayers.length > 0 ? copperLayers : ['F.Cu', 'B.Cu'],
    nets,
    netInfoMap,
    netInfo: netInfoMap,
    footprints,
    segments,
    arcs,
    vias,
    zones,
    boardOutline,
    boardGraphics,
    polygons,
    cutouts,
    ratsnest,
    bounds,
    outlineBounds,
    stats,
    diagnostics,
  };
}

if (typeof self !== 'undefined' && typeof (self as unknown as { postMessage?: unknown }).postMessage === 'function') {
  self.onmessage = (e: MessageEvent) => {
    const { id, content } = e.data || {};
    if (!content) return;
    try {
      const start = performance.now();
      const pcbData = parseKiCadPCBText(content);
      const parseTimeMs = performance.now() - start;

      const netsArray = Array.from(pcbData.nets.entries());
      const netInfoArray = pcbData.netInfoMap ? Array.from(pcbData.netInfoMap.entries()) : [];

      self.postMessage({
        id,
        success: true,
        data: {
          ...pcbData,
          netsArray,
          netInfoArray,
          nets: netsArray,
          netInfo: netInfoArray,
        },
        parseTimeMs,
      });
    } catch (err: unknown) {
      self.postMessage({
        id,
        success: false,
        error: err instanceof Error ? err.message : 'Unknown parsing error',
      });
    }
  };
}
