import * as THREE from 'three';
import type { BoundingBox2D, Footprint, Pad } from './types';
import { MaterialCache, PALETTE_3D } from './materials';
import { computeFootprintLocalBounds } from './pcbGeometry';

export interface FallbackBuildResult {
  group: THREE.Group;
  family: string;
  dimensions: { width: number; depth: number; height: number };
}

interface LocalGeometryContext {
  ref: string;
  value: string;
  fpName: string;
  modelName: string;
  pads: Pad[];
  hasThruHole: boolean;
  hasSMD: boolean;
  bodyW: number;
  bodyD: number;
  centerX: number;
  centerY: number;
  padSpanX: number;
  padSpanY: number;
  matches: (...keywords: string[]) => boolean;
}

function mirrorBoundsX(b: BoundingBox2D): BoundingBox2D {
  return {
    minX: -b.maxX,
    maxX: -b.minX,
    minY: b.minY,
    maxY: b.maxY,
  };
}

function getPreferredBodyBox(fp: Footprint, mirrorX: boolean): {
  centerX: number;
  centerY: number;
  width: number;
  depth: number;
  padSpanX: number;
  padSpanY: number;
} {
  const { courtyardBounds, fabBounds, padBounds } = computeFootprintLocalBounds(fp);

  const transformBox = (b: BoundingBox2D | null) => (b ? (mirrorX ? mirrorBoundsX(b) : b) : null);
  const fab = transformBox(fabBounds);
  const crtyd = transformBox(courtyardBounds);
  const padB = transformBox(padBounds);

  const padSpanX = padB ? Math.max(0.2, padB.maxX - padB.minX) : 2.0;
  const padSpanY = padB ? Math.max(0.2, padB.maxY - padB.minY) : 2.0;

  if (fab && fab.maxX - fab.minX >= 0.3 && fab.maxY - fab.minY >= 0.3) {
    return {
      centerX: (fab.minX + fab.maxX) / 2,
      centerY: -((fab.minY + fab.maxY) / 2),
      width: fab.maxX - fab.minX,
      depth: fab.maxY - fab.minY,
      padSpanX,
      padSpanY,
    };
  }

  if (crtyd && crtyd.maxX - crtyd.minX >= 0.5 && crtyd.maxY - crtyd.minY >= 0.5) {
    const cw = crtyd.maxX - crtyd.minX;
    const cd = crtyd.maxY - crtyd.minY;
    const inset = Math.min(0.4, Math.min(cw, cd) * 0.12);
    return {
      centerX: (crtyd.minX + crtyd.maxX) / 2,
      centerY: -((crtyd.minY + crtyd.maxY) / 2),
      width: Math.max(0.3, cw - inset),
      depth: Math.max(0.3, cd - inset),
      padSpanX,
      padSpanY,
    };
  }

  if (padB) {
    return {
      centerX: (padB.minX + padB.maxX) / 2,
      centerY: -((padB.minY + padB.maxY) / 2),
      width: padSpanX,
      depth: padSpanY,
      padSpanX,
      padSpanY,
    };
  }

  return {
    centerX: 0,
    centerY: 0,
    width: 2.0,
    depth: 2.0,
    padSpanX: 2.0,
    padSpanY: 2.0,
  };
}

function inferMatingDirection(ctx: LocalGeometryContext): number {
  const smdSignalPads = ctx.pads.filter(
    (p) => p.type === 'smd' && (p.width || 1) * (p.height || 1) < 2.2
  );
  if (smdSignalPads.length > 0) {
    let sx = 0;
    let sy = 0;
    for (const p of smdSignalPads) {
      sx += p.x;
      sy += -p.y;
    }
    sx /= smdSignalPads.length;
    sy /= smdSignalPads.length;
    const dx = ctx.centerX - sx;
    const dy = ctx.centerY - sy;
    if (Math.hypot(dx, dy) > 0.25) {

      if (Math.abs(dx) >= Math.abs(dy)) {
        return dx >= 0 ? 0 : Math.PI;
      }
      return dy >= 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }
  return ctx.bodyW >= ctx.bodyD ? 0 : -Math.PI / 2;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const rad = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  const hw = w / 2;
  const hh = h / 2;
  const s = new THREE.Shape();
  if (rad <= 1e-4) {
    s.moveTo(-hw, -hh);
    s.lineTo(hw, -hh);
    s.lineTo(hw, hh);
    s.lineTo(-hw, hh);
    s.closePath();
    return s;
  }
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.absarc(hw - rad, -hh + rad, rad, -Math.PI / 2, 0, false);
  s.lineTo(hw, hh - rad);
  s.absarc(hw - rad, hh - rad, rad, 0, Math.PI / 2, false);
  s.lineTo(-hw + rad, hh);
  s.absarc(-hw + rad, hh - rad, rad, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hh + rad);
  s.absarc(-hw + rad, -hh + rad, rad, Math.PI, (3 * Math.PI) / 2, false);
  return s;
}

function createRoundedRectPath(w: number, h: number, r: number, cw = true): THREE.Path {
  const rad = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  const hw = w / 2;
  const hh = h / 2;
  const p = new THREE.Path();
  if (cw) {
    if (rad <= 1e-4) {
      p.moveTo(-hw, -hh);
      p.lineTo(-hw, hh);
      p.lineTo(hw, hh);
      p.lineTo(hw, -hh);
      p.closePath();
      return p;
    }
    p.moveTo(-hw + rad, -hh);
    p.absarc(-hw + rad, -hh + rad, rad, -Math.PI / 2, -Math.PI, true);
    p.lineTo(-hw, hh - rad);
    p.absarc(-hw + rad, hh - rad, rad, Math.PI, Math.PI / 2, true);
    p.lineTo(hw - rad, hh);
    p.absarc(hw - rad, hh - rad, rad, Math.PI / 2, 0, true);
    p.lineTo(hw, -hh + rad);
    p.absarc(hw - rad, -hh + rad, rad, 0, -Math.PI / 2, true);
    p.closePath();
    return p;
  }
  if (rad <= 1e-4) {
    p.moveTo(-hw, -hh);
    p.lineTo(hw, -hh);
    p.lineTo(hw, hh);
    p.lineTo(-hw, hh);
    p.closePath();
    return p;
  }
  p.moveTo(-hw + rad, -hh);
  p.lineTo(hw - rad, -hh);
  p.absarc(hw - rad, -hh + rad, rad, -Math.PI / 2, 0, false);
  p.lineTo(hw, hh - rad);
  p.absarc(hw - rad, hh - rad, rad, 0, Math.PI / 2, false);
  p.lineTo(-hw + rad, hh);
  p.absarc(-hw + rad, hh - rad, rad, Math.PI / 2, Math.PI, false);
  p.lineTo(-hw, -hh + rad);
  p.absarc(-hw + rad, -hh + rad, rad, Math.PI, (3 * Math.PI) / 2, false);
  return p;
}

function createHollowRoundedRectShape(
  outerW: number,
  outerH: number,
  outerR: number,
  wall: number
): THREE.Shape {
  const s = createRoundedRectShape(outerW, outerH, outerR);
  const innerW = Math.max(0.4, outerW - wall * 2);
  const innerH = Math.max(0.4, outerH - wall * 2);
  const innerR = Math.max(0.05, outerR - wall * 0.6);
  s.holes.push(createRoundedRectPath(innerW, innerH, innerR, true));
  return s;
}

function createMicroUsbShellShape(h: number, w: number, wall: number): { solid: THREE.Shape; hollow: THREE.Shape } {
  const buildOuter = (inset: number): Array<[number, number]> => {
    const hh = Math.max(0.3, h / 2 - inset);
    const hw = Math.max(0.4, w / 2 - inset);
    const chamferW = hw * 0.72;

    return [
      [-hh, -hw],
      [-hh, hw],
      [hh * 0.25, hw],
      [hh, chamferW],
      [hh, -chamferW],
      [hh * 0.25, -hw],
    ];
  };

  const solid = new THREE.Shape();
  const outerPts = buildOuter(0);
  solid.moveTo(outerPts[0][0], outerPts[0][1]);
  for (let i = 1; i < outerPts.length; i++) solid.lineTo(outerPts[i][0], outerPts[i][1]);
  solid.closePath();

  const hollow = new THREE.Shape();
  hollow.moveTo(outerPts[0][0], outerPts[0][1]);
  for (let i = 1; i < outerPts.length; i++) hollow.lineTo(outerPts[i][0], outerPts[i][1]);
  hollow.closePath();

  const innerPts = buildOuter(wall);
  const hole = new THREE.Path();
  hole.moveTo(innerPts[0][0], innerPts[0][1]);
  for (let i = innerPts.length - 1; i >= 1; i--) hole.lineTo(innerPts[i][0], innerPts[i][1]);
  hole.closePath();
  hollow.holes.push(hole);

  return { solid, hollow };
}

function buildUsbCReceptacle(ctx: LocalGeometryContext): { group: THREE.Group; height: number } {
  const g = new THREE.Group();
  const steelMat = MaterialCache.getComponentMaterial(0xCBD5E1, 0.22, 0.88);
  const darkCavityMat = MaterialCache.getComponentMaterial(0x090D16, 0.85, 0.05);
  const tongueMat = MaterialCache.getComponentMaterial(0x1E293B, 0.45, 0.12);
  const goldMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.22, 0.88);
  const pinMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.icPin, 0.25, 0.85);

  const dirAngle = inferMatingDirection(ctx);
  const alongX = Math.abs(Math.cos(dirAngle)) > 0.5;
  const length = alongX ? ctx.bodyW : ctx.bodyD;
  const width = alongX ? ctx.bodyD : ctx.bodyW;
  const h = 3.2;

  const oriented = new THREE.Group();
  oriented.position.set(ctx.centerX, ctx.centerY, 0);
  oriented.rotation.z = dirAngle;

  const bodyH = h - 0.16;
  const bodyW = Math.max(1.6, width - 0.16);
  const rad = Math.min(bodyH * 0.46, bodyW * 0.22);
  const shellLen = Math.max(2.0, length - 0.15);
  const rearLen = shellLen * 0.36;
  const frontLen = shellLen - rearLen;

  const rearProfile = createRoundedRectShape(bodyH, bodyW, rad);
  const rearGeom = new THREE.ExtrudeGeometry(rearProfile, {
    depth: rearLen,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  rearGeom.rotateY(Math.PI / 2);
  rearGeom.translate(-length / 2 + 0.075, 0, h / 2);
  const rearShell = new THREE.Mesh(rearGeom, steelMat);
  rearShell.castShadow = true;
  rearShell.receiveShadow = true;
  oriented.add(rearShell);

  const wallT = Math.min(0.36, Math.min(bodyH, bodyW) * 0.14);
  const frontHollowProfile = createHollowRoundedRectShape(bodyH, bodyW, rad, wallT);
  const frontGeom = new THREE.ExtrudeGeometry(frontHollowProfile, {
    depth: frontLen,
    bevelEnabled: false,
  });
  frontGeom.rotateY(Math.PI / 2);
  frontGeom.translate(-length / 2 + 0.075 + rearLen, 0, h / 2);
  const frontShell = new THREE.Mesh(frontGeom, steelMat);
  frontShell.castShadow = true;
  frontShell.receiveShadow = true;
  oriented.add(frontShell);

  const lipProfile = createHollowRoundedRectShape(h, width, Math.min(h * 0.46, width * 0.22), wallT + 0.06);
  const lipGeom = new THREE.ExtrudeGeometry(lipProfile, { depth: 0.32, bevelEnabled: false });
  lipGeom.rotateY(Math.PI / 2);
  lipGeom.translate(length / 2 - 0.32, 0, h / 2);
  oriented.add(new THREE.Mesh(lipGeom, steelMat));

  const cavW = Math.max(1.0, bodyW - wallT * 2.1);
  const cavH = Math.max(0.7, bodyH - wallT * 2.1);
  const cavDepth = frontLen * 0.85;
  const cavBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, cavW * 0.96, cavH * 0.94),
    darkCavityMat
  );
  cavBack.position.set(-length / 2 + 0.075 + rearLen + 0.08, 0, h / 2);
  oriented.add(cavBack);

  const tongueGeom = new THREE.BoxGeometry(cavDepth, cavW * 0.78, 0.58);
  const tongue = new THREE.Mesh(tongueGeom, tongueMat);
  tongue.position.set(length / 2 - cavDepth * 0.56, 0, h / 2);
  oriented.add(tongue);

  const contactBar = new THREE.Mesh(
    new THREE.BoxGeometry(cavDepth * 0.72, cavW * 0.68, 0.64),
    goldMat
  );
  contactBar.position.set(length / 2 - cavDepth * 0.50, 0, h / 2);
  oriented.add(contactBar);

  g.add(oriented);

  for (const p of ctx.pads) {
    const isShield = p.type === 'thru_hole' || (p.width || 0) * (p.height || 0) > 1.5;
    if (isShield) {
      const tab = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(1.2, p.width || 0.6), Math.min(1.2, p.height || 0.6), 0.8),
        steelMat
      );
      tab.position.set(p.x, -p.y, 0.4);
      g.add(tab);
    } else {
      const pin = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(0.6, p.width || 0.3), Math.min(0.6, p.height || 0.3), 0.32),
        pinMat
      );
      pin.position.set(p.x, -p.y, 0.16);
      g.add(pin);
    }
  }

  return { group: g, height: h };
}

function buildMicroUsbReceptacle(ctx: LocalGeometryContext): { group: THREE.Group; height: number } {
  const g = new THREE.Group();
  const steelMat = MaterialCache.getComponentMaterial(0xCBD5E1, 0.22, 0.88);
  const darkCavityMat = MaterialCache.getComponentMaterial(0x090D16, 0.85, 0.05);
  const tongueMat = MaterialCache.getComponentMaterial(0x1E293B, 0.45, 0.12);
  const goldMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.22, 0.88);
  const pinMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.icPin, 0.25, 0.85);

  const dirAngle = inferMatingDirection(ctx);
  const alongX = Math.abs(Math.cos(dirAngle)) > 0.5;
  const length = Math.max(3.5, alongX ? ctx.bodyW : ctx.bodyD);
  const width = Math.max(5.5, alongX ? ctx.bodyD : ctx.bodyW);
  const h = 2.65;

  const oriented = new THREE.Group();
  oriented.position.set(ctx.centerX, ctx.centerY, 0);
  oriented.rotation.z = dirAngle;

  const shellW = width * 0.94;
  const shellH = h - 0.12;
  const wallT = 0.34;
  const rearLen = length * 0.34;
  const frontLen = length - rearLen;
  const { solid: rearShape, hollow: frontHollowShape } = createMicroUsbShellShape(shellH, shellW, wallT);

  const rearGeom = new THREE.ExtrudeGeometry(rearShape, {
    depth: rearLen,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 1,
  });
  rearGeom.rotateY(Math.PI / 2);
  rearGeom.translate(-length / 2, 0, h / 2);
  const rearShell = new THREE.Mesh(rearGeom, steelMat);
  rearShell.castShadow = true;
  rearShell.receiveShadow = true;
  oriented.add(rearShell);

  const frontGeom = new THREE.ExtrudeGeometry(frontHollowShape, {
    depth: frontLen,
    bevelEnabled: false,
  });
  frontGeom.rotateY(Math.PI / 2);
  frontGeom.translate(-length / 2 + rearLen, 0, h / 2);
  const frontShell = new THREE.Mesh(frontGeom, steelMat);
  frontShell.castShadow = true;
  frontShell.receiveShadow = true;
  oriented.add(frontShell);

  const { hollow: lipHollow } = createMicroUsbShellShape(h, width, wallT + 0.08);
  const lipGeom = new THREE.ExtrudeGeometry(lipHollow, { depth: 0.28, bevelEnabled: false });
  lipGeom.rotateY(Math.PI / 2);
  lipGeom.translate(length / 2 - 0.28, 0, h / 2);
  oriented.add(new THREE.Mesh(lipGeom, steelMat));

  const cavW = shellW - wallT * 2.1;
  const cavH = shellH - wallT * 2.1;
  const cavBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, cavW * 0.88, cavH * 0.90),
    darkCavityMat
  );
  cavBack.position.set(-length / 2 + rearLen + 0.08, 0, h / 2);
  oriented.add(cavBack);

  const tongueLen = frontLen * 0.78;
  const tongue = new THREE.Mesh(
    new THREE.BoxGeometry(tongueLen, cavW * 0.72, 0.42),
    tongueMat
  );
  tongue.position.set(-length / 2 + rearLen + tongueLen / 2 + 0.05, 0, h * 0.56);
  oriented.add(tongue);

  for (let i = -2; i <= 2; i++) {
    const contact = new THREE.Mesh(
      new THREE.BoxGeometry(tongueLen * 0.82, 0.24, 0.48),
      goldMat
    );
    contact.position.set(
      -length / 2 + rearLen + tongueLen * 0.48 + 0.05,
      i * (cavW * 0.13),
      h * 0.56
    );
    oriented.add(contact);
  }

  g.add(oriented);

  for (const p of ctx.pads) {
    const isShield = p.type === 'thru_hole' || (p.width || 0) * (p.height || 0) > 1.2;
    const legH = isShield ? 0.8 : 0.35;
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(
        Math.min(1.1, p.width || 0.4),
        Math.min(1.1, p.height || 0.4),
        legH
      ),
      isShield ? steelMat : pinMat
    );
    leg.position.set(p.x, -p.y, legH / 2);
    g.add(leg);
  }

  return { group: g, height: h };
}

function buildMicroSdSocket(ctx: LocalGeometryContext): { group: THREE.Group; height: number } {
  const g = new THREE.Group();
  const steelMat = MaterialCache.getComponentMaterial(0xCBD5E1, 0.26, 0.85);
  const darkRecessMat = MaterialCache.getComponentMaterial(0x18181B, 0.65, 0.08);
  const trayMat = MaterialCache.getComponentMaterial(0x1E293B, 0.55, 0.1);
  const goldMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.22, 0.88);

  const w = Math.max(2.0, ctx.bodyW);
  const d = Math.max(2.0, ctx.bodyD);
  const h = 1.85;

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, d, 0.35), trayMat);
  base.position.set(ctx.centerX, ctx.centerY, 0.175);
  g.add(base);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, d * 0.98, h - 0.35), steelMat);
  lid.position.set(ctx.centerX, ctx.centerY, 0.35 + (h - 0.35) / 2);
  lid.castShadow = true;
  lid.receiveShadow = true;
  g.add(lid);

  const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, d * 0.36, 0.08), darkRecessMat);
  win.position.set(ctx.centerX, ctx.centerY, h - 0.02);
  g.add(win);

  for (const offset of [-0.32, 0.32]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, d * 0.06, 0.08), steelMat);
    rib.position.set(ctx.centerX, ctx.centerY + d * offset, h + 0.02);
    g.add(rib);
  }

  for (const p of ctx.pads) {
    const pin = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(1.0, p.width || 0.4), Math.min(1.0, p.height || 0.4), 0.25),
      goldMat
    );
    pin.position.set(p.x, -p.y, 0.125);
    g.add(pin);
  }

  return { group: g, height: h };
}

function buildRfSmaConnector(ctx: LocalGeometryContext): { group: THREE.Group; height: number } {
  const g = new THREE.Group();
  const goldMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.20, 0.90);
  const ptfeMat = MaterialCache.getComponentMaterial(0xF8FAFC, 0.35, 0.02);

  const w = Math.max(3.5, Math.min(ctx.bodyW, 10.0));
  const d = Math.max(3.5, Math.min(ctx.bodyD, 10.0));
  const isBoardEdge = d > w * 1.2 || w > d * 1.2;
  const h = ctx.matches('u.fl', 'ufl') ? 1.25 : 6.35;

  if (ctx.matches('u.fl', 'ufl')) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, d, 0.4), ptfeMat);
    base.position.set(ctx.centerX, ctx.centerY, 0.2);
    g.add(base);
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, 0.85, 20).rotateX(Math.PI / 2),
      goldMat
    );
    ring.position.set(ctx.centerX, ctx.centerY, 0.82);
    g.add(ring);
    return { group: g, height: h };
  }

  const baseSize = Math.min(w, d, 6.35);
  const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(baseSize, baseSize, baseSize), goldMat);
  baseBlock.position.set(ctx.centerX, ctx.centerY, baseSize / 2);
  baseBlock.castShadow = true;
  g.add(baseBlock);

  const barrelLen = isBoardEdge ? Math.max(4.0, Math.max(w, d) - baseSize) : 5.5;
  const barrelR = Math.min(2.6, baseSize * 0.42);
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelR, barrelR, barrelLen, 20),
    goldMat
  );
  const dielectric = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelR * 0.68, barrelR * 0.68, barrelLen + 0.04, 16),
    ptfeMat
  );
  const centerPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, barrelLen + 0.3, 12),
    goldMat
  );

  if (isBoardEdge) {
    const alongY = d >= w;
    if (alongY) {
      barrel.position.set(ctx.centerX, ctx.centerY + baseSize / 2 + barrelLen / 2 - 0.5, baseSize / 2);
    } else {
      barrel.rotateZ(Math.PI / 2);
      dielectric.rotateZ(Math.PI / 2);
      centerPin.rotateZ(Math.PI / 2);
      barrel.position.set(ctx.centerX + baseSize / 2 + barrelLen / 2 - 0.5, ctx.centerY, baseSize / 2);
    }
    dielectric.position.copy(barrel.position);
    centerPin.position.copy(barrel.position);
  } else {
    barrel.rotateX(Math.PI / 2);
    dielectric.rotateX(Math.PI / 2);
    centerPin.rotateX(Math.PI / 2);
    barrel.position.set(ctx.centerX, ctx.centerY, baseSize + barrelLen / 2 - 0.2);
    dielectric.position.copy(barrel.position);
    centerPin.position.copy(barrel.position);
  }

  g.add(barrel, dielectric, centerPin);
  return { group: g, height: baseSize };
}

function buildSmdChip(
  ctx: LocalGeometryContext,
  defaultTh: number,
  bodyColor: number,
  ceramicStyle = false,
  thicknessOverride?: number
): { group: THREE.Group; width: number; depth: number; height: number } {
  const g = new THREE.Group();
  const pinMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.icPin, 0.22, 0.88);
  const pads = ctx.pads;

  let padAngle = 0;
  let padPitch = Math.max(ctx.padSpanX, ctx.padSpanY);
  if (pads.length >= 2) {
    const p1 = { x: pads[0].x, y: -pads[0].y };
    const p2 = { x: pads[1].x, y: -pads[1].y };
    padPitch = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    padAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
  } else if (ctx.padSpanY > ctx.padSpanX) {
    padAngle = Math.PI / 2;
  }

  let w = Math.max(0.9, padPitch > 0.35 ? padPitch + 0.3 : Math.max(ctx.bodyW, ctx.bodyD));
  let h = Math.max(0.45, Math.min(w * 0.55, Math.min(ctx.bodyW, ctx.bodyD) * 0.9 || w * 0.55));
  let th = defaultTh;

  if (ctx.matches('0201', '0603metric')) {
    w = 0.6; h = 0.3; th = 0.3;
  } else if (ctx.matches('0402', '1005')) {
    w = 1.0; h = 0.5; th = ceramicStyle ? 0.5 : 0.35;
  } else if (ctx.matches('0603', '1608')) {
    w = 1.6; h = 0.8; th = ceramicStyle ? 0.8 : 0.55;
  } else if (ctx.matches('0805', '2012')) {
    w = 2.0; h = 1.25; th = ceramicStyle ? 0.95 : 0.65;
  } else if (ctx.matches('1206', '3216')) {
    w = 3.2; h = 1.6; th = ceramicStyle ? 1.15 : 0.75;
  }

  if (thicknessOverride !== undefined) {
    th = thicknessOverride;
  }

  const capW = Math.max(0.16, w * 0.22);
  const bodyW = Math.max(0.1, w - capW * 2);

  const chipGroup = new THREE.Group();
  chipGroup.position.set(ctx.centerX, ctx.centerY, th / 2);
  chipGroup.rotation.z = padAngle;

  if (!ceramicStyle && bodyColor === PALETTE_3D.components.resistorBody) {
    const aluminaMat = MaterialCache.getComponentMaterial(0xE2E8F0, 0.45, 0.05);
    const glazeMat = MaterialCache.getComponentMaterial(bodyColor, 0.38, 0.10);
    const carrier = new THREE.Mesh(new THREE.BoxGeometry(bodyW, h, th * 0.62), aluminaMat);
    carrier.position.set(0, 0, -th * 0.16);
    chipGroup.add(carrier);
    const glaze = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.96, h * 0.92, th * 0.36), glazeMat);
    glaze.position.set(0, 0, th * 0.28);
    chipGroup.add(glaze);
  } else {
    const bodyMat = MaterialCache.getComponentMaterial(
      bodyColor,
      ceramicStyle ? 0.42 : 0.50,
      ceramicStyle ? 0.05 : 0.12
    );
    chipGroup.add(new THREE.Mesh(new THREE.BoxGeometry(bodyW, h, th * 0.94), bodyMat));
  }

  const end1 = new THREE.Mesh(new THREE.BoxGeometry(capW, h + 0.02, th), pinMat);
  end1.position.set(-w / 2 + capW / 2, 0, 0);
  chipGroup.add(end1);

  const end2 = new THREE.Mesh(new THREE.BoxGeometry(capW, h + 0.02, th), pinMat);
  end2.position.set(w / 2 - capW / 2, 0, 0);
  chipGroup.add(end2);

  g.add(chipGroup);
  return { group: g, width: w, depth: h, height: th };
}

function addGullWingLeads(
  g: THREE.Group,
  pads: Pad[],
  centerX: number,
  centerY: number,
  bodyW: number,
  bodyD: number,
  bodyHeight: number,
  standoff: number,
  pinMat: THREE.Material
) {
  const exitZ = standoff + bodyHeight * 0.42;
  for (const p of pads) {
    const px = p.x;
    const py = -p.y;
    const dx = px - centerX;
    const dy = py - centerY;
    const horiz = Math.abs(dx) >= Math.abs(dy);

    const leadW = Math.min(0.65, Math.max(0.18, horiz ? (p.height || 0.3) : (p.width || 0.3)));
    const bodyEdgeX = horiz ? centerX + Math.sign(dx) * (bodyW / 2) : px;
    const bodyEdgeY = horiz ? py : centerY + Math.sign(dy) * (bodyD / 2);

    const midX = bodyEdgeX + (px - bodyEdgeX) * 0.38;
    const midY = bodyEdgeY + (py - bodyEdgeY) * 0.38;

    const shoulderLen = Math.hypot(midX - bodyEdgeX, midY - bodyEdgeY);
    if (shoulderLen > 0.05) {
      const sh = new THREE.Mesh(
        new THREE.BoxGeometry(horiz ? shoulderLen : leadW, horiz ? leadW : shoulderLen, 0.14),
        pinMat
      );
      sh.position.set((bodyEdgeX + midX) / 2, (bodyEdgeY + midY) / 2, exitZ);
      g.add(sh);
    }

    const slopeVec = new THREE.Vector3(px - midX, py - midY, 0.08 - exitZ);
    const slopeLen = slopeVec.length();
    if (slopeLen > 0.05) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(leadW, leadW, slopeLen),
        pinMat
      );
      leg.position.set((midX + px) / 2, (midY + py) / 2, (exitZ + 0.08) / 2);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), slopeVec.clone().normalize());
      g.add(leg);
    }

    const footW = Math.min(1.1, Math.max(0.22, p.width || 0.35));
    const footD = Math.min(1.1, Math.max(0.22, p.height || 0.35));
    const foot = new THREE.Mesh(new THREE.BoxGeometry(footW * 0.72, footD * 0.72, 0.16), pinMat);
    foot.position.set(px, py, 0.08);
    g.add(foot);
  }
}

function inferLedColor(ref: string, value: string, fpName: string): number {
  const txt = `${ref} ${value} ${fpName}`.toLowerCase();
  if (txt.includes('red') || txt.includes('pwr')) return 0xEF4444;
  if (txt.includes('blue')) return 0x3B82F6;
  if (txt.includes('yellow') || txt.includes('amber') || txt.includes('orange')) return 0xF59E0B;
  if (txt.includes('white')) return 0xF8FAFC;
  return PALETTE_3D.components.ledGreen;
}

function findFootprintAnchorBeforeMain(): number { return 0; }
void findFootprintAnchorBeforeMain;

function buildRfModule(ctx: LocalGeometryContext): { group: THREE.Group; height: number } {
  const g = new THREE.Group();
  const pcbMat = MaterialCache.getComponentMaterial(0x0F3D2E, 0.55, 0.05);
  const shieldMat = MaterialCache.getComponentMaterial(0xCBD5E1, 0.24, 0.88);
  const antennaGoldMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.22, 0.86);
  const laserMarkMat = MaterialCache.getComponentMaterial(0x334155, 0.55, 0.15);

  const w = Math.max(8.0, ctx.bodyW);
  const d = Math.max(8.0, ctx.bodyD);
  const pcbH = 0.78;
  const shieldH = 2.0;

  let antDirX = 0;
  let antDirY = 1;
  if (ctx.pads.length > 0) {
    let px = 0;
    let py = 0;
    for (const p of ctx.pads) {
      px += p.x;
      py += -p.y;
    }
    px /= ctx.pads.length;
    py /= ctx.pads.length;
    const dx = ctx.centerX - px;
    const dy = ctx.centerY - py;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 0.3) {
      antDirX = dx >= 0 ? 1 : -1;
      antDirY = 0;
    } else if (Math.abs(dy) > 0.3) {
      antDirX = 0;
      antDirY = dy >= 0 ? 1 : -1;
    } else if (w > d * 1.15) {
      antDirX = 1;
      antDirY = 0;
    }
  }

  const angle = Math.atan2(antDirY, antDirX) - Math.PI / 2;
  const alongX = Math.abs(antDirX) > 0.5;
  const modW = alongX ? d : w;
  const modLen = alongX ? w : d;

  const oriented = new THREE.Group();
  oriented.position.set(ctx.centerX, ctx.centerY, 0);
  oriented.rotation.z = angle;

  const carrier = new THREE.Mesh(new THREE.BoxGeometry(modW, modLen, pcbH), pcbMat);
  carrier.position.set(0, 0, pcbH / 2 + 0.04);
  carrier.castShadow = true;
  oriented.add(carrier);

  const shieldW = modW * 0.84;
  const shieldLen = modLen * 0.62;
  const shieldShape = createRoundedRectShape(shieldW, shieldLen, 0.5);
  const shieldGeom = new THREE.ExtrudeGeometry(shieldShape, {
    depth: shieldH,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  shieldGeom.translate(0, -modLen * 0.14, pcbH + 0.04);
  const shield = new THREE.Mesh(shieldGeom, shieldMat);
  shield.castShadow = true;
  oriented.add(shield);

  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(shieldW * 0.55, shieldLen * 0.25, 0.03),
    laserMarkMat
  );
  badge.position.set(0, -modLen * 0.14, pcbH + shieldH + 0.11);
  oriented.add(badge);

  const antBaseY = modLen * 0.24;
  const antEndY = modLen * 0.45;
  const traceW = Math.max(0.32, modW * 0.028);
  const spanW = modW * 0.68;
  const segs = 5;
  const stepX = spanW / segs;
  for (let i = 0; i < segs; i++) {
    const xPos = -spanW / 2 + stepX * (i + 0.5);
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(traceW, antEndY - antBaseY, 0.06),
      antennaGoldMat
    );
    bar.position.set(xPos, (antBaseY + antEndY) / 2, pcbH + 0.06);
    oriented.add(bar);
    if (i < segs - 1) {
      const linkY = i % 2 === 0 ? antEndY - traceW / 2 : antBaseY + traceW / 2;
      const link = new THREE.Mesh(
        new THREE.BoxGeometry(stepX + traceW, traceW, 0.06),
        antennaGoldMat
      );
      link.position.set(xPos + stepX / 2, linkY, pcbH + 0.06);
      oriented.add(link);
    }
  }

  g.add(oriented);

  for (const p of ctx.pads) {
    const cast = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(0.9, (p.width || 0.8) * 0.6), Math.min(0.9, (p.height || 0.8) * 0.6), pcbH * 0.7),
      antennaGoldMat
    );
    cast.position.set(p.x, -p.y, pcbH * 0.35 + 0.04);
    g.add(cast);
  }

  return { group: g, height: pcbH + shieldH + 0.08 };
}

function buildScrewTerminalBlock(ctx: LocalGeometryContext): { group: THREE.Group; height: number } {
  const g = new THREE.Group();
  const isBlue = ctx.matches('blue');
  const plasticColor = isBlue ? 0x1D4ED8 : 0x15803D;
  const housingMat = MaterialCache.getComponentMaterial(plasticColor, 0.44, 0.06);
  const screwMat = MaterialCache.getComponentMaterial(0xE2E8F0, 0.22, 0.88);
  const slotMat = MaterialCache.getComponentMaterial(0x18181B, 0.75, 0.05);
  const brassMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.24, 0.85);
  const pinMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.icPin, 0.22, 0.88);

  const w = Math.max(5.0, ctx.bodyW);
  const d = Math.max(6.0, ctx.bodyD);
  const horizPins = ctx.padSpanX >= ctx.padSpanY;
  const pins = ctx.pads.length >= 2 ? ctx.pads : [{ x: ctx.centerX, y: -ctx.centerY, type: 'thru_hole', layers: [], shape: 'circle', rotation: 0, width: 1.5, height: 1.5 }];
  const blockH = Math.min(12.5, Math.max(8.5, Math.min(w, d) * 1.05));

  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(w, d, blockH * 0.72), housingMat);
  mainBody.position.set(ctx.centerX, ctx.centerY, blockH * 0.36);
  mainBody.castShadow = true;
  g.add(mainBody);

  const upperW = horizPins ? w * 0.98 : w * 0.72;
  const upperD = horizPins ? d * 0.72 : d * 0.98;
  const upperDeck = new THREE.Mesh(
    new THREE.BoxGeometry(upperW, upperD, blockH * 0.28),
    housingMat
  );
  upperDeck.position.set(ctx.centerX, ctx.centerY, blockH * 0.86);
  upperDeck.castShadow = true;
  g.add(upperDeck);

  const frontSign = horizPins ? -1 : 1;
  const pinRadius = Math.min(1.65, Math.max(0.95, Math.min(w, d) * 0.16));

  for (const p of pins) {
    const px = p.x;
    const py = -p.y;
    const cx = horizPins ? px : ctx.centerX;
    const cy = horizPins ? ctx.centerY : py;

    const well = new THREE.Mesh(
      new THREE.CylinderGeometry(pinRadius * 1.15, pinRadius * 1.15, 0.2, 18).rotateX(Math.PI / 2),
      slotMat
    );
    well.position.set(cx, cy, blockH - 0.08);
    g.add(well);

    const screwHead = new THREE.Mesh(
      new THREE.CylinderGeometry(pinRadius, pinRadius, 0.35, 18).rotateX(Math.PI / 2),
      screwMat
    );
    screwHead.position.set(cx, cy, blockH - 0.12);
    g.add(screwHead);

    const screwSlot = new THREE.Mesh(
      new THREE.BoxGeometry(pinRadius * 1.5, pinRadius * 0.28, 0.16),
      slotMat
    );
    screwSlot.position.set(cx, cy, blockH + 0.03);
    g.add(screwSlot);

    const portW = pinRadius * 1.75;
    const portH = blockH * 0.36;
    const portOffsetX = horizPins ? cx : ctx.centerX + frontSign * (w / 2 - 0.25);
    const portOffsetY = horizPins ? ctx.centerY + frontSign * (d / 2 - 0.25) : cy;

    const cavity = new THREE.Mesh(
      new THREE.BoxGeometry(horizPins ? portW : 0.65, horizPins ? 0.65 : portW, portH),
      slotMat
    );
    cavity.position.set(portOffsetX, portOffsetY, blockH * 0.38);
    g.add(cavity);

    const clamp = new THREE.Mesh(
      new THREE.BoxGeometry(horizPins ? portW * 0.68 : 0.3, horizPins ? 0.3 : portW * 0.68, portH * 0.52),
      brassMat
    );
    clamp.position.set(portOffsetX, portOffsetY, blockH * 0.34);
    g.add(clamp);

    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 3.2), pinMat);
    leg.position.set(px, py, -0.8);
    g.add(leg);
  }

  return { group: g, height: blockH };
}

function buildPocketedShroudedConnector(ctx: LocalGeometryContext): { group: THREE.Group; height: number } {
  const g = new THREE.Group();
  const bodyMat = MaterialCache.getComponentMaterial(0x1E293B, 0.50, 0.08);
  const darkFloorMat = MaterialCache.getComponentMaterial(0x0F172A, 0.72, 0.05);
  const goldPinMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.22, 0.88);
  const pinMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.icPin, 0.24, 0.85);

  const w = Math.max(2.5, ctx.bodyW);
  const d = Math.max(2.5, ctx.bodyD);
  const h = Math.min(5.2, Math.max(2.6, Math.min(w, d) * 0.52));
  const wallT = Math.min(0.65, Math.min(w, d) * 0.14);

  const shroudShape = createHollowRoundedRectShape(w, d, Math.min(w, d) * 0.06, wallT);
  const shroudGeom = new THREE.ExtrudeGeometry(shroudShape, {
    depth: h - 0.5,
    bevelEnabled: false,
  });
  shroudGeom.translate(ctx.centerX, ctx.centerY, 0.5);
  const walls = new THREE.Mesh(shroudGeom, bodyMat);
  walls.castShadow = true;
  g.add(walls);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, d, 0.55), darkFloorMat);
  floor.position.set(ctx.centerX, ctx.centerY, 0.275);
  floor.castShadow = true;
  g.add(floor);

  for (const p of ctx.pads) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, h * 0.75), goldPinMat);
    pin.position.set(p.x, -p.y, h * 0.375 + 0.1);
    g.add(pin);

    const lead = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(0.9, p.width || 0.4), Math.min(0.9, p.height || 0.4), 0.3),
      pinMat
    );
    lead.position.set(p.x, -p.y, 0.15);
    g.add(lead);
  }

  return { group: g, height: h };
}

function buildTabRegulator(
  ctx: LocalGeometryContext,
  icEpoxyMat: THREE.Material,
  pinMat: THREE.Material
): { group: THREE.Group; height: number } {
  const g = new THREE.Group();
  const steelMat = MaterialCache.getComponentMaterial(0xCBD5E1, 0.22, 0.88);
  const pads = ctx.pads;

  let tabPad = pads[0];
  let maxArea = -1;
  for (const p of pads) {
    const area = (p.width || 1) * (p.height || 1);
    if (area > maxArea) {
      maxArea = area;
      tabPad = p;
    }
  }

  const tx = tabPad ? tabPad.x : ctx.centerX;
  const ty = tabPad ? -tabPad.y : ctx.centerY;
  const dxTab = tx - ctx.centerX;
  const dyTab = ty - ctx.centerY;
  const alongX = Math.abs(dxTab) >= Math.abs(dyTab);

  const bodyW = alongX ? Math.max(1.8, ctx.bodyW * 0.56) : Math.max(2.0, ctx.bodyW);
  const bodyD = alongX ? Math.max(2.0, ctx.bodyD) : Math.max(1.8, ctx.bodyD * 0.56);
  const bodyH = ctx.matches('d2pak', 'to-263') ? 3.8 : ctx.matches('dpak', 'to-252') ? 2.2 : 1.5;
  const standoff = 0.08;

  const bodyShape = createRoundedRectShape(bodyW, bodyD, 0.25);
  const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
    depth: bodyH - 0.1,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  bodyGeom.translate(ctx.centerX, ctx.centerY, standoff);
  const bodyMesh = new THREE.Mesh(bodyGeom, icEpoxyMat);
  bodyMesh.castShadow = true;
  g.add(bodyMesh);

  if (tabPad) {
    const tabW = Math.max(1.2, (tabPad.width || 3.0) * 0.82);
    const tabD = Math.max(1.2, (tabPad.height || 2.0) * 0.82);
    const spanX = alongX ? Math.abs(tx - ctx.centerX) + tabW * 0.35 : tabW;
    const spanY = alongX ? tabD : Math.abs(ty - ctx.centerY) + tabD * 0.35;
    const tabMesh = new THREE.Mesh(new THREE.BoxGeometry(spanX, spanY, 0.32), steelMat);
    tabMesh.position.set(
      alongX ? (ctx.centerX + tx) / 2 : tx,
      alongX ? ty : (ctx.centerY + ty) / 2,
      0.16
    );
    g.add(tabMesh);
  }

  const signalPads = pads.filter((p) => p !== tabPad);
  addGullWingLeads(g, signalPads, ctx.centerX, ctx.centerY, bodyW, bodyD, bodyH, standoff, pinMat);

  return { group: g, height: bodyH + standoff };
}

export function buildIntelligentFallbackComponent3D(
  fp: Footprint,
  mirrorX = false
): FallbackBuildResult {
  const ref = (fp.reference || '').toUpperCase();
  const value = fp.value || '';
  const fpName = (fp.footprintName || '').toLowerCase();
  const modelName = (fp.models && fp.models.length > 0 ? fp.models[0].path : '').toLowerCase();
  const tagsText = (fp.tags || []).join(' ').toLowerCase();
  const descrText = (fp.description || '').toLowerCase();

  const effectivePads: Pad[] = mirrorX
    ? fp.pads.map((p) => ({ ...p, x: -p.x }))
    : fp.pads;

  let hasThruHole = false;
  let hasSMD = false;
  for (const p of effectivePads) {
    if (p.type === 'thru_hole' || p.type === 'np_thru_hole') hasThruHole = true;
    else hasSMD = true;
  }

  const box = getPreferredBodyBox(fp, mirrorX);
  const matches = (...keywords: string[]) =>
    keywords.some(
      (kw) =>
        fpName.includes(kw) ||
        modelName.includes(kw) ||
        tagsText.includes(kw) ||
        descrText.includes(kw) ||
        value.toLowerCase().includes(kw)
    );

  const matchesIdentity = (...keywords: string[]) =>
    keywords.some(
      (kw) =>
        fpName.includes(kw) ||
        modelName.includes(kw) ||
        tagsText.includes(kw)
    );
  const isIcOrPassiveRef =
    ref.startsWith('R') ||
    ref.startsWith('C') ||
    ref.startsWith('L') ||
    ref.startsWith('FB') ||
    ref.startsWith('U') ||
    ref.startsWith('IC') ||
    ref.startsWith('Q') ||
    ref.startsWith('D');
  const isPassivesOrIcLibrary =
    fpName.startsWith('resistor') ||
    fpName.startsWith('capacitor') ||
    fpName.startsWith('led') ||
    fpName.startsWith('diode') ||
    fpName.startsWith('inductor') ||
    fpName.startsWith('package_') ||
    fpName.startsWith('crystal') ||
    fpName.startsWith('oscillator') ||
    matchesIdentity('qfn', 'dfn', 'bga', 'soic', 'tssop', 'msop', 'lqfp', 'tqfp', 'sot-');

  const ctx: LocalGeometryContext = {
    ref,
    value,
    fpName,
    modelName,
    pads: effectivePads,
    hasThruHole,
    hasSMD,
    bodyW: box.width,
    bodyD: box.depth,
    centerX: box.centerX,
    centerY: box.centerY,
    padSpanX: box.padSpanX,
    padSpanY: box.padSpanY,
    matches,
  };

  const icEpoxyMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.icEpoxy, 0.48, 0.08);
  const pinMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.icPin, 0.22, 0.88);

  if (
    ref.startsWith('MH') ||
    ref.startsWith('FID') ||
    ref === 'G***' ||
    matchesIdentity(
      'mountinghole',
      'mounting_hole',
      'fiducial',
      'solderwirepad',
      'solderjumper',
      'solder_jumper',
      'nettie',
      'net_tie',
      'antmicro-logo',
      'silkscreen'
    ) ||
    fpName === 'logo' ||
    value.toLowerCase() === 'logo' ||
    (effectivePads.length === 0 &&
      !ref.startsWith('J') &&
      !ref.startsWith('U') &&
      !ref.startsWith('Y') &&
      !ref.startsWith('SW') &&
      !matchesIdentity('crystal', 'inductor', 'shield', 'module', 'switch', 'relay', 'usb', 'connector', 'microsd', 'dm3', 'pinheader', 'terminal'))
  ) {
    return {
      group: new THREE.Group(),
      family: 'mechanical_or_pcb_only',
      dimensions: { width: 0, depth: 0, height: 0 },
    };
  }

  if (ref.startsWith('TP') || matchesIdentity('testpoint', 'test_point')) {
    const g = new THREE.Group();
    const r = Math.min(1.0, Math.max(0.4, Math.min(ctx.bodyW, ctx.bodyD) / 2));
    const h = 0.25;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, h, 16).rotateX(Math.PI / 2),
      MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.25, 0.85)
    );
    cap.position.set(ctx.centerX, ctx.centerY, h / 2);
    g.add(cap);
    return {
      group: g,
      family: 'test_point',
      dimensions: { width: r * 2, depth: r * 2, height: h },
    };
  }

  if (!isPassivesOrIcLibrary && !isIcOrPassiveRef && matchesIdentity('usb_c', 'usb-c', 'usbc', 'type-c', 'type_c', 'typec', 'usb4105', 'usb4110')) {
    const { group, height } = buildUsbCReceptacle(ctx);
    return {
      group,
      family: 'usb_c',
      dimensions: { width: ctx.bodyW, depth: ctx.bodyD, height },
    };
  }

  if (
    !isPassivesOrIcLibrary &&
    !isIcOrPassiveRef &&
    matchesIdentity(
      'micro-b',
      'micro_b',
      'microusb',
      'micro-usb',
      'usb_micro',
      '47346',
      '105017',
      'mini-b',
      'mini_b',
      'usb_mini'
    )
  ) {
    const { group, height } = buildMicroUsbReceptacle(ctx);
    return {
      group,
      family: 'micro_usb',
      dimensions: { width: ctx.bodyW, depth: ctx.bodyD, height },
    };
  }

  if (
    !isPassivesOrIcLibrary &&
    !isIcOrPassiveRef &&
    (matchesIdentity(
      'microsd',
      'micro_sd',
      'sd_card',
      'sdcard',
      'sd-card',
      'sd_socket',
      'card_socket',
      'card_holder',
      'memory_card',
      'sim_card',
      'nano_sim',
      'tf_card',
      'dm3bt',
      'dm3at'
    ) ||
      descrText.includes('microsd') ||
      descrText.includes('sd card') ||
      descrText.includes('memory card'))
  ) {
    const { group, height } = buildMicroSdSocket(ctx);
    return {
      group,
      family: 'micro_sd',
      dimensions: { width: ctx.bodyW, depth: ctx.bodyD, height },
    };
  }

  if (!isPassivesOrIcLibrary && !isIcOrPassiveRef && matchesIdentity('usb_a', 'usb-a', 'usba', 'type-a')) {
    const { group } = buildMicroUsbReceptacle({ ...ctx, bodyW: ctx.bodyW, bodyD: ctx.bodyD });
    return {
      group,
      family: 'usb_a',
      dimensions: { width: ctx.bodyW, depth: ctx.bodyD, height: 4.5 },
    };
  }

  if (!isPassivesOrIcLibrary && matchesIdentity('sma', 'coax', 'u.fl', 'ufl', 'bnc')) {
    const { group, height } = buildRfSmaConnector(ctx);
    return {
      group,
      family: 'rf_coax',
      dimensions: { width: ctx.bodyW, depth: ctx.bodyD, height },
    };
  }

  if (
    matchesIdentity('esp-12', 'esp12', 'esp32', 'wroom', 'wrover', 'esp-07', 'rf_module', 'wi-fi', 'wifi', 'ble_module') ||
    descrText.includes('wi-fi module') ||
    descrText.includes('rf module')
  ) {
    const { group, height } = buildRfModule(ctx);
    return {
      group,
      family: 'rf_module',
      dimensions: { width: ctx.bodyW, depth: ctx.bodyD, height },
    };
  }

  if (
    !isPassivesOrIcLibrary &&
    !isIcOrPassiveRef &&
    (matchesIdentity('terminalblock', 'terminal_block', 'mkds', 'kf301', 'kf128', 'screw_terminal', 'phoenixcontact') ||
      descrText.includes('terminal block'))
  ) {
    const { group, height } = buildScrewTerminalBlock(ctx);
    return {
      group,
      family: 'terminal_block',
      dimensions: { width: ctx.bodyW, depth: ctx.bodyD, height },
    };
  }

  const isExplicitPinHeader = matchesIdentity('pinheader', 'pin_header', 'pinsocket', 'pin_socket', 'header_', 'idc');
  const isGenericThruHoleHeader =
    (ref.startsWith('J') || ref.startsWith('CON') || ref.startsWith('CN') || ref.startsWith('P')) &&
    hasThruHole &&
    !hasSMD &&
    effectivePads.length >= 2 &&
    !matchesIdentity('usb', 'sd', 'jack', 'barrel', 'terminal', 'molex', 'jst', 'rj45', 'hdmi', 'audio', 'sma');

  if (isExplicitPinHeader || isGenericThruHoleHeader) {
    const isSocket = matches('pinsocket', 'pin_socket', 'socket');
    const plasticMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorBlack, 0.52, 0.08);
    const goldPinMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.20, 0.88);

    const bodyW = Math.max(2.54, ctx.padSpanX + 2.2);
    const bodyD = Math.max(2.54, ctx.padSpanY + 2.2);
    const bodyHeight = isSocket ? 8.5 : 2.5;
    const totalHeight = 8.5;

    const g = new THREE.Group();
    if (isSocket) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyD, bodyHeight), plasticMat);
      housing.position.set(ctx.centerX, ctx.centerY, bodyHeight / 2);
      housing.castShadow = true;
      g.add(housing);
      for (const p of effectivePads) {
        const slot = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.9, 0.5),
          MaterialCache.getDrillMaterial()
        );
        slot.position.set(p.x, -p.y, bodyHeight - 0.2);
        g.add(slot);
      }
    } else {

      for (const p of effectivePads) {
        const blockShape = createRoundedRectShape(2.44, 2.44, 0.35);
        const blockGeom = new THREE.ExtrudeGeometry(blockShape, { depth: bodyHeight, bevelEnabled: false });
        blockGeom.translate(p.x, -p.y, 0);
        const block = new THREE.Mesh(blockGeom, plasticMat);
        block.castShadow = true;
        g.add(block);

        const pinShaft = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.64, totalHeight + 1.8), goldPinMat);
        pinShaft.position.set(p.x, -p.y, (totalHeight - 1.8) / 2);
        pinShaft.castShadow = true;
        g.add(pinShaft);

        const tip = new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 0.5, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4),
          goldPinMat
        );
        tip.position.set(p.x, -p.y, totalHeight + 0.15);
        g.add(tip);
      }
    }

    return {
      group: g,
      family: isSocket ? 'pin_socket' : 'pin_header',
      dimensions: { width: bodyW, depth: bodyD, height: totalHeight },
    };
  }

  if (
    !isPassivesOrIcLibrary &&
    !isIcOrPassiveRef &&
    (ref.startsWith('J') ||
      ref.startsWith('CON') ||
      ref.startsWith('CN') ||
      matchesIdentity('connector', 'jst', 'molex', 'usb_', 'usb-'))
  ) {
    const { group, height } = buildPocketedShroudedConnector(ctx);
    return {
      group,
      family: 'connector_shrouded',
      dimensions: { width: ctx.bodyW, depth: ctx.bodyD, height },
    };
  }

  if (ref.startsWith('Y') || ref.startsWith('X') || matches('crystal', 'oscillator', 'resonator', 'hc49', 'hc-49')) {
    const isHC49 = matches('hc49', 'hc-49') || (hasThruHole && Math.max(ctx.bodyW, ctx.bodyD) > 7.5);
    const metalMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.crystalMetal, 0.18, 0.92);
    const ceramicBaseMat = MaterialCache.getComponentMaterial(0x1E293B, 0.55, 0.1);
    const goldMat = MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.22, 0.88);
    const g = new THREE.Group();

    if (isHC49) {
      const canW = Math.min(11.0, Math.max(4.0, ctx.bodyW));
      const canD = Math.min(4.8, Math.max(2.5, ctx.bodyD));
      const canH = 10.5;
      const r = canD / 2;
      const shape = createRoundedRectShape(canW, canD, r);
      const canMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, { depth: canH, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.15, bevelSegments: 2 }),
        metalMat
      );
      canMesh.position.set(ctx.centerX, ctx.centerY, 0.4);
      canMesh.castShadow = true;
      g.add(canMesh);
      return {
        group: g,
        family: 'crystal_hc49',
        dimensions: { width: canW, depth: canD, height: canH },
      };
    }

    const w = Math.min(Math.max(1.2, ctx.bodyW), Math.max(1.2, ctx.padSpanX + 0.5));
    const d = Math.min(Math.max(1.0, ctx.bodyD), Math.max(1.0, ctx.padSpanY + 0.5));
    const h = 0.8;

    const base = new THREE.Mesh(new THREE.BoxGeometry(w, d, 0.34), ceramicBaseMat);
    base.position.set(ctx.centerX, ctx.centerY, 0.17);
    g.add(base);

    const lidShape = createRoundedRectShape(w * 0.88, d * 0.88, Math.min(w, d) * 0.12);
    const lidGeom = new THREE.ExtrudeGeometry(lidShape, {
      depth: 0.38,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    lidGeom.translate(ctx.centerX, ctx.centerY, 0.34);
    const lid = new THREE.Mesh(lidGeom, metalMat);
    lid.castShadow = true;
    g.add(lid);

    for (const p of effectivePads) {
      const cast = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(0.6, p.width || 0.4), Math.min(0.6, p.height || 0.4), 0.30),
        goldMat
      );
      cast.position.set(p.x, -p.y, 0.15);
      g.add(cast);
    }

    return {
      group: g,
      family: 'crystal_smd',
      dimensions: { width: w, depth: d, height: h },
    };
  }

  const isDIP =
    (ref.startsWith('U') || ref.startsWith('IC')) &&
    (matches('dip', 'dil', 'pdip') || (hasThruHole && effectivePads.length >= 4 && !hasSMD));

  if (isDIP) {
    const g = new THREE.Group();
    const isVertical = ctx.padSpanY >= ctx.padSpanX;
    const bodyW = isVertical ? Math.max(5.5, ctx.padSpanX - 0.8) : ctx.padSpanX + 2.2;
    const bodyD = isVertical ? ctx.padSpanY + 2.2 : Math.max(5.5, ctx.padSpanY - 0.8);
    const bodyH = 3.2;
    const standoff = 0.6;

    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyD, bodyH), icEpoxyMat);
    body.position.set(ctx.centerX, ctx.centerY, bodyH / 2 + standoff);
    body.castShadow = true;
    g.add(body);

    const dot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.06, 12).rotateX(Math.PI / 2),
      MaterialCache.getComponentMaterial(0x52525B, 0.5, 0.1)
    );
    dot.position.set(ctx.centerX - bodyW * 0.3, ctx.centerY + bodyD * 0.38, bodyH + standoff + 0.01);
    g.add(dot);

    for (const p of effectivePads) {
      const px = p.x;
      const py = -p.y;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, bodyH + standoff), pinMat);
      leg.position.set(px, py, (bodyH + standoff) / 2 - 0.5);
      g.add(leg);

      const shoulderW = Math.max(0.5, Math.abs(px - ctx.centerX) * 0.35);
      const shoulder = new THREE.Mesh(new THREE.BoxGeometry(shoulderW, 0.45, 0.25), pinMat);
      shoulder.position.set((px + ctx.centerX) / 2, py, standoff + bodyH * 0.45);
      g.add(shoulder);
    }

    return {
      group: g,
      family: 'ic_dip',
      dimensions: { width: bodyW, depth: bodyD, height: bodyH + standoff },
    };
  }

  if (ref.startsWith('R') || ref.startsWith('VR') || ref.startsWith('RV') || matches('resistor', 'potentiometer')) {
    if (ref.startsWith('RV') || ref.startsWith('VR') || matches('potentiometer', 'trimmer', 'trimpot')) {
      const g = new THREE.Group();
      const potW = Math.max(4.5, ctx.bodyW);
      const potD = Math.max(4.5, ctx.bodyD);
      const potH = 4.5;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(potW, potD, potH),
        MaterialCache.getComponentMaterial(0x2563EB, 0.4, 0.1)
      );
      body.position.set(ctx.centerX, ctx.centerY, potH / 2);
      g.add(body);
      const screw = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.4, 0.6, 16).rotateX(Math.PI / 2),
        MaterialCache.getComponentMaterial(0xFACC15, 0.25, 0.85)
      );
      screw.position.set(ctx.centerX, ctx.centerY, potH + 0.2);
      g.add(screw);
      return {
        group: g,
        family: 'potentiometer',
        dimensions: { width: potW, depth: potD, height: potH + 0.5 },
      };
    }

    if (hasThruHole && effectivePads.length === 2) {
      const g = new THREE.Group();
      const p1 = { x: effectivePads[0].x, y: -effectivePads[0].y };
      const p2 = { x: effectivePads[1].x, y: -effectivePads[1].y };
      const pitch = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const bodyL = Math.min(Math.max(3.8, pitch * 0.62), 6.5);
      const bodyR = 1.15;
      const elevZ = 1.55;

      const halfL = bodyL / 2;
      const lathePoints = [
        new THREE.Vector2(0, -halfL),
        new THREE.Vector2(bodyR * 0.7, -halfL),
        new THREE.Vector2(bodyR, -halfL + 0.5),
        new THREE.Vector2(bodyR * 0.9, 0),
        new THREE.Vector2(bodyR, halfL - 0.5),
        new THREE.Vector2(bodyR * 0.7, halfL),
        new THREE.Vector2(0, halfL),
      ];
      const latheGeom = new THREE.LatheGeometry(lathePoints, 20).rotateZ(Math.PI / 2);
      const bodyMesh = new THREE.Mesh(
        latheGeom,
        MaterialCache.getComponentMaterial(PALETTE_3D.components.axialResistorBeige, 0.45, 0.05)
      );
      bodyMesh.position.set(ctx.centerX, ctx.centerY, elevZ);
      bodyMesh.rotation.z = angle;
      bodyMesh.castShadow = true;
      g.add(bodyMesh);

      const bandColors = [0x78350F, 0x18181B, 0xDC2626, 0xFACC15];
      const bandOffsets = [-halfL * 0.6, -halfL * 0.3, 0, halfL * 0.55];
      for (let b = 0; b < bandColors.length; b++) {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(bodyR * 0.94, bodyR * 0.94, 0.4, 20).rotateZ(Math.PI / 2),
          MaterialCache.getComponentMaterial(bandColors[b], 0.35, 0.1)
        );
        band.position.set(
          ctx.centerX + cosA * bandOffsets[b],
          ctx.centerY + sinA * bandOffsets[b],
          elevZ
        );
        band.rotation.z = angle;
        g.add(band);
      }

      for (const [idx, pad] of [p1, p2].entries()) {
        const endDist = idx === 0 ? -halfL : halfL;
        const bx = ctx.centerX + cosA * endDist;
        const by = ctx.centerY + sinA * endDist;
        const path = new THREE.CurvePath<THREE.Vector3>();
        path.add(new THREE.LineCurve3(new THREE.Vector3(pad.x, pad.y, -0.8), new THREE.Vector3(pad.x, pad.y, elevZ)));
        path.add(new THREE.LineCurve3(new THREE.Vector3(pad.x, pad.y, elevZ), new THREE.Vector3(bx, by, elevZ)));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 12, 0.25, 8, false), pinMat));
      }

      return {
        group: g,
        family: 'resistor_axial',
        dimensions: { width: bodyL, depth: bodyR * 2, height: elevZ + bodyR },
      };
    }

    const { group, width, depth, height } = buildSmdChip(ctx, 0.55, PALETTE_3D.components.resistorBody, false);
    return {
      group,
      family: 'resistor_smd',
      dimensions: { width, depth, height },
    };
  }

  if (ref.startsWith('C') || matches('cap')) {
    if (hasThruHole && (matches('radial', 'cp_', 'electrolytic') || ctx.pads.length === 2)) {
      const g = new THREE.Group();
      const canR = Math.max(1.8, Math.min(5.0, Math.max(ctx.padSpanX, ctx.padSpanY) * 0.55));
      const isElec = matches('radial', 'cp_', 'electrolytic');
      const canH = isElec ? Math.max(5.0, canR * 2.0) : 3.2;

      if (isElec) {
        const sleeveMat = MaterialCache.getComponentMaterial(0x1E293B, 0.45, 0.12);
        const topMat = MaterialCache.getComponentMaterial(0xE2E8F0, 0.22, 0.88);
        const stripeMat = MaterialCache.getComponentMaterial(0x94A3B8, 0.45, 0.2);

        const canMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(canR, canR, canH, 24).rotateX(Math.PI / 2),
          sleeveMat
        );
        canMesh.position.set(ctx.centerX, ctx.centerY, canH / 2 + 0.15);
        canMesh.castShadow = true;
        g.add(canMesh);

        const topCap = new THREE.Mesh(
          new THREE.CylinderGeometry(canR * 0.92, canR * 0.92, 0.18, 24).rotateX(Math.PI / 2),
          topMat
        );
        topCap.position.set(ctx.centerX, ctx.centerY, canH + 0.12);
        g.add(topCap);

        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(canR * 0.35, 0.2, canH * 0.88),
          stripeMat
        );
        stripe.position.set(ctx.centerX, ctx.centerY - canR * 0.94, canH / 2 + 0.15);
        g.add(stripe);
      } else {
        const discMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(canR, canR, 1.2, 24).rotateX(Math.PI / 2),
          MaterialCache.getComponentMaterial(0xC26338, 0.45, 0.05)
        );
        discMesh.position.set(ctx.centerX, ctx.centerY, 2.2);
        g.add(discMesh);
      }
      return {
        group: g,
        family: 'capacitor_thru_hole',
        dimensions: { width: canR * 2, depth: canR * 2, height: canH },
      };
    }

    if (matches('tantalum', 'cp_eia')) {
      const g = new THREE.Group();
      const w = Math.max(2.0, ctx.bodyW);
      const d = Math.max(1.2, ctx.bodyD);
      const h = Math.min(2.2, Math.max(1.0, Math.min(w, d) * 0.75));
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.9, d * 0.9, h),
        MaterialCache.getComponentMaterial(PALETTE_3D.components.tantalumOrange, 0.45, 0.08)
      );
      body.position.set(ctx.centerX, ctx.centerY, h / 2 + 0.1);
      g.add(body);
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.14, d * 0.91, h * 0.15),
        MaterialCache.getComponentMaterial(0x78350F, 0.5, 0.05)
      );
      band.position.set(ctx.centerX - w * 0.34, ctx.centerY, h + 0.08);
      g.add(band);
      return {
        group: g,
        family: 'capacitor_tantalum',
        dimensions: { width: w, depth: d, height: h },
      };
    }

    const isSmdElectrolytic =
      !hasThruHole &&
      (matchesIdentity('cp_elec', 'electrolytic', 'al_elec') ||
        (fpName.includes('cp_') && !matchesIdentity('tantalum', 'eia')) ||
        descrText.includes('aluminium electrolytic') ||
        descrText.includes('aluminum electrolytic'));

    if (isSmdElectrolytic) {
      const g = new THREE.Group();
      const baseW = Math.max(2.6, ctx.bodyW);
      const baseD = Math.max(2.6, ctx.bodyD);
      let canDiam = Math.min(baseW, baseD) * 0.90;
      let totalH = Math.max(3.6, Math.min(12.0, canDiam * 1.65));

      const dimMatch = (fpName + ' ' + modelName).match(/(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)/);
      if (dimMatch) {
        const parsedD = parseFloat(dimMatch[1]);
        const parsedH = parseFloat(dimMatch[2]);
        if (Number.isFinite(parsedD) && parsedD >= 1.8 && parsedD <= 20) canDiam = parsedD;
        if (Number.isFinite(parsedH) && parsedH >= 2.0 && parsedH <= 22) totalH = parsedH;
      }

      const baseH = 0.46;
      const canH = Math.max(1.5, totalH - baseH);
      const canR = canDiam / 2;

      let padAngle = 0;
      if (effectivePads.length >= 2) {
        const p1 = { x: effectivePads[0].x, y: -effectivePads[0].y };
        const p2 = { x: effectivePads[1].x, y: -effectivePads[1].y };
        padAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      }

      const capGroup = new THREE.Group();
      capGroup.position.set(ctx.centerX, ctx.centerY, 0);
      capGroup.rotation.z = padAngle;

      const hw = baseW / 2;
      const hd = baseD / 2;
      const ch = Math.min(hw, hd) * 0.35;
      const baseShape = new THREE.Shape();
      baseShape.moveTo(-hw + ch, -hd);
      baseShape.lineTo(hw, -hd);
      baseShape.lineTo(hw, hd);
      baseShape.lineTo(-hw + ch, hd);
      baseShape.lineTo(-hw, hd - ch);
      baseShape.lineTo(-hw, -hd + ch);
      baseShape.closePath();

      const plasticBaseMat = MaterialCache.getComponentMaterial(0x18181B, 0.55, 0.06);
      const baseMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(baseShape, { depth: baseH, bevelEnabled: false }),
        plasticBaseMat
      );
      baseMesh.castShadow = true;
      capGroup.add(baseMesh);

      const alumMat = MaterialCache.getComponentMaterial(0xE2E8F0, 0.22, 0.88);
      const crimpMat = MaterialCache.getComponentMaterial(0xCBD5E1, 0.26, 0.85);
      const cathodeMarkMat = MaterialCache.getComponentMaterial(0x18181B, 0.50, 0.08);

      const lowerCanH = Math.min(0.6, canH * 0.16);
      const mainCanH = canH - lowerCanH;
      const lowerCan = new THREE.Mesh(
        new THREE.CylinderGeometry(canR * 0.96, canR, lowerCanH, 28).rotateX(Math.PI / 2),
        crimpMat
      );
      lowerCan.position.set(0, 0, baseH + lowerCanH / 2);
      capGroup.add(lowerCan);

      const upperCan = new THREE.Mesh(
        new THREE.CylinderGeometry(canR * 0.98, canR * 0.96, mainCanH, 28).rotateX(Math.PI / 2),
        alumMat
      );
      upperCan.position.set(0, 0, baseH + lowerCanH + mainCanH / 2);
      upperCan.castShadow = true;
      capGroup.add(upperCan);

      const topMarkShape = new THREE.Shape();
      topMarkShape.moveTo(canR * 0.05, -canR * 0.92);
      topMarkShape.absarc(0, 0, canR * 0.92, -Math.PI * 0.42, Math.PI * 0.42, false);
      topMarkShape.closePath();
      const topMark = new THREE.Mesh(
        new THREE.ExtrudeGeometry(topMarkShape, { depth: 0.04, bevelEnabled: false }),
        cathodeMarkMat
      );
      topMark.position.set(0, 0, totalH);
      capGroup.add(topMark);

      g.add(capGroup);

      for (const p of effectivePads) {
        const tab = new THREE.Mesh(
          new THREE.BoxGeometry(Math.min(1.1, p.width || 0.7), Math.min(0.9, p.height || 0.5), 0.22),
          pinMat
        );
        tab.position.set(p.x, -p.y, 0.11);
        g.add(tab);
      }

      return {
        group: g,
        family: 'capacitor_smd_electrolytic',
        dimensions: { width: baseW, depth: baseD, height: totalH },
      };
    }

    const { group, width, depth, height } = buildSmdChip(ctx, 0.75, PALETTE_3D.components.ceramicTan, true);
    return {
      group,
      family: 'capacitor_smd',
      dimensions: { width, depth, height },
    };
  }

  if (ref.startsWith('L') || ref.startsWith('FB') || ref.startsWith('F') || matches('inductor', 'choke', 'ferrite', 'fuse')) {
    if (hasSMD && !hasThruHole && Math.max(ctx.bodyW, ctx.bodyD) <= 3.6 && effectivePads.length === 2) {
      const { group, width, depth, height } = buildSmdChip(ctx, 0.85, 0x27272A, true);
      return {
        group,
        family: 'inductor_or_fuse',
        dimensions: { width, depth, height },
      };
    }

    const g = new THREE.Group();
    const w = Math.max(1.2, ctx.bodyW);
    const d = Math.max(1.2, ctx.bodyD);
    const h = Math.min(4.8, Math.max(1.4, Math.min(w, d) * 0.48));
    const coreMat = MaterialCache.getComponentMaterial(0x27272A, 0.52, 0.14);
    const ringMat = MaterialCache.getComponentMaterial(0x3F3F46, 0.42, 0.20);
    const shape = createRoundedRectShape(w, d, Math.min(w, d) * 0.14);
    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }),
      coreMat
    );
    mesh.position.set(ctx.centerX, ctx.centerY, 0.06);
    mesh.castShadow = true;
    g.add(mesh);

    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.min(w, d) * 0.34, Math.min(w, d) * 0.34, 0.12, 24).rotateX(Math.PI / 2),
      ringMat
    );
    drum.position.set(ctx.centerX, ctx.centerY, h + 0.08);
    g.add(drum);

    for (const p of effectivePads) {
      const term = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(1.5, p.width || 0.8), Math.min(1.5, p.height || 0.8), 0.25),
        pinMat
      );
      term.position.set(p.x, -p.y, 0.125);
      g.add(term);
    }

    return {
      group: g,
      family: 'inductor_or_fuse',
      dimensions: { width: w, depth: d, height: h },
    };
  }

  const hasLedToken =
    fpName.startsWith('led') ||
    matchesIdentity('led_', 'led-', '_led', '0805_led', '0603_led', 'ws2812') ||
    /\bled\b/i.test(`${fpName} ${tagsText} ${descrText} ${value}`);
  if (ref.startsWith('D') || matchesIdentity('diode', 'schottky', 'zener') || hasLedToken) {
    const isLed = hasLedToken;
    const ledColor = inferLedColor(ref, value, fpName);

    if (isLed && hasThruHole) {
      const g = new THREE.Group();
      const ledR = matches('3mm') ? 1.5 : 2.5;
      const ledH = matches('3mm') ? 4.5 : 7.0;
      const ledMat = MaterialCache.getComponentMaterial(ledColor, 0.18, 0.05);
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(ledR, ledR, ledH - ledR, 18).rotateX(Math.PI / 2),
        ledMat
      );
      cyl.position.set(ctx.centerX, ctx.centerY, (ledH - ledR) / 2 + 0.4);
      g.add(cyl);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(ledR, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2),
        ledMat
      );
      dome.position.set(ctx.centerX, ctx.centerY, ledH - ledR + 0.4);
      g.add(dome);
      return {
        group: g,
        family: 'led_thru_hole',
        dimensions: { width: ledR * 2, depth: ledR * 2, height: ledH },
      };
    }

    if (isLed) {
      const g = new THREE.Group();
      const carrierTh = 0.28;
      const { group: baseChip, width, depth, height } = buildSmdChip(
        ctx,
        carrierTh,
        0xF8FAFC,
        false,
        carrierTh
      );
      g.add(baseChip);

      let padAngle = 0;
      if (effectivePads.length >= 2) {
        const p1 = { x: effectivePads[0].x, y: -effectivePads[0].y };
        const p2 = { x: effectivePads[1].x, y: -effectivePads[1].y };
        padAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      } else if (ctx.padSpanY > ctx.padSpanX) {
        padAngle = Math.PI / 2;
      }

      const lensH = Math.min(0.48, Math.max(0.28, Math.min(width, depth) * 0.40));
      const lensGroup = new THREE.Group();
      lensGroup.position.set(ctx.centerX, ctx.centerY, height);
      lensGroup.rotation.z = padAngle;

      const emitterCore = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.22, depth * 0.30, lensH * 0.28),
        MaterialCache.getComponentMaterial(PALETTE_3D.components.connectorGold, 0.25, 0.85)
      );
      emitterCore.position.set(0, 0, lensH * 0.14);
      lensGroup.add(emitterCore);

      const lens = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.48, depth * 0.74, lensH),
        new THREE.MeshStandardMaterial({
          color: ledColor,
          roughness: 0.16,
          metalness: 0.04,
          transparent: true,
          opacity: 0.84,
        })
      );
      lens.position.set(0, 0, lensH / 2);
      lensGroup.add(lens);
      g.add(lensGroup);

      return {
        group: g,
        family: 'led_smd',
        dimensions: { width, depth, height: height + lensH },
      };
    }

    const { group, width, depth, height } = buildSmdChip(ctx, 0.85, PALETTE_3D.components.icEpoxy, false);

    if (effectivePads.length >= 1) {
      const kPad = effectivePads[0];
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.25, width * 0.12), depth * 0.85, 0.05),
        pinMat
      );
      stripe.position.set(
        ctx.centerX + (kPad.x - ctx.centerX) * 0.45,
        ctx.centerY + (-kPad.y - ctx.centerY) * 0.45,
        height + 0.01
      );
      group.add(stripe);
    }
    return {
      group,
      family: 'diode_smd',
      dimensions: { width, depth, height },
    };
  }

  if (ref.startsWith('SW') || matchesIdentity('switch', 'button', 'tact', 'spdt', 'dpdt', 'pcm12', 'kmr2', 'b3u')) {
    const g = new THREE.Group();
    const steelMat = MaterialCache.getComponentMaterial(0xCBD5E1, 0.24, 0.88);
    const swW = Math.max(2.5, ctx.bodyW);
    const swD = Math.max(2.0, ctx.bodyD);

    if (matchesIdentity('spdt', 'dpdt', 'slide', 'pcm12', 'msk12')) {
      const swH = 1.45;
      const body = new THREE.Mesh(new THREE.BoxGeometry(swW, swD, swH), steelMat);
      body.position.set(ctx.centerX, ctx.centerY, swH / 2 + 0.05);
      body.castShadow = true;
      g.add(body);

      const base = new THREE.Mesh(new THREE.BoxGeometry(swW * 0.96, swD * 0.96, 0.4), icEpoxyMat);
      base.position.set(ctx.centerX, ctx.centerY, 0.2);
      g.add(base);

      const alongX = swW >= swD;
      const knob = new THREE.Mesh(
        new THREE.BoxGeometry(alongX ? 1.5 : 1.3, alongX ? 1.3 : 1.5, 1.1),
        icEpoxyMat
      );
      knob.position.set(
        ctx.centerX + (alongX ? -0.6 : 0),
        ctx.centerY + (alongX ? 0 : -swD / 2 - 0.55),
        swH * 0.52
      );
      g.add(knob);

      for (const p of effectivePads) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.35), pinMat);
        leg.position.set(p.x, -p.y, 0.175);
        g.add(leg);
      }

      return {
        group: g,
        family: 'switch_slide',
        dimensions: { width: swW, depth: swD, height: swH + 0.05 },
      };
    }

    const isCompactSmdPush = !hasThruHole && Math.min(swW, swD) <= 4.5;
    const swH = isCompactSmdPush ? 1.35 : 2.5;
    const btnH = isCompactSmdPush ? 0.55 : 1.0;

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(swW, swD, swH),
      MaterialCache.getComponentMaterial(isCompactSmdPush ? 0xE2E8F0 : PALETTE_3D.components.icEpoxy, 0.46, 0.08)
    );
    base.position.set(ctx.centerX, ctx.centerY, swH / 2 + 0.04);
    base.castShadow = true;
    g.add(base);

    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(swW + 0.06, swD + 0.06, 0.16),
      steelMat
    );
    bracket.position.set(ctx.centerX, ctx.centerY, swH + 0.04);
    g.add(bracket);

    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.min(swW, swD) * 0.28, Math.min(swW, swD) * 0.28, btnH, 18).rotateX(Math.PI / 2),
      MaterialCache.getComponentMaterial(PALETTE_3D.components.switchActuator, 0.45, 0.1)
    );
    btn.position.set(ctx.centerX, ctx.centerY, swH + btnH / 2 + 0.05);
    g.add(btn);

    for (const p of effectivePads) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.45), pinMat);
      leg.position.set(p.x, -p.y, 0.22);
      g.add(leg);
    }

    return {
      group: g,
      family: 'switch',
      dimensions: { width: swW, depth: swD, height: swH + btnH + 0.05 },
    };
  }

  if (matchesIdentity('sot-223', 'sot223', 'to-252', 'dpak', 'to-263', 'd2pak', 'sot-89', 'sot89')) {
    const { group, height } = buildTabRegulator(ctx, icEpoxyMat, pinMat);
    return {
      group,
      family: 'ic_tab_regulator',
      dimensions: { width: ctx.bodyW, depth: ctx.bodyD, height },
    };
  }

  const isLQFP = matchesIdentity('lqfp', 'tqfp', 'pqfp', 'qfp');
  const isQFN = matchesIdentity('qfn', 'dfn', 'mlf', 'lga', 'bga', 'microqfn');
  const isSOIC = matchesIdentity('soic', 'sop', 'tssop', 'ssop', 'msop', 'sot');

  if (
    ref.startsWith('U') ||
    ref.startsWith('IC') ||
    ref.startsWith('Q') ||
    isLQFP ||
    isQFN ||
    isSOIC
  ) {
    const g = new THREE.Group();
    const hasFabBounds = Boolean(
      fp.fabBounds &&
      fp.fabBounds.maxX - fp.fabBounds.minX >= 0.5 &&
      fp.fabBounds.maxY - fp.fabBounds.minY >= 0.5
    );

    let bodyW = isQFN || hasFabBounds ? Math.max(1.0, ctx.bodyW) : Math.max(1.2, ctx.padSpanX * 0.65);
    let bodyD = isQFN || hasFabBounds ? Math.max(1.0, ctx.bodyD) : Math.max(1.2, ctx.padSpanY * 0.65);

    if (!isQFN && effectivePads.length >= 2) {
      let minHorizPadDist = Infinity;
      let minVertPadDist = Infinity;
      for (const p of effectivePads) {
        const dx = Math.abs(p.x - ctx.centerX);
        const dy = Math.abs(-p.y - ctx.centerY);
        if (dx >= dy && dx > 0.3) minHorizPadDist = Math.min(minHorizPadDist, dx);
        if (dy > dx && dy > 0.3) minVertPadDist = Math.min(minVertPadDist, dy);
      }
      if (Number.isFinite(minHorizPadDist)) {
        bodyW = Math.min(bodyW, Math.max(0.8, minHorizPadDist * 2 - 0.3));
      }
      if (Number.isFinite(minVertPadDist)) {
        bodyD = Math.min(bodyD, Math.max(0.8, minVertPadDist * 2 - 0.3));
      }
    }

    const height = isLQFP
      ? 1.4
      : isQFN
        ? 0.85
        : matches('tssop', 'ssop', 'msop', 'sot-23', 'sot23')
          ? 1.05
          : 1.4;
    const standoff = isQFN ? 0.04 : 0.12;

    const bodyShape = createRoundedRectShape(bodyW, bodyD, Math.min(bodyW, bodyD) * 0.06);
    const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
      depth: height - 0.1,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
    });
    bodyGeom.translate(ctx.centerX, ctx.centerY, standoff);
    const icBody = new THREE.Mesh(bodyGeom, icEpoxyMat);
    icBody.castShadow = true;
    g.add(icBody);

    const dotR = Math.min(0.32, Math.min(bodyW, bodyD) * 0.11);
    const dot = new THREE.Mesh(
      new THREE.CylinderGeometry(dotR, dotR, 0.04, 12).rotateX(Math.PI / 2),
      MaterialCache.getComponentMaterial(0x52525B, 0.5, 0.1)
    );
    dot.position.set(
      ctx.centerX - bodyW / 2 + dotR * 2.2,
      ctx.centerY + bodyD / 2 - dotR * 2.2,
      standoff + height + 0.02
    );
    g.add(dot);

    if (isQFN) {
      for (const p of effectivePads) {
        const term = new THREE.Mesh(
          new THREE.BoxGeometry(Math.min(0.8, p.width || 0.25), Math.min(0.8, p.height || 0.25), 0.12),
          pinMat
        );
        term.position.set(p.x, -p.y, 0.06);
        g.add(term);
      }
    } else {
      addGullWingLeads(g, effectivePads, ctx.centerX, ctx.centerY, bodyW, bodyD, height, standoff, pinMat);
    }

    return {
      group: g,
      family: isLQFP ? 'ic_lqfp' : isQFN ? 'ic_qfn' : isSOIC ? 'ic_soic' : 'ic_generic',
      dimensions: { width: bodyW, depth: bodyD, height },
    };
  }

  if (effectivePads.length === 0 && (ref.startsWith('G') || matchesIdentity('logo', 'graphic', 'artwork', 'frame'))) {
    return {
      group: new THREE.Group(),
      family: 'mechanical_or_pcb_only',
      dimensions: { width: 0, depth: 0, height: 0 },
    };
  }

  const g = new THREE.Group();
  const w = Math.max(0.8, ctx.bodyW);
  const d = Math.max(0.8, ctx.bodyD);
  const h = Math.min(1.6, Math.max(0.6, Math.min(w, d) * 0.35));
  const bodyShape = createRoundedRectShape(w, d, Math.min(w, d) * 0.06);
  const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
    depth: h - 0.08,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 1,
  });
  bodyGeom.translate(ctx.centerX, ctx.centerY, 0.06);
  const genericBody = new THREE.Mesh(bodyGeom, icEpoxyMat);
  genericBody.castShadow = true;
  g.add(genericBody);

  for (const p of effectivePads) {
    const lead = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(0.8, p.width || 0.35), Math.min(0.8, p.height || 0.35), 0.16),
      pinMat
    );
    lead.position.set(p.x, -p.y, 0.08);
    g.add(lead);
  }

  return {
    group: g,
    family: 'generic_footprint',
    dimensions: { width: w, depth: d, height: h },
  };
}
