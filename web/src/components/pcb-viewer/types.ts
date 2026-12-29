export type SolderMaskColor = 'green' | 'blue' | 'red' | 'black' | 'white' | 'purple' | 'yellow';
export type SurfaceFinish = 'enig' | 'hasl' | 'bare' | 'osp' | 'silver';
export type ViewMode = '2d' | '3d';
export type ActiveTool = 'select' | 'measure' | 'pan';
export type CameraPreset = 'top' | 'bottom' | 'iso' | 'front' | 'right';
export type ThemeMode = 'light' | 'dark';

export interface Point2D {
  x: number;
  y: number;
}

export interface BoundingBox2D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface Pad {
  name: string;
  type: 'thru_hole' | 'smd' | 'np_thru_hole' | 'connect';
  shape: 'rect' | 'roundrect' | 'circle' | 'oval' | 'trapezoid' | 'custom' | string;
  x: number;
  y: number;
  rotation: number;
  width: number;
  height: number;
  drill: number;
  drillOvalWidth?: number;
  layers: string[];
  roundrectRatio?: number;
  net?: number;
  netName?: string;
  pinFunction?: string;
}

export interface FootprintGraphicLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  layer: string;
}

export interface FootprintGraphicArc {
  cx?: number;
  cy?: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  midX: number;
  midY: number;
  angle?: number;
  width: number;
  layer: string;
}

export interface FootprintGraphicCircle {
  cx: number;
  cy: number;
  radius: number;
  width: number;
  layer: string;
  fill?: boolean;
}

export interface FootprintGraphicRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  layer: string;
  fill?: boolean;
}

export interface FootprintGraphicPoly {
  points: Point2D[];
  width: number;
  layer: string;
  fill?: boolean;
}

export interface FootprintGraphicText {
  text: string;
  x: number;
  y: number;
  rotation: number;
  size: number;
  thickness: number;
  layer: string;
  visible: boolean;
  type: 'reference' | 'value' | 'user';
}

export interface Footprint3DModel {
  path: string;
  at: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  rotate: { x: number; y: number; z: number };
  offsetSource?: 'offset' | 'at';
}

export interface Footprint {
  id: string;
  x: number;
  y: number;
  rotation: number;
  reference: string;
  value: string;
  footprintName: string;
  layer: string;
  pads: Pad[];
  lines: FootprintGraphicLine[];
  arcs: FootprintGraphicArc[];
  circles: FootprintGraphicCircle[];
  rectangles: FootprintGraphicRect[];
  polygons: FootprintGraphicPoly[];
  texts: FootprintGraphicText[];
  models?: Footprint3DModel[];
  description?: string;
  tags?: string[];
  bounds?: BoundingBox2D;
  courtyardBounds?: BoundingBox2D;
  fabBounds?: BoundingBox2D;
}

export interface Segment {
  id?: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  layer: string;
  net?: number;
  netName?: string;
  tstamp?: string;
}

export interface Arc {
  id?: string;
  startX: number;
  startY: number;
  midX: number;
  midY: number;
  endX: number;
  endY: number;
  width: number;
  layer: string;
  net?: number;
  netName?: string;
  tstamp?: string;
}

export interface Via {
  id?: string;
  x: number;
  y: number;
  size: number;
  drill: number;
  layers: string[];
  net?: number;
  netName?: string;
  type?: 'thru_hole' | 'blind' | 'micro';
  tstamp?: string;
}

export interface FilledZonePolygon {
  layer: string;
  points: Point2D[];
}

export interface ZonePolygon {
  id?: string;
  points: Point2D[];
  layer: string;
  layers?: string[];
  net?: number;
  netName?: string;
  filledPoints?: Point2D[][];
  filledPolygons?: FilledZonePolygon[];
  hatchStyle?: string;
  minThickness?: number;
}

export interface BoardGraphic {
  kind: 'line' | 'arc' | 'circle' | 'rect' | 'poly' | 'text';
  layer: string;
  width?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  midX?: number;
  midY?: number;
  cx?: number;
  cy?: number;
  radius?: number;
  points?: Point2D[];
  fill?: boolean;
  text?: string;
  rotation?: number;
  size?: number;
  visible?: boolean;
}

export interface BoardOutlineSegment {
  type: 'line' | 'arc' | 'circle' | 'rect' | 'poly';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  midX?: number;
  midY?: number;
  cx?: number;
  cy?: number;
  radius?: number;
  points?: Point2D[];
}

export interface RatsnestLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  net: number;
  netName?: string;
}

export interface NetInfo {
  id: number;
  name: string;
  padCount: number;
  viaCount: number;
  trackCount?: number;
  traceLength: number;
  color?: string;
}

export interface IgnoredGeometryEntry {
  kind: 'segment' | 'arc' | 'via' | 'pad' | 'footprint' | 'zone' | 'outline' | 'malformed';
  reason: string;
  coordinates?: Record<string, number>;
  reference?: string;
  layer?: string;
}

export interface ParserDiagnostics {
  ignoredObjects: IgnoredGeometryEntry[];
  warnings: string[];
}

export interface PCBStats {
  footprintCount: number;
  padCount: number;
  smdPadCount: number;
  thPadCount: number;
  viaCount: number;
  segmentCount: number;
  netCount: number;
  zoneCount: number;
  boardAreaMm2: number;
}

export interface PCBData {
  version?: number;
  generator?: string;
  general?: {
    thickness?: number;
    drawings?: number;
    tracks?: number;
    zones?: number;
    modules?: number;
    nets?: number;
  };
  footprints: Footprint[];
  segments: Segment[];
  arcs: Arc[];
  vias: Via[];
  zones: ZonePolygon[];
  boardThickness: number;
  boardOutline: BoardOutlineSegment[];
  boardGraphics?: BoardGraphic[];
  polygons: Point2D[][];
  cutouts: Point2D[][];
  bounds: BoundingBox2D;
  outlineBounds: BoundingBox2D | null;
  layers: string[];
  copperLayers: string[];
  ratsnest: RatsnestLine[];
  nets: Map<number, string>;
  netInfoMap?: Map<number, NetInfo>;
  netInfo?: Map<number, NetInfo>;
  stats?: PCBStats;
  diagnostics?: ParserDiagnostics;
}

export interface VisibilityState {
  board: boolean;
  components: boolean;
  pads: boolean;
  traces: boolean;
  vias: boolean;
  labels: boolean;
  silkscreen: boolean;
  copperZones: boolean;
  topCopper: boolean;
  bottomCopper: boolean;
  innerCopper: boolean;
  ratsnest: boolean;
  solderMask: boolean;
}

export interface MeasurementPoint {
  x: number;
  y: number;
  z?: number;
  screenX?: number;
  screenY?: number;
  worldX?: number;
  worldY?: number;
  snapLabel?: string;
  snapType?: 'pad' | 'via' | 'component' | 'board' | 'free';
}

export interface MeasurementResult {
  p1?: MeasurementPoint;
  p2?: MeasurementPoint;
  start?: MeasurementPoint;
  end?: MeasurementPoint;
  distanceMm: number;
  distanceMils: number;
  distanceIn?: number;
  dxMm: number;
  dyMm: number;
  dzMm?: number;
  dxMils: number;
  dyMils: number;
  dzMils?: number;
  angleDeg?: number;
}

export interface InspectionState {
  hoveredNet: number | null;
  hoveredNetName: string | null;
  selectedNet: number | null;
  selectedNetName: string | null;
  selectedComponent: Footprint | null;
  hoveredComponent: Footprint | null;
  activeTool: ActiveTool;
  measurePoints: MeasurementPoint[];
  solderMaskColor: SolderMaskColor;
  surfaceFinish: SurfaceFinish;
  show3DComponents: boolean;
  cameraPreset: CameraPreset;
}

export interface SpatialBBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  type: 'footprint' | 'pad' | 'segment' | 'arc' | 'via' | 'zone';
  data: Footprint | Pad | Segment | Arc | Via | ZonePolygon;
  net?: number;
}

export interface FallbackLogEntry {
  reference: string;
  footprintName: string;
  modelPath: string;
  reason: string;
  fallbackDimensions: { width: number; depth: number; height: number };
}

export interface UnresolvedModelEntry {
  reference: string;
  footprintName: string;
  originalPath: string;
  searchedPaths: string[];
  reason: string;
}

export interface SceneDiagnostics {
  fallbacks: FallbackLogEntry[];
  unresolvedModels: UnresolvedModelEntry[];
  rejectedModels: {
    reference: string;
    footprintName: string;
    modelPath: string;
    reason: string;
  }[];
}
