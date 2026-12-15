/* =========================================================================
   月泉水晶花园 · 圆形露台环境（纯环境 Map，无模块槽位）
   坐标：米，Y 向上，+Z 为亭子（北），-Z 为入口（南），平台顶面 y=0
   ========================================================================= */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* =============================== 0. 工具 =============================== */
const TAU = Math.PI * 2;
const D = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261127);
const rr = (a, b) => a + rand() * (b - a);

/* =============================== 1. 贴图 =============================== */
function noiseTexture(size = 256, seed = 9) {
  const r = mulberry32(seed);
  const N = 32;
  const grid = new Float32Array(N * N);
  for (let i = 0; i < grid.length; i++) grid[i] = r();
  const at = (x, y) => grid[(((y % N) + N) % N) * N + (((x % N) + N) % N)];
  const smooth = (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  };
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * N * 2, v = (y / size) * N * 2;
      let n = 0.55 * smooth(u, v) + 0.3 * smooth(u * 3.1, v * 3.1) + 0.15 * smooth(u * 7.3, v * 7.3);
      n = clamp(0.32 + n * 0.72 + (r() - 0.5) * 0.08, 0, 1);
      const g = Math.round(n * 255);
      const i = (y * size + x) * 4;
      data[i] = g; data[i + 1] = g; data[i + 2] = g; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  tex.needsUpdate = true;
  return tex;
}

function radialTexture(size = 128, power = 2.4) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = ((x + 0.5) / size) * 2 - 1;
      const dy = ((y + 0.5) / size) * 2 - 1;
      const d = Math.min(1, Math.hypot(dx, dy));
      const a = Math.pow(1 - d, power);
      const i = (y * size + x) * 4;
      data[i] = 255; data[i + 1] = 255; data[i + 2] = 255;
      data[i + 3] = Math.round(clamp(a, 0, 1) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

function rippleTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * 2 - 1;
      const v = ((y + 0.5) / size) * 2 - 1;
      const r = Math.hypot(u, v);
      const ang = Math.atan2(v, u);
      const wob = Math.sin(ang * 5 + r * 7) * 0.5 + Math.sin(ang * 9 - r * 4.5) * 0.28;
      const band = 0.5 + 0.5 * Math.sin((r * 13 + wob) * 2.1);
      const edge = Math.max(0, 1 - r * 0.92);
      const a = Math.pow(band, 7) * edge * edge;
      const i = (y * size + x) * 4;
      data[i] = 205; data[i + 1] = 240; data[i + 2] = 255;
      data[i + 3] = Math.round(clamp(a, 0, 1) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

const stoneTex = noiseTexture(256, 21);
const glowTex = radialTexture(128, 2.6);
const glowSoft = radialTexture(128, 1.5);
const rippleTex = rippleTexture(256);

/* =============================== 2. 场景 =============================== */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101a33);
scene.fog = new THREE.FogExp2(0x22355c, 0.0125);

const camera = new THREE.PerspectiveCamera(41, 16 / 9, 0.1, 400);
camera.position.set(-18.6, 12.6, -21.4);
camera.lookAt(0, 1.15, 0.7);

const root = new THREE.Group();
root.name = 'MoonwellGarden_Environment';
scene.add(root);

/* 光照：冷蓝月光 + 偏冷半球 + 暖金点光 */
const moon = new THREE.DirectionalLight(0xa9c6ff, 2.0);
moon.position.set(-16, 27, -19);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.camera.left = -26;
moon.shadow.camera.right = 26;
moon.shadow.camera.top = 26;
moon.shadow.camera.bottom = -26;
moon.shadow.camera.near = 1;
moon.shadow.camera.far = 80;
moon.shadow.bias = -0.0007;
moon.shadow.normalBias = 0.035;
root.add(moon);
root.add(moon.target);
moon.target.position.set(0, 0, 0);

const hemi = new THREE.HemisphereLight(0x88aaff, 0x1a2036, 0.55);
root.add(hemi);

const rim = new THREE.DirectionalLight(0x5f7fc8, 0.45);
rim.position.set(18, 9, 22);
root.add(rim);
root.add(rim.target);

const warmLights = [
  { p: [0, 2.55, 11.9], i: 16, d: 12 },    // 亭子露台
  { p: [0, 1.15, 0], i: 9, d: 13 },        // 池心
  { p: [0, -0.12, -14.2], i: 7, d: 9 },    // 南落台
  { p: [2.5, 0.85, 9.2], i: 5.5, d: 7 },   // 大台阶东
  { p: [-2.5, 0.85, 9.2], i: 5.5, d: 7 },  // 大台阶西
  { p: [7.0, 1.0, -6.6], i: 5.0, d: 7.5 }, // 环道点缀
  { p: [-7.0, 1.0, -6.6], i: 5.0, d: 7.5 },// 环道点缀
  { p: [7.4, 1.0, 8.4], i: 4.5, d: 7 },    // 环道点缀
  { p: [-7.4, 1.0, 8.4], i: 4.5, d: 7 }    // 环道点缀
];
for (const L of warmLights) {
  const pl = new THREE.PointLight(0xffc98a, L.i, L.d, 2);
  pl.position.set(L.p[0], L.p[1], L.p[2]);
  root.add(pl);
}
const coolPool = new THREE.PointLight(0x58c4ff, 5.5, 12, 2);
coolPool.position.set(0, 1.4, 0);
root.add(coolPool);

/* =============================== 3. 材质 =============================== */
const matStoneV = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.82, metalness: 0.02,
  bumpMap: stoneTex, bumpScale: 0.014, side: THREE.DoubleSide
});
const matStone = new THREE.MeshStandardMaterial({
  color: 0xefe7d6, roughness: 0.8, metalness: 0.02,
  bumpMap: stoneTex, bumpScale: 0.018, side: THREE.DoubleSide
});
const matStoneShade = new THREE.MeshStandardMaterial({
  color: 0xd8ccb5, roughness: 0.87, metalness: 0.02,
  bumpMap: stoneTex, bumpScale: 0.016, side: THREE.DoubleSide
});
const matBasin = new THREE.MeshStandardMaterial({
  color: 0x8fa3ae, roughness: 0.92, metalness: 0.0,
  bumpMap: stoneTex, bumpScale: 0.02, side: THREE.DoubleSide
});
const matSoil = new THREE.MeshStandardMaterial({
  color: 0x3c3654, roughness: 1.0, metalness: 0.0, side: THREE.DoubleSide
});
const matFoliage = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide
});
const matGold = new THREE.MeshStandardMaterial({
  color: 0xc9a24a, roughness: 0.28, metalness: 0.9, side: THREE.DoubleSide
});
const matRune = new THREE.MeshStandardMaterial({
  color: 0x8fe6ff, emissive: 0x3fc0f5, emissiveIntensity: 1.35,
  roughness: 0.32, metalness: 0.0, side: THREE.DoubleSide
});
const matPoolRune = new THREE.MeshStandardMaterial({
  color: 0x7fd4ee, emissive: 0x2f9fd8, emissiveIntensity: 0.85,
  roughness: 0.36, metalness: 0.0, side: THREE.DoubleSide
});
const matLampGlass = new THREE.MeshStandardMaterial({
  color: 0xffe6b8, emissive: 0xffcb7a, emissiveIntensity: 2.6,
  roughness: 0.3, metalness: 0.0, side: THREE.DoubleSide
});
const matGroove = new THREE.MeshStandardMaterial({
  color: 0x6f6656, roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide
});
const matWater = new THREE.MeshPhysicalMaterial({
  color: 0x1f4f9e, roughness: 0.1, metalness: 0.0, transparent: true, opacity: 0.7,
  emissive: 0x2f86c8, emissiveIntensity: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.2,
  side: THREE.DoubleSide, depthWrite: true
});
const matWaterGlow = new THREE.MeshBasicMaterial({
  color: 0x9fe4ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending,
  depthWrite: false, toneMapped: false, side: THREE.DoubleSide
});
const matFlower = new THREE.MeshStandardMaterial({
  color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide
});
const matBaluster = new THREE.MeshStandardMaterial({
  color: 0xefe7d6, roughness: 0.8, metalness: 0.02, side: THREE.DoubleSide
});
const matPetal = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide
});

/* =============================== 4. 构建器 =============================== */
const defs = [];
function def(name, material, collision = true) {
  const d = { name, material, parts: [], collision };
  defs.push(d);
  return d;
}
function prep(geom, color) {
  const g = geom.index ? geom.toNonIndexed() : geom.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const count = g.attributes.position.count;
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  const c = new THREE.Color(color === undefined ? 0xffffff : color);
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  for (const key of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'uv', 'color'].includes(key)) g.deleteAttribute(key);
  }
  return g;
}
function add(d, geom, color) {
  d.parts.push(prep(geom, color));
  return geom;
}
function tint(hex, amount) {
  const c = new THREE.Color(hex);
  const f = 1 + (rand() * 2 - 1) * amount;
  c.multiplyScalar(f);
  return c.getHex();
}

/* ------------------------------ 几何工具 ------------------------------ */
function ringSurface(rIn, rOut, phi0, phi1, y, segs, up = true) {
  const pos = [], nor = [], uv = [], idx = [];
  const ny = up ? 1 : -1;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const phi = phi0 + (phi1 - phi0) * t;
    const c = Math.cos(phi), s = Math.sin(phi);
    pos.push(c * rIn, y, s * rIn); nor.push(0, ny, 0); uv.push(0, t);
    pos.push(c * rOut, y, s * rOut); nor.push(0, ny, 0); uv.push(1, t);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2, b = a + 1, c = a + 2, dd = a + 3;
    if (up) idx.push(a, c, b, b, c, dd);
    else idx.push(a, b, c, b, dd, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function cylBand(rTop, rBot, y0, y1, phi0, phi1, segs) {
  const h = y1 - y0;
  const g = new THREE.CylinderGeometry(rTop, rBot, h, segs, 1, true,
    Math.PI / 2 - phi1, phi1 - phi0);
  g.translate(0, (y0 + y1) / 2, 0);
  return g;
}

function latheArc(profile, phi0, phi1, segs) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, segs, Math.PI / 2 - phi1, phi1 - phi0);
}

function discAt(r, y, up = true, segs = 96) {
  const g = new THREE.CircleGeometry(r, segs);
  g.rotateX(up ? -Math.PI / 2 : Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}

/* 环扇形实体石板（真实分缝 + 侧壁） */
function slabSolid(rIn, rOut, phi0, phi1, yTop, yBot) {
  const shape = new THREE.Shape();
  const segs = Math.max(1, Math.ceil((phi1 - phi0) / 0.09));
  shape.absarc(0, 0, rOut, -phi1, -phi0, false);
  shape.absarc(0, 0, rIn, -phi0, -phi1, true);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.004, yTop - yBot), bevelEnabled: false, curveSegments: segs, steps: 1
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, yBot, 0);
  return geo;
}

/* ZY 平面多边形沿 X 拉伸（台阶 / 栏墙） */
function prismZY(points, x0, x1) {
  const shape = new THREE.Shape();
  points.forEach(([z, y], i) => { if (i === 0) shape.moveTo(z, y); else shape.lineTo(z, y); });
  shape.closePath();
  const depth = Math.abs(x1 - x0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1, steps: 1 });
  geo.rotateY(-Math.PI / 2);
  geo.translate(Math.max(x0, x1), 0, 0);
  return geo;
}

function boxGeo(w, h, d, cx, cy, cz, rotY = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rotY) g.rotateY(rotY);
  g.translate(cx, cy, cz);
  return g;
}

/* =============================== 5. 常量 =============================== */
const R_PLAT = 12.4;
const R_DAIS_IN = 4.95;
const R_DAIS_OUT = 7.85;
const R_BED_IN = 9.62;
const R_BED_OUT = 11.78;
const R_RAIL = 11.92;
const POOL_CURB_OUT = 4.95;
const POOL_CURB_IN = 4.45;
const POOL_TOP = 0.42;
const WATER_Y = 0.30;
const POOL_FLOOR = -0.80;
const DECK_Y = 1.25;

/* =============================== 6. 主体台基 =============================== */
const dPedestal = def('Platform_Pedestal', matStone, true);
const NOTCH_HW = 1.8;     // 南侧台阶开槽半宽
const NOTCH_Z = -11.2;    // 开槽内端

/* 带矩形开槽的圆台轮廓（保证南入口台阶真的穿过台基） */
function notchedShape(r, halfWidth, notchZ, holeR = 0) {
  const shape = new THREE.Shape();
  const edge = Math.sqrt(Math.max(0.01, r * r - halfWidth * halfWidth));
  const aStart = Math.atan2(edge, -halfWidth);
  const aEnd = Math.atan2(edge, halfWidth) + TAU;
  const steps = 100;
  for (let i = 0; i <= steps; i++) {
    const a = aStart + (aEnd - aStart) * (i / steps);
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.lineTo(halfWidth, -notchZ);
  shape.lineTo(-halfWidth, -notchZ);
  shape.closePath();
  if (holeR > 0) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, holeR, 0, TAU, true);
    shape.holes.push(hole);
  }
  return shape;
}
function notchedTier(r, yBot, yTop, chamfer, holeR = 0) {
  const bodyH = (yTop - yBot) - chamfer;
  const g1 = new THREE.ExtrudeGeometry(notchedShape(r, NOTCH_HW, NOTCH_Z, holeR), {
    depth: bodyH, bevelEnabled: false, curveSegments: 1, steps: 1
  });
  g1.rotateX(-Math.PI / 2);
  g1.translate(0, yBot, 0);
  add(dPedestal, g1, tint(0xefe7d6, 0.012));
  const g2 = new THREE.ExtrudeGeometry(notchedShape(r - 0.09, NOTCH_HW, NOTCH_Z, holeR), {
    depth: chamfer, bevelEnabled: false, curveSegments: 1, steps: 1
  });
  g2.rotateX(-Math.PI / 2);
  g2.translate(0, yTop - chamfer, 0);
  add(dPedestal, g2, tint(0xe9e0cd, 0.012));
}
/* 上部两层为水池留出圆形洞口 */
notchedTier(13.4, -1.60, -1.06, 0.07);
notchedTier(12.9, -1.06, -0.55, 0.06, 4.46);
notchedTier(12.4, -0.55, -0.06, 0.055, 4.46);
/* 底面封板，保证放在山地上平整 */
add(dPedestal, discAt(13.38, -1.601, false, 120), 0xe6dcc8);

/* 石壁雕刻细线（颈线） */
const dLines = def('Platform_CarvedLines', matStoneShade, false);
add(dLines, cylBand(12.402, 12.402, -0.34, -0.30, 0, TAU, 120), 0xcabda6);
add(dLines, cylBand(12.902, 12.902, -0.80, -0.76, 0, TAU, 120), 0xcabda6);
add(dLines, cylBand(13.402, 13.402, -1.34, -1.30, 0, TAU, 120), 0xcabda6);

/* =============================== 7. 台面铺装 =============================== */
const dPave = def('Terrace_Paving', matStoneV, true);

function paveBand(rIn, rOut, yTop, thickness, divisions, colorBase, gapMeters = 0.014, skipFn = null) {
  const step = TAU / divisions;
  const rMid = (rIn + rOut) / 2;
  const gapAng = gapMeters / rMid;
  for (let i = 0; i < divisions; i++) {
    const p0 = i * step + gapAng * 0.5;
    const p1 = (i + 1) * step - gapAng * 0.5;
    if (skipFn) {
      const corners = [[rIn, p0], [rIn, p1], [rOut, p0], [rOut, p1]];
      if (corners.some(([rq, aq]) => skipFn(Math.cos(aq) * rq, Math.sin(aq) * rq))) continue;
    }
    const col = tint(colorBase, 0.065);
    add(dPave, slabSolid(rIn, rOut, p0, p1, yTop + rr(-0.0015, 0.0015), yTop - thickness), col);
  }
}
const inStairMouth = (x, z) => z < -11.15 && Math.abs(x) < 2.3;
paveBand(7.855, 9.6, 0, 0.06, 84, 0xdccfb5);
paveBand(9.6, 11.1, 0, 0.06, 48, 0xd6c8ad);
paveBand(11.1, 12.33, 0, 0.06, 44, 0xd6c8ad, 0.014, inStairMouth);
/* 南入口台阶两侧的台唇石带 */
add(dPave, boxGeo(0.68, 0.07, 1.06, 2.10, -0.032, -11.62), 0xe6dbc4);
add(dPave, boxGeo(0.68, 0.07, 1.06, -2.10, -0.032, -11.62), 0xe6dbc4);
add(dPave, boxGeo(3.74, 0.07, 0.18, 0, -0.032, -11.12), 0xeadfc8);
/* 台面外缘倒角 */
add(dPave, cylBand(12.33, 12.4, -0.06, 0.0, 0, TAU, 120), 0xd3c6ad);
/* 环道与环廊的接缝压条 */
add(dPave, ringSurface(7.90, 7.92, 0, TAU, 0.004, 160), 0xbdb098);

/* 7.2 符文环廊台面：r 4.95 → 7.85，顶面 y=0.02（8 个扇区、径向凹槽） */
const daisBands = [
  [R_DAIS_IN, 6.26, 0xefe7d6],
  [6.44, 7.26, 0xece4d1],
  [7.44, R_DAIS_OUT, 0xf2ead9]
];
const SECTORS = 8;
const radialGap = 0.15;
for (const [r0, r1, base] of daisBands) {
  const rMid = (r0 + r1) / 2;
  const gapAng = radialGap / rMid;
  for (let s = 0; s < SECTORS; s++) {
    const a0 = s * (TAU / SECTORS) + gapAng * 0.5;
    const a1 = (s + 1) * (TAU / SECTORS) - gapAng * 0.5;
    const arc = (a1 - a0) * rMid;
    const count = Math.max(1, Math.round(arc / 0.66));
    const step = (a1 - a0) / count;
    const seam = 0.013 / rMid;
    for (let i = 0; i < count; i++) {
      const p0 = a0 + i * step + seam * 0.5;
      const p1 = a0 + (i + 1) * step - seam * 0.5;
      add(dPave, slabSolid(r0, r1, p0, p1, 0.02 + rr(-0.0015, 0.0015), -0.06), tint(base, 0.06));
    }
  }
}
/* 环廊外缘倒角 */
add(dPave, cylBand(7.86, 7.9, 0.0, 0.02, 0, TAU, 128), 0xe6dcc8);

/* 7.3 环廊凹槽底（暗色石槽） */
const dGroove = def('RuneRing_Grooves', matGroove, false);
for (const r of [6.35, 7.35]) {
  add(dGroove, ringSurface(r - 0.095, r + 0.095, 0, TAU, 0.006, 160), 0x6f6656);
  add(dGroove, ringSurface(r - 0.095, r - 0.075, 0, TAU, 0.02, 160), 0x8d8472);
  add(dGroove, ringSurface(r + 0.075, r + 0.095, 0, TAU, 0.02, 160), 0x8d8472);
}
for (let s = 0; s < SECTORS; s++) {
  const a = s * (TAU / SECTORS);
  add(dGroove, slabSolid(5.5, 7.78, a - 0.075 / 6.8, a + 0.075 / 6.8, 0.006, 0.0), 0x6f6656);
}

/* 7.4 符文：2 圈同心环 + 8 条放射线（嵌在凹槽内） */
const dRune = def('RuneRing_Glow', matRune, false);
for (const r of [6.35, 7.35]) {
  add(dRune, ringSurface(r - 0.035, r + 0.035, 0, TAU, 0.014, 200), 0x9beeff);
  const count = 56;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + (r > 7 ? 0.05 : 0);
    const len = i % 3 === 0 ? 0.14 : 0.075;
    add(dRune, ringSurface(r - 0.075, r + 0.075, a, a + len / r, 0.0125, 3), 0x8fe6ff);
  }
}
for (let s = 0; s < SECTORS; s++) {
  const a = s * (TAU / SECTORS);
  add(dRune, ringSurface(5.52, 7.80, a - 0.03 / 7, a + 0.03 / 7, 0.015, 12), 0x9beeff);
  add(dRune, ringSurface(7.70, 7.78, a - 0.075 / 7.7, a + 0.075 / 7.7, 0.0145, 2), 0xc4f4ff);
}
/* 环廊内缘一圈细符文 */
add(dRune, ringSurface(5.47, 5.50, 0, TAU, 0.017, 200), 0x7fdcff);

/* 7.5 金色镶边（环道外圈 + 池畔内圈） */
const dGold = def('Terrace_GoldInlay', matGold, false);
add(dGold, ringSurface(12.16, 12.21, 0, TAU, 0.008, 200), 0xc9a24a);
add(dGold, ringSurface(9.63, 9.67, 0, TAU, 0.008, 180), 0xc08f3e);
add(dGold, ringSurface(4.96, 5.0, 0, TAU, 0.023, 160), 0xc9a24a);

/* =============================== 8. 中央水晶池 =============================== */
const dPool = def('Pool_Curb', matStone, true);
add(dPool, cylBand(POOL_CURB_OUT, POOL_CURB_OUT, -0.06, 0.36, 0, TAU, 140), 0xefe7d6);
add(dPool, cylBand(POOL_CURB_OUT - 0.08, POOL_CURB_OUT, 0.36, POOL_TOP, 0, TAU, 140), 0xf4ecdb);
add(dPool, ringSurface(POOL_CURB_IN + 0.08, POOL_CURB_OUT - 0.08, 0, TAU, POOL_TOP, 160), 0xf6eedd);
add(dPool, cylBand(POOL_CURB_IN + 0.08, POOL_CURB_IN, 0.36, POOL_TOP, 0, TAU, 140), 0xe3d9c5);
add(dPool, ringSurface(POOL_CURB_IN, POOL_CURB_OUT, 0, TAU, -0.06, 120, false), 0xd8ccb5);
/* 池沿石缝 */
for (let s = 0; s < 16; s++) {
  const a = s * (TAU / 16) + 0.09;
  add(dPool, cylBand(4.952, 4.952, 0.05, 0.33, a - 0.0025, a + 0.0025, 2), 0xc9bda5);
  add(dPool, ringSurface(4.6, 4.85, a - 0.0035, a + 0.0035, 0.421, 2), 0xd6c9b1);
}

/* 池壁与池底（不可走） */
const dBasin = def('Pool_Basin', matBasin, false);
add(dBasin, cylBand(POOL_CURB_IN, POOL_CURB_IN, POOL_FLOOR, 0.37, 0, TAU, 140), 0x8fa3ae);
add(dBasin, discAt(POOL_CURB_IN, POOL_FLOOR, true, 140), 0x8198a5);
add(dBasin, cylBand(POOL_CURB_IN - 0.05, POOL_CURB_IN - 0.05, POOL_FLOOR, POOL_FLOOR + 0.05, 0, TAU, 140), 0x778f9d);

/* 池底符文 */
const dPoolRune = def('Pool_Runes', matPoolRune, false);
for (const r of [1.05, 1.95, 2.95, 3.75]) {
  add(dPoolRune, ringSurface(r - 0.05, r + 0.05, 0, TAU, POOL_FLOOR + 0.012, 120), 0x8fe6ff);
}
for (let s = 0; s < 8; s++) {
  const a = s * (TAU / 8);
  add(dPoolRune, ringSurface(0.75, 3.95, a - 0.012, a + 0.012, POOL_FLOOR + 0.012, 14), 0x8fe6ff);
}
add(dPoolRune, discAt(0.55, POOL_FLOOR + 0.014, true, 48), 0xa9efff);
/* 池壁竖向符文条 */
for (let s = 0; s < 16; s++) {
  const a = s * (TAU / 16) + 0.12;
  const w = 0.045 / 2 / 4.435;
  add(dPoolRune, cylBand(4.435, 4.435, POOL_FLOOR + 0.14, -0.10, a - w, a + w, 2), 0x67d8ff);
}
add(dPoolRune, cylBand(4.437, 4.437, -0.46, -0.42, 0, TAU, 120), 0x67d8ff);

/* 水面 */
const dWater = def('Pool_Water', matWater, false);
add(dWater, discAt(4.45, WATER_Y, true, 140), 0x3f86e8);
add(dWater, discAt(4.43, WATER_Y - 0.03, true, 120), 0x2b64bc);

/* 水面涟漪（叠加层） */
const waterRipples = new THREE.Mesh(new THREE.CircleGeometry(4.44, 128), new THREE.MeshStandardMaterial({
  color: 0x0a1a24, emissive: 0x9fe4ff, emissiveIntensity: 1.05,
  map: rippleTex, transparent: true, opacity: 0.32,
  roughness: 1.0, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide
}));
waterRipples.rotation.x = -Math.PI / 2;
waterRipples.position.y = WATER_Y + 0.012;
waterRipples.name = 'Pool_RippleOverlay';
waterRipples.userData.collision = false;
root.add(waterRipples);

/* 池沿上的金色月纹刻线 */
add(dGold, ringSurface(4.70, 4.735, 0, TAU, 0.424, 160), 0xc9a24a);
for (let s = 0; s < 8; s++) {
  const a = s * (TAU / 8) + 0.2;
  add(dGold, ringSurface(4.60, 4.84, a - 0.0018, a + 0.0018, 0.423, 3), 0xc9a24a);
}

/* =============================== 9. 花圃 =============================== */
function bedAllowed(phi, r) {
  const halfPav = Math.asin(Math.min(1, 2.5 / r));
  if (Math.abs(wrap(phi)) < halfPav) return false;
  if (Math.abs(wrap(phi - Math.PI)) < halfPav) return false;
  if (Math.abs(wrap(phi - 62 * D)) < 16 * D) return false;
  if (Math.abs(wrap(phi + 62 * D)) < 16 * D) return false;
  const halfSpill = Math.asin(Math.min(1, 0.64 / r));
  if (Math.abs(wrap(phi - Math.PI / 2)) < halfSpill) return false;
  if (Math.abs(wrap(phi + Math.PI / 2)) < halfSpill) return false;
  return true;
}
function bedRanges(r, steps = 1440) {
  const flags = [];
  for (let i = 0; i < steps; i++) flags.push(bedAllowed(((i + 0.5) / steps) * TAU, r));
  let startIdx = flags.indexOf(false);
  if (startIdx < 0) return [[0, TAU]];
  const ranges = [];
  let i = 0;
  while (i < steps) {
    const idx = (startIdx + i) % steps;
    if (flags[idx]) {
      let j = i;
      while (j < steps && flags[(startIdx + j) % steps]) j++;
      ranges.push([((startIdx + i) / steps) * TAU, ((startIdx + j) / steps) * TAU]);
      i = j;
    } else i++;
  }
  return ranges;
}
const bedArcs = bedRanges(10.7);

/* 9.1 花圃内/外矮石缘 */
const dBedEdge = def('FlowerBed_Edging', matStone, true);
const edgeProfiles = [
  [[9.62, -0.02], [9.62, 0.18], [9.66, 0.24], [9.80, 0.24], [9.80, -0.02]],
  [[11.60, -0.02], [11.60, 0.18], [11.64, 0.24], [11.78, 0.24], [11.78, -0.02]]
];
for (const prof of edgeProfiles) {
  for (const [a0, a1] of bedArcs) {
    if (a1 - a0 < 0.02) continue;
    add(dBedEdge, latheArc(prof, a0 + 0.004, a1 - 0.004, Math.max(8, Math.ceil((a1 - a0) * 46))), 0xefe7d6);
  }
  for (const [a0, a1] of bedArcs) {
    for (const a of [a0, a1]) {
      const rMid = prof[0][0] + 0.09;
      add(dBedEdge, boxGeo(0.21, 0.28, 0.21, Math.cos(a) * rMid, 0.14, Math.sin(a) * rMid, -a), 0xf3ebda);
      add(dBedEdge, boxGeo(0.25, 0.045, 0.25, Math.cos(a) * rMid, 0.30, Math.sin(a) * rMid, -a), 0xe9dfca);
    }
  }
}

/* 9.2 花圃土壤 + 植被地毯 */
const dBedSoil = def('FlowerBed_Soil', matSoil, false);
const dFoliage = def('FlowerBed_Foliage', matFoliage, false);
for (const [a0, a1] of bedArcs) {
  if (a1 - a0 < 0.02) continue;
  add(dBedSoil, slabSolid(R_BED_IN + 0.02, R_BED_OUT - 0.02, a0, a1, 0.185, -0.02), 0x3c3654);
  const nr = 9;
  const na = Math.max(8, Math.ceil((a1 - a0) * R_BED_OUT / 0.26));
  const pos = [], col = [], idx = [], uv = [];
  const cA = new THREE.Color(0x3b4568), cB = new THREE.Color(0x5a4b85), cC = new THREE.Color(0x3e5470);
  for (let j = 0; j <= nr; j++) {
    const rt = j / nr;
    const r = R_BED_IN + 0.05 + rt * (R_BED_OUT - R_BED_IN - 0.10);
    for (let i = 0; i <= na; i++) {
      const t = i / na;
      const phi = a0 + (a1 - a0) * t;
      const edge = Math.sin(rt * Math.PI);
      const h = 0.20 + 0.055 * Math.abs(Math.sin(phi * 37.3 + rt * 12.1))
        + 0.035 * Math.abs(Math.sin(phi * 91.7 - rt * 21.3)) + 0.02 * edge;
      pos.push(Math.cos(phi) * r, h, Math.sin(phi) * r);
      const mix = 0.5 + 0.5 * Math.sin(phi * 23.0 + rt * 9.0);
      const c = cA.clone().lerp(cB, mix * 0.75).lerp(cC, Math.abs(Math.sin(phi * 57.0)) * 0.4);
      col.push(c.r, c.g, c.b);
      uv.push(t, rt);
    }
  }
  for (let j = 0; j < nr; j++) {
    for (let i = 0; i < na; i++) {
      const a = j * (na + 1) + i;
      const b = a + 1;
      const c = a + na + 1;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  fg.setIndex(idx);
  fg.computeVertexNormals();
  dFoliage.parts.push(fg);
}

/* 9.3 花簇：先建成小簇几何，再逐个烘焙成静态合并网格（不用实例化节点） */
function flowerTuftGeometry() {
  const parts = [];
  for (let f = 0; f < 3; f++) {
    const ox = f === 0 ? 0 : rr(-0.075, 0.075);
    const oz = f === 0 ? 0 : rr(-0.075, 0.075);
    const h = f === 0 ? 0.13 : rr(0.08, 0.16);
    const stem = new THREE.CylinderGeometry(0.006, 0.008, h, 3, 1, true);
    stem.translate(ox, h / 2, oz);
    parts.push(stem);
    for (let k = 0; k < 4; k++) {
      const g = new THREE.PlaneGeometry(0.09, 0.055, 1, 1);
      g.translate(0, 0.034, 0.004);
      g.rotateX(-0.5);
      g.rotateY((k / 4) * TAU + rand() * 0.25);
      g.translate(ox, h, oz);
      parts.push(g);
    }
  }
  const geos = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of geos) {
    for (const key of Object.keys(g.attributes)) {
      if (!['position', 'normal'].includes(key)) g.deleteAttribute(key);
    }
  }
  return mergeGeometries(geos, false);
}

/* 把局部几何按矩阵列表烘焙成一个大网格 */
function bakeGeometry(baseGeo, list, withColor) {
  const P = baseGeo.attributes.position.array;
  const N = baseGeo.attributes.normal.array;
  const vc = baseGeo.attributes.position.count;
  const total = vc * list.length;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const col = withColor ? new Float32Array(total * 3) : null;
  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  for (let k = 0; k < list.length; k++) {
    const m = list[k].matrix;
    const c = list[k].color;
    nm.getNormalMatrix(m);
    for (let i = 0; i < vc; i++) {
      const o = (k * vc + i) * 3;
      v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(m);
      pos[o] = v.x; pos[o + 1] = v.y; pos[o + 2] = v.z;
      v.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).applyMatrix3(nm).normalize();
      nor[o] = v.x; nor[o + 1] = v.y; nor[o + 2] = v.z;
      if (col) { col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

const flowerGeo = flowerTuftGeometry();
const FLOWER_COUNT = 1650;
const flowerList = [];
const fMat = new THREE.Matrix4();
const fQuat = new THREE.Quaternion();
const fPos = new THREE.Vector3();
const fScale = new THREE.Vector3();
const fColor = new THREE.Color();
let guard = 0;
while (flowerList.length < FLOWER_COUNT && guard < FLOWER_COUNT * 40) {
  guard++;
  const phi = rand() * TAU;
  const r = Math.sqrt(rr(R_BED_IN * R_BED_IN, R_BED_OUT * R_BED_OUT));
  if (!bedAllowed(phi, r)) continue;
  if (r < R_BED_IN + 0.10 || r > R_BED_OUT - 0.10) continue;
  fPos.set(Math.cos(phi) * r, rr(0.185, 0.265), Math.sin(phi) * r);
  fQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * TAU);
  const s = rr(0.9, 1.55);
  fScale.set(s, rr(0.95, 1.7), s);
  fMat.compose(fPos, fQuat, fScale);
  const p = rand();
  if (p < 0.07) fColor.setHex(0xfffdf6);
  else if (p < 0.55) fColor.setHex(0x8e6bd6);
  else if (p < 0.9) fColor.setHex(0xa98be8);
  else fColor.setHex(0xc7b6f2);
  fColor.multiplyScalar(rr(0.86, 1.12));
  flowerList.push({ matrix: fMat.clone(), color: fColor.clone() });
}
const flowers = new THREE.Mesh(bakeGeometry(flowerGeo, flowerList, true), matFlower);
flowers.name = 'FlowerBed_Flowers';
flowers.userData.collision = false;
flowers.castShadow = false;
flowers.receiveShadow = true;
root.add(flowers);

/* 花圃里零星的小卵石 */
const dPebble = def('FlowerBed_Pebbles', matStoneShade, false);
for (let i = 0; i < 55; i++) {
  const phi = rand() * TAU;
  const r = rr(R_BED_IN + 0.2, R_BED_OUT - 0.2);
  if (!bedAllowed(phi, r)) continue;
  const s = rr(0.028, 0.065);
  add(dPebble, new THREE.DodecahedronGeometry(s, 0)
    .translate(Math.cos(phi) * r, 0.235, Math.sin(phi) * r), tint(0xc9c2d4, 0.06));
}

/* =============================== 10. 树池 =============================== */
const dTreePits = def('TreePits', matStone, true);
const dTreeSoil = def('TreePit_Soil', matSoil, false);
const treePitProfile = [[0.80, -0.02], [0.80, 0.09], [0.84, 0.12], [0.97, 0.12], [1.0, 0.08], [1.0, -0.02]];
for (const [cx, cz] of [[-6.5, 8.4], [6.5, 8.4]]) {
  const g = latheArc(treePitProfile, 0, TAU, 56);
  g.translate(cx, 0, cz);
  add(dTreePits, g, 0xf0e8d7);
  add(dTreeSoil, discAt(0.79, 0.075, true, 40).translate(cx, 0, cz), 0x3c3654);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    add(dTreePits, boxGeo(0.10, 0.03, 0.06, cx + Math.cos(a) * 0.905, 0.125, cz + Math.sin(a) * 0.905, -a), 0xcbbda3);
  }
}

/* =============================== 11. 外围栏杆 =============================== */
const dRail = def('RingRailing_Stone', matStone, true);
const BALUSTER_PROFILE = [
  [0.048, 0], [0.062, 0.024], [0.046, 0.078], [0.036, 0.14],
  [0.043, 0.21], [0.060, 0.27], [0.052, 0.31], [0.042, 0.32]
];
const balusterList = [];
const balMatrix = new THREE.Matrix4();
const balQuat = new THREE.Quaternion();
const balScale = new THREE.Vector3(1, 1, 1);
const balPos = new THREE.Vector3();
function addBaluster(x, z, y, sy = 1) {
  balPos.set(x, y, z);
  balQuat.identity();
  balScale.set(1, sy, 1);
  balMatrix.compose(balPos, balQuat, balScale);
  balusterList.push({ matrix: balMatrix.clone() });
}

const plinthProfile = [[11.82, 0], [11.82, 0.095], [11.86, 0.13], [11.98, 0.13], [12.02, 0.095], [12.02, 0]];
const railProfile = [[11.79, 0.44], [11.79, 0.48], [11.83, 0.535], [11.88, 0.578], [11.96, 0.578], [12.01, 0.535], [12.05, 0.48], [12.05, 0.44], [11.79, 0.44]];

function ringPost(phi) {
  const r = R_RAIL;
  const x = Math.cos(phi) * r, z = Math.sin(phi) * r;
  add(dRail, boxGeo(0.24, 0.64, 0.24, x, 0.32, z, -phi), 0xefe7d6);
  add(dRail, boxGeo(0.31, 0.06, 0.31, x, 0.67, z, -phi), 0xe6dcc6);
  add(dRail, boxGeo(0.26, 0.04, 0.26, x, 0.72, z, -phi), 0xdccfb6);
}

const railArcs = [
  [22 * D, 169 * D],
  [191 * D, 338 * D]
];
for (const [a0, a1] of railArcs) {
  /* 溢流口处柱础留缺，顶栏保持连续 */
  const spans = [];
  const notch = 3.1 * D;
  for (const centre of [90 * D, 270 * D]) {
    if (centre > a0 + notch && centre < a1 - notch) {
      spans.push([a0, centre - notch], [centre + notch, a1]);
    }
  }
  if (!spans.length) spans.push([a0, a1]);
  for (const [s0, s1] of spans) {
    if (s1 - s0 < 0.01) continue;
    add(dRail, latheArc(plinthProfile, s0, s1, Math.max(8, Math.ceil((s1 - s0) * 34))), 0xf2ead9);
    if (s0 !== a0) {
      const x = Math.cos(s0) * R_RAIL, z = Math.sin(s0) * R_RAIL;
      add(dRail, boxGeo(0.26, 0.17, 0.28, x, 0.085, z, -s0), 0xe9dfca);
    }
    if (s1 !== a1) {
      const x = Math.cos(s1) * R_RAIL, z = Math.sin(s1) * R_RAIL;
      add(dRail, boxGeo(0.26, 0.17, 0.28, x, 0.085, z, -s1), 0xe9dfca);
    }
  }
  add(dRail, latheArc(railProfile, a0, a1, Math.max(10, Math.ceil((a1 - a0) * 38))), 0xf3ebda);
  const arcLen = (a1 - a0) * R_RAIL;
  const posts = Math.max(2, Math.round(arcLen / 4.0));
  for (let i = 0; i <= posts; i++) ringPost(a0 + ((a1 - a0) * i) / posts);
  const balCount = Math.floor(arcLen / 0.27);
  for (let i = 1; i < balCount; i++) {
    const phi = a0 + ((a1 - a0) * i) / balCount;
    const d90 = Math.abs(wrap(phi - Math.PI / 2));
    const d270 = Math.abs(wrap(phi + Math.PI / 2));
    if (d90 < 0.62 / R_RAIL || d270 < 0.62 / R_RAIL) continue;
    addBaluster(Math.cos(phi) * R_RAIL, Math.sin(phi) * R_RAIL, 0.13);
  }
}

/* 直线栏杆（亭子露台四周） */
function straightRail(x0, z0, x1, z1, baseY) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const ang = Math.atan2(dz, dx);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  add(dRail, boxGeo(len, 0.12, 0.20, cx, baseY + 0.06, cz, -ang), 0xf2ead9);
  add(dRail, boxGeo(len, 0.02, 0.16, cx, baseY + 0.135, cz, -ang), 0xe6dcc6);
  add(dRail, boxGeo(len, 0.105, 0.24, cx, baseY + 0.4925, cz, -ang), 0xf3ebda);
  add(dRail, boxGeo(len, 0.035, 0.17, cx, baseY + 0.5625, cz, -ang), 0xefe7d6);
  const n = Math.max(2, Math.floor(len / 0.27));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    addBaluster(x0 + dx * t, z0 + dz * t, baseY + 0.13);
  }
  for (const [px, pz] of [[x0, z0], [x1, z1]]) {
    add(dRail, boxGeo(0.22, 0.64, 0.22, px, baseY + 0.32, pz, -ang), 0xefe7d6);
    add(dRail, boxGeo(0.29, 0.06, 0.29, px, baseY + 0.67, pz, -ang), 0xe6dcc6);
  }
}

/* =============================== 12. 亭子露台 =============================== */
const dDeck = def('PavilionDeck', matStone, true);
const DECK_X = 4.3, DECK_Z0 = 10.1, DECK_Z1 = 13.7;
add(dDeck, boxGeo(9.0, 0.3, 3.86, 0, 0.09, 11.93), 0xdcd1b9);
add(dDeck, boxGeo(8.74, 0.06, 3.62, 0, 0.265, 11.92), 0xe6dcc6);
add(dDeck, boxGeo(8.6, 0.72, 3.6, 0, 0.66, 11.9), 0xefe7d6);
add(dDeck, boxGeo(8.72, 0.07, 3.72, 0, 1.055, 11.9), 0xe9dfca);
add(dDeck, boxGeo(8.78, 0.06, 3.78, 0, 1.12, 11.9), 0xe2d7c0);
add(dDeck, boxGeo(8.9, 1.3, 3.9, 0, -0.95, 11.9), 0xd7cbb4);
add(dDeck, boxGeo(8.6, 1.25, 3.6, 0, -1.0, 11.9), 0xcfc2a9);
add(dDeck, boxGeo(8.6, 0.09, 3.6, 0, 1.205, 11.9), 0xe7ddc8);
for (let ix = 0; ix < 10; ix++) {
  for (let iz = 0; iz < 4; iz++) {
    const w = (8.6 - 0.02 * 11) / 10;
    const d = (3.6 - 0.02 * 5) / 4;
    const x = -4.3 + 0.01 + w / 2 + ix * (w + 0.02);
    const z = 10.1 + 0.01 + d / 2 + iz * (d + 0.02);
    add(dDeck, boxGeo(w, 0.045, d, x, 1.2275, z), tint(0xefe7d6, 0.035));
  }
}
/* 檐下金色饰带 */
add(dGold, boxGeo(8.82, 0.035, 3.82, 0, 1.152, 11.9), 0xc9a24a);
for (const zx of [-3.9, 3.9]) {
  add(dGold, boxGeo(0.06, 0.24, 3.82, zx, 1.0, 11.9), 0xc9a24a);
}
/* 亭台栏杆：三面 + 前侧短返 */
straightRail(-DECK_X, DECK_Z0 + 0.06, -DECK_X, DECK_Z1 - 0.04, DECK_Y);
straightRail(DECK_X, DECK_Z0 + 0.06, DECK_X, DECK_Z1 - 0.04, DECK_Y);
straightRail(-DECK_X + 0.02, DECK_Z1 - 0.04, DECK_X - 0.02, DECK_Z1 - 0.04, DECK_Y);
straightRail(-DECK_X, DECK_Z0 + 0.06, -2.06, DECK_Z0 + 0.06, DECK_Y);
straightRail(2.06, DECK_Z0 + 0.06, DECK_X, DECK_Z0 + 0.06, DECK_Y);

/* 坡道石栏（透空宝瓶，能看到踏步） */
function rakedBalustrade(target, sign, z0, z1, y0, y1, color) {
  const lo = (z) => y0 + (y1 - y0) * ((z - z0) / (z1 - z0));
  const xIn = sign * 1.8, xOut = sign * 2.04;
  add(target, prismZY([
    [z0, lo(z0) - 0.48], [z1, lo(z1) - 0.48],
    [z1, lo(z1) + 0.18], [z0, lo(z0) + 0.18]
  ], xIn, xOut), color);
  add(target, prismZY([
    [z0, lo(z0) + 0.50], [z1, lo(z1) + 0.50],
    [z1, lo(z1) + 0.565], [z0, lo(z0) + 0.565]
  ], xIn - 0.03, xOut + 0.03), 0xf4ecdb);
  add(target, prismZY([
    [z0, lo(z0) + 0.565], [z1, lo(z1) + 0.565],
    [z1, lo(z1) + 0.60], [z0, lo(z0) + 0.60]
  ], xIn - 0.01, xOut + 0.01), 0xe9dfca);
  for (const z of [z0, z1]) {
    add(target, boxGeo(0.28, 0.78, 0.24, sign * 1.92, lo(z) + 0.33, z), 0xf1e9d8);
    add(target, boxGeo(0.32, 0.05, 0.28, sign * 1.92, lo(z) + 0.735, z), 0xe8ddc7);
  }
  const n = Math.max(3, Math.round(Math.abs(z1 - z0) / 0.27));
  for (let i = 1; i < n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    addBaluster(sign * 1.92, z, lo(z) + 0.14, 1.22);
  }
}

/* =============================== 13. 大台阶（北） =============================== */
const dStairs = def('GreatStairs', matStone, true);
const stepProfile = [
  [8.4, -0.1], [10.2, -0.1], [10.2, 1.25],
  [9.84, 1.25], [9.84, 1.0], [9.48, 1.0], [9.48, 0.75],
  [9.12, 0.75], [9.12, 0.5], [8.76, 0.5], [8.76, 0.25], [8.4, 0.25]
];
add(dStairs, prismZY(stepProfile, -1.8, 1.8), 0xefe7d6);
for (let k = 1; k <= 5; k++) {
  const z0 = 8.4 + 0.36 * (k - 1);
  const top = 0.25 * k;
  add(dStairs, boxGeo(3.56, 0.04, 0.335, 0, top - 0.018, z0 + 0.175), tint(0xf4ecdb, 0.02));
  add(dStairs, boxGeo(3.6, 0.03, 0.05, 0, top - 0.012, z0 + 0.025), 0xf7f0e0);
}
for (const sign of [1, -1]) rakedBalustrade(dStairs, sign, 8.38, 10.24, 0.0, 1.25, 0xece3ce);

/* =============================== 14. 南入口台阶 + 落台 =============================== */
const dSouth = def('SouthStairs', matStone, true);
const southProfile = [
  [-11.2, -2.25], [-13.24, -2.25], [-13.24, -1.5],
  [-12.9, -1.5], [-12.9, -1.25], [-12.56, -1.25], [-12.56, -1.0],
  [-12.22, -1.0], [-12.22, -0.75], [-11.88, -0.75], [-11.88, -0.5],
  [-11.54, -0.5], [-11.54, -0.25], [-11.2, -0.25], [-11.2, 0.0]
];
add(dSouth, prismZY(southProfile, -1.8, 1.8), 0xefe7d6);
for (let k = 1; k <= 6; k++) {
  const zFront = -11.2 - 0.34 * (k - 1);
  const top = -0.25 * k;
  add(dSouth, boxGeo(3.56, 0.04, 0.315, 0, top - 0.018, zFront - 0.175), tint(0xefe7d6, 0.02));
  add(dSouth, boxGeo(3.6, 0.03, 0.05, 0, top - 0.012, zFront - 0.025), 0xf5eddd);
}
for (const sign of [1, -1]) rakedBalustrade(dSouth, sign, -11.18, -13.26, 0.0, -1.5, 0xece3ce);

/* 落台 */
const dLanding = def('SouthLanding', matStone, true);
add(dLanding, boxGeo(4.0, 0.1, 2.6, 0, -1.55, -14.2), 0xe9dfca);
add(dLanding, boxGeo(3.9, 0.7, 2.5, 0, -1.95, -14.2), 0xdcd1b9);
add(dLanding, boxGeo(4.16, 0.1, 2.76, 0, -1.66, -14.2), 0xe4d9c3);
add(dLanding, boxGeo(3.96, 1.0, 2.56, 0, -2.3, -14.2), 0xd2c6ae);
add(dLanding, boxGeo(4.5, 0.2, 3.1, 0, -2.85, -14.2), 0xc8bba2);
for (let ix = 0; ix < 4; ix++) {
  for (let iz = 0; iz < 3; iz++) {
    add(dLanding, boxGeo(0.96, 0.04, 0.84, -1.5 + ix * 1.0, -1.495, -13.22 - iz * 0.88), tint(0xefe7d6, 0.04));
  }
}
/* 落台两侧栏墙（南口敞开，作为未来接桥点） */
for (const sx of [-1, 1]) {
  add(dLanding, boxGeo(0.2, 0.62, 2.26, sx * 1.95, -1.19, -14.34), 0xece3ce);
  add(dLanding, boxGeo(0.26, 0.06, 2.3, sx * 1.95, -0.885, -14.34), 0xf6efdf);
  add(dLanding, boxGeo(0.26, 0.26, 0.26, sx * 1.95, -0.75, -13.3), 0xe9dfca);
  add(dLanding, boxGeo(0.3, 0.05, 0.3, sx * 1.95, -0.62, -13.3), 0xefe7d6);
}

/* 落台壁灯（两盏暖光） */
const dLamp = def('Landing_Lamps', matGold, false);
const dLampGlass = def('Landing_LampGlass', matLampGlass, false);
for (const sx of [-1, 1]) {
  const x = sx * 1.78;
  add(dLamp, boxGeo(0.06, 0.05, 0.16, x - sx * 0.06, -0.60, -13.32), 0xc9a24a);
  add(dLamp, boxGeo(0.24, 0.035, 0.24, x, -0.675, -13.32), 0xc9a24a);
  add(dLamp, boxGeo(0.24, 0.035, 0.24, x, -0.385, -13.32), 0xc9a24a);
  add(dLamp, boxGeo(0.06, 0.08, 0.06, x, -0.345, -13.32), 0xc9a24a);
  add(dLampGlass, boxGeo(0.205, 0.29, 0.205, x, -0.53, -13.32), 0xffcb7a);
}

/* =============================== 15. 溢流水槽 =============================== */
const dSpillStone = def('Overflow_Trough', matStone, true);
const dSpillWater = def('Overflow_Water', matWater, false);
const spillXs = [[9.9, 12.36, 1], [-12.36, -9.9, -1]];
for (const [x0, x1, sgn] of spillXs) {
  const cx = (x0 + x1) / 2;
  const len = Math.abs(x1 - x0);
  add(dSpillStone, boxGeo(len, 0.1, 0.96, cx, -0.045, 0), 0xe9dfca);
  for (const sz of [-1, 1]) {
    add(dSpillStone, boxGeo(len, 0.17, 0.13, cx, 0.075, sz * 0.435), 0xf1e9d8);
    add(dSpillStone, boxGeo(len, 0.035, 0.17, cx, 0.155, sz * 0.435), 0xe6dcc6);
  }
  add(dSpillWater, boxGeo(len - 0.1, 0.05, 0.78, cx, 0.055, 0), 0x3f86e8);
  add(dSpillStone, boxGeo(0.3, 0.06, 0.98, sgn * 12.47, 0.03, 0), 0xf1e9d8);
  add(dSpillStone, boxGeo(0.12, 0.16, 0.98, sgn * 12.55, -0.05, 0), 0xe9dfca);
}

/* 跌水与冷蓝辉光 */
function spillSheet(x, z, y0, y1, w, opacity = 0.55) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x58aee8, transparent: true, opacity, roughness: 0.2, metalness: 0,
    emissive: 0x2f9bd8, emissiveIntensity: 0.7, side: THREE.DoubleSide, depthWrite: false
  });
  const g = new THREE.BoxGeometry(0.06, Math.abs(y1 - y0), w);
  g.translate(x, (y0 + y1) / 2, z);
  const m = new THREE.Mesh(g, mat);
  m.name = 'Overflow_Fall';
  m.userData.collision = false;
  m.renderOrder = 2;
  root.add(m);
  const glowG = new THREE.PlaneGeometry(0.9, Math.abs(y1 - y0) + 0.6);
  glowG.rotateY(Math.PI / 2);
  glowG.translate(x + (x > 0 ? 0.05 : -0.05), (y0 + y1) / 2, z);
  const glow = new THREE.Mesh(glowG, new THREE.MeshStandardMaterial({
    color: 0x0a1620, emissive: 0x9fe4ff, emissiveIntensity: 1.2,
    map: glowSoft, transparent: true, opacity: 0.3,
    roughness: 1.0, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide
  }));
  glow.name = 'Overflow_Glow';
  glow.userData.collision = false;
  root.add(glow);
}
for (const sgn of [1, -1]) {
  spillSheet(sgn * 12.43, 0, 0.03, -0.5, 0.86, 0.62);
  spillSheet(sgn * 12.93, 0, -0.5, -1.0, 0.82, 0.58);
  spillSheet(sgn * 13.43, 0, -1.0, -1.62, 0.78, 0.52);
}

/* =============================== 16. 地面花瓣 =============================== */
const dPetals = def('Terrace_Petals', matPetal, false);
for (let i = 0; i < 190; i++) {
  let r;
  if (rand() < 0.55) r = rr(5.6, 9.5);
  else r = rr(11.85, 12.28);
  const phi = rand() * TAU;
  const g = new THREE.PlaneGeometry(0.075, 0.042);
  g.rotateX(-Math.PI / 2);
  g.rotateY(rand() * TAU);
  g.translate(Math.cos(phi) * r, r < 7.85 ? 0.026 : 0.007, Math.sin(phi) * r);
  const c = rand();
  const col = c < 0.45 ? 0xfffdf6 : c < 0.8 ? 0xcbb6ef : 0xa98be8;
  add(dPetals, g, col);
}

/* =============================== 17. 辉光 / 薄雾 =============================== */
const glowPlanes = new THREE.Group();
glowPlanes.name = 'Magic_Glow';
root.add(glowPlanes);
const glowMatCache = new Map();
function glowMaterial(color, opacity) {
  const key = `${color}_${opacity}`;
  if (!glowMatCache.has(key)) {
    glowMatCache.set(key, new THREE.MeshStandardMaterial({
      color: 0x0a1420, emissive: color, emissiveIntensity: 1.35,
      map: glowTex, transparent: true, opacity,
      roughness: 1.0, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide
    }));
  }
  return glowMatCache.get(key);
}
function addFlatGlow(x, y, z, size, color, opacity) {
  const g = new THREE.PlaneGeometry(size, size);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, glowMaterial(color, opacity));
  m.position.set(x, y, z);
  m.userData.collision = false;
  m.renderOrder = 3;
  glowPlanes.add(m);
}
function addCrossGlow(x, y, z, size, color, opacity) {
  for (let i = 0; i < 2; i++) {
    const g = new THREE.PlaneGeometry(size, size);
    const m = new THREE.Mesh(g, glowMaterial(color, opacity));
    m.position.set(x, y, z);
    m.rotation.y = i === 0 ? 0 : Math.PI / 2;
    m.userData.collision = false;
    m.renderOrder = 3;
    glowPlanes.add(m);
  }
}

addFlatGlow(0, WATER_Y + 0.04, 0, 9.5, 0x4fc9ff, 0.16);
addFlatGlow(0, WATER_Y + 0.05, 0, 4.6, 0x9beeff, 0.12);
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * TAU + 0.3;
  addFlatGlow(Math.cos(a) * 3.75, WATER_Y + 0.035, Math.sin(a) * 3.75, 2.1, 0x67d8ff, 0.13);
}
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * TAU + 0.2;
  addFlatGlow(Math.cos(a) * 6.85, 0.04, Math.sin(a) * 6.85, 2.5, 0x3fb8f0, 0.09);
}
for (const sgn of [1, -1]) {
  addFlatGlow(sgn * 11.4, 0.13, 0, 2.4, 0x67d8ff, 0.24);
  addFlatGlow(sgn * 12.9, -1.35, 0, 3.4, 0x67d8ff, 0.18);
  addCrossGlow(sgn * 13.2, -1.4, 0, 2.4, 0x9fe4ff, 0.16);
}
addCrossGlow(0, 1.95, 11.9, 3.0, 0xffcb7a, 0.18);
addCrossGlow(0, -0.55, -14.2, 2.2, 0xffcb7a, 0.2);
/* 落台两盏壁灯的光晕 */
for (const sx of [-1, 1]) addCrossGlow(sx * 1.78, -0.53, -13.32, 1.5, 0xffcb7a, 0.42);

/* 薄雾 */
const mistGroup = new THREE.Group();
mistGroup.name = 'Water_Mist';
root.add(mistGroup);
const mistBase = new THREE.MeshStandardMaterial({
  color: 0xdbe8ff, emissive: 0x8fb6ee, emissiveIntensity: 0.32,
  map: glowSoft, transparent: true, opacity: 0.14,
  roughness: 1.0, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide
});
function addMist(x, y, z, size, opacity) {
  for (let i = 0; i < 2; i++) {
    const g = new THREE.PlaneGeometry(size, size * 0.62);
    const m = new THREE.Mesh(g, mistBase.clone());
    m.material.opacity = opacity;
    m.position.set(x, y, z);
    m.rotation.y = i === 0 ? 0.55 : -0.7;
    m.userData.collision = false;
    m.renderOrder = 1;
    mistGroup.add(m);
  }
}
for (const sgn of [1, -1]) {
  addMist(sgn * 13.1, -1.0, 0, 3.0, 0.16);
  addMist(sgn * 12.7, -0.35, 0, 2.2, 0.12);
  addMist(sgn * 13.6, -1.85, 0, 3.6, 0.1);
}
addMist(-15.5, -1.5, -7.5, 7.5, 0.07);
addMist(14.5, -1.6, -8.5, 8.0, 0.07);
addMist(0, -1.7, -18.5, 9.0, 0.07);

/* =============================== 18. 合并静态网格 =============================== */
const builtMeshes = [];
for (const d of defs) {
  if (!d.parts.length) continue;
  const merged = mergeGeometries(d.parts, false);
  d.parts.length = 0;
  if (!merged) {
    console.warn('[moonwell] merge failed:', d.name);
    continue;
  }
  const mesh = new THREE.Mesh(merged, d.material);
  mesh.name = d.name;
  mesh.userData.collision = d.collision;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);
  builtMeshes.push(mesh);
}
/* 宝瓶栏杆同样烘焙成静态网格 */
const balusterGeo = new THREE.LatheGeometry(
  BALUSTER_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 8
);
const balusterMesh = new THREE.Mesh(bakeGeometry(balusterGeo, balusterList, false), matBaluster);
balusterMesh.name = 'Railings_Balusters';
balusterMesh.userData.collision = false;
balusterMesh.castShadow = true;
balusterMesh.receiveShadow = true;
root.add(balusterMesh);

/* =============================== 19. 导出 =============================== */
root.updateMatrixWorld(true);
const renderSettings = {
  toneMapping: 'ACESFilmicToneMapping',
  toneMappingExposure: 0.98,
  outputColorSpace: 'SRGBColorSpace',
  shadowMap: { enabled: true, type: 'PCFSoftShadowMap' }
};

if (typeof window !== 'undefined') {
  window.__gddExport = {
    scene,
    camera,
    modules: [],
    renderSettings
  };
}

/* 供离线校验使用 */
if (typeof globalThis !== 'undefined') {
  globalThis.__moonwellSummary = {
    meshes: builtMeshes.map((m) => ({ name: m.name, tris: m.geometry.attributes.position.count / 3, collision: m.userData.collision })),
    flowers: flowerList.length,
    balusters: balusterList.length
  };
}
