import * as THREE from 'three';
import {
  computeBoundsTree,
  disposeBoundsTree,
  acceleratedRaycast,
} from 'three-mesh-bvh';
import type { PCBData, SpatialBBox, Footprint, Pad, Segment, Arc, Via } from './types';
import { transformLocalPoint } from './pcbGeometry';

interface MaybeBVHGeometry {
  computeBoundsTree?: (options?: { maxLeafTris?: number; strategy?: number }) => unknown;
  disposeBoundsTree?: () => void;
}

interface BVHMeshProto {
  raycast: typeof acceleratedRaycast;
}

const geomProto = THREE.BufferGeometry.prototype as unknown as MaybeBVHGeometry;
if (!geomProto.computeBoundsTree) {
  geomProto.computeBoundsTree = computeBoundsTree as unknown as MaybeBVHGeometry['computeBoundsTree'];
  geomProto.disposeBoundsTree = disposeBoundsTree as unknown as MaybeBVHGeometry['disposeBoundsTree'];
  (THREE.Mesh.prototype as unknown as BVHMeshProto).raycast = acceleratedRaycast;
}

export type IndexedPad = Pad & { globalX: number; globalY: number; footprintRef: string };

export class SpatialIndex2D {
  private items: SpatialBBox[] = [];
  private padItems: SpatialBBox[] = [];
  private traceItems: SpatialBBox[] = [];
  private footprintItems: SpatialBBox[] = [];
  private netMap = new Map<number, SpatialBBox[]>();
  private footprintMap = new Map<string, Footprint>();

  constructor(pcbData?: PCBData) {
    if (pcbData) {
      this.buildFromPCB(pcbData);
    }
  }

  public clear(): void {
    this.items = [];
    this.padItems = [];
    this.traceItems = [];
    this.footprintItems = [];
    this.netMap.clear();
    this.footprintMap.clear();
  }

  public buildFromPCB(pcbData: PCBData): void {
    this.clear();
    const items: SpatialBBox[] = [];

    for (const fp of pcbData.footprints) {
      this.footprintMap.set(fp.reference || fp.id, fp);

      let fpMinX = Infinity;
      let fpMaxX = -Infinity;
      let fpMinY = Infinity;
      let fpMaxY = -Infinity;

      for (const pad of fp.pads) {
        const gp = transformLocalPoint(fp.x, fp.y, fp.rotation, pad.x, pad.y);
        const hw = (pad.width || 1) / 2;
        const hh = (pad.height || 1) / 2;
        const padRadius = Math.max(hw, hh);

        const padBox: SpatialBBox = {
          minX: gp.x - padRadius,
          maxX: gp.x + padRadius,
          minY: gp.y - padRadius,
          maxY: gp.y + padRadius,
          type: 'pad',
          data: { ...pad, globalX: gp.x, globalY: gp.y, footprintRef: fp.reference } as IndexedPad,
          net: pad.net,
        };
        items.push(padBox);
        this.padItems.push(padBox);

        fpMinX = Math.min(fpMinX, padBox.minX);
        fpMaxX = Math.max(fpMaxX, padBox.maxX);
        fpMinY = Math.min(fpMinY, padBox.minY);
        fpMaxY = Math.max(fpMaxY, padBox.maxY);

        if (pad.net !== undefined && pad.net !== 0) {
          if (!this.netMap.has(pad.net)) this.netMap.set(pad.net, []);
          this.netMap.get(pad.net)!.push(padBox);
        }
      }

      if (fp.pads.length === 0) {
        fpMinX = fp.x - 2;
        fpMaxX = fp.x + 2;
        fpMinY = fp.y - 2;
        fpMaxY = fp.y + 2;
      }

      const fpBox: SpatialBBox = {
        minX: fpMinX - 0.5,
        maxX: fpMaxX + 0.5,
        minY: fpMinY - 0.5,
        maxY: fpMaxY + 0.5,
        type: 'footprint',
        data: fp,
      };
      items.push(fpBox);
      this.footprintItems.push(fpBox);
    }

    for (const seg of pcbData.segments) {
      const hw = (seg.width || 0.25) / 2;
      const segBox: SpatialBBox = {
        minX: Math.min(seg.x1, seg.x2) - hw,
        maxX: Math.max(seg.x1, seg.x2) + hw,
        minY: Math.min(seg.y1, seg.y2) - hw,
        maxY: Math.max(seg.y1, seg.y2) + hw,
        type: 'segment',
        data: seg,
        net: seg.net,
      };
      items.push(segBox);
      this.traceItems.push(segBox);

      if (seg.net !== undefined && seg.net !== 0) {
        if (!this.netMap.has(seg.net)) this.netMap.set(seg.net, []);
        this.netMap.get(seg.net)!.push(segBox);
      }
    }

    for (const arc of pcbData.arcs) {
      const hw = (arc.width || 0.25) / 2;
      const arcBox: SpatialBBox = {
        minX: Math.min(arc.startX, arc.midX, arc.endX) - hw,
        maxX: Math.max(arc.startX, arc.midX, arc.endX) + hw,
        minY: Math.min(arc.startY, arc.midY, arc.endY) - hw,
        maxY: Math.max(arc.startY, arc.midY, arc.endY) + hw,
        type: 'arc',
        data: arc,
        net: arc.net,
      };
      items.push(arcBox);
      this.traceItems.push(arcBox);

      if (arc.net !== undefined && arc.net !== 0) {
        if (!this.netMap.has(arc.net)) this.netMap.set(arc.net, []);
        this.netMap.get(arc.net)!.push(arcBox);
      }
    }

    for (const via of pcbData.vias) {
      const hr = (via.size || 0.8) / 2;
      const viaBox: SpatialBBox = {
        minX: via.x - hr,
        maxX: via.x + hr,
        minY: via.y - hr,
        maxY: via.y + hr,
        type: 'via',
        data: via,
        net: via.net,
      };
      items.push(viaBox);

      if (via.net !== undefined && via.net !== 0) {
        if (!this.netMap.has(via.net)) this.netMap.set(via.net, []);
        this.netMap.get(via.net)!.push(viaBox);
      }
    }

    this.items = items;
  }

  public queryRange(minX: number, minY: number, maxX: number, maxY: number): SpatialBBox[] {
    const results: SpatialBBox[] = [];
    const len = this.items.length;
    for (let i = 0; i < len; i++) {
      const item = this.items[i];
      if (item.maxX >= minX && item.minX <= maxX && item.maxY >= minY && item.minY <= maxY) {
        results.push(item);
      }
    }
    return results;
  }

  public queryPads(x: number, y: number, tolerance = 0.5): IndexedPad | null {
    let closest: IndexedPad | null = null;
    let closestDistSq = tolerance * tolerance;
    for (const item of this.padItems) {
      if (
        item.maxX < x - tolerance ||
        item.minX > x + tolerance ||
        item.maxY < y - tolerance ||
        item.minY > y + tolerance
      ) {
        continue;
      }
      const p = item.data as IndexedPad;
      const distSq = (x - p.globalX) ** 2 + (y - p.globalY) ** 2;
      if (distSq < closestDistSq) {
        closestDistSq = distSq;
        closest = p;
      }
    }
    return closest;
  }

  public queryTraces(x: number, y: number, tolerance = 0.5): (Segment | Arc) | null {
    let closest: Segment | Arc | null = null;
    let closestDistSq = tolerance * tolerance;
    for (const item of this.traceItems) {
      if (
        item.maxX < x - tolerance ||
        item.minX > x + tolerance ||
        item.maxY < y - tolerance ||
        item.minY > y + tolerance
      ) {
        continue;
      }
      let distSq = Infinity;
      if (item.type === 'segment') {
        const seg = item.data as Segment;
        distSq = distToSegmentSq(x, y, seg.x1, seg.y1, seg.x2, seg.y2);
      } else {
        const arc = item.data as Arc;
        distSq = Math.min(
          (x - arc.startX) ** 2 + (y - arc.startY) ** 2,
          (x - arc.midX) ** 2 + (y - arc.midY) ** 2,
          (x - arc.endX) ** 2 + (y - arc.endY) ** 2
        );
      }
      if (distSq < closestDistSq) {
        closestDistSq = distSq;
        closest = item.data as Segment | Arc;
      }
    }
    return closest;
  }

  public queryFootprints(x: number, y: number, tolerance = 0.5): Footprint | null {
    let closest: Footprint | null = null;
    let closestDistSq = Infinity;
    for (const item of this.footprintItems) {
      if (
        item.maxX < x - tolerance ||
        item.minX > x + tolerance ||
        item.maxY < y - tolerance ||
        item.minY > y + tolerance
      ) {
        continue;
      }
      const fp = item.data as Footprint;
      const distSq = (x - fp.x) ** 2 + (y - fp.y) ** 2;
      if (distSq < closestDistSq) {
        closestDistSq = distSq;
        closest = fp;
      }
    }
    return closest;
  }

  public pickAt(x: number, y: number, tolerance = 0.5): SpatialBBox | null {
    let closestItem: SpatialBBox | null = null;
    let closestDistSq = tolerance * tolerance;

    const minX = x - tolerance;
    const maxX = x + tolerance;
    const minY = y - tolerance;
    const maxY = y + tolerance;

    for (const item of this.items) {
      if (item.maxX < minX || item.minX > maxX || item.maxY < minY || item.minY > maxY) {
        continue;
      }

      let distSq = Infinity;
      if (item.type === 'pad') {
        const padData = item.data as IndexedPad;
        const dx = x - padData.globalX;
        const dy = y - padData.globalY;
        distSq = dx * dx + dy * dy;
      } else if (item.type === 'via') {
        const viaData = item.data as Via;
        const dx = x - viaData.x;
        const dy = y - viaData.y;
        distSq = dx * dx + dy * dy;
      } else if (item.type === 'segment') {
        const seg = item.data as Segment;
        distSq = distToSegmentSq(x, y, seg.x1, seg.y1, seg.x2, seg.y2);
      } else if (item.type === 'arc') {
        const arc = item.data as Arc;
        const d1 = (x - arc.startX) ** 2 + (y - arc.startY) ** 2;
        const d2 = (x - arc.midX) ** 2 + (y - arc.midY) ** 2;
        const d3 = (x - arc.endX) ** 2 + (y - arc.endY) ** 2;
        distSq = Math.min(d1, d2, d3);
      } else if (item.type === 'footprint') {
        const fp = item.data as Footprint;
        const dx = x - fp.x;
        const dy = y - fp.y;
        distSq = dx * dx + dy * dy + 1.0;
      }

      if (distSq < closestDistSq) {
        closestDistSq = distSq;
        closestItem = item;
      }
    }

    return closestItem;
  }

  public getNetItems(netId: number): SpatialBBox[] {
    return this.netMap.get(netId) || [];
  }

  public getFootprintByRef(ref: string): Footprint | undefined {
    return this.footprintMap.get(ref);
  }
}

function distToSegmentSq(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return (px - x1) ** 2 + (py - y1) ** 2;
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return (px - (x1 + t * (x2 - x1))) ** 2 + (py - (y1 + t * (y2 - y1))) ** 2;
}

export function buildMeshBVH(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const bvhGeom = geometry as unknown as MaybeBVHGeometry;
  if (geometry && bvhGeom.computeBoundsTree) {
    bvhGeom.computeBoundsTree({
      maxLeafTris: 10,
      strategy: 0,
    });
  }
  return geometry;
}

export function disposeMeshBVH(geometry: THREE.BufferGeometry): void {
  const bvhGeom = geometry as unknown as MaybeBVHGeometry;
  if (geometry && bvhGeom.disposeBoundsTree) {
    bvhGeom.disposeBoundsTree();
  }
}
