const THREE = require('three');

// =====================================================================
// 童话中世纪皇家山崖石阶（高精度石材重建版）
// 设计：S 形三层折返石阶 + 两处平台 + 顶部观景平台，
// 全部构件为封闭实体，硬边倒角，真实砌块石材 + 黄铜 + 发光玻璃。
// 尺寸：X 5.75m × Y 4.85m × Z 9.30m，正面 +Z，向上 +Y。
// =====================================================================

const LAYOUT = {
  W: 1.9, // 梯段净宽
  laneA: -1.92,
  laneB: 0.03,
  laneC: 1.93,
  frontZ: 4.65,
  tread: 0.28,
  riser: 0.11,
  // 各层平台标高
  yA: 1.32,
  yB: 2.09,
  yC: 3.3,
  // 梯段与平台起止
  aEndZ: 1.29, // 4.65 - 12 * 0.28
  landAEndZ: -0.11,
  bEndZ: 3.25,
  cEndZ: 0.17,
  terraceEndZ: -2.4,
};

const STONE_TILE = 1.2; // 石材贴图在世界空间的覆盖边长（米）
const MARBLE_TILE = 0.8;
const ROCK_TILE = 1.4;

const ASSET_BRIEF = {
  identity: {
    objectClass: 'fantasy royal cliff staircase landmark',
    confidence: 1,
    assumptions: [
      '原模型为单材质生成网格，本轮按原布局以程序化几何重建以取得真实砌块石材与分材质',
      '梯段折返方向与原模型一致：左道向上—平台右折—中道向上—平台右折—右道向上—顶部平台',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['FlightA', 'LandingA', 'FlightB', 'LandingB', 'FlightC', 'Terrace', 'RockBase'],
    proportions: 'X 5.75m, Y 4.85m, Z 9.30m; 30 级台阶，单级 0.11m 高 / 0.28m 深',
    identityCues: ['S 形折返石阶', '宝瓶栏杆', '黄铜灯笼', '皇家蓝鸢尾旗', '岩石基座'],
  },
  parts: [
    { id: 'Stairs', level: 'macro', role: '可行走台阶体量', parent: 'ModelRoot', topologyClass: 'assembled-solid', geometryStrategy: '逐级封闭砌块 + 实体基座', materialRole: 'limestone', attachment: null, moving: false, pivotStrategy: null },
    { id: 'Masonry', level: 'macro', role: '平台、栏板基座、拱券立面', parent: 'ModelRoot', topologyClass: 'assembled-solid', geometryStrategy: '砌块墙体与半圆拱', materialRole: 'limestone', attachment: null, moving: false, pivotStrategy: null },
    { id: 'Balustrade', level: 'meso', role: '宝瓶栏杆、扶手、立柱', parent: 'ModelRoot', topologyClass: 'assembled-solid', geometryStrategy: '车削宝瓶 + 斜向扶手扫掠', materialRole: 'marble', attachment: null, moving: false, pivotStrategy: null },
    { id: 'Lanterns', level: 'meso', role: '黄铜灯笼与发光玻璃罩', parent: 'ModelRoot', topologyClass: 'assembled-solid', geometryStrategy: '黄铜框架封闭玻璃箱与内芯', materialRole: 'brass', attachment: null, moving: false, pivotStrategy: null },
    { id: 'Banners', level: 'micro', role: '皇家蓝金鸢尾旗', parent: 'ModelRoot', topologyClass: 'surface-relief', geometryStrategy: '黄铜旗杆 + 有厚度旗布贴图', materialRole: 'cloth', attachment: null, moving: false, pivotStrategy: null },
    { id: 'Plants', level: 'micro', role: '绣球花丛、紫藤、绿植', parent: 'ModelRoot', topologyClass: 'assembled-solid', geometryStrategy: '低面数团块', materialRole: 'blossom', attachment: null, moving: false, pivotStrategy: null },
    { id: 'RockBase', level: 'macro', role: '山崖岩体与承托', parent: 'ModelRoot', topologyClass: 'assembled-solid', geometryStrategy: '抖动低面岩石块', materialRole: 'rock', attachment: null, moving: false, pivotStrategy: null },
  ],
  details: [
    { id: 'MasonryJoints', region: 'all stone', kind: 'groove', affects: 'material', mapsTo: 'limestoneMaps', implementation: '程序化砌块贴图 + 高度法线 + 粗糙度', scale: '砌块 0.6m × 0.3m', confidence: 1 },
    { id: 'EntranceArch', region: 'Masonry/front', kind: 'opening', affects: 'geometry', mapsTo: 'buildArchFacade', implementation: '半圆拱券与拱腹', scale: '净宽 1.3m', confidence: 1 },
    { id: 'WarmLanternGlow', region: 'Lanterns/glass', kind: 'emissive', affects: 'material', mapsTo: 'Lantern_Glow', implementation: '玻璃罩内发光芯，暖黄自发光', scale: '0.1m 芯体', confidence: 1 },
  ],
  materialRoles: {
    limestone: { baseColor: 0xefe7d8, roughness: 0.88, metalness: 0 },
    marble: { baseColor: 0xf7f2e8, roughness: 0.42, metalness: 0 },
    brass: { baseColor: 0xc99a3f, roughness: 0.26, metalness: 1 },
    glass: { baseColor: 0xfff2d4, roughness: 0.1, metalness: 0 },
    cloth: { baseColor: 0x1c2f7d, roughness: 0.9, metalness: 0 },
    blossom: { baseColor: 0x8f7ce0, roughness: 0.62, metalness: 0 },
    foliage: { baseColor: 0x4b7a3a, roughness: 0.8, metalness: 0 },
    rock: { baseColor: 0x9c93a8, roughness: 0.95, metalness: 0 },
  },
  readiness: {
    pivots: [],
    sockets: [],
    anchors: [],
    colliderIntent: [
      { partId: 'Stairs', type: 'mesh' },
      { partId: 'Masonry', type: 'mesh' },
      { partId: 'RockBase', type: 'mesh' },
    ],
  },
  detailBudget: {
    must: ['可行走台阶', '砌块石材', '宝瓶栏杆', '黄铜发光灯笼', '蓝金旗帜', '岩石基座'],
    optional: ['拱券立面', '紫藤垂挂', '装饰花盆'],
  },
};

// ---------------------------------------------------------------------
// 噪声与贴图工具
// ---------------------------------------------------------------------
function hash2(x, y, seed) {
  let value = Math.imul((x | 0) + seed * 17, 374761393) ^ Math.imul((y | 0) + seed * 31, 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(u, v, frequency, seed) {
  const x = u * frequency;
  const y = v * frequency;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = THREE.MathUtils.clamp(x - x0, 0, 1);
  const ty = THREE.MathUtils.clamp(y - y0, 0, 1);
  const smoothX = tx * tx * (3 - 2 * tx);
  const smoothY = ty * ty * (3 - 2 * ty);
  const a = hash2(x0, y0, seed);
  const b = hash2(x0 + 1, y0, seed);
  const c = hash2(x0, y0 + 1, seed);
  const d = hash2(x0 + 1, y0 + 1, seed);
  const top = a + (b - a) * smoothX;
  const bottom = c + (d - c) * smoothX;
  return top + (bottom - top) * smoothY;
}

function writePixel(target, index, r, g, b, a = 255) {
  const o = index * 4;
  target[o] = THREE.MathUtils.clamp(Math.round(r), 0, 255);
  target[o + 1] = THREE.MathUtils.clamp(Math.round(g), 0, 255);
  target[o + 2] = THREE.MathUtils.clamp(Math.round(b), 0, 255);
  target[o + 3] = a;
}

function canvasTexture(data, size, colorSpace) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is required');
  const image = context.createImageData(size, size);
  image.data.set(data);
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.flipY = true;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function heightToNormal(height, size, strength) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    const up = ((y - 1 + size) % size) * size;
    const down = ((y + 1) % size) * size;
    for (let x = 0; x < size; x += 1) {
      const left = (x - 1 + size) % size;
      const right = (x + 1) % size;
      const index = y * size + x;
      const dx = (height[y * size + right] - height[y * size + left]) * strength;
      const dy = (height[down + x] - height[up + x]) * strength;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      writePixel(data, index, (-dx * inv * 0.5 + 0.5) * 255, (dy * inv * 0.5 + 0.5) * 255, (inv * 0.5 + 0.5) * 255);
    }
  }
  return data;
}

// 石灰岩砌块：色差、灰缝、磨损、裂纹
function makeLimestoneMaps(size = 512) {
  const albedo = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const ao = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  const rows = 4;
  const rowH = size / rows; // 0.3m
  const blockW = size / 2; // 0.6m
  const joint = 6;

  for (let y = 0; y < size; y += 1) {
    const row = Math.floor(y / rowH);
    const stagger = (row % 2) * blockW * 0.5;
    const ly = y - row * rowH;
    for (let x = 0; x < size; x += 1) {
      const index = y * size + x;
      const u = x / size;
      const v = y / size;
      const xr = (x + stagger) % size;
      const col = Math.floor(xr / blockW);
      const lx = xr - col * blockW;

      const inJointX = lx < joint || lx > blockW - joint;
      const inJointY = ly < joint || ly > rowH - joint;

      const tint = 0.88 + hash2(col, row, 7) * 0.17;
      const grain = smoothNoise(u, v, 90, 31) * 0.5 + smoothNoise(u, v, 220, 57) * 0.5;
      const mottle = smoothNoise(u, v, 9, 13);

      // 边缘倒角：靠近灰缝处压暗并降低高度
      const edgeX = Math.min(lx, blockW - lx);
      const edgeY = Math.min(ly, rowH - ly);
      const bevel = THREE.MathUtils.clamp(Math.min(edgeX, edgeY) / 14, 0, 1);

      if (inJointX || inJointY) {
        const dj = smoothNoise(u, v, 160, 71);
        writePixel(albedo, index, 132 + dj * 26, 124 + dj * 24, 108 + dj * 22);
        writePixel(rough, index, 236, 236, 236);
        writePixel(ao, index, 96 + dj * 30, 96 + dj * 30, 96 + dj * 30);
        height[index] = 0.12 + dj * 0.05;
      } else {
        const base = 212 * tint + (grain - 0.5) * 20 + (mottle - 0.5) * 14;
        const warm = 0.96 + mottle * 0.08;
        writePixel(albedo, index, base * (1 - bevel * 0.16), base * warm * (1 - bevel * 0.18), base * 0.93 * (1 - bevel * 0.22));
        const r = 210 + (1 - grain) * 26 + (1 - bevel) * 12;
        writePixel(rough, index, r, r, r);
        const occ = 255 * (0.86 + bevel * 0.14);
        writePixel(ao, index, occ, occ, occ);
        height[index] = 0.62 + grain * 0.14 + mottle * 0.1 - (1 - bevel) * 0.18;
      }
    }
  }

  // 细小裂纹与污渍：直接写入高度与颜色
  let seed = 977;
  for (let c = 0; c < 7; c += 1) {
    seed += 137;
    let cx = Math.floor(hash2(c, 3, seed) * size);
    let cy = Math.floor(hash2(c, 9, seed) * size);
    const dirX = hash2(c, 5, seed) > 0.5 ? 1 : -1;
    for (let step = 0; step < 70; step += 1) {
      const px = (cx + size) % size;
      const py = (cy + size) % size;
      const index = py * size + px;
      const o = index * 4;
      albedo[o] = albedo[o] * 0.72;
      albedo[o + 1] = albedo[o + 1] * 0.71;
      albedo[o + 2] = albedo[o + 2] * 0.7;
      height[index] *= 0.55;
      cx += dirX;
      cy += hash2(px, py, 41) > 0.55 ? 1 : hash2(px, py, 42) > 0.5 ? -1 : 0;
    }
  }

  const normal = heightToNormal(height, size, 2.6);
  return {
    albedo: canvasTexture(albedo, size, THREE.SRGBColorSpace),
    roughness: canvasTexture(rough, size, THREE.NoColorSpace),
    normal: canvasTexture(normal, size, THREE.NoColorSpace),
    ao: canvasTexture(ao, size, THREE.NoColorSpace),
  };
}

// 米白大理石：细腻纹理，用于扶手与宝瓶
function makeMarbleMaps(size = 256) {
  const albedo = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = y * size + x;
      const u = x / size;
      const v = y / size;
      const fog = smoothNoise(u, v, 6, 21) * 0.6 + smoothNoise(u, v, 26, 22) * 0.4;
      const vein = Math.abs(Math.sin((u * 3 + fog * 1.8) * Math.PI * 2)) * 0.5 + 0.5;
      const grain = smoothNoise(u, v, 140, 23);
      const value = 236 - (1 - vein) * 24 + (grain - 0.5) * 8;
      writePixel(albedo, index, value, value * 0.985, value * 0.955);
      const r = 188 + grain * 30;
      writePixel(rough, index, r, r, r);
      height[index] = 0.5 + grain * 0.12 + fog * 0.1;
    }
  }
  return {
    albedo: canvasTexture(albedo, size, THREE.SRGBColorSpace),
    roughness: canvasTexture(rough, size, THREE.NoColorSpace),
    normal: canvasTexture(heightToNormal(height, size, 1.1), size, THREE.NoColorSpace),
    ao: canvasTexture(new Uint8Array(size * size * 4).fill(235), size, THREE.NoColorSpace),
  };
}

// 岩石：灰紫斑驳
function makeRockMaps(size = 256) {
  const albedo = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = y * size + x;
      const u = x / size;
      const v = y / size;
      const macro = smoothNoise(u, v, 5, 51);
      const meso = smoothNoise(u, v, 22, 52);
      const micro = smoothNoise(u, v, 90, 53);
      const mix = THREE.MathUtils.clamp(0.3 + macro * 0.45 + meso * 0.2, 0, 1);
      writePixel(
        albedo,
        index,
        92 + mix * 58 + (micro - 0.5) * 16,
        88 + mix * 54 + (micro - 0.5) * 16,
        106 + mix * 52 + (micro - 0.5) * 16,
      );
      const r = 226 + meso * 24;
      writePixel(rough, index, r, r, r);
      height[index] = macro * 0.5 + meso * 0.3 + micro * 0.2;
    }
  }
  return {
    albedo: canvasTexture(albedo, size, THREE.SRGBColorSpace),
    roughness: canvasTexture(rough, size, THREE.NoColorSpace),
    normal: canvasTexture(heightToNormal(height, size, 3.4), size, THREE.NoColorSpace),
    ao: canvasTexture(new Uint8Array(size * size * 4).fill(220), size, THREE.NoColorSpace),
  };
}

// 皇家蓝旗面：金边 + 金鸢尾花
function makeBannerTexture() {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is required');

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#22368c');
  grad.addColorStop(0.5, '#1a2a73');
  grad.addColorStop(1, '#16225e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 织物纹理
  for (let i = 0; i < 2600; i += 1) {
    const x = hash2(i, 1, 5) * w;
    const y = hash2(i, 2, 5) * h;
    ctx.fillStyle = `rgba(255,255,255,${0.015 + hash2(i, 3, 5) * 0.03})`;
    ctx.fillRect(x, y, 1.5, 3);
  }

  // 金边
  ctx.strokeStyle = '#d8ab45';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.strokeStyle = 'rgba(255,226,150,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  // 鸢尾花徽记（无宗教符号）
  const cx = w * 0.5;
  const cy = h * 0.44;
  const s = 108;
  ctx.fillStyle = '#e2b64f';
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.5);
  ctx.bezierCurveTo(cx + s * 0.17, cy - s * 0.26, cx + s * 0.11, cy - s * 0.06, cx + s * 0.035, cy + s * 0.08);
  ctx.bezierCurveTo(cx + s * 0.13, cy + s * 0.0, cx + s * 0.23, cy + s * 0.06, cx + s * 0.25, cy + s * 0.19);
  ctx.bezierCurveTo(cx + s * 0.15, cy + s * 0.16, cx + s * 0.06, cy + s * 0.15, cx, cy + s * 0.2);
  ctx.bezierCurveTo(cx - s * 0.06, cy + s * 0.15, cx - s * 0.15, cy + s * 0.16, cx - s * 0.25, cy + s * 0.19);
  ctx.bezierCurveTo(cx - s * 0.23, cy + s * 0.06, cx - s * 0.13, cy + s * 0.0, cx - s * 0.035, cy + s * 0.08);
  ctx.bezierCurveTo(cx - s * 0.11, cy - s * 0.06, cx - s * 0.17, cy - s * 0.26, cx, cy - s * 0.5);
  ctx.closePath();
  ctx.fill();

  // 束带
  ctx.fillRect(cx - s * 0.21, cy + s * 0.19, s * 0.42, s * 0.055);

  // 下方三瓣
  [-0.14, 0, 0.14].forEach((offset, i) => {
    ctx.beginPath();
    const bx = cx + offset * s;
    const by = cy + s * 0.245;
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + s * 0.055, by + s * 0.1, bx, by + s * 0.16);
    ctx.quadraticCurveTo(bx - s * 0.055, by + s * 0.1, bx, by);
    ctx.fill();
    void i;
  });

  // 底部金色流苏
  ctx.fillStyle = '#d8ab45';
  const fringeY = h - 26;
  for (let x = 0; x < w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, fringeY);
    ctx.lineTo(x + 16, fringeY);
    ctx.lineTo(x + 8, h - 6);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

// ---------------------------------------------------------------------
// 几何构建器
// ---------------------------------------------------------------------
function createBuilder() {
  return { pos: [], nor: [], uv: [], tan: [], idx: [] };
}

function triplanarUV(px, py, pz, nx, ny, nz, tile) {
  const ax = Math.abs(nx);
  const ay = Math.abs(ny);
  const az = Math.abs(nz);
  if (ay > ax && ay > az) return [px / tile, pz / tile];
  if (ax > az) return [pz / tile, py / tile];
  return [px / tile, py / tile];
}

function pushQuad(B, p0, p1, p2, p3, tile) {
  const ux = p1[0] - p0[0];
  const uy = p1[1] - p0[1];
  const uz = p1[2] - p0[2];
  const vx = p3[0] - p0[0];
  const vy = p3[1] - p0[1];
  const vz = p3[2] - p0[2];
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const nlen = Math.hypot(nx, ny, nz);
  if (!(nlen > 1e-7)) return; // 跳过退化面
  nx /= nlen;
  ny /= nlen;
  nz /= nlen;

  const pts = [p0, p1, p2, p3];
  const uvs = pts.map(p => (tile ? triplanarUV(p[0], p[1], p[2], nx, ny, nz, tile) : [0, 0]));
  const uv0 = uvs[0];
  const uv1 = uvs[1];
  const uv2 = uvs[2];

  // 由 UV 梯度直接求切线基，避免自动切线在混合投影下出现朝向翻转
  const e1x = p1[0] - p0[0];
  const e1y = p1[1] - p0[1];
  const e1z = p1[2] - p0[2];
  const e2x = p2[0] - p0[0];
  const e2y = p2[1] - p0[1];
  const e2z = p2[2] - p0[2];
  const du1 = uv1[0] - uv0[0];
  const dv1 = uv1[1] - uv0[1];
  const du2 = uv2[0] - uv0[0];
  const dv2 = uv2[1] - uv0[1];
  const det = du1 * dv2 - du2 * dv1;

  let tx = 1;
  let ty = 0;
  let tz = 0;
  let tw = 1;
  if (Math.abs(det) > 1e-9) {
    const inv = 1 / det;
    let rx = (e1x * dv2 - e2x * dv1) * inv;
    let ry = (e1y * dv2 - e2y * dv1) * inv;
    let rz = (e1z * dv2 - e2z * dv1) * inv;
    const rlen = Math.hypot(rx, ry, rz);
    if (rlen > 1e-9) {
      rx /= rlen;
      ry /= rlen;
      rz /= rlen;
      const bxx = (e2x * du1 - e1x * du2) * inv;
      const byy = (e2y * du1 - e1y * du2) * inv;
      const bzz = (e2z * du1 - e1z * du2) * inv;
      const cx = ny * rz - nz * ry;
      const cy = nz * rx - nx * rz;
      const cz = nx * ry - ny * rx;
      tw = cx * bxx + cy * byy + cz * bzz < 0 ? -1 : 1;
      tx = rx;
      ty = ry;
      tz = rz;
    }
  }

  const base = B.pos.length / 3;
  for (let i = 0; i < 4; i += 1) {
    const p = pts[i];
    B.pos.push(p[0], p[1], p[2]);
    B.nor.push(nx, ny, nz);
    B.uv.push(uvs[i][0], uvs[i][1]);
    B.tan.push(tx, ty, tz, tw);
  }
  B.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

const BOX_FACES = [
  [4, 5, 6, 7], // +Z
  [1, 0, 3, 2], // -Z
  [0, 4, 7, 3], // -X
  [5, 1, 2, 6], // +X
  [7, 6, 2, 3], // +Y
  [0, 1, 5, 4], // -Y
];

function addBoxM(B, matrix, sx, sy, sz, tile) {
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;
  const corners = [];
  for (let i = 0; i < 8; i += 1) {
    const lx = (i & 1 ? 1 : -1) * hx;
    const ly = (i & 2 ? 1 : -1) * hy;
    const lz = (i & 4 ? 1 : -1) * hz;
    const v = new THREE.Vector3(lx, ly, lz).applyMatrix4(matrix);
    corners.push([v.x, v.y, v.z]);
  }
  BOX_FACES.forEach(face => {
    pushQuad(B, corners[face[0]], corners[face[1]], corners[face[2]], corners[face[3]], tile);
  });
}

function addBox(B, cx, cy, cz, sx, sy, sz, rotY, tile) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(cx, cy, cz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY || 0, 0)),
    new THREE.Vector3(1, 1, 1),
  );
  addBoxM(B, m, sx, sy, sz, tile);
}

// 沿斜向的扫掠方料（扶手、压顶、栏板基座）
function addRamp(B, ax, ay, az, bx, by, bz, width, height, lift, tile) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return;
  const dir = new THREE.Vector3(dx / len, dy / len, dz / len);
  const mid = new THREE.Vector3((ax + bx) / 2, (ay + by) / 2 + lift + height / 2, (az + bz) / 2);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
  addBoxM(B, m, width, height, len, tile);
}

// 车削体（宝瓶、灯柱、柱础）
function addLathe(B, cx, cy, cz, profile, segments, tile, height) {
  for (let i = 0; i < profile.length - 1; i += 1) {
    const [r0, y0] = profile[i];
    const [r1, y1] = profile[i + 1];
    for (let s = 0; s < segments; s += 1) {
      const a0 = (s / segments) * Math.PI * 2;
      const a1 = ((s + 1) / segments) * Math.PI * 2;
      const p0 = [cx + Math.cos(a0) * r0, cy + y0, cz + Math.sin(a0) * r0];
      const p1 = [cx + Math.cos(a1) * r0, cy + y0, cz + Math.sin(a1) * r0];
      const p2 = [cx + Math.cos(a1) * r1, cy + y1, cz + Math.sin(a1) * r1];
      const p3 = [cx + Math.cos(a0) * r1, cy + y1, cz + Math.sin(a0) * r1];
      if (r0 < 1e-5) {
        pushQuad(B, p0, p2, p3, p3, tile);
      } else if (r1 < 1e-5) {
        pushQuad(B, p0, p1, p2, p2, tile);
      } else {
        pushQuad(B, p0, p1, p2, p3, tile);
      }
    }
  }
  void height;
}

// 抖动的低面数团块（岩石、花团）
function addBlob(B, cx, cy, cz, rx, ry, rz, seed, segU, segV, jitter, tile) {
  const rings = [];
  for (let v = 0; v <= segV; v += 1) {
    const phi = (v / segV) * Math.PI;
    const ring = [];
    for (let u = 0; u < segU; u += 1) {
      const theta = (u / segU) * Math.PI * 2;
      const j = 1 + (hash2(u + seed * 13, v + seed * 7, seed) - 0.5) * jitter;
      const x = Math.sin(phi) * Math.cos(theta) * rx * j;
      const y = Math.cos(phi) * ry * j;
      const z = Math.sin(phi) * Math.sin(theta) * rz * j;
      ring.push([cx + x, cy + y, cz + z]);
    }
    rings.push(ring);
  }
  for (let v = 0; v < segV; v += 1) {
    for (let u = 0; u < segU; u += 1) {
      const u2 = (u + 1) % segU;
      const p0 = rings[v][u];
      const p1 = rings[v][u2];
      const p2 = rings[v + 1][u2];
      const p3 = rings[v + 1][u];
      pushQuad(B, p0, p1, p2, p3, tile);
    }
  }
}

function buildMesh(B, material, name) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(B.nor, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
  geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(B.uv.slice(), 2));
  geometry.setAttribute('tangent', new THREE.Float32BufferAttribute(B.tan, 4));
  geometry.setIndex(B.idx);
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  return mesh;
}

// ---------------------------------------------------------------------
// 结构构建
// ---------------------------------------------------------------------
const Y = LAYOUT;

// 梯段：每级为落地实体砌块，逐级抬升
function buildFlight(stone, cx, zStart, steps, y0, direction) {
  const { W, tread, riser } = Y;
  for (let i = 0; i < steps; i += 1) {
    const d0 = i * tread;
    const zCenter = zStart + direction * (d0 + tread / 2);
    const top = y0 + (i + 1) * riser;
    addBox(stone, cx, top / 2, zCenter, W, top, tread + 0.012, 0, STONE_TILE);
  }
}

// 平台：整体砌块 + 前沿压边
function buildLanding(stone, cx, zFrom, zTo, width, y) {
  const depth = Math.abs(zFrom - zTo);
  const zc = (zFrom + zTo) / 2;
  addBox(stone, cx, y / 2, zc, width, y, depth, 0, STONE_TILE);
  // 台面石板（略挑出）
  addBox(stone, cx, y + 0.035, zc, width + 0.06, 0.07, depth + 0.06, 0, STONE_TILE);
}

// 双拱桥洞：贯通式拱券立面，承托上层平台
function buildArcade(stone, cx, zFront, zBack, width, height, bays, pierW) {
  const depth = zFront - zBack;
  const zMid = (zFront + zBack) / 2;
  const bayW = width / bays;
  const crownAllowance = 0.12;

  // 桥墩：贯通前后
  const piers = [];
  for (let i = 0; i <= bays; i += 1) {
    if (i === 0) piers.push(cx - width / 2 + pierW / 2);
    else if (i === bays) piers.push(cx + width / 2 - pierW / 2);
    else piers.push(cx - width / 2 + bayW * i);
  }
  piers.forEach(px => {
    addBox(stone, px, height / 2, zMid, pierW, height, depth, 0, STONE_TILE);
  });

  // 逐拱：拱肩填充 + 拱腹
  const slices = 26;
  for (let b = 0; b < bays; b += 1) {
    const left = piers[b] + pierW / 2;
    const right = piers[b + 1] - pierW / 2;
    const openW = right - left;
    if (openW <= 0.2) continue;
    const bx = (left + right) / 2;
    const halfOpen = openW / 2;
    const radius = halfOpen;
    const springY = Math.max(0.4, height - radius - crownAllowance);

    for (let i = 0; i < slices; i += 1) {
      const x0 = -halfOpen + (i / slices) * openW;
      const x1 = -halfOpen + ((i + 1) / slices) * openW;
      const xm = (x0 + x1) / 2;
      const yArc = springY + Math.sqrt(Math.max(0, radius * radius - xm * xm));
      if (height - yArc < 0.004) continue;
      addBox(stone, bx + xm, (yArc + height) / 2, zMid, x1 - x0, height - yArc, depth, 0, STONE_TILE);
    }

    // 拱腹（内壁圆筒）
    const segs = 22;
    for (let i = 0; i < segs; i += 1) {
      const a0 = Math.PI * (i / segs);
      const a1 = Math.PI * ((i + 1) / segs);
      const p0 = [bx + Math.cos(a0) * halfOpen, springY + Math.sin(a0) * radius, zFront];
      const p1 = [bx + Math.cos(a1) * halfOpen, springY + Math.sin(a1) * radius, zFront];
      const p2 = [bx + Math.cos(a1) * halfOpen, springY + Math.sin(a1) * radius, zBack];
      const p3 = [bx + Math.cos(a0) * halfOpen, springY + Math.sin(a0) * radius, zBack];
      pushQuad(stone, p3, p2, p1, p0, STONE_TILE);
    }

    // 拱脚线脚
    [bx - halfOpen - 0.05, bx + halfOpen + 0.05].forEach(px => {
      addBox(stone, px, springY / 2, zFront - 0.07, 0.1, springY, 0.14, 0, STONE_TILE);
    });
  }

  // 压顶檐口
  addBox(stone, cx, height + 0.055, zMid, width + 0.12, 0.11, depth + 0.12, 0, STONE_TILE);
  // 基座勒脚
  addBox(stone, cx, 0.09, zMid, width + 0.1, 0.18, depth + 0.1, 0, STONE_TILE);
}

// 宝瓶栏杆：基座、宝瓶、扶手
const BALUSTER_PROFILE = [
  [0.09, 0],
  [0.09, 0.05],
  [0.066, 0.085],
  [0.095, 0.17],
  [0.105, 0.32],
  [0.086, 0.49],
  [0.058, 0.6],
  [0.07, 0.68],
  [0.09, 0.74],
  [0.09, 0.79],
];

function buildBalustrade(stone, marble, ax, az, ay, bx, bz, by) {
  const dx = bx - ax;
  const dz = bz - az;
  const run = Math.hypot(dx, dz);
  if (run < 0.15) return;
  const ux = dx / run;
  const uz = dz / run;
  const slope = (by - ay) / run;

  const inset = 0.02;
  const px = ax + ux * inset;
  const pz = az + uz * inset;
  const qx = bx - ux * inset;
  const qz = bz - uz * inset;

  // 基座
  addRamp(stone, px, ay, pz, qx, by, qz, 0.24, 0.16, 0, STONE_TILE);
  // 压顶扶手
  addRamp(marble, px, ay, pz, qx, by, qz, 0.2, 0.12, 0.95, MARBLE_TILE);
  // 扶手下的束腰线脚
  addRamp(marble, px, ay, pz, qx, by, qz, 0.16, 0.05, 0.9, MARBLE_TILE);

  const count = Math.max(1, Math.round(run / 0.28));
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const bx0 = px + (qx - px) * t;
    const bz0 = pz + (qz - pz) * t;
    const baseY = ay + (by - ay) * t + 0.16;
    addLathe(marble, bx0, baseY, bz0, BALUSTER_PROFILE, 8, MARBLE_TILE, 0.64);
    void slope;
  }
}

// 立柱（栏杆端头）
function buildPedestal(stone, marble, x, z, y, size, height) {
  addBox(stone, x, y + height / 2, z, size, height, size, 0, STONE_TILE);
  addBox(stone, x, y + 0.06, z, size + 0.09, 0.12, size + 0.09, 0, STONE_TILE);
  addBox(marble, x, y + height - 0.05, z, size + 0.08, 0.1, size + 0.08, 0, MARBLE_TILE);
  addBox(stone, x, y + height + 0.06, z, size + 0.12, 0.12, size + 0.12, 0, STONE_TILE);
}

// 黄铜灯笼（框架 + 玻璃 + 发光芯）
function buildLantern(brass, glass, glow, x, z, y, scale) {
  const s = scale;
  const baseY = y;
  // 底座
  addBox(brass, x, baseY + 0.03 * s, z, 0.26 * s, 0.06 * s, 0.26 * s, 0, 0.4);
  addLathe(brass, x, baseY + 0.06 * s, z, [
    [0.15 * s, 0], [0.13 * s, 0.03 * s], [0.1 * s, 0.07 * s], [0.1 * s, 0.1 * s],
  ], 8, 0.4, 0);
  const bodyY = baseY + 0.1 * s;
  // 四角铜柱
  const half = 0.085 * s;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
    addBox(brass, x + sx * half, bodyY + 0.24 * s, z + sz * half, 0.028 * s, 0.48 * s, 0.028 * s, 0, 0.4);
  });
  // 玻璃罩
  addBox(glass, x, bodyY + 0.24 * s, z, 0.2 * s, 0.44 * s, 0.2 * s, 0, 0.4);
  // 发光芯
  addBox(glow, x, bodyY + 0.22 * s, z, 0.1 * s, 0.22 * s, 0.1 * s, 0, 0.4);
  // 顶盖
  addBox(brass, x, bodyY + 0.49 * s, z, 0.24 * s, 0.05 * s, 0.24 * s, 0, 0.4);
  addLathe(brass, x, bodyY + 0.51 * s, z, [
    [0.14 * s, 0], [0.11 * s, 0.05 * s], [0.05 * s, 0.13 * s], [0.02 * s, 0.16 * s],
  ], 8, 0.4, 0);
  addBlob(brass, x, bodyY + 0.71 * s, z, 0.03 * s, 0.045 * s, 0.03 * s, 91, 6, 4, 0.2, 0.4);
}

// 旗帜：铜杆 + 旗布
function buildBanner(brass, cloth, x, z, y, poleH, facing) {
  addBox(brass, x, y + poleH / 2, z, 0.05, poleH, 0.05, 0, 0.4);
  addLathe(brass, x, y + poleH, z, [
    [0.055, 0], [0.05, 0.05], [0.02, 0.11], [0.004, 0.16],
  ], 8, 0.4, 0);
  // 横担
  const armLen = 0.42;
  addBox(brass, x, y + poleH - 0.1, z, armLen, 0.035, 0.035, facing, 0.4);
  // 旗布（薄板，正面朝 +Z 或旋转）
  const clothW = 0.5;
  const clothH = 0.84;
  const cx = x + Math.sin(facing) * armLen * 0.36;
  const cz = z + Math.cos(facing) * armLen * 0.36;
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(cx, y + poleH - 0.1 - clothH / 2 - 0.02, cz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, facing, 0)),
    new THREE.Vector3(1, 1, 1),
  );
  addPanel(cloth, m, clothW, clothH, 0.022);
  // 上下铜夹
  addBox(brass, cx, y + poleH - 0.1, cz, clothW + 0.04, 0.03, 0.05, facing, 0.4);
  addBox(brass, cx, y + poleH - 0.1 - clothH, cz, clothW + 0.04, 0.03, 0.05, facing, 0.4);
}

// 带正确 UV 的薄板（旗面）
function addPanel(B, matrix, w, h, d) {
  const hx = w / 2;
  const hy = h / 2;
  const hz = d / 2;
  const local = [
    [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
    [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz],
  ];
  const world = local.map(p => {
    const v = new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(matrix);
    return [v.x, v.y, v.z];
  });
  const faces = [
    { idx: [4, 5, 6, 7], uv: [[0, 0], [1, 0], [1, 1], [0, 1]] },
    { idx: [1, 0, 3, 2], uv: [[0, 0], [1, 0], [1, 1], [0, 1]] },
    { idx: [0, 4, 7, 3], uv: [[0, 0], [0, 0], [0, 0], [0, 0]] },
    { idx: [5, 1, 2, 6], uv: [[0, 0], [0, 0], [0, 0], [0, 0]] },
    { idx: [7, 6, 2, 3], uv: [[0, 0], [0, 0], [0, 0], [0, 0]] },
    { idx: [0, 1, 5, 4], uv: [[0, 0], [0, 0], [0, 0], [0, 0]] },
  ];
  faces.forEach(face => {
    const p0 = world[face.idx[0]];
    const p1 = world[face.idx[1]];
    const p2 = world[face.idx[2]];
    const p3 = world[face.idx[3]];
    const ux = p1[0] - p0[0];
    const uy = p1[1] - p0[1];
    const uz = p1[2] - p0[2];
    const vx = p3[0] - p0[0];
    const vy = p3[1] - p0[1];
    const vz = p3[2] - p0[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nlen = Math.hypot(nx, ny, nz);
    if (!(nlen > 1e-7)) return;
    nx /= nlen;
    ny /= nlen;
    nz /= nlen;
    const base = B.pos.length / 3;
    [p0, p1, p2, p3].forEach((p, i) => {
      B.pos.push(p[0], p[1], p[2]);
      B.nor.push(nx, ny, nz);
      B.uv.push(face.uv[i][0], face.uv[i][1]);
      B.tan.push(1, 0, 0, 1);
    });
    B.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
}

// 花盆
function buildPlanter(stone, soil, x, z, y, size, h) {
  addBox(stone, x, y + h / 2, z, size, h, size, 0, STONE_TILE);
  addBox(stone, x, y + h - 0.05, z, size + 0.07, 0.1, size + 0.07, 0, STONE_TILE);
  addBox(stone, x, y + 0.04, z, size + 0.05, 0.08, size + 0.05, 0, STONE_TILE);
  addBox(soil, x, y + h - 0.02, z, size - 0.08, 0.06, size - 0.08, 0, 0.5);
}

// 绣球花团
function buildFlowerClump(B, foliage, x, y, z, radius, seed) {
  const blobs = 6;
  for (let i = 0; i < blobs; i += 1) {
    const a = (i / blobs) * Math.PI * 2 + seed;
    const r = radius * (0.42 + hash2(i, seed, 3) * 0.3);
    const bx = x + Math.cos(a) * radius * 0.45;
    const bz = z + Math.sin(a) * radius * 0.45;
    const by = y + radius * (0.35 + hash2(i, seed, 4) * 0.5);
    addBlob(B, bx, by, bz, r, r * 0.8, r, seed + i, 7, 5, 0.35, 0);
  }
  // 底部叶片
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + seed * 0.7;
    addBlob(foliage, x + Math.cos(a) * radius * 0.6, y + radius * 0.15, z + Math.sin(a) * radius * 0.6, radius * 0.45, radius * 0.22, radius * 0.45, seed + 40 + i, 6, 4, 0.30, 0);
  }
}

// 垂挂藤蔓
function buildVine(B, leaf, x, y, z, length, seed) {
  const beads = Math.max(3, Math.round(length / 0.11));
  for (let i = 0; i < beads; i += 1) {
    const t = i / beads;
    const sway = Math.sin(t * 4 + seed) * 0.05;
    addBlob(B, x + sway, y - t * length, z + sway * 0.6, 0.075 - t * 0.02, 0.09 - t * 0.02, 0.075 - t * 0.02, seed + i * 3, 6, 4, 0.4, 0);
  }
}

// 岩石块
function buildRock(B, x, y, z, rx, ry, rz, seed) {
  addBlob(B, x, y, z, rx, ry, rz, seed, 14, 9, 0.3, ROCK_TILE);
}

// ---------------------------------------------------------------------
// 主装配
// ---------------------------------------------------------------------
module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'ModelRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const groupStructure = new THREE.Group(); groupStructure.name = 'Structure';
  const groupBalustrade = new THREE.Group(); groupBalustrade.name = 'Balustrade';
  const groupDecor = new THREE.Group(); groupDecor.name = 'Decor';
  const groupRock = new THREE.Group(); groupRock.name = 'RockBase';
  root.add(groupStructure, groupBalustrade, groupDecor, groupRock);

  // ---------------- 材质 ----------------
  const limestoneMaps = makeLimestoneMaps(512);
  const marbleMaps = makeMarbleMaps(256);
  const rockMaps = makeRockMaps(256);
  const bannerMap = makeBannerTexture();

  const limestone = new THREE.MeshStandardMaterial({
    name: 'Limestone',
    map: limestoneMaps.albedo,
    normalMap: limestoneMaps.normal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: limestoneMaps.roughness,
    roughness: 1,
    metalness: 0,
    aoMap: limestoneMaps.ao,
    aoMapIntensity: 0.65,
    color: 0xffffff,
    side: THREE.FrontSide,
  });

  const marble = new THREE.MeshStandardMaterial({
    name: 'MarbleTrim',
    map: marbleMaps.albedo,
    normalMap: marbleMaps.normal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughnessMap: marbleMaps.roughness,
    roughness: 1,
    metalness: 0,
    color: 0xffffff,
    side: THREE.FrontSide,
  });

  const rockMaterial = new THREE.MeshStandardMaterial({
    name: 'CliffRock',
    map: rockMaps.albedo,
    normalMap: rockMaps.normal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: rockMaps.roughness,
    roughness: 1,
    metalness: 0,
    side: THREE.FrontSide,
  });

  const brass = new THREE.MeshStandardMaterial({
    name: 'AgedBrass',
    color: 0xe2b451,
    roughness: 0.3,
    metalness: 0.72,
    side: THREE.FrontSide,
  });

  const glass = new THREE.MeshStandardMaterial({
    name: 'LanternGlass',
    color: 0xfff0cc,
    roughness: 0.08,
    metalness: 0,
    transparent: true,
    opacity: 0.42,
    emissive: 0xffa53a,
    emissiveIntensity: 1.15,
    side: THREE.FrontSide,
    depthWrite: false,
  });

  const glow = new THREE.MeshStandardMaterial({
    name: 'LanternGlow',
    color: 0xffdca0,
    emissive: 0xffb347,
    emissiveIntensity: 3.2,
    roughness: 1,
    metalness: 0,
    side: THREE.FrontSide,
  });

  const cloth = new THREE.MeshStandardMaterial({
    name: 'RoyalBanner',
    map: bannerMap,
    roughness: 0.92,
    metalness: 0,
    color: 0xffffff,
    side: THREE.FrontSide,
  });

  const blossomBlue = new THREE.MeshStandardMaterial({ name: 'BlossomBlue', color: 0x7d74d8, roughness: 0.6, metalness: 0 });
  const blossomLilac = new THREE.MeshStandardMaterial({ name: 'BlossomLilac', color: 0xb49ce6, roughness: 0.62, metalness: 0 });
  const blossomWhite = new THREE.MeshStandardMaterial({ name: 'BlossomWhite', color: 0xf3eefb, roughness: 0.6, metalness: 0 });
  const foliage = new THREE.MeshStandardMaterial({ name: 'Foliage', color: 0x4e7c3c, roughness: 0.85, metalness: 0 });
  const soil = new THREE.MeshStandardMaterial({ name: 'Soil', color: 0x3a2b20, roughness: 1, metalness: 0 });

  // ---------------- 构建器 ----------------
  const B = {
    stone: createBuilder(),
    marble: createBuilder(),
    brass: createBuilder(),
    glass: createBuilder(),
    glow: createBuilder(),
    cloth: createBuilder(),
    blue: createBuilder(),
    lilac: createBuilder(),
    white: createBuilder(),
    foliage: createBuilder(),
    rock: createBuilder(),
    soil: createBuilder(),
  };

  const W = Y.W;
  const laneA = Y.laneA;
  const laneB = Y.laneB;
  const laneC = Y.laneC;

  // ---------------- 石材结构 ----------------
  // 梯段 A（左道，向北）
  buildFlight(B.stone, laneA, Y.frontZ, 12, 0, -1);
  // 平台 A（跨 A、B 两道）
  buildLanding(B.stone, (laneA + laneB) / 2, Y.aEndZ, Y.landAEndZ, (laneB + W / 2) - (laneA - W / 2), Y.yA);
  // 梯段 B（中道，向南）
  buildFlight(B.stone, laneB, Y.aEndZ, 7, Y.yA, 1);

  // 平台 B（跨 B、C 两道）：面层石板 + 后部实心体 + 前部拱券立面
  const lbX0 = laneB - W / 2;
  const lbX1 = laneC + W / 2;
  const lbCx = (lbX0 + lbX1) / 2;
  const lbWidth = lbX1 - lbX0;
  const lbDepth = Y.frontZ - Y.bEndZ;
  const deckBottom = Y.yB - 0.34;
  buildArcade(B.stone, lbCx, Y.frontZ, Y.bEndZ + 0.02, lbWidth, deckBottom, 2, 0.42);
  addBox(B.stone, lbCx, Y.yB - 0.17, (Y.bEndZ + Y.frontZ) / 2, lbWidth, 0.34, lbDepth, 0, STONE_TILE);
  addBox(B.stone, lbCx, Y.yB + 0.035, (Y.bEndZ + Y.frontZ) / 2, lbWidth + 0.06, 0.07, lbDepth + 0.06, 0, STONE_TILE);
  // 梯段 C（右道，向北）
  buildFlight(B.stone, laneC, Y.bEndZ, 11, Y.yB, -1);
  // 顶部观景平台
  buildLanding(B.stone, laneC, Y.cEndZ, Y.terraceEndZ, W, Y.yC);

  // 平台 A 端头收分（外侧挡墙）
  addBox(B.stone, (laneA + laneB) / 2, Y.yA / 2, Y.landAEndZ - 0.11, (laneB + W / 2) - (laneA - W / 2), Y.yA, 0.22, 0, STONE_TILE);
  // 顶部平台外挡墙
  addBox(B.stone, laneC, Y.yC / 2, Y.terraceEndZ + 0.09, W, Y.yC, 0.18, 0, STONE_TILE);

  // ---------------- 栏杆 ----------------
  const railH = 0.95;
  const edges = [];
  // 梯段 A 两侧
  edges.push([laneA - W / 2, Y.frontZ, 0, laneA - W / 2, Y.aEndZ, Y.yA]);
  edges.push([laneA + W / 2, Y.frontZ, 0, laneA + W / 2, Y.aEndZ, Y.yA]);
  // 平台 A 左、北、东三侧
  edges.push([laneA - W / 2, Y.aEndZ, Y.yA, laneA - W / 2, Y.landAEndZ, Y.yA]);
  edges.push([laneA - W / 2, Y.landAEndZ, Y.yA, laneB + W / 2, Y.landAEndZ, Y.yA]);
  edges.push([laneB + W / 2, Y.landAEndZ, Y.yA, laneB + W / 2, Y.aEndZ, Y.yA]);
  // 梯段 B 两侧
  edges.push([laneB - W / 2, Y.aEndZ, Y.yA, laneB - W / 2, Y.bEndZ, Y.yB]);
  edges.push([laneB + W / 2, Y.aEndZ, Y.yA, laneB + W / 2, Y.bEndZ, Y.yB]);
  // 平台 B 南、东、西三侧
  edges.push([laneB - W / 2, Y.bEndZ, Y.yB, laneB - W / 2, Y.frontZ, Y.yB]);
  edges.push([laneB - W / 2, Y.frontZ, Y.yB, laneC + W / 2, Y.frontZ, Y.yB]);
  edges.push([laneC + W / 2, Y.frontZ, Y.yB, laneC + W / 2, Y.bEndZ, Y.yB]);
  // 梯段 C 两侧
  edges.push([laneC - W / 2, Y.bEndZ, Y.yB, laneC - W / 2, Y.cEndZ, Y.yC]);
  edges.push([laneC + W / 2, Y.bEndZ, Y.yB, laneC + W / 2, Y.cEndZ, Y.yC]);
  // 顶部平台西、北、东三侧
  edges.push([laneC - W / 2, Y.cEndZ, Y.yC, laneC - W / 2, Y.terraceEndZ, Y.yC]);
  edges.push([laneC - W / 2, Y.terraceEndZ, Y.yC, laneC + W / 2, Y.terraceEndZ, Y.yC]);
  edges.push([laneC + W / 2, Y.terraceEndZ, Y.yC, laneC + W / 2, Y.cEndZ, Y.yC]);

  edges.forEach(([ax, az, ay, bx, bz, by]) => buildBalustrade(B.stone, B.marble, ax, az, ay, bx, bz, by));

  // 立柱与灯笼、旗帜
  const postHeight = 0.62;
  const postSize = 0.34;
  const posts = [
    { x: laneA - W / 2 + 0.17, z: Y.frontZ - 0.17, y: 0, lamp: true, banner: true, facing: 0.0 },
    { x: laneA + W / 2 - 0.17, z: Y.frontZ - 0.17, y: 0, lamp: true, banner: false, facing: 0.0 },
    { x: laneA - W / 2 + 0.17, z: Y.aEndZ + 0.06, y: Y.yA, lamp: true, banner: false, facing: 0.0 },
    { x: laneA - W / 2 + 0.17, z: Y.landAEndZ + 0.17, y: Y.yA, lamp: true, banner: true, facing: Math.PI },
    { x: laneB + W / 2 - 0.17, z: Y.bEndZ - 0.17, y: Y.yB, lamp: true, banner: false, facing: Math.PI },
    { x: laneB - W / 2 + 0.17, z: Y.frontZ - 0.17, y: Y.yB, lamp: true, banner: false, facing: 0.0 },
    { x: laneC + W / 2 - 0.17, z: Y.frontZ - 0.17, y: Y.yB, lamp: true, banner: true, facing: 0.0 },
    { x: laneC + W / 2 - 0.17, z: Y.cEndZ - 0.1, y: Y.yC, lamp: true, banner: false, facing: 0.0 },
    { x: laneC + W / 2 - 0.17, z: Y.terraceEndZ + 0.17, y: Y.yC, lamp: true, banner: false, facing: Math.PI },
    { x: laneC - W / 2 + 0.17, z: Y.terraceEndZ + 0.17, y: Y.yC, lamp: true, banner: false, facing: Math.PI },
  ];

  posts.forEach(post => {
    buildPedestal(B.stone, B.marble, post.x, post.z, post.y, postSize, postHeight);
    if (post.lamp) buildLantern(B.brass, B.glass, B.glow, post.x, post.z, post.y + postHeight + 0.12, 0.62);
    if (post.banner) buildBanner(B.brass, B.cloth, post.x, post.z, post.y + postHeight + 0.08, 0.9, post.facing);
  });

  // ---------------- 花盆与花丛 ----------------
  // 平台 A 转角花盆
  buildPlanter(B.stone, B.soil, laneA - W / 2 + 0.36, 0.55, Y.yA, 0.56, 0.5);
  buildFlowerClump(B.blue, B.foliage, laneA - W / 2 + 0.36, Y.yA + 0.56, 0.55, 0.3, 3);
  buildPlanter(B.stone, B.soil, laneB + W / 2 - 0.36, Y.landAEndZ + 0.35, Y.yA, 0.5, 0.46);
  buildFlowerClump(B.white, B.foliage, laneB + W / 2 - 0.36, Y.yA + 0.5, Y.landAEndZ + 0.35, 0.26, 8);

  // 平台 B 转角花盆
  buildPlanter(B.stone, B.soil, laneC + W / 2 - 0.38, Y.frontZ - 0.42, Y.yB, 0.56, 0.5);
  buildFlowerClump(B.blue, B.foliage, laneC + W / 2 - 0.38, Y.yB + 0.56, Y.frontZ - 0.42, 0.3, 17);

  // 顶部观景台花盆
  buildPlanter(B.stone, B.soil, laneC + W / 2 - 0.38, Y.terraceEndZ + 0.42, Y.yC, 0.52, 0.48);
  buildFlowerClump(B.white, B.foliage, laneC + W / 2 - 0.38, Y.yC + 0.52, Y.terraceEndZ + 0.42, 0.28, 21);
  buildPlanter(B.stone, B.soil, laneC - W / 2 + 0.32, Y.terraceEndZ + 0.42, Y.yC, 0.46, 0.42);
  buildFlowerClump(B.lilac, B.foliage, laneC - W / 2 + 0.32, Y.yC + 0.46, Y.terraceEndZ + 0.42, 0.25, 25);

  // 平台与观景台边沿的花丛点缀
  buildFlowerClump(B.blue, B.foliage, laneA - W / 2 + 0.24, Y.yA + 0.04, 0.6, 0.2, 41);
  buildFlowerClump(B.white, B.foliage, laneB + W / 2 - 0.24, Y.yA + 0.04, Y.landAEndZ + 0.9, 0.2, 43);
  buildFlowerClump(B.lilac, B.foliage, laneB - W / 2 + 0.24, Y.yB + 0.04, Y.frontZ - 0.35, 0.2, 45);
  buildFlowerClump(B.blue, B.foliage, laneC + W / 2 - 0.24, Y.yB + 0.04, Y.bEndZ + 0.35, 0.2, 47);
  buildFlowerClump(B.white, B.foliage, laneC - W / 2 + 0.24, Y.yC + 0.04, Y.cEndZ - 0.3, 0.2, 49);
  buildFlowerClump(B.lilac, B.foliage, laneC + W / 2 - 0.24, Y.yC + 0.04, Y.terraceEndZ + 1.1, 0.2, 51);

  // 平台边缘垂挂的紫藤
  const vines = [
    [laneC + W / 2, Y.yC + 0.72, Y.terraceEndZ + 0.9, 0.85, 2],
    [laneC + W / 2, Y.yC + 0.72, Y.terraceEndZ + 1.5, 0.68, 5],
    [laneC + W / 2, Y.yC + 0.72, Y.terraceEndZ + 2.2, 0.62, 23],
    [laneC + W / 2, Y.yC + 0.72, Y.cEndZ - 0.2, 0.9, 9],
    [laneB + W / 2, Y.yB + 0.7, Y.frontZ - 0.8, 0.75, 13],
    [laneB + W / 2, Y.yB + 0.7, Y.bEndZ + 1.2, 0.6, 27],
    [laneB - W / 2, Y.yB + 0.7, Y.bEndZ + 0.35, 0.7, 18],
    [laneC - W / 2, Y.yC + 0.72, Y.cEndZ + 0.6, 0.75, 29],
  ];
  vines.forEach(([x, y, z, len, seed], i) => {
    buildVine(i % 2 === 0 ? B.lilac : B.blue, x, y, z, len, seed);
    buildVine(B.foliage, x + 0.12, y, z + 0.1, len * 0.7, seed + 100);
  });

  // ---------------- 岩石基座 ----------------
  // 崖脚岩堆：小体量岩块贴合砌体基座
  buildRock(B.rock, -1.6, 0.5, Y.terraceEndZ - 0.35, 1.0, 0.55, 0.85, 31);
  buildRock(B.rock, 0.25, 0.55, Y.terraceEndZ - 0.6, 1.1, 0.6, 0.9, 33);
  buildRock(B.rock, 1.9, 0.6, Y.terraceEndZ - 0.3, 0.95, 0.65, 0.8, 35);
  buildRock(B.rock, -2.45, 0.35, Y.terraceEndZ + 0.45, 0.55, 0.4, 0.6, 37);
  buildRock(B.rock, 2.45, 0.4, Y.terraceEndZ + 0.55, 0.55, 0.45, 0.6, 39);
  buildRock(B.rock, -0.8, 0.3, Y.terraceEndZ + 1.0, 0.5, 0.3, 0.45, 41);
  buildRock(B.rock, 1.0, 0.28, Y.terraceEndZ + 1.15, 0.45, 0.28, 0.4, 45);

  // 岩石上的零星花丛
  buildFlowerClump(B.lilac, B.foliage, -1.6, 1.05, Y.terraceEndZ - 0.35, 0.24, 71);
  buildFlowerClump(B.blue, B.foliage, 1.9, 1.25, Y.terraceEndZ - 0.3, 0.26, 73);
  buildFlowerClump(B.white, B.foliage, 0.25, 1.15, Y.terraceEndZ - 0.6, 0.22, 75);

  // ---------------- 汇总网格 ----------------
  const meshes = [
    [B.stone, limestone, 'StoneStructure_Masonry', groupStructure],
    [B.marble, marble, 'Marble_Balustrade', groupBalustrade],
    [B.brass, brass, 'Brass_Hardware', groupDecor],
    [B.glass, glass, 'Glass_Lanterns', groupDecor],
    [B.glow, glow, 'Lantern_Glow', groupDecor],
    [B.cloth, cloth, 'Cloth_Banners', groupDecor],
    [B.blue, blossomBlue, 'Flowers_Blue', groupDecor],
    [B.lilac, blossomLilac, 'Flowers_Lilac', groupDecor],
    [B.white, blossomWhite, 'Flowers_White', groupDecor],
    [B.foliage, foliage, 'Foliage_Leaves', groupDecor],
    [B.rock, rockMaterial, 'Rock_Base', groupRock],
    [B.soil, soil, 'Planter_Soil', groupDecor],
  ];

  meshes.forEach(([builder, material, name, parent]) => {
    if (builder.pos.length === 0) return;
    const mesh = buildMesh(builder, material, name);
    parent.add(mesh);
  });

  root.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('Royal staircase rebuilt with masonry, brass and glass materials');
  return root;
};
