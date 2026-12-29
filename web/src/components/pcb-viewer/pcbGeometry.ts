import type {
  BoardOutlineSegment,
  BoundingBox2D,
  Footprint,
  Point2D,
} from './types';

export type CopperLayerSide = 'front' | 'back' | 'inner' | 'other';

export function classifyCopperLayer(layer: string): CopperLayerSide {
  if (!layer) return 'other';
  const norm = layer.trim();
  if (norm === 'F.Cu' || norm === 'F_Cu' || norm === 'Top' || norm === 'Front') {
    return 'front';
  }
  if (norm === 'B.Cu' || norm === 'B_Cu' || norm === 'Bottom' || norm === 'Back') {
    return 'back';
  }
  if (/^In\d+\.Cu$/i.test(norm) || /^Inner/i.test(norm) || /^In\d+_Cu$/i.test(norm)) {
    return 'inner';
  }
  if (norm.endsWith('.Cu') || norm.endsWith('_Cu')) {

    return 'inner';
  }
  return 'other';
}

export function isEdgeCutsLayer(layer: string): boolean {
  if (!layer) return false;
  const norm = layer.trim();
  return norm === 'Edge.Cuts' || norm === 'Edge_Cuts' || norm === 'EdgeCuts';
}

export function classifySilkscreenLayer(layer: string): 'front' | 'back' | null {
  if (!layer) return null;
  const norm = layer.trim().toLowerCase();
  if (norm === 'f.silks' || norm === 'f.silkscreen' || norm === 'f_silks') return 'front';
  if (norm === 'b.silks' || norm === 'b.silkscreen' || norm === 'b_silks') return 'back';
  return null;
}

export function transformLocalPoint(
  fpX: number,
  fpY: number,
  fpRotDeg: number,
  lx: number,
  ly: number
): Point2D {
  const a = ((fpRotDeg || 0) * Math.PI) / 180;
  const cosA = Math.cos(a);
  const sinA = Math.sin(a);
  return {
    x: fpX + lx * cosA + ly * sinA,
    y: fpY - lx * sinA + ly * cosA,
  };
}

export function convertLegacyArcToThreePoint(
  cx: number,
  cy: number,
  sx: number,
  sy: number,
  angleDeg: number
): {
  startX: number;
  startY: number;
  midX: number;
  midY: number;
  endX: number;
  endY: number;
} {
  const radius = Math.hypot(sx - cx, sy - cy);
  const aStart = Math.atan2(sy - cy, sx - cx);
  const aSweep = (angleDeg * Math.PI) / 180;
  const aMid = aStart + aSweep / 2;
  const aEnd = aStart + aSweep;

  return {
    startX: sx,
    startY: sy,
    midX: cx + radius * Math.cos(aMid),
    midY: cy + radius * Math.sin(aMid),
    endX: cx + radius * Math.cos(aEnd),
    endY: cy + radius * Math.sin(aEnd),
  };
}

export function tessellateArc(
  x1: number,
  y1: number,
  mx: number,
  my: number,
  x2: number,
  y2: number,
  minSegments = 16
): Point2D[] {
  const segCount = Math.max(8, minSegments);

  if (
    !Number.isFinite(x1) || !Number.isFinite(y1) ||
    !Number.isFinite(mx) || !Number.isFinite(my) ||
    !Number.isFinite(x2) || !Number.isFinite(y2)
  ) {
    return [];
  }

  const endDist = Math.hypot(x2 - x1, y2 - y1);
  const midDist = Math.hypot(mx - x1, my - y1);
  if (endDist < 1e-6 && midDist > 1e-6) {
    const ux = (x1 + mx) / 2;
    const uy = (y1 + my) / 2;
    const radius = midDist / 2;
    const a1 = Math.atan2(y1 - uy, x1 - ux);
    const circleSegs = Math.max(24, segCount);
    const pts: Point2D[] = [];
    for (let i = 0; i <= circleSegs; i++) {
      const a = a1 + (i / circleSegs) * Math.PI * 2;
      pts.push({
        x: ux + radius * Math.cos(a),
        y: uy + radius * Math.sin(a),
      });
    }
    return pts;
  }

  const d = 2 * (x1 * (my - y2) + mx * (y2 - y1) + x2 * (y1 - my));
  if (Math.abs(d) < 1e-8) {

    const pts: Point2D[] = [];
    for (let i = 0; i <= segCount; i++) {
      const t = i / segCount;
      pts.push({
        x: x1 + t * (x2 - x1),
        y: y1 + t * (y2 - y1),
      });
    }
    return pts;
  }

  const p1Sq = x1 * x1 + y1 * y1;
  const pmSq = mx * mx + my * my;
  const p2Sq = x2 * x2 + y2 * y2;

  const ux = (p1Sq * (my - y2) + pmSq * (y2 - y1) + p2Sq * (y1 - my)) / d;
  const uy = (p1Sq * (x2 - mx) + pmSq * (x1 - x2) + p2Sq * (mx - x1)) / d;
  const radius = Math.hypot(x1 - ux, y1 - uy);

  if (!Number.isFinite(radius) || radius <= 0 || radius > 1e6) {
    const pts: Point2D[] = [];
    for (let i = 0; i <= segCount; i++) {
      const t = i / segCount;
      pts.push({ x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) });
    }
    return pts;
  }

  const a1 = Math.atan2(y1 - uy, x1 - ux);
  let am = Math.atan2(my - uy, mx - ux);
  let a2 = Math.atan2(y2 - uy, x2 - ux);

  const TWO_PI = Math.PI * 2;
  while (am < a1) am += TWO_PI;
  while (a2 < a1) a2 += TWO_PI;

  let totalAngle = a2 - a1;
  let clockwise = false;
  if (am > a2) {
    totalAngle = TWO_PI - totalAngle;
    clockwise = true;
  }

  const pts: Point2D[] = [];
  for (let i = 0; i <= segCount; i++) {
    const t = i / segCount;
    const a = clockwise ? a1 - t * totalAngle : a1 + t * totalAngle;
    pts.push({
      x: ux + radius * Math.cos(a),
      y: uy + radius * Math.sin(a),
    });
  }
  return pts;
}

export function tessellateCircle(cx: number, cy: number, radius: number, segments = 48): Point2D[] {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(radius) || radius <= 0) {
    return [];
  }
  const n = Math.max(16, segments);
  const pts: Point2D[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push({
      x: cx + radius * Math.cos(a),
      y: cy + radius * Math.sin(a),
    });
  }
  return pts;
}

export function polygonSignedArea(pts: Point2D[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    area += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return area * 0.5;
}

export function computePointsBounds(points: Point2D[]): BoundingBox2D | null {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const p of points) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  if (!Number.isFinite(minX) || !Number.isFinite(maxX) || !Number.isFinite(minY) || !Number.isFinite(maxY)) {
    return null;
  }
  return { minX, maxX, minY, maxY };
}

export function pointInPolygon(pt: Point2D, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;

    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-18) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function dedupeConsecutivePoints(pts: Point2D[], eps = 1e-6): Point2D[] {
  if (pts.length === 0) return [];
  const out: Point2D[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = out[out.length - 1];
    if (Math.hypot(pts[i].x - prev.x, pts[i].y - prev.y) > eps) {
      out.push(pts[i]);
    }
  }
  if (out.length > 1) {
    const first = out[0];
    const last = out[out.length - 1];
    if (Math.hypot(last.x - first.x, last.y - first.y) <= eps) {
      out.pop();
    }
  }
  return out;
}

export function reconstructEdgeCutsLoops(
  outlineSegments: BoardOutlineSegment[],
  toleranceMm = 0.01
): {
  polygons: Point2D[][];
  outer: Point2D[] | null;
  cutouts: Point2D[][];
} {
  if (!outlineSegments || outlineSegments.length === 0) {
    return { polygons: [], outer: null, cutouts: [] };
  }

  const closedLoops: Point2D[][] = [];
  const openChains: { pts: Point2D[]; used: boolean }[] = [];

  for (const seg of outlineSegments) {
    if (seg.type === 'rect') {
      const rectPts = dedupeConsecutivePoints([
        { x: seg.x1, y: seg.y1 },
        { x: seg.x2, y: seg.y1 },
        { x: seg.x2, y: seg.y2 },
        { x: seg.x1, y: seg.y2 },
      ]);
      if (rectPts.length >= 3) closedLoops.push(rectPts);
    } else if (seg.type === 'circle') {
      const radius = seg.radius ?? Math.hypot(seg.x2 - (seg.cx ?? seg.x1), seg.y2 - (seg.cy ?? seg.y1));
      const cx = seg.cx ?? seg.x1;
      const cy = seg.cy ?? seg.y1;
      const circlePts = tessellateCircle(cx, cy, radius, 48);
      if (circlePts.length >= 3) closedLoops.push(circlePts);
    } else if (seg.type === 'poly' && seg.points && seg.points.length >= 3) {
      const polyPts = dedupeConsecutivePoints(seg.points);
      if (polyPts.length >= 3) closedLoops.push(polyPts);
    } else if (seg.type === 'arc') {
      const mx = seg.midX ?? (seg.x1 + seg.x2) / 2;
      const my = seg.midY ?? (seg.y1 + seg.y2) / 2;
      const arcPts = tessellateArc(seg.x1, seg.y1, mx, my, seg.x2, seg.y2, 16);
      if (arcPts.length >= 2) {
        const first = arcPts[0];
        const last = arcPts[arcPts.length - 1];
        if (arcPts.length >= 4 && Math.hypot(last.x - first.x, last.y - first.y) <= toleranceMm) {
          const clean = dedupeConsecutivePoints(arcPts);
          if (clean.length >= 3) closedLoops.push(clean);
        } else {
          openChains.push({ pts: arcPts, used: false });
        }
      }
    } else if (seg.type === 'line') {
      if (
        Number.isFinite(seg.x1) && Number.isFinite(seg.y1) &&
        Number.isFinite(seg.x2) && Number.isFinite(seg.y2) &&
        Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1) > 1e-6
      ) {
        openChains.push({
          pts: [{ x: seg.x1, y: seg.y1 }, { x: seg.x2, y: seg.y2 }],
          used: false,
        });
      }
    }
  }

  for (let i = 0; i < openChains.length; i++) {
    if (openChains[i].used) continue;
    openChains[i].used = true;
    const loop: Point2D[] = [...openChains[i].pts];

    let extended = true;
    while (extended) {
      extended = false;
      const head = loop[0];
      const tail = loop[loop.length - 1];

      if (loop.length >= 3 && Math.hypot(tail.x - head.x, tail.y - head.y) <= toleranceMm) {
        break;
      }

      let bestIdx = -1;
      let bestDist = toleranceMm;
      let reverse = false;
      let attachToHead = false;

      for (let j = 0; j < openChains.length; j++) {
        if (openChains[j].used) continue;
        const cand = openChains[j].pts;
        const cStart = cand[0];
        const cEnd = cand[cand.length - 1];

        const dTailStart = Math.hypot(cStart.x - tail.x, cStart.y - tail.y);
        if (dTailStart <= bestDist) {
          bestDist = dTailStart;
          bestIdx = j;
          reverse = false;
          attachToHead = false;
        }

        const dTailEnd = Math.hypot(cEnd.x - tail.x, cEnd.y - tail.y);
        if (dTailEnd <= bestDist) {
          bestDist = dTailEnd;
          bestIdx = j;
          reverse = true;
          attachToHead = false;
        }

        const dHeadEnd = Math.hypot(cEnd.x - head.x, cEnd.y - head.y);
        if (dHeadEnd <= bestDist) {
          bestDist = dHeadEnd;
          bestIdx = j;
          reverse = false;
          attachToHead = true;
        }

        const dHeadStart = Math.hypot(cStart.x - head.x, cStart.y - head.y);
        if (dHeadStart <= bestDist) {
          bestDist = dHeadStart;
          bestIdx = j;
          reverse = true;
          attachToHead = true;
        }
      }

      if (bestIdx !== -1) {
        openChains[bestIdx].used = true;
        const candPts = openChains[bestIdx].pts;
        if (!attachToHead) {
          const toAdd = reverse ? [...candPts].reverse().slice(1) : candPts.slice(1);
          loop.push(...toAdd);
        } else {
          const toPrepend = reverse ? [...candPts].reverse().slice(0, -1) : candPts.slice(0, -1);
          loop.unshift(...toPrepend);
        }
        extended = true;
      }
    }

    const cleaned = dedupeConsecutivePoints(loop);
    if (cleaned.length >= 3) {
      closedLoops.push(cleaned);
    }
  }

  if (closedLoops.length === 0) {
    return { polygons: [], outer: null, cutouts: [] };
  }

  const sorted = [...closedLoops].sort(
    (a, b) => Math.abs(polygonSignedArea(b)) - Math.abs(polygonSignedArea(a))
  );

  const outer = sorted[0];
  const cutouts = sorted.slice(1);

  return {
    polygons: sorted,
    outer,
    cutouts,
  };
}

export function computeFootprintLocalBounds(fp: Footprint): {
  courtyardBounds: BoundingBox2D | null;
  fabBounds: BoundingBox2D | null;
  padBounds: BoundingBox2D | null;
  expectedBounds: BoundingBox2D;
} {
  const collectLayerPoints = (layerPredicate: (l: string) => boolean): Point2D[] => {
    const pts: Point2D[] = [];
    for (const l of fp.lines) {
      if (layerPredicate(l.layer)) {
        pts.push({ x: l.x1, y: l.y1 }, { x: l.x2, y: l.y2 });
      }
    }
    for (const r of fp.rectangles) {
      if (layerPredicate(r.layer)) {
        pts.push({ x: r.x1, y: r.y1 }, { x: r.x2, y: r.y2 });
      }
    }
    for (const c of fp.circles) {
      if (layerPredicate(c.layer)) {
        pts.push(
          { x: c.cx - c.radius, y: c.cy - c.radius },
          { x: c.cx + c.radius, y: c.cy + c.radius }
        );
      }
    }
    for (const a of fp.arcs) {
      if (layerPredicate(a.layer)) {
        const arcPts = tessellateArc(a.startX, a.startY, a.midX, a.midY, a.endX, a.endY, 8);
        pts.push(...arcPts);
      }
    }
    for (const p of fp.polygons) {
      if (layerPredicate(p.layer)) {
        pts.push(...p.points);
      }
    }
    return pts;
  };

  const courtyardBounds = computePointsBounds(
    collectLayerPoints((l) => l.includes('CrtYd'))
  );
  const fabBounds = computePointsBounds(
    collectLayerPoints((l) => l.includes('Fab'))
  );

  const padPts: Point2D[] = [];
  for (const p of fp.pads) {
    const hw = (p.width || 0.5) / 2;
    const hh = (p.height || 0.5) / 2;
    padPts.push(
      { x: p.x - hw, y: p.y - hh },
      { x: p.x + hw, y: p.y + hh }
    );
  }
  const padBounds = computePointsBounds(padPts);

  const expectedBounds = courtyardBounds ?? fabBounds ?? padBounds ?? {
    minX: -1.5,
    maxX: 1.5,
    minY: -1.5,
    maxY: 1.5,
  };

  return { courtyardBounds, fabBounds, padBounds, expectedBounds };
}
