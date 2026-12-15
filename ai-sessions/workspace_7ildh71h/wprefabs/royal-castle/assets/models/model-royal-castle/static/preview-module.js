const THREE = require('three');

// ---------------------------------------------------------------------------
// ASSET_BRIEF — 皇家童话城堡（可进入建筑）
// 参考：奶油白石墙、浅米色石线脚、深蓝灰坡屋顶、金色装饰、蓝底金百合旗。
// 局部坐标：+Y 向上，+Z 为正面；入口完成面 Y=0，正门中心 (0,0,13)。
// 四层，层高 3.6m；中央双跑石梯连通各层；四角圆塔可进入，前塔有螺旋梯上瞭望室。
// ---------------------------------------------------------------------------
const ASSET_BRIEF = {
  identity: {
    objectClass: 'fairy-tale royal castle with explorable four-storey interior',
    confidence: 1,
    assumptions: [
      '参考图未给出内部平面，内部按外部尺度、四层要求和通行关系推导',
      '前庭比入口低 0.6m，装配时整体抬高 0.6m 使前庭与地面齐平',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['MainBlock', 'EastWing', 'WestWing', 'CornerTowers', 'CentralRoof', 'WingRoofs'],
    proportions: '36m wide x 26m deep; eaves 14.4m; central ridge 19.6m; front towers 26.4m',
    identityCues: [
      'cream stone walls with pale stone pilasters and string courses',
      'dark blue-grey slate hipped roofs and conical tower spires with gold finials',
      'arched windows with warm interior glow in rows of four storeys',
      'central stone porch with steps, balcony above and arched double timber gate',
      'royal blue banners with gold fleur-de-lis',
    ],
  },
  parts: [
    { id: 'StoneShell', level: 'macro', role: 'four-storey load-bearing shell with real window and door openings', materialRole: 'creamStone' },
    { id: 'InteriorStructure', level: 'macro', role: 'per-floor slabs, room partitions, ceilings and corridors', materialRole: 'creamStone' },
    { id: 'GrandStair', level: 'macro', role: 'double-flight stone stair connecting all four floors', materialRole: 'paleStone' },
    { id: 'CornerTowers', level: 'macro', role: 'four round towers with accessible round rooms, front pair with spiral stair to lookout', materialRole: 'creamStone' },
    { id: 'Roofs', level: 'macro', role: 'hipped slate roofs, conical spires, dormers, chimneys, gold finials', materialRole: 'blueSlate' },
    { id: 'GateDoors', level: 'meso', role: 'openable arched double timber gate on independent hinge pivots', materialRole: 'darkWood', moving: true },
    { id: 'Windows', level: 'meso', role: 'real arched openings, stone frames, iron mullions and warm glowing glass', materialRole: 'warmGlow' },
    { id: 'Banners', level: 'meso', role: 'royal blue banners with gold fleur-de-lis on facade and halls', materialRole: 'royalBanner' },
    { id: 'Furniture', level: 'meso', role: 'library, dining, bedchamber, throne, lounges, storage and lookout contents', materialRole: 'darkWood' },
    { id: 'Lighting', level: 'meso', role: 'gold chandeliers, wall sconces, candelabra and fireplace glow', materialRole: 'gold' },
    { id: 'Forecourt', level: 'macro', role: 'entrance platform, four stone steps and retaining edge', materialRole: 'paleStone' },
  ],
  materialRoles: {
    creamStone: { baseColor: 0xefe6d2, roughness: 0.86, metalness: 0.02 },
    paleStone: { baseColor: 0xf7f0e0, roughness: 0.7, metalness: 0.02 },
    blueSlate: { baseColor: 0x3c4a63, roughness: 0.52, metalness: 0.16 },
    gold: { baseColor: 0xc9a227, roughness: 0.28, metalness: 0.95 },
    darkWood: { baseColor: 0x4a2f1c, roughness: 0.62, metalness: 0.04 },
    oakWood: { baseColor: 0x8a5a32, roughness: 0.7, metalness: 0.02 },
    royalBlue: { baseColor: 0x1d2f63, roughness: 0.86, metalness: 0.02 },
    warmGlow: { baseColor: 0xffdca6, roughness: 0.4, emissive: 0xffb45c, emissiveIntensity: 1.1 },
  },
  detailBudget: {
    must: [
      'four complete floors with floors, walls and ceilings',
      'real arched window openings with warm light',
      'double-flight stair with landings and balustrades',
      'four enterable corner towers and a front-tower lookout',
      'openable arched timber gate',
      'library, royal hall, dining hall, bedchamber and lounges',
      'gold chandeliers, sconces and candelabra',
      'blue banners with gold fleur-de-lis',
    ],
    optional: ['dormers', 'flower boxes', 'paintings', 'book clutter', 'storage crates'],
  },
};

const D = {
  floorH: 3.6,
  slab: 0.3,
  wallT: 0.6,
  inX: 17.4,
  inZ: 12.4,
  hallHalf: 6.5,
  corrOut: 8.7,
  stairZ0: -0.5,
  stairZ1: -5.9,
  rearZ: -12.4,
  towerR: 3.3,
  towerIn: 2.8,
  towerCenters: [
    { x: 18.6, z: 13.6, front: true },
    { x: -18.6, z: 13.6, front: true },
    { x: 18.6, z: -13.6, front: false },
    { x: -18.6, z: -13.6, front: false },
  ],
  frontWallEnd: 16.0,
  sideWallEnd: 11.0,
  doorZ: 12.7,
  doorW: 3.0,
  doorRectH: 1.8,
  doorArchR: 1.5,
};

let MATS = null;
let GEO = null;
let SEED = 20261127;

function rnd() {
  SEED = (SEED * 1664525 + 1013904223) >>> 0;
  return SEED / 4294967296;
}

function range(a, b) {
  return a + (b - a) * rnd();
}

function cachedGeo(key, make) {
  let g = GEO.get(key);
  if (!g) {
    g = make();
    GEO.set(key, g);
  }
  return g;
}

function boxGeo(w, h, d) {
  return cachedGeo(`b:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`, () => new THREE.BoxGeometry(w, h, d));
}

function cylGeo(rt, rb, h, seg) {
  return cachedGeo(`c:${rt.toFixed(3)}:${rb.toFixed(3)}:${h.toFixed(3)}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
}

function addBox(name, parent, w, h, d, mat, x, y, z, ry = 0) {
  const mesh = new THREE.Mesh(boxGeo(w, h, d), mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  parent.add(mesh);
  return mesh;
}

function addCyl(name, parent, rt, rb, h, seg, mat, x, y, z) {
  const mesh = new THREE.Mesh(cylGeo(rt, rb, h, seg), mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function addSphere(name, parent, r, mat, x, y, z, seg = 6) {
  const s = Math.min(seg, 10);
  const mesh = new THREE.Mesh(cachedGeo(`s:${r.toFixed(3)}:${s}`, () => new THREE.SphereGeometry(r, s, Math.max(4, Math.round(s * 0.55)))), mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function addTorus(name, parent, radius, tube, mat, x, y, z, ry = 0, arc = Math.PI * 2) {
  const mesh = new THREE.Mesh(cachedGeo(`t:${radius.toFixed(3)}:${tube.toFixed(3)}:${arc.toFixed(3)}`, () => new THREE.TorusGeometry(radius, tube, 4, 12, arc)), mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  parent.add(mesh);
  return mesh;
}

function addGroup(name, parent, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}

// ---------------------------------------------------------------------------
// ç¨‹åºåŒ–çº¹ç†
// ---------------------------------------------------------------------------
function canvasTexture(size, draw, repeatX, repeatY) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is required');
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawStone(ctx, size, base, joint) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 2 + rnd() * 14;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(120,104,84,0.09)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.5 + rnd()), rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = joint;
  ctx.lineWidth = 2;
  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r += 1) {
    const y = r * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    const offset = r % 2 === 0 ? 0 : size / 12;
    for (let c = 0; c < 6; c += 1) {
      const x = offset + (c * size) / 6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
    }
  }
}

function drawSlate(ctx, size) {
  ctx.fillStyle = '#3b4860';
  ctx.fillRect(0, 0, size, size);
  const rows = 10;
  const rowH = size / rows;
  for (let r = 0; r < rows; r += 1) {
    const offset = r % 2 === 0 ? 0 : size / 16;
    for (let c = 0; c < 8; c += 1) {
      const x = offset + (c * size) / 8;
      const shade = 0.86 + rnd() * 0.28;
      const rr = Math.round(59 * shade);
      const gg = Math.round(72 * shade);
      const bb = Math.round(96 * shade);
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x + 1, r * rowH + 1, size / 8 - 2, rowH - 3);
      ctx.fillStyle = 'rgba(15,20,32,0.35)';
      ctx.fillRect(x, r * rowH + rowH - 3, size / 8, 2);
    }
  }
}

function drawWood(ctx, size) {
  ctx.fillStyle = '#603f24';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i += 1) {
    const x = rnd() * size;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(28,16,8,0.35)' : 'rgba(140,96,54,0.22)';
    ctx.lineWidth = 1 + rnd() * 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + range(-12, 12), size * 0.33, x + range(-12, 12), size * 0.66, x + range(-8, 8), size);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i += 1) {
    const y = (i * size) / 8;
    ctx.fillStyle = 'rgba(20,12,6,0.5)';
    ctx.fillRect(0, y, size, 2);
  }
}

function drawMarble(ctx, size) {
  ctx.fillStyle = '#e3d6bd';
  ctx.fillRect(0, 0, size, size);
  const n = 4;
  const cell = size / n;
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      ctx.fillStyle = (i + j) % 2 === 0 ? '#e6dac2' : '#d8c9ac';
      ctx.fillRect(i * cell, j * cell, cell, cell);
      for (let k = 0; k < 6; k += 1) {
        ctx.strokeStyle = 'rgba(160,148,124,0.20)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const x = i * cell + rnd() * cell;
        const y = j * cell + rnd() * cell;
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + range(-20, 20), y + 20, x + range(-20, 20), y + 40, x + range(-30, 30), y + 60);
        ctx.stroke();
      }
    }
  }
  ctx.strokeStyle = 'rgba(120,108,88,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= n; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * cell);
    ctx.lineTo(size, i * cell);
    ctx.stroke();
  }
}

function drawFleur(ctx, cx, cy, h, color) {
  const w = h * 0.68;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.5);
  ctx.bezierCurveTo(w * 0.3, -h * 0.24, w * 0.22, h * 0.1, 0, h * 0.18);
  ctx.bezierCurveTo(-w * 0.22, h * 0.1, -w * 0.3, -h * 0.24, 0, -h * 0.5);
  ctx.fill();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * w * 0.05, -h * 0.13);
    ctx.bezierCurveTo(s * w * 0.54, -h * 0.34, s * w * 0.5, h * 0.04, s * w * 0.2, h * 0.1);
    ctx.bezierCurveTo(s * w * 0.36, -h * 0.01, s * w * 0.3, -h * 0.09, s * w * 0.05, -h * 0.13);
    ctx.fill();
  }
  ctx.fillRect(-w * 0.34, h * 0.1, w * 0.68, h * 0.09);
  ctx.beginPath();
  ctx.moveTo(-w * 0.1, h * 0.19);
  ctx.quadraticCurveTo(0, h * 0.5, w * 0.1, h * 0.19);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBanner(ctx, size) {
  ctx.fillStyle = '#1b2c5e';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, size - 24, size - 24);
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, size - 56, size - 56);
  drawFleur(ctx, size / 2, size * 0.44, size * 0.62, '#d8b23a');
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = '#d8b23a';
    ctx.beginPath();
    ctx.arc(size * 0.5 + (i - 2.5) * 22, size * 0.9, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRug(ctx, size) {
  ctx.fillStyle = '#1d2f63';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 34, size - 68, size - 68);
  ctx.strokeStyle = 'rgba(201,162,39,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(50, 50 + i * ((size - 100) / 7));
    ctx.lineTo(size - 50, 50 + i * ((size - 100) / 7));
    ctx.stroke();
  }
  drawFleur(ctx, size / 2, size / 2, size * 0.42, '#d8b23a');
  for (const [x, y] of [[70, 70], [size - 70, 70], [70, size - 70], [size - 70, size - 70]]) {
    drawFleur(ctx, x, y, size * 0.12, '#d8b23a');
  }
}

function drawPainting(ctx, size) {
  const sky = ctx.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, '#8fb4d8');
  sky.addColorStop(0.55, '#d9e2ea');
  sky.addColorStop(1, '#7c8f6b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#6f7f5c';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.68);
  ctx.bezierCurveTo(size * 0.3, size * 0.5, size * 0.6, size * 0.78, size, size * 0.58);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.fill();
  ctx.fillStyle = '#4f5f45';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.8);
  ctx.bezierCurveTo(size * 0.35, size * 0.66, size * 0.7, size * 0.9, size, size * 0.74);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,210,0.85)';
  ctx.beginPath();
  ctx.arc(size * 0.72, size * 0.24, size * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

function createMaterials() {
  const texWall = canvasTexture(512, (c, s) => drawStone(c, s, '#e9dcc3', 'rgba(120,104,84,0.45)'), 3, 3);
  const texTrim = canvasTexture(256, (c, s) => drawStone(c, s, '#f3e8d2', 'rgba(175,160,134,0.3)'), 1, 1);
  const texSlate = canvasTexture(512, drawSlate, 4, 4);
  const texWood = canvasTexture(256, drawWood, 2, 2);
  const texMarble = canvasTexture(512, drawMarble, 6, 6);
  const texRug = canvasTexture(512, drawRug, 1, 1);
  const texBanner = canvasTexture(256, drawBanner, 1, 1);
  const texPainting = canvasTexture(256, drawPainting, 1, 1);

  const mats = {
    wall: new THREE.MeshStandardMaterial({ color: 0xffffff, map: texWall, roughness: 0.86, metalness: 0.02 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xffffff, map: texTrim, roughness: 0.7, metalness: 0.02 }),
    floor: new THREE.MeshStandardMaterial({ color: 0xffffff, map: texMarble, roughness: 0.55, metalness: 0.03 }),
    roof: new THREE.MeshStandardMaterial({ color: 0xffffff, map: texSlate, roughness: 0.52, metalness: 0.16 }),
    wood: new THREE.MeshStandardMaterial({ color: 0xffffff, map: texWood, roughness: 0.62, metalness: 0.04 }),
    oak: new THREE.MeshStandardMaterial({ color: 0x9a6a3c, map: texWood, roughness: 0.7, metalness: 0.02 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.28, metalness: 0.95 }),
    goldDark: new THREE.MeshStandardMaterial({ color: 0x8c6a1c, roughness: 0.42, metalness: 0.85 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.5, metalness: 0.75 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x1d2f63, roughness: 0.86, metalness: 0.02 }),
    blueLight: new THREE.MeshStandardMaterial({ color: 0x3a5390, roughness: 0.8, metalness: 0.02 }),
    velvet: new THREE.MeshStandardMaterial({ color: 0x23386e, roughness: 0.94, metalness: 0 }),
    creamFabric: new THREE.MeshStandardMaterial({ color: 0xf0e6cf, roughness: 0.9, metalness: 0 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xffdca6, emissive: 0xffb45c, emissiveIntensity: 1.0, roughness: 0.38, metalness: 0, transparent: true, opacity: 0.92 }),
    glassCool: new THREE.MeshStandardMaterial({ color: 0xbcd6ea, emissive: 0x6f8fb0, emissiveIntensity: 0.25, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.5 }),
    flame: new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa33c, emissiveIntensity: 2.2, roughness: 0.5 }),
    warmStone: new THREE.MeshStandardMaterial({ color: 0xffe9c0, emissive: 0xffc978, emissiveIntensity: 0.5, roughness: 0.8 }),
    rug: new THREE.MeshStandardMaterial({ color: 0xffffff, map: texRug, roughness: 0.95, metalness: 0 }),
    banner: new THREE.MeshStandardMaterial({ color: 0xffffff, map: texBanner, roughness: 0.85, metalness: 0.02 }),
    painting: new THREE.MeshStandardMaterial({ color: 0xffffff, map: texPainting, roughness: 0.8, metalness: 0 }),
    candle: new THREE.MeshStandardMaterial({ color: 0xf3e7c8, roughness: 0.75, metalness: 0 }),
    fire: new THREE.MeshStandardMaterial({ color: 0xff8a3d, emissive: 0xff5a12, emissiveIntensity: 2.4, roughness: 0.6 }),
    plant: new THREE.MeshStandardMaterial({ color: 0x37573a, roughness: 0.85, metalness: 0 }),
    plantLight: new THREE.MeshStandardMaterial({ color: 0x557a48, roughness: 0.85, metalness: 0 }),
    flower: new THREE.MeshStandardMaterial({ color: 0x6b7fc4, roughness: 0.8, metalness: 0 }),
    terracotta: new THREE.MeshStandardMaterial({ color: 0xa4674a, roughness: 0.85, metalness: 0 }),
    books: [
      new THREE.MeshStandardMaterial({ color: 0x6b2f2a, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x2c3f63, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x4d5c36, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x8a6a35, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x5a3a5e, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x8f7a5a, roughness: 0.8 }),
    ],
  };
  Object.values(mats).forEach((m) => {
    if (m && m.isMaterial) m.side = THREE.FrontSide;
  });
  return mats;
}

// ---------------------------------------------------------------------------
// å¢™ä½“ä¸ŽçœŸå®žæ´žå£
// ---------------------------------------------------------------------------
function openingGlassShape(w, rectH, archR) {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, rectH);
  if (archR > 0) s.absarc(0, rectH, archR, Math.PI, 0, true);
  else s.lineTo(r, rectH);
  s.lineTo(r, 0);
  s.closePath();
  return s;
}

function archPlateGeometry(width, thickness) {
  const r = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, r);
  s.lineTo(r, r);
  s.lineTo(r, 0);
  s.absarc(0, 0, r, 0, Math.PI, false);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -thickness / 2);
  return g;
}

function addArchPlate(parent, axis, at, fixed, y, width, thickness, mat) {
  const mesh = new THREE.Mesh(archPlateGeometry(width, thickness), mat);
  mesh.name = 'ArchPlate';
  if (axis === 'x') {
    mesh.position.set(at, y, fixed);
  } else {
    mesh.rotation.y = Math.PI / 2;
    mesh.position.set(fixed - thickness / 2, y, at);
  }
  parent.add(mesh);
  return mesh;
}

function addWindowDressing(parent, axis, at, fixed, yBase, w, sill, rectH, arch, thickness, outer) {
  const cx = axis === 'x' ? at : fixed;
  const cz = axis === 'x' ? fixed : at;
  const ry = axis === 'x' ? 0 : Math.PI / 2;
  const g = addGroup('Window', parent, cx, 0, cz, ry);
  const r = w / 2;
  const springY = yBase + sill + rectH;

  const glassGeo = new THREE.ExtrudeGeometry(openingGlassShape(w, rectH, arch ? r : 0), { depth: 0.06, bevelEnabled: false, curveSegments: 6 });
  glassGeo.translate(0, 0, -0.03);
  const glass = new THREE.Mesh(glassGeo, MATS.glass);
  glass.name = 'WarmGlass';
  glass.position.set(0, yBase + sill, 0);
  g.add(glass);

  const t = thickness + 0.16;
  addBox('Jamb', g, 0.14, rectH + 0.2, t, MATS.trim, -r - 0.08, yBase + sill + rectH / 2, 0);
  addBox('Jamb', g, 0.14, rectH + 0.2, t, MATS.trim, r + 0.08, yBase + sill + rectH / 2, 0);
  addBox('Sill', g, w + 0.5, 0.12, t + 0.2, MATS.trim, 0, yBase + sill - 0.06, 0);

  if (arch) addTorus('ArchTrim', g, r + 0.05, 0.07, outer ? MATS.gold : MATS.trim, 0, springY, 0, 0, Math.PI);
  addBox('Mullion', g, 0.05, rectH, 0.16, MATS.iron, 0, yBase + sill + rectH / 2, 0);
  if (outer) {
    addBox('FlowerBox', g, w + 0.2, 0.3, 0.4, MATS.terracotta, 0, yBase + sill - 0.22, thickness / 2 + 0.16);
    for (let i = 0; i < 2; i += 1) {
      addSphere('Bloom', g, 0.12, i % 2 ? MATS.flower : MATS.plantLight, -r + 0.35 + i * (w - 0.7), yBase + sill - 0.02, thickness / 2 + 0.16, 6);
    }
  }
  return g;
}

function addDoorDressing(parent, axis, at, fixed, yBase, w, rectH, arch, thickness) {
  const cx = axis === 'x' ? at : fixed;
  const cz = axis === 'x' ? fixed : at;
  const ry = axis === 'x' ? 0 : Math.PI / 2;
  const g = addGroup('DoorFrame', parent, cx, 0, cz, ry);
  const r = w / 2;
  addBox('Jamb', g, 0.18, rectH + 0.1, thickness + 0.16, MATS.trim, -r - 0.09, yBase + rectH / 2, 0);
  addBox('Jamb', g, 0.18, rectH + 0.1, thickness + 0.16, MATS.trim, r + 0.09, yBase + rectH / 2, 0);
  if (arch) addTorus('ArchTrim', g, r + 0.06, 0.08, MATS.trim, 0, yBase + rectH, 0, 0, Math.PI);
  return g;
}

function addWall(name, parent, opts) {
  const { axis, fixed, from, to, yBase, height, thickness, mat, openings = [], dress = true } = opts;
  const g = addGroup(name, parent);
  const seg = (a, b, y0, y1) => {
    if (b - a < 0.02 || y1 - y0 < 0.02) return;
    const len = b - a;
    const cy = (y0 + y1) / 2;
    if (axis === 'x') addBox('WallSeg', g, len, y1 - y0, thickness, mat, (a + b) / 2, cy, fixed);
    else addBox('WallSeg', g, thickness, y1 - y0, len, mat, fixed, cy, (a + b) / 2);
  };
  const ops = openings.slice().sort((a, b) => a.at - b.at);
  let cursor = from;
  for (const op of ops) {
    const left = op.at - op.width / 2;
    const right = op.at + op.width / 2;
    if (left > cursor) seg(cursor, left, yBase, yBase + height);
    const sill = op.sill || 0;
    const rectH = op.rectH;
    if (sill > 0) seg(left, right, yBase, yBase + sill);
    if (op.arch) {
      const spring = yBase + sill + rectH;
      addArchPlate(g, axis, op.at, fixed, spring, op.width, thickness, mat);
      const top = spring + op.width / 2;
      if (yBase + height - top > 0.02) seg(left, right, top, yBase + height);
    } else {
      const top = yBase + sill + rectH;
      if (yBase + height - top > 0.02) seg(left, right, top, yBase + height);
    }
    if (dress) {
      if (op.kind === 'window') addWindowDressing(g, axis, op.at, fixed, yBase, op.width, sill, rectH, !!op.arch, thickness, !!op.outer);
      else if (op.kind === 'door') addDoorDressing(g, axis, op.at, fixed, yBase, op.width, rectH, !!op.arch, thickness);
    }
    cursor = right;
  }
  if (cursor < to) seg(cursor, to, yBase, yBase + height);
  return g;
}

// ---------------------------------------------------------------------------
// æ¥¼æ¿ï¼ˆå¸¦çŸ©å½¢æ´ž / åœ†æ´žï¼‰
// ---------------------------------------------------------------------------
function slabWithRectHole(name, parent, x0, x1, z0, z1, hole, yTop, thickness, mat) {
  const g = addGroup(name, parent);
  const y = yTop - thickness / 2;
  if (!hole) {
    addBox('Slab', g, x1 - x0, thickness, z1 - z0, mat, (x0 + x1) / 2, y, (z0 + z1) / 2);
    return g;
  }
  const { xa, xb, za, zb } = hole;
  addBox('Slab', g, x1 - x0, thickness, za - z0, mat, (x0 + x1) / 2, y, (z0 + za) / 2);
  addBox('Slab', g, x1 - x0, thickness, z1 - zb, mat, (x0 + x1) / 2, y, (zb + z1) / 2);
  addBox('Slab', g, xa - x0, thickness, zb - za, mat, (x0 + xa) / 2, y, (za + zb) / 2);
  addBox('Slab', g, x1 - xb, thickness, zb - za, mat, (xb + x1) / 2, y, (za + zb) / 2);
  return g;
}

function slabWithRoundHoles(name, parent, x0, x1, z0, z1, holes, yTop, thickness, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(x0, z0);
  shape.lineTo(x1, z0);
  shape.lineTo(x1, z1);
  shape.lineTo(x0, z1);
  shape.closePath();
  for (const h of holes) {
    const path = new THREE.Path();
    path.absarc(h.x, h.z, h.r, 0, Math.PI * 2, true);
    shape.holes.push(path);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 24 });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, yTop, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'SlabTop';
  parent.add(mesh);
  return mesh;
}

// ---------------------------------------------------------------------------
// æ æ† / æ‰¶æ‰‹
// ---------------------------------------------------------------------------
function addBalustrade(parent, name, x1, z1, x2, z2, y, height = 1.0, mat = MATS.trim) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.1) return null;
  const g = addGroup(name, parent, (x1 + x2) / 2, y, (z1 + z2) / 2, Math.atan2(dx, dz));
  addBox('TopRail', g, 0.16, 0.1, len, mat, 0, height, 0);
  addBox('BottomRail', g, 0.14, 0.12, len, mat, 0, 0.16, 0);
  const count = Math.max(2, Math.floor(len / 0.82));
  const baluster = cachedGeo('baluster', () => new THREE.BoxGeometry(0.09, 0.58, 0.09));
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const m = new THREE.Mesh(baluster, mat);
    m.name = 'Baluster';
    m.position.set(0, 0.12, -len / 2 + t * len);
    m.scale.setScalar(1.4);
    g.add(m);
  }
  addBox('Post', g, 0.22, height + 0.16, 0.22, mat, 0, (height + 0.16) / 2, -len / 2);
  addBox('Post', g, 0.22, height + 0.16, 0.22, mat, 0, (height + 0.16) / 2, len / 2);
  return g;
}

function addSlopedRailing(parent, name, x, z1, y1, z2, y2, mat = MATS.trim) {
  const dz = z2 - z1;
  const dy = y2 - y1;
  const len = Math.hypot(dz, dy);
  const g = addGroup(name, parent, x, (y1 + y2) / 2, (z1 + z2) / 2);
  const rail = addBox('HandRail', g, 0.1, 0.1, len, mat, 0, 0.98, 0);
  rail.rotation.x = -Math.atan2(dy, dz);
  const count = Math.max(3, Math.floor(len / 0.55));
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const z = -len / 2 + t * len;
    const localY = (z / len) * dy;
    addBox('Baluster', g, 0.07, 0.95, 0.07, mat, 0, localY + 0.48, z);
  }
  return g;
}

// ---------------------------------------------------------------------------
// æ¥¼æ¢¯
// ---------------------------------------------------------------------------
function addStairFlight(parent, name, opts) {
  const { x0, x1, zStart, zEnd, yStart, yEnd } = opts;
  const steps = Math.max(1, Math.round((yEnd - yStart) / 0.15));
  const rise = (yEnd - yStart) / steps;
  const tread = (zEnd - zStart) / steps;
  const g = addGroup(name, parent);
  for (let i = 0; i < steps; i += 1) {
    const yTop = yStart + rise * (i + 1);
    const zc = zStart + tread * (i + 0.5);
    addBox('Step', g, x1 - x0, yTop - (yStart - 0.02), Math.abs(tread) + 0.02, MATS.trim, (x0 + x1) / 2, yTop - (yTop - (yStart - 0.02)) / 2, zc);
    addBox('Runner', g, Math.min(2.4, (x1 - x0) * 0.55), 0.02, Math.abs(tread) * 0.82, MATS.rug, (x0 + x1) / 2, yTop + 0.011, zc);
  }
  return g;
}

function addSpiralStair(parent, name, cx, cz, y0, y1, rOuter, rInner, stepDeg) {
  const g = addGroup(name, parent, cx, 0, cz);
  const total = Math.round((y1 - y0) / 0.15);
  const arc = (stepDeg * Math.PI) / 180;
  for (let i = 0; i < total; i += 1) {
    const a0 = i * arc - arc * 0.08;
    const a1 = (i + 1) * arc + 0.012;
    const s = new THREE.Shape();
    s.moveTo(Math.cos(a0) * rOuter, Math.sin(a0) * rOuter);
    s.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
    s.lineTo(Math.cos(a1) * rInner, Math.sin(a1) * rInner);
    s.lineTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: false, curveSegments: 3 });
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, MATS.trim);
    mesh.name = 'SpiralStep';
    mesh.position.y = y0 + (i + 1) * 0.15;
    g.add(mesh);
    if (i % 2 === 0) {
      const mid = i * arc;
      addBox('SpiralBaluster', g, 0.05, 0.9, 0.05, MATS.goldDark, Math.cos(mid) * rOuter * 0.94, y0 + (i + 1) * 0.15 + 0.45, Math.sin(mid) * rOuter * 0.94);
    }
  }
  addCyl('Newel', g, rInner * 0.9, rInner * 0.9, y1 - y0, 12, MATS.trim, 0, (y0 + y1) / 2, 0);
  return g;
}

// ---------------------------------------------------------------------------
// å±‹é¡¶
// ---------------------------------------------------------------------------
function addHipRoof(name, parent, w, d, h, x, y, z, mat) {
  const hw = w / 2;
  const hd = d / 2;
  const alongZ = d >= w;
  const ridgeHalf = Math.abs(d - w) / 2;
  const positions = [];
  const uvs = [];
  const pushTri = (a, b, c) => {
    const ab = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const ac = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const n = ab.clone().cross(ac);
    if (n.y < 0) {
      const t = b;
      b = c;
      c = t;
    }
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    a = a, b = b, c = c;
    uvs.push(a[0] * 0.22, a[2] * 0.22, b[0] * 0.22, b[2] * 0.22, c[0] * 0.22, c[2] * 0.22);
  };
  if (alongZ) {
    const A = [-hw, 0, -hd];
    const B = [hw, 0, -hd];
    const C = [hw, 0, hd];
    const Dp = [-hw, 0, hd];
    const R1 = [0, h, -ridgeHalf];
    const R2 = [0, h, ridgeHalf];
    pushTri(A, Dp, R2);
    pushTri(A, R2, R1);
    pushTri(C, B, R1);
    pushTri(C, R1, R2);
    pushTri(B, A, R1);
    pushTri(Dp, C, R2);
  } else {
    const A = [-hw, 0, -hd];
    const B = [hw, 0, -hd];
    const C = [hw, 0, hd];
    const Dp = [-hw, 0, hd];
    const R1 = [-ridgeHalf, h, 0];
    const R2 = [ridgeHalf, h, 0];
    pushTri(B, A, R1);
    pushTri(B, R1, R2);
    pushTri(A, Dp, R2);
    pushTri(A, R2, R1);
    pushTri(C, B, R2);
    pushTri(C, R2, R1);
    pushTri(Dp, C, R1);
    pushTri(Dp, R1, R2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// ---------------------------------------------------------------------------
// æ——å¸œ / åŒ¾é¢ / å£ç¯ï¼ˆå¤–ç«‹é¢ä¸Žå®¤å†…å…±ç”¨ï¼‰
// ---------------------------------------------------------------------------
function addBanner(parent, name, x, y, z, ry, w = 1.35, h = 3.0) {
  const g = addGroup(name, parent, x, y, z, ry);
  addCyl('Rod', g, 0.035, 0.035, w + 0.28, 8, MATS.gold, 0, 0.06, 0);
  g.children[g.children.length - 1].rotation.z = Math.PI / 2;
  addSphere('RodCap', g, 0.07, MATS.gold, -(w / 2 + 0.14), 0.06, 0, 8);
  addSphere('RodCap', g, 0.07, MATS.gold, w / 2 + 0.14, 0.06, 0, 8);
  addBox('Cloth', g, w, h, 0.05, MATS.banner, 0, -h / 2, 0);
  addBox('Fringe', g, w, 0.1, 0.07, MATS.gold, 0, -h - 0.02, 0);
  return g;
}

function addPlaque(parent, name, x, y, z, ry, size = 0.95) {
  const g = addGroup(name, parent, x, y, z, ry);
  addBox('Frame', g, size, size, 0.1, MATS.gold, 0, 0, 0);
  addBox('Field', g, size * 0.78, size * 0.78, 0.04, MATS.banner, 0, 0, 0.06);
  return g;
}

function addSconce(parent, name, x, y, z, ry, scale = 1) {
  const g = addGroup(name, parent, x, y, z, ry);
  const s = scale;
  addBox('Bracket', g, 0.1 * s, 0.42 * s, 0.1 * s, MATS.goldDark, 0, 0, 0.06 * s);
  addBox('Arm', g, 0.05 * s, 0.3 * s, 0.28 * s, MATS.gold, 0, 0.12 * s, 0.16 * s);
  addCupAndCandle(g, s, 0, 0.2 * s, 0.3 * s, 0.34 * s, 0.11 * s);
  addSphere('Flame', g, 0.07 * s, MATS.flame, 0, 0.62 * s, 0.3 * s, 6);
  return g;
}

function addCupAndCandle(g, s, x, y, z, h, cupR) {
  addCyl('Cup', g, cupR * s, 0.07 * s, 0.09 * s, 6, MATS.gold, x, y, z);
  addCyl('Candle', g, 0.05 * s, 0.05 * s, h * s, 6, MATS.candle, x, y + h * s * 0.62, z);
}

// ---------------------------------------------------------------------------
// æ¥¼æ¿è½®å»“ï¼šå››è§’æŒ‰å¡”æ¥¼å†…åœ†å’¬å£
// ---------------------------------------------------------------------------
function deckShape(x0, x1, z0, z1) {
  const r = 2.8;
  const towers = [
    { cx: -18.6, cz: -13.6 },
    { cx: 18.6, cz: -13.6 },
    { cx: 18.6, cz: 13.6 },
    { cx: -18.6, cz: 13.6 },
  ];
  const info = towers.map((t) => {
    const ex = t.cx < 0 ? x0 : x1;
    const ez = t.cz < 0 ? z0 : z1;
    const dx = Math.abs(ex - t.cx);
    const dz = Math.abs(ez - t.cz);
    const vz = t.cz + Math.sign(ez - t.cz) * Math.sqrt(Math.max(0.0001, r * r - dx * dx));
    const hx = t.cx + Math.sign(ex - t.cx) * Math.sqrt(Math.max(0.0001, r * r - dz * dz));
    return {
      t,
      ex,
      ez,
      vz,
      hx,
      aV: Math.atan2(vz - t.cz, ex - t.cx),
      aH: Math.atan2(ez - t.cz, hx - t.cx),
    };
  });
  const bl = info[0];
  const br = info[1];
  const tr = info[2];
  const tl = info[3];
  const s = new THREE.Shape();
  const arc = (cx, cz, a0, a1) => {
    const n = 10;
    for (let i = 1; i <= n; i += 1) {
      const a = a0 + ((a1 - a0) * i) / n;
      s.lineTo(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
    }
  };
  s.moveTo(bl.ex, bl.vz);
  arc(bl.t.cx, bl.t.cz, bl.aV, bl.aH);
  s.lineTo(br.hx, z0);
  arc(br.t.cx, br.t.cz, br.aH, br.aV);
  s.lineTo(x1, tr.vz);
  arc(tr.t.cx, tr.t.cz, tr.aV, tr.aH);
  s.lineTo(tl.hx, z1);
  arc(tl.t.cx, tl.t.cz, tl.aH, tl.aV);
  s.lineTo(x0, bl.vz);
  s.closePath();
  return s;
}

function addDeck(parent, yTop) {
  const shape = deckShape(-17.4, 17.4, -12.4, 12.4);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false, curveSegments: 24 });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, yTop, 0);
  const mesh = new THREE.Mesh(geo, MATS.floor);
  mesh.name = 'RoofDeck';
  parent.add(mesh);
  return mesh;
}

// ---------------------------------------------------------------------------
// åœ†å¡”
// ---------------------------------------------------------------------------
function ringSectorGeometry(rOut, rIn, a0, a1, h) {
  const shape = new THREE.Shape();
  const segs = 24;
  shape.moveTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
  for (let i = 1; i <= segs; i += 1) {
    const a = a0 + ((a1 - a0) * i) / segs;
    shape.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
  }
  for (let i = segs; i >= 0; i -= 1) {
    const a = a0 + ((a1 - a0) * i) / segs;
    shape.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function addTowerWindow(parent, cx, cz, yBase, angle, w = 0.9, h = 1.7, material = MATS.glass) {
  const px = cx + Math.cos(angle) * 3.29;
  const pz = cz + Math.sin(angle) * 3.29;
  const ry = Math.PI / 2 - angle;
  const g = addGroup('TowerWindow', parent, px, yBase, pz, ry);
  addBox('WarmGlass', g, w, h, 0.06, material, 0, h / 2, 0.02);
  addBox('Jamb', g, 0.12, h + 0.16, 0.16, MATS.trim, -w / 2 - 0.06, h / 2, 0.06);
  addBox('Jamb', g, 0.12, h + 0.16, 0.16, MATS.trim, w / 2 + 0.06, h / 2, 0.06);
  addBox('Sill', g, w + 0.3, 0.1, 0.24, MATS.trim, 0, -0.05, 0.08);
  addTorus('Arch', g, w / 2 + 0.04, 0.06, MATS.trim, 0, h, 0.05, 0, Math.PI);
  addBox('Mullion', g, 0.04, h, 0.1, MATS.iron, 0, h / 2, 0.07);
  return g;
}

function addCornerTower(parent, cfg, level) {
  const { x: cx, z: cz, front } = cfg;
  const g = addGroup(front ? 'FrontTower' : 'RearTower', parent, 0, 0, 0);
  const doorAngle = Math.atan2(-cz, -cx);
  const halfGap = Math.asin(0.9 / 2.8);
  const shapeAngle = -doorAngle;

  for (let i = 0; i < 4; i += 1) {
    const yb = i * 3.6;
    const lower = new THREE.Mesh(ringSectorGeometry(3.3, 2.8, shapeAngle + halfGap, shapeAngle - halfGap + Math.PI * 2, 2.8), MATS.wall);
    lower.name = 'TowerRing';
    lower.position.set(cx, yb, cz);
    g.add(lower);
    const upper = new THREE.Mesh(ringSectorGeometry(3.3, 2.8, 0, Math.PI * 2, 0.8), MATS.wall);
    upper.name = 'TowerRing';
    upper.position.set(cx, yb + 2.8, cz);
    g.add(upper);

    const px = cx + Math.cos(doorAngle) * 2.8;
    const pz = cz + Math.sin(doorAngle) * 2.8;
    const dg = addGroup('TowerDoor', g, px, yb, pz, Math.PI / 2 - doorAngle);
    addTorus('Arch', dg, 0.92, 0.09, MATS.trim, 0, 1.9, 0.04, 0, Math.PI);
    addBox('Jamb', dg, 0.16, 1.9, 0.18, MATS.trim, -0.95, 0.95, 0.04);
    addBox('Jamb', dg, 0.16, 1.9, 0.18, MATS.trim, 0.95, 0.95, 0.04);
    addBox('Lintel', dg, 2.1, 0.18, 0.2, MATS.trim, 0, 1.98, 0.04);

    const outAngle = Math.atan2(cz, cx);
    addTowerWindow(g, cx, cz, yb + 0.85, outAngle, 0.9, 1.6);
  }

  for (let i = 0; i < 4; i += 1) {
    const disc = addCyl('TowerFloor', g, 2.8, 2.8, 0.3, 16, MATS.floor, cx, i * 3.6 - 0.15, cz);
    disc.name = 'TowerFloor';
  }

  if (front) {
    const shaft = new THREE.Mesh(ringSectorGeometry(3.3, 2.8, 0, Math.PI * 2, 2.7), MATS.wall);
    shaft.name = 'TowerShaft';
    shaft.position.set(cx, 14.4, cz);
    g.add(shaft);
    for (let i = 0; i < 2; i += 1) {
      const yb = 14.5 + i * 1.35;
      const outAngle = Math.atan2(cz, cx);
      addTowerWindow(g, cx, cz, yb, outAngle, 0.8, 1.15);
      addTowerWindow(g, cx, cz, yb, outAngle + 0.6, 0.7, 1.05);
      addTowerWindow(g, cx, cz, yb, outAngle - 0.6, 0.7, 1.05);
    }
    // çŽ¯å½¢è§‚æ™¯å»Š
    const gallery = new THREE.Mesh(ringSectorGeometry(3.9, 2.8, 0, Math.PI * 2, 0.3), MATS.trim);
    gallery.name = 'LookoutGallery';
    gallery.position.set(cx, 17.1 - 0.3, cz);
    g.add(gallery);
    for (let i = 0; i < 8; i += 1) {
      const a0 = (i * Math.PI) / 4;
      const a1 = ((i + 1) * Math.PI) / 4;
      addBalustrade(g, 'GalleryRail', cx + Math.cos(a0) * 3.82, cz + Math.sin(a0) * 3.82, cx + Math.cos(a1) * 3.82, cz + Math.sin(a1) * 3.82, 17.1, 0.95, MATS.trim);
    }
    // èžºæ—‹æ¥¼æ¢¯ï¼šèµ·ç‚¹é¿å¼€å¡”é—¨ï¼Œç»ˆç‚¹å¯¹é½çž­æœ›å®¤åœ°æ¿å¼€å£
    const startWorld = doorAngle + 1.0;
    const stair = addSpiralStair(g, 'SpiralStair', cx, cz, 10.8, 17.1, 2.45, 0.6, 15);
    stair.rotation.y = -startWorld;
    const gapWorld = startWorld + (42 * 15 * Math.PI) / 180;
    const gapShape = -gapWorld;
    // çž­æœ›å®¤ï¼šæ å¢™ + æŸ± + çŽ¯æ¢
    const parapet = new THREE.Mesh(ringSectorGeometry(2.9, 2.65, 0, Math.PI * 2, 0.9), MATS.wall);
    parapet.name = 'LookoutParapet';
    parapet.position.set(cx, 17.1, cz);
    g.add(parapet);
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      addCyl('LookoutColumn', g, 0.15, 0.17, 2.8, 8, MATS.trim, cx + Math.cos(a) * 2.85, 18.5, cz + Math.sin(a) * 2.85);
      addTorus('LookoutArch', g, 0.62, 0.06, MATS.trim, cx + Math.cos(a + Math.PI / 8) * 2.85, 19.3, cz + Math.sin(a + Math.PI / 8) * 2.85, Math.PI / 2 - (a + Math.PI / 8), Math.PI);
    }
    const beam = new THREE.Mesh(ringSectorGeometry(3.2, 2.55, 0, Math.PI * 2, 0.4), MATS.trim);
    beam.name = 'LookoutBeam';
    beam.position.set(cx, 19.9, cz);
    g.add(beam);
    // çž­æœ›å®¤åœ°æ¿ï¼ˆç•™å‡ºèžºæ—‹æ¢¯ä¸Šå£ï¼‰
    const floor = new THREE.Mesh(ringSectorGeometry(3.9, 0.55, gapShape + 0.28, gapShape - 0.28 + Math.PI * 2, 0.3), MATS.floor);
    floor.name = 'LookoutFloor';
    floor.position.set(cx, 17.1 - 0.3, cz);
    g.add(floor);
    addCyl('NewelCap', g, 0.6, 0.6, 0.4, 12, MATS.trim, cx, 17.1 + 0.1, cz);
    // é”¥é¡¶
    const cone = new THREE.Mesh(cachedGeo('towerConeFront', () => new THREE.ConeGeometry(3.95, 5.6, 14)), MATS.roof);
    cone.name = 'TowerSpire';
    cone.position.set(cx, 20.3 + 2.8, cz);
    g.add(cone);
    addSphere('FinialBall', g, 0.28, MATS.gold, cx, 26.05, cz, 10);
    addCyl('FinialSpike', g, 0.02, 0.09, 1.0, 6, MATS.gold, cx, 26.6, cz);
  } else {
    const cap = addCyl('TowerCap', g, 2.8, 2.8, 0.3, 32, MATS.floor, cx, 14.25, cz);
    cap.name = 'TowerCap';
    const upperRing = new THREE.Mesh(ringSectorGeometry(3.3, 2.8, 0, Math.PI * 2, 1.8), MATS.wall);
    upperRing.name = 'TowerRing';
    upperRing.position.set(cx, 14.4, cz);
    g.add(upperRing);
    const outAngle = Math.atan2(cz, cx);
    addTowerWindow(g, cx, cz, 14.9, outAngle, 0.9, 1.3);
    const cone = new THREE.Mesh(cachedGeo('towerConeRear', () => new THREE.ConeGeometry(3.8, 5.2, 12)), MATS.roof);
    cone.name = 'TowerSpire';
    cone.position.set(cx, 16.2 + 2.6, cz);
    g.add(cone);
    addSphere('FinialBall', g, 0.24, MATS.gold, cx, 21.6, cz, 10);
    addCyl('FinialSpike', g, 0.02, 0.08, 0.9, 6, MATS.gold, cx, 22.2, cz);
  }
  return g;
}

// ---------------------------------------------------------------------------
// æ­£é—¨ã€é—¨å»Šã€å‰åº­
// ---------------------------------------------------------------------------
function doorLeafShape(span, springH, archR, mirror) {
  const s = new THREE.Shape();
  if (!mirror) {
    s.moveTo(0, 0);
    s.lineTo(span, 0);
    s.lineTo(span, springH + archR);
    s.absarc(span, springH, archR, Math.PI / 2, Math.PI, false);
    s.lineTo(0, 0);
  } else {
    s.moveTo(0, 0);
    s.lineTo(-span, 0);
    s.lineTo(-span, springH + archR);
    s.absarc(-span, springH, archR, Math.PI / 2, 0, true);
    s.lineTo(0, 0);
  }
  s.closePath();
  return s;
}

function addGateDoorLeaf(parent, name, mirror) {
  const shape = doorLeafShape(1.5, 1.8, 1.5, mirror);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 18 });
  geo.translate(0, 0, -0.07);
  const board = new THREE.Mesh(geo, MATS.wood);
  board.name = `${name}Board`;
  parent.add(board);
  const sgn = mirror ? -1 : 1;
  for (let r = 0; r < 5; r += 1) {
    const y = 0.28 + r * 0.48;
    const x = sgn * 0.72;
    addBox(`${name}Band`, parent, 1.22, 0.08, 0.17, MATS.iron, x, y, 0);
    for (let i = 0; i < 3; i += 1) {
      addSphere(`${name}Stud`, parent, 0.045, MATS.gold, sgn * (0.28 + i * 0.42), y, 0.1, 6);
    }
  }
  addBox(`${name}MeetingStile`, parent, 0.12, 3.2, 0.18, MATS.goldDark, sgn * 1.44, 1.6, 0);
  addTorus(`${name}Handle`, parent, 0.16, 0.035, MATS.gold, sgn * 1.24, 1.18, 0.11, 0, Math.PI * 2);
  addBox(`${name}Medallion`, parent, 0.46, 0.46, 0.03, MATS.gold, sgn * 0.74, 2.05, 0.09);
  addBox(`${name}MedallionField`, parent, 0.34, 0.34, 0.02, MATS.banner, sgn * 0.74, 2.05, 0.11);
}

function buildGate(parent) {
  const g = addGroup('GateDoors', parent, 0, 0, D.doorZ);
  const left = addGroup('LeftPivot', g, -1.5, 0, 0);
  addGateDoorLeaf(left, 'LeftLeaf', false);
  const right = addGroup('RightPivot', g, 1.5, 0, 0);
  addGateDoorLeaf(right, 'RightLeaf', true);
  addBox('Threshold', g, 3.5, 0.12, 0.5, MATS.trim, 0, 0.06, 0);
  addTorus('GateArch', g, 1.56, 0.1, MATS.gold, 0, 1.8, 0, 0, Math.PI);
  addBox('Keystone', g, 0.24, 0.34, 0.3, MATS.gold, 0, 3.32, 0);
  addSconce(g, 'GateSconceL', -2.15, 1.5, 0.32, 0, 1.0);
  addSconce(g, 'GateSconceR', 2.15, 1.5, 0.32, 0, 1.0);
  addSconce(g, 'GateSconceInL', -2.2, 2.1, -0.42, Math.PI, 0.95);
  addSconce(g, 'GateSconceInR', 2.2, 2.1, -0.42, Math.PI, 0.95);
  addBanner(g, 'GateBannerInL', -2.85, 3.05, -0.36, Math.PI, 0.95, 2.2);
  addBanner(g, 'GateBannerInR', 2.85, 3.05, -0.36, Math.PI, 0.95, 2.2);
  return g;
}

function buildForecourt(parent) {
  const g = addGroup('Forecourt', parent);
  addBox('Foundation', g, 36.8, 1.8, 26.8, MATS.trim, 0, -0.9, 0);
  addBox('PorchSlab', g, 8.4, 0.34, 2.9, MATS.trim, 0, -0.17, 14.05);
  for (let i = 0; i < 4; i += 1) {
    const top = -0.6 + (i + 1) * 0.15;
    addBox('Step', g, 7.0, 0.15, 0.32, MATS.trim, 0, top - 0.075, 15.5 + (3 - i) * 0.3 + 0.16);
  }
  addBox('ForecourtPaving', g, 20, 0.3, 7.4, MATS.floor, 0, -0.75, 20.3);
  addBox('Apron', g, 12, 0.16, 0.7, MATS.trim, 0, -0.68, 24.3);
  addBox('CurbL', g, 0.5, 0.5, 8.2, MATS.trim, -10.15, -0.75, 20.2);
  addBox('CurbR', g, 0.5, 0.5, 8.2, MATS.trim, 10.15, -0.75, 20.2);
  for (const s of [-1, 1]) {
    addCyl('PorchColumn', g, 0.3, 0.34, 3.3, 12, MATS.trim, s * 3.45, 1.65, 14.5);
    addCyl('ColumnBase', g, 0.44, 0.46, 0.24, 12, MATS.trim, s * 3.45, 0.12, 14.5);
    addCyl('ColumnCap', g, 0.44, 0.4, 0.22, 12, MATS.trim, s * 3.45, 3.2, 14.5);
    addSphere('ColumnFinial', g, 0.16, MATS.gold, s * 3.45, 3.45, 14.5, 8);
    addCyl('Planter', g, 0.5, 0.36, 0.7, 10, MATS.terracotta, s * 4.6, 0.35, 15.2);
    addSphere('Shrub', g, 0.55, MATS.plant, s * 4.6, 1.0, 15.2, 8);
    addSphere('Shrub', g, 0.42, MATS.plantLight, s * 4.75, 1.35, 15.2, 8);
  }
  addBox('BalconySlab', g, 8.8, 0.3, 2.9, MATS.trim, 0, 3.45, 14.05);
  addBalustrade(g, 'BalconyRailFront', -4.4, 15.42, 4.4, 15.42, 3.6, 1.0, MATS.trim);
  addBalustrade(g, 'BalconyRailL', -4.4, 12.75, -4.4, 15.42, 3.6, 1.0, MATS.trim);
  addBalustrade(g, 'BalconyRailR', 4.4, 12.75, 4.4, 15.42, 3.6, 1.0, MATS.trim);
  addPlaque(g, 'GateCrest', 0, 4.5, 15.24, 0, 1.05);
  addBanner(g, 'PorchBannerL', -3.1, 3.2, 15.28, 0, 1.1, 2.5);
  addBanner(g, 'PorchBannerR', 3.1, 3.2, 15.28, 0, 1.1, 2.5);
  return g;
}

function windowOp(at, outer = false) {
  return { at, width: 1.2, sill: 0.9, rectH: 1.2, arch: true, kind: 'window', outer };
}

function row(from, to, count, outer = false) {
  const arr = [];
  const span = (to - from) / count;
  for (let i = 0; i < count; i += 1) arr.push(windowOp(from + span * (i + 0.5), outer));
  return arr;
}

function frontOpenings(level) {
  if (level === 0) {
    return [
      ...row(-16, -6.5, 3, true),
      ...row(6.5, 16, 3, true),
      windowOp(-4.6, true),
      windowOp(4.6, true),
      { at: 0, width: D.doorW, sill: 0, rectH: D.doorRectH, arch: true, kind: 'gate' },
    ];
  }
  if (level === 1) {
    return [
      ...row(-16, -6.5, 3, true),
      ...row(6.5, 16, 3, true),
      { at: -2.5, width: 1.4, sill: 0, rectH: 2.5, arch: true, kind: 'window' },
      { at: 0, width: 1.4, sill: 0, rectH: 2.5, arch: true, kind: 'window' },
      { at: 2.5, width: 1.4, sill: 0, rectH: 2.5, arch: true, kind: 'window' },
    ];
  }
  if (level === 2) {
    return [
      { at: -14.7, width: 1.3, sill: 0, rectH: 2.4, arch: true, kind: 'window' },
      { at: -12.5, width: 1.3, sill: 0, rectH: 2.4, arch: true, kind: 'window' },
      { at: -10.3, width: 1.3, sill: 0, rectH: 2.4, arch: true, kind: 'window' },
      windowOp(-7.8, true),
      windowOp(-2.4),
      windowOp(2.4),
      ...row(6.5, 16, 3, true),
    ];
  }
  return [
    ...row(-16, -6.5, 3, true),
    ...row(6.5, 16, 3, true),
    windowOp(-2.4),
    windowOp(2.4),
  ];
}

function buildExterior(root) {
  const ext = addGroup('Exterior', root);
  buildForecourt(ext);

  for (let level = 0; level < 4; level += 1) {
    const y = level * D.floorH;
    const hole = level === 0 ? null : { xa: -6.5, xb: 6.5, za: -5.9, zb: -0.5 };
    slabWithRectHole(`FloorSlab${level + 1}`, ext, -17.4, 17.4, -12.4, 12.4, hole, y, 0.3, MATS.floor);

    const ops = frontOpenings(level);
    addWall(`FrontWall${level + 1}`, ext, {
      axis: 'x', fixed: 12.7, from: -D.frontWallEnd, to: D.frontWallEnd, yBase: y, height: 3.6,
      thickness: 0.6, mat: MATS.wall, openings: ops,
    });
    addWall(`RearWall${level + 1}`, ext, {
      axis: 'x', fixed: -12.7, from: -D.frontWallEnd, to: D.frontWallEnd, yBase: y, height: 3.6,
        thickness: 0.6, mat: MATS.wall, openings: [...row(-16, -6.5, 1), ...row(6.5, 16, 1), windowOp(-2.4), windowOp(2.4)],
    });
    for (const s of [-1, 1]) {
      addWall(`SideWall${s > 0 ? 'E' : 'W'}${level + 1}`, ext, {
        axis: 'z', fixed: s * 17.7, from: -D.sideWallEnd, to: D.sideWallEnd, yBase: y, height: 3.6,
        thickness: 0.6, mat: MATS.wall, openings: [-7.2, 4.4].map((z) => windowOp(z)),
      });
    }

    addBox(`StringCourse${level}`, ext, 36.6, 0.16, 0.36, MATS.trim, 0, y + 3.56, 12.86);
    addBox(`StringGold${level}`, ext, 36.6, 0.05, 0.08, MATS.gold, 0, y + 3.47, 13.02);
    addBox(`StringCourse${level}`, ext, 36.6, 0.16, 0.36, MATS.trim, 0, y + 3.56, -12.86);
    addBox(`StringCourse${level}`, ext, 0.36, 0.16, 26.6, MATS.trim, 17.86, y + 3.56, 0);
    addBox(`StringCourse${level}`, ext, 0.36, 0.16, 26.6, MATS.trim, -17.86, y + 3.56, 0);
  }

  addBox('CorniceFront', ext, 37.0, 0.42, 0.7, MATS.trim, 0, 14.25, 12.95);
  addBox('CorniceRear', ext, 37.0, 0.42, 0.7, MATS.trim, 0, 14.25, -12.95);
  addBox('CorniceE', ext, 0.7, 0.42, 27.0, MATS.trim, 17.95, 14.25, 0);
  addBox('CorniceW', ext, 0.7, 0.42, 27.0, MATS.trim, -17.95, 14.25, 0);

  for (const s of [-1, 1]) {
    addBox('Pilaster', ext, 0.5, 13.4, 0.2, MATS.trim, s * 6.62, 7.0, 13.04);
    addBox('PilasterCapital', ext, 0.72, 0.3, 0.28, MATS.gold, s * 6.62, 13.75, 13.06);
    addBox('Pilaster', ext, 0.2, 13.4, 0.5, MATS.trim, s * 18.04, 7.0, 0);
    addBox('PilasterCapital', ext, 0.28, 0.3, 0.72, MATS.gold, s * 18.06, 13.75, 0);
  }

  addDeck(ext, 14.4);

  const centralRoof = addHipRoof('CentralRoof', ext, 13.6, 27.2, 5.2, 0, 14.4, 0, MATS.roof);
  const wingRoofL = addHipRoof('WestWingRoof', ext, 10.8, 27.2, 3.6, -12.2, 14.4, 0, MATS.roof);
  const wingRoofR = addHipRoof('EastWingRoof', ext, 10.8, 27.2, 3.6, 12.2, 14.4, 0, MATS.roof);
  centralRoof.userData.role = 'main roof';
  wingRoofL.userData.role = 'west wing roof';
  wingRoofR.userData.role = 'east wing roof';

  for (const s of [-1, 1]) {
    addBox('RoofRidgeTrim', ext, 0.24, 0.22, 12.8, MATS.goldDark, s * 5.6, 19.62, 0);
    addSphere('RidgeFinial', ext, 0.2, MATS.gold, s * 5.6, 19.85, 6.4, 8);
    addSphere('RidgeFinial', ext, 0.2, MATS.gold, s * 5.6, 19.85, -6.4, 8);
  }
  addBox('CentralRidge', ext, 0.3, 0.25, 13.0, MATS.goldDark, 0, 19.65, 0);
  addCyl('CentralFinial', ext, 0.03, 0.16, 1.4, 6, MATS.gold, 0, 20.3, 0);

  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      const z = -7.2 + i * 7.2;
      const x = s * 12.0;
      addBox('Chimney', ext, 0.95, 2.6, 0.95, MATS.trim, x, 17.2, z);
      addBox('ChimneyCap', ext, 1.2, 0.24, 1.2, MATS.goldDark, x, 18.6, z);
    }
  }

  for (const cfg of D.towerCenters) addCornerTower(ext, cfg, 0);

  for (const s of [-1, 1]) {
    addBanner(ext, 'FacadeBannerLow', s * 5.05, 8.35, 13.06, 0, 1.25, 2.9);
    addBanner(ext, 'FacadeBannerHigh', s * 5.05, 12.0, 13.06, 0, 1.1, 2.6);
    addPlaque(ext, 'FacadeCrest', s * 5.05, 9.95, 13.08, 0, 0.9);
  }
  addPlaque(ext, 'PorchCrest', 0, 5.6, 12.98, 0, 1.15);

  const entrance = addGroup('Entrance', ext);
  buildGate(entrance);
  const balcony = addGroup('RoyalBalcony', ext);
  addBanner(balcony, 'BalconyBannerL', -4.0, 3.9, 15.35, 0, 1.0, 2.4);
  addBanner(balcony, 'BalconyBannerR', 4.0, 3.9, 15.35, 0, 1.0, 2.4);

  const obs = addGroup('ObservationBalcony', ext);
  addBox('ObsSlab', obs, 7.6, 0.3, 2.2, MATS.trim, -12.6, 7.05, 14.0);
  addBalustrade(obs, 'ObsRailFront', -16.4, 15.05, -8.8, 15.05, 7.2, 1.0, MATS.trim);
  addBalustrade(obs, 'ObsRailL', -16.4, 12.9, -16.4, 15.05, 7.2, 1.0, MATS.trim);
  addBalustrade(obs, 'ObsRailR', -8.8, 12.9, -8.8, 15.05, 7.2, 1.0, MATS.trim);
  for (const x of [-15.6, -12.6, -9.6]) {
    addBox('ObsBracket', obs, 0.24, 1.5, 1.5, MATS.trim, x, 6.15, 13.8);
  }

  return ext;
}

//__PART_C__
function interiorDoor(at) {
  return { at, width: 1.8, sill: 0, rectH: 1.9, arch: true, kind: 'door' };
}

function buildInterior(root) {
  const int = addGroup('Interior', root);

  addWall('HallDivider', int, {
    axis: 'x', fixed: 6.0, from: -6.5, to: 6.5, yBase: 0, height: 3.6, thickness: 0.3, mat: MATS.wall,
    openings: [{ at: 0, width: 3.8, sill: 0, rectH: 1.5, arch: true, kind: 'door' }],
  });

  for (let level = 0; level < 4; level += 1) {
    const y = level * D.floorH;
    for (const s of [-1, 1]) {
      addWall(`HallWall${s > 0 ? 'E' : 'W'}${level + 1}`, int, {
        axis: 'z', fixed: s * 6.5, from: -12.4, to: 12.4, yBase: y, height: 3.6, thickness: 0.3, mat: MATS.wall,
        openings: [interiorDoor(9.6), interiorDoor(2.0), interiorDoor(-9.2)],
      });
      addWall(`CorridorWall${s > 0 ? 'E' : 'W'}${level + 1}`, int, {
        axis: 'z', fixed: s * 8.7, from: -12.4, to: 12.4, yBase: y, height: 3.6, thickness: 0.3, mat: MATS.wall,
        openings: [interiorDoor(7.5), interiorDoor(0.0), interiorDoor(-8.5)],
      });
      const xa = s < 0 ? -17.4 : 8.7;
      const xb = s < 0 ? -8.7 : 17.4;
      for (const z of [3.2, -5.0]) {
        addWall(`WingPartition${level + 1}`, int, {
          axis: 'x', fixed: z, from: xa, to: xb, yBase: y, height: 3.6, thickness: 0.3, mat: MATS.wall, openings: [],
        });
      }
    }
    addWall(`RearRoomWall${level + 1}`, int, {
      axis: 'x', fixed: -5.9, from: -6.5, to: 6.5, yBase: y, height: 3.6, thickness: 0.3, mat: MATS.wall, openings: [],
    });
    for (let i = 0; i < 5; i += 1) {
      addBox('CeilingBeam', int, 12.7, 0.26, 0.24, MATS.wood, 0, y + 3.06, 0.9 + i * 2.5);
    }
  }

  const st = addGroup('GrandStair', int);
  for (let level = 0; level < 3; level += 1) {
    const y0 = level * 3.6;
    addStairFlight(st, `FlightA_${level + 1}`, { x0: -6.2, x1: -2.2, zStart: -0.5, zEnd: -4.1, yStart: y0, yEnd: y0 + 1.8 });
    addBox('Landing', st, 12.4, 0.3, 1.8, MATS.trim, 0, y0 + 1.65, -5.0);
    addStairFlight(st, `FlightB_${level + 1}`, { x0: 2.2, x1: 6.2, zStart: -4.1, zEnd: -0.5, yStart: y0 + 1.8, yEnd: y0 + 3.6 });
    addSlopedRailing(st, `FlightRailA_${level + 1}`, -2.2, -0.5, y0 + 0.15, -4.1, y0 + 1.8);
    addSlopedRailing(st, `FlightRailB_${level + 1}`, 2.2, -4.1, y0 + 1.95, -0.5, y0 + 3.6);
    addBalustrade(st, `LandingRail_${level + 1}`, -2.2, -4.1, 2.2, -4.1, y0 + 1.8, 1.0, MATS.trim);
  }
  for (let level = 1; level < 4; level += 1) {
    addBalustrade(st, `VoidRail_${level}`, -2.2, -0.5, 2.2, -0.5, level * 3.6, 1.0, MATS.trim);
  }

  return int;
}

//__PART_D__
function addStrut(parent, name, x1, y1, z1, x2, y2, z2, r, mat) {
  const dir = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1);
  const len = dir.length();
  if (len < 0.001) return null;
  const mesh = new THREE.Mesh(cylGeo(r, r, len, 8), mat);
  mesh.name = name;
  mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
  return mesh;
}

function addRug(parent, name, x, z, w, d, y = 0.015, ry = 0) {
  return addBox(name, parent, w, 0.02, d, MATS.rug, x, y, z, ry);
}

function addChair(parent, name, x, z, ry, tall = true) {
  const g = addGroup(name, parent, x, 0, z, ry);
  const seatH = 0.46;
  addBox('SeatFrame', g, 0.6, 0.07, 0.58, MATS.wood, 0, seatH - 0.05, 0);
  addBox('Seat', g, 0.54, 0.1, 0.52, MATS.velvet, 0, seatH, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox('Leg', g, 0.07, seatH - 0.06, 0.07, MATS.wood, sx * 0.24, (seatH - 0.06) / 2, sz * 0.22);
    }
  }
  const backH = tall ? 1.25 : 0.9;
  addBox('Back', g, 0.56, backH, 0.08, MATS.velvet, 0, seatH + backH / 2, -0.26);
  addBox('BackFrameTop', g, 0.66, 0.09, 0.11, MATS.goldDark, 0, seatH + backH, -0.26);
  for (const sx of [-1, 1]) {
    addBox('BackPost', g, 0.06, backH, 0.08, MATS.wood, sx * 0.28, seatH + backH / 2, -0.26);
  }
  return g;
}

function addTable(parent, name, x, z, w, d, h, ry = 0) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Top', g, w, 0.1, d, MATS.wood, 0, h, 0);
  addBox('Trim', g, w + 0.04, 0.04, d + 0.04, MATS.gold, 0, h - 0.06, 0);
  addBox('Apron', g, w - 0.26, 0.13, d - 0.26, MATS.wood, 0, h - 0.16, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox('Leg', g, 0.13, h - 0.1, 0.13, MATS.wood, sx * (w / 2 - 0.18), (h - 0.1) / 2, sz * (d / 2 - 0.18));
    }
  }
  return g;
}

function addArmchair(parent, name, x, z, ry) {
  const g = addChair(parent, name, x, z, ry, false);
  addBox('Arm', g, 0.12, 0.14, 0.5, MATS.wood, -0.34, 0.68, 0);
  addBox('Arm', g, 0.12, 0.14, 0.5, MATS.wood, 0.34, 0.68, 0);
  addBox('ArmUpholstery', g, 0.12, 0.1, 0.44, MATS.velvet, -0.34, 0.77, 0);
  addBox('ArmUpholstery', g, 0.12, 0.1, 0.44, MATS.velvet, 0.34, 0.77, 0);
  return g;
}

function addSofa(parent, name, x, z, ry, length = 2.4) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Base', g, length, 0.36, 0.86, MATS.wood, 0, 0.24, 0);
  addBox('Seat', g, length - 0.16, 0.22, 0.74, MATS.velvet, 0, 0.52, 0.04);
  addBox('Back', g, length, 0.9, 0.2, MATS.velvet, 0, 0.75, -0.36);
  addBox('BackTop', g, length + 0.04, 0.08, 0.1, MATS.goldDark, 0, 1.2, -0.36);
  addBox('ArmL', g, 0.2, 0.5, 0.86, MATS.velvet, -(length / 2) + 0.1, 0.6, 0);
  addBox('ArmR', g, 0.2, 0.5, 0.86, MATS.velvet, length / 2 - 0.1, 0.6, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox('Leg', g, 0.09, 0.2, 0.09, MATS.wood, sx * (length / 2 - 0.16), 0.1, sz * 0.3);
    }
  }
  for (let i = 0; i < 3; i += 1) {
    addBox('Cushion', g, (length - 0.5) / 3 - 0.04, 0.16, 0.62, MATS.creamFabric, -length / 2 + 0.28 + i * ((length - 0.56) / 3), 0.69, 0.02);
  }
  return g;
}

function addBed(parent, name, x, z, ry) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Frame', g, 2.2, 0.34, 2.9, MATS.wood, 0, 0.28, 0);
  addBox('Mattress', g, 2.04, 0.32, 2.7, MATS.creamFabric, 0, 0.6, 0.05);
  addBox('Blanket', g, 2.08, 0.08, 1.5, MATS.blue, 0, 0.78, 0.55);
  addBox('BlanketTrim', g, 2.1, 0.04, 0.12, MATS.gold, 0, 0.82, 1.28);
  addBox('Pillow', g, 0.8, 0.18, 0.42, MATS.creamFabric, -0.45, 0.82, -0.98);
  addBox('Pillow', g, 0.8, 0.18, 0.42, MATS.creamFabric, 0.45, 0.82, -0.98);
  addBox('Headboard', g, 2.34, 1.5, 0.16, MATS.wood, 0, 1.05, -1.5);
  addBox('HeadboardTrim', g, 2.4, 0.1, 0.2, MATS.gold, 0, 1.82, -1.5);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addCyl('CanopyPost', g, 0.08, 0.09, 2.55, 8, MATS.wood, sx * 1.06, 1.28, sz * 1.38);
      addSphere('PostFinial', g, 0.11, MATS.gold, sx * 1.06, 2.6, sz * 1.38, 8);
    }
  }
  addBox('Canopy', g, 2.3, 0.12, 2.9, MATS.blue, 0, 2.6, 0);
  addBox('CanopyTrim', g, 2.34, 0.06, 2.94, MATS.gold, 0, 2.68, 0);
  for (const sx of [-1, 1]) {
    addBox('Drape', g, 0.16, 2.3, 0.3, MATS.blue, sx * 0.96, 1.4, -1.28);
  }
  return g;
}

function addBookshelf(parent, name, x, z, ry, w = 2.6, h = 3.0, d = 0.5) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Back', g, w, h, 0.08, MATS.wood, 0, h / 2, -d / 2);
  addBox('Side', g, 0.1, h, d, MATS.wood, -w / 2, h / 2, 0);
  addBox('Side', g, 0.1, h, d, MATS.wood, w / 2, h / 2, 0);
  addBox('Top', g, w + 0.14, 0.12, d + 0.1, MATS.wood, 0, h, 0);
  addBox('Crown', g, w + 0.2, 0.1, d + 0.16, MATS.goldDark, 0, h + 0.1, 0);
  addBox('Base', g, w + 0.1, 0.16, d + 0.08, MATS.wood, 0, 0.08, 0);
  const shelves = 5;
  for (let i = 0; i < shelves; i += 1) {
    const y = 0.2 + i * ((h - 0.45) / shelves);
    addBox('Shelf', g, w - 0.12, 0.06, d - 0.04, MATS.wood, 0, y, 0);
    let cursor = -w / 2 + 0.12;
    while (cursor < w / 2 - 0.16) {
      if (rnd() < 0.16) {
        cursor += 0.16;
        continue;
      }
      const bw = 0.06 + rnd() * 0.07;
      const bh = 0.28 + rnd() * 0.2;
      const bd = 0.3 + rnd() * 0.08;
      addBox('Book', g, bw, bh, bd, MATS.books[Math.floor(rnd() * MATS.books.length)], cursor + bw / 2, y + 0.03 + bh / 2, 0.03);
      cursor += bw + 0.035;
    }
  }
  return g;
}

function addThrone(parent, name, x, z, ry) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Base', g, 1.5, 0.26, 1.4, MATS.goldDark, 0, 0.13, 0);
  addBox('BaseTrim', g, 1.6, 0.08, 1.5, MATS.gold, 0, 0.29, 0);
  addBox('Seat', g, 1.3, 0.2, 1.1, MATS.velvet, 0, 0.44, 0.04);
  addBox('SeatTrim', g, 1.4, 0.08, 1.2, MATS.gold, 0, 0.56, 0.04);
  addBox('Back', g, 1.3, 2.0, 0.2, MATS.velvet, 0, 1.5, -0.52);
  addBox('BackFrame', g, 1.42, 2.12, 0.1, MATS.gold, 0, 1.5, -0.62);
  addBox('BackCrest', g, 1.0, 0.3, 0.12, MATS.gold, 0, 2.62, -0.52);
  addBox('BackInset', g, 0.9, 1.7, 0.05, MATS.banner, 0, 1.5, -0.4);
  for (const sx of [-1, 1]) {
    addBox('ArmPost', g, 0.14, 1.1, 0.5, MATS.gold, sx * 0.62, 0.95, 0.1);
    addBox('ArmPad', g, 0.16, 0.1, 0.56, MATS.velvet, sx * 0.62, 1.48, 0.1);
    addSphere('ArmFinial', g, 0.1, MATS.gold, sx * 0.62, 1.6, 0.1, 8);
  }
  return g;
}

function addFireplace(parent, name, x, z, ry) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Hearth', g, 2.8, 0.14, 0.9, MATS.trim, 0, 0.07, 0.3);
  addBox('PierL', g, 0.55, 1.9, 0.62, MATS.trim, -0.95, 0.95, 0);
  addBox('PierR', g, 0.55, 1.9, 0.62, MATS.trim, 0.95, 0.95, 0);
  addBox('Lintel', g, 2.45, 0.45, 0.66, MATS.trim, 0, 1.9, 0);
  addBox('Mantel', g, 2.8, 0.18, 0.8, MATS.trim, 0, 2.18, 0.06);
  addBox('FireBack', g, 1.5, 1.35, 0.16, MATS.iron, 0, 0.8, -0.16);
  addBox('Ash', g, 1.5, 0.12, 0.5, MATS.iron, 0, 0.2, 0.14);
  addBox('FlameLow', g, 1.1, 0.5, 0.22, MATS.fire, 0, 0.5, 0.12);
  addSphere('FlameGlow', g, 0.5, MATS.flame, 0, 0.62, 0.18, 8);
  for (let i = 0; i < 3; i += 1) {
    const log = addCyl('Log', g, 0.09, 0.09, 0.9, 6, MATS.wood, -0.3 + i * 0.3, 0.26, 0.12);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = 0.2 * i;
  }
  addPlaque(g, 'MantelPlaque', 0, 1.45, 0.34, 0, 0.5);
  return g;
}

function addChandelier(parent, name, x, yTop, z, scale = 1) {
  const g = addGroup(name, parent, x, 0, z);
  const s = scale;
  addCyl('Chain', g, 0.025 * s, 0.025 * s, 0.9 * s, 6, MATS.goldDark, 0, yTop - 0.45 * s, 0);
  addSphere('Hub', g, 0.22 * s, MATS.gold, 0, yTop - 0.95 * s, 0, 10);
  addTorus('Ring', g, 0.95 * s, 0.04 * s, MATS.gold, 0, yTop - 1.2 * s, 0, 0, Math.PI * 2);
  addTorus('Ring', g, 0.55 * s, 0.03 * s, MATS.gold, 0, yTop - 0.82 * s, 0, 0, Math.PI * 2);
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI * 2) / 6;
    const px = Math.cos(a) * 0.95 * s;
    const pz = Math.sin(a) * 0.95 * s;
    addStrut(g, 'Arm', 0, yTop - 0.95 * s, 0, px, yTop - 1.18 * s, pz, 0.03 * s, MATS.gold);
    addCyl('Cup', g, 0.09 * s, 0.05 * s, 0.09 * s, 6, MATS.gold, px, yTop - 1.12 * s, pz);
    addCyl('Candle', g, 0.05 * s, 0.05 * s, 0.34 * s, 6, MATS.candle, px, yTop - 0.9 * s, pz);
    addSphere('Flame', g, 0.06 * s, MATS.flame, px, yTop - 0.7 * s, pz, 6);
  }
  addSphere('Glow', g, 0.3 * s, MATS.warmStone, 0, yTop - 1.05 * s, 0, 8);
  return g;
}

function addCandelabra(parent, name, x, z, h = 1.3) {
  const g = addGroup(name, parent, x, 0, z);
  addCyl('Base', g, 0.2, 0.26, 0.08, 10, MATS.gold, 0, 0.04, 0);
  addCyl('Stem', g, 0.045, 0.06, h * 0.7, 8, MATS.gold, 0, h * 0.35, 0);
  for (let i = -1; i <= 1; i += 1) {
    const px = i * 0.24;
    addStrut(g, 'Arm', 0, h * 0.65, 0, px, h * 0.78, 0, 0.025, MATS.gold);
    addCyl('Cup', g, 0.07, 0.045, 0.07, 6, MATS.gold, px, h * 0.82, 0);
    addCyl('Candle', g, 0.04, 0.04, 0.3, 6, MATS.candle, px, h * 0.99, 0);
    addSphere('Flame', g, 0.05, MATS.flame, px, h * 1.16, 0, 6);
  }
  return g;
}

function addPlant(parent, name, x, z, scale = 1) {
  const g = addGroup(name, parent, x, 0, z);
  const s = scale;
  addCyl('Pot', g, 0.34 * s, 0.26 * s, 0.5 * s, 10, MATS.terracotta, 0, 0.25 * s, 0);
  addCyl('Rim', g, 0.38 * s, 0.36 * s, 0.08 * s, 10, MATS.terracotta, 0, 0.5 * s, 0);
  addSphere('Foliage', g, 0.42 * s, MATS.plant, 0, 0.95 * s, 0, 8);
  addSphere('Foliage', g, 0.32 * s, MATS.plantLight, 0.24 * s, 1.12 * s, 0.1 * s, 8);
  addSphere('Foliage', g, 0.28 * s, MATS.plantLight, -0.22 * s, 1.08 * s, -0.12 * s, 8);
  for (let i = 0; i < 4; i += 1) {
    addSphere('Bloom', g, 0.09 * s, MATS.flower, range(-0.36, 0.36) * s, range(0.85, 1.25) * s, range(-0.3, 0.3) * s, 6);
  }
  return g;
}

function addGlobe(parent, name, x, z) {
  const g = addGroup(name, parent, x, 0, z);
  addCyl('Base', g, 0.32, 0.4, 0.1, 12, MATS.wood, 0, 0.05, 0);
  addCyl('Stem', g, 0.07, 0.09, 0.9, 8, MATS.wood, 0, 0.55, 0);
  addSphere('Globe', g, 0.42, MATS.blueLight, 0, 1.22, 0, 16);
  for (let i = 0; i < 5; i += 1) {
    addSphere('Land', g, 0.13, MATS.plantLight, Math.cos(i * 1.3) * 0.4, 1.22 + Math.sin(i * 0.9) * 0.2, Math.sin(i * 1.3) * 0.4, 8);
  }
  addTorus('Meridian', g, 0.5, 0.03, MATS.gold, 0, 1.22, 0, 0.4, Math.PI * 2);
  return g;
}

function addTelescope(parent, name, x, z, ry) {
  const g = addGroup(name, parent, x, 0, z, ry);
  const topY = 1.2;
  for (let i = 0; i < 3; i += 1) {
    const a = (i * Math.PI * 2) / 3;
    addStrut(g, 'Leg', Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, 0, topY, 0, 0.035, MATS.wood);
  }
  addSphere('Joint', g, 0.12, MATS.gold, 0, topY, 0, 8);
  const tube = addCyl('Tube', g, 0.13, 0.17, 1.3, 14, MATS.goldDark, 0, topY + 0.25, 0.1);
  tube.rotation.x = -0.55;
  addTorus('TubeRing', g, 0.16, 0.03, MATS.gold, 0, topY + 0.35, 0.27, 0, Math.PI * 2).rotation.x = -0.55;
  addTorus('TubeRing', g, 0.19, 0.03, MATS.gold, 0, topY - 0.2, -0.12, 0, Math.PI * 2).rotation.x = -0.55;
  return g;
}

function addClavichord(parent, name, x, z, ry) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Body', g, 1.9, 0.42, 0.85, MATS.wood, 0, 0.78, 0);
  addBox('Lid', g, 1.94, 0.06, 0.9, MATS.wood, 0, 1.02, 0);
  addBox('Keybed', g, 1.7, 0.1, 0.28, MATS.oak, 0, 0.84, 0.48);
  addBox('Keys', g, 1.55, 0.04, 0.22, MATS.creamFabric, 0, 0.9, 0.5);
  for (let i = 0; i < 9; i += 1) {
    addBox('BlackKey', g, 0.06, 0.04, 0.12, MATS.iron, -0.68 + i * 0.17, 0.93, 0.48);
  }
  for (const s of [-1, 1]) {
    addCyl('Leg', g, 0.06, 0.07, 0.58, 8, MATS.wood, s * 0.75, 0.29, 0.3);
    addCyl('Leg', g, 0.06, 0.07, 0.58, 8, MATS.wood, s * 0.75, 0.29, -0.3);
  }
  addBox('MusicStand', g, 0.9, 0.4, 0.05, MATS.wood, 0, 1.25, -0.18);
  return g;
}

function addWardrobe(parent, name, x, z, ry, w = 2.0) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Body', g, w, 2.4, 0.72, MATS.wood, 0, 1.2, 0);
  addBox('Crown', g, w + 0.16, 0.16, 0.86, MATS.wood, 0, 2.46, 0);
  addBox('Base', g, w + 0.06, 0.14, 0.8, MATS.wood, 0, 0.07, 0);
  addBox('Door', g, w / 2 - 0.06, 2.0, 0.06, MATS.wood, -w / 4, 1.3, 0.38);
  addBox('Door', g, w / 2 - 0.06, 2.0, 0.06, MATS.wood, w / 4, 1.3, 0.38);
  addBox('Divider', g, 0.05, 2.1, 0.06, MATS.goldDark, 0, 1.3, 0.4);
  addSphere('Handle', g, 0.05, MATS.gold, -0.1, 1.35, 0.43, 6);
  addSphere('Handle', g, 0.05, MATS.gold, 0.1, 1.35, 0.43, 6);
  return g;
}

function addChest(parent, name, x, z, ry, w = 1.2) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Body', g, w, 0.62, 0.7, MATS.wood, 0, 0.31, 0);
  addBox('Lid', g, w, 0.16, 0.74, MATS.wood, 0, 0.7, 0);
  addBox('Band', g, w + 0.02, 0.08, 0.76, MATS.iron, 0, 0.18, 0);
  addBox('Band', g, w + 0.02, 0.08, 0.76, MATS.iron, 0, 0.55, 0);
  addBox('Lock', g, 0.16, 0.2, 0.06, MATS.gold, 0, 0.58, 0.37);
  return g;
}

function addCrate(parent, name, x, z, ry, s = 0.8) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Box', g, s, s, s, MATS.oak, 0, s / 2, 0);
  for (const sy of [0.1, s - 0.1]) {
    addBox('Edge', g, s + 0.04, 0.08, s + 0.04, MATS.wood, 0, sy * s, 0);
  }
  addBox('EdgeV', g, 0.08, s, s + 0.04, MATS.wood, 0, s / 2, 0);
  return g;
}

function addBarrel(parent, name, x, z) {
  const g = addGroup(name, parent, x, 0, z);
  addCyl('Body', g, 0.36, 0.32, 0.9, 12, MATS.oak, 0, 0.45, 0);
  addTorus('Hoop', g, 0.36, 0.03, MATS.iron, 0, 0.2, 0, 0, Math.PI * 2).rotation.x = Math.PI / 2;
  addTorus('Hoop', g, 0.36, 0.03, MATS.iron, 0, 0.7, 0, 0, Math.PI * 2).rotation.x = Math.PI / 2;
  return g;
}

function addBench(parent, name, x, z, ry, len = 2.2) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Seat', g, len, 0.14, 0.5, MATS.wood, 0, 0.44, 0);
  addBox('Trim', g, len + 0.04, 0.04, 0.54, MATS.goldDark, 0, 0.52, 0);
  for (const s of [-1, 1]) {
    addBox('Leg', g, 0.12, 0.44, 0.44, MATS.wood, s * (len / 2 - 0.18), 0.22, 0);
  }
  return g;
}

function addSideTable(parent, name, x, z) {
  const g = addGroup(name, parent, x, 0, z);
  addCyl('Top', g, 0.42, 0.42, 0.08, 14, MATS.wood, 0, 0.78, 0);
  addCyl('Stem', g, 0.07, 0.1, 0.72, 8, MATS.wood, 0, 0.39, 0);
  addCyl('Foot', g, 0.28, 0.32, 0.06, 10, MATS.wood, 0, 0.03, 0);
  addTorus('GoldRing', g, 0.43, 0.02, MATS.gold, 0, 0.74, 0, 0, Math.PI * 2).rotation.x = Math.PI / 2;
  return g;
}

function addMirror(parent, name, x, y, z, ry, w = 0.9, h = 1.6) {
  const g = addGroup(name, parent, x, y, z, ry);
  addBox('Frame', g, w, h, 0.1, MATS.gold, 0, 0, 0);
  addBox('Glass', g, w - 0.14, h - 0.14, 0.03, MATS.glassCool, 0, 0, 0.06);
  addSphere('Crest', g, 0.12, MATS.gold, 0, h / 2 + 0.08, 0, 8);
  return g;
}

function addPainting(parent, name, x, y, z, ry, w = 1.6, h = 1.1) {
  const g = addGroup(name, parent, x, y, z, ry);
  addBox('Frame', g, w + 0.16, h + 0.16, 0.12, MATS.gold, 0, 0, 0);
  addBox('Canvas', g, w, h, 0.03, MATS.painting, 0, 0, 0.07);
  return g;
}

function addWeaponRack(parent, name, x, z, ry) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Base', g, 1.8, 0.16, 0.5, MATS.wood, 0, 0.08, 0);
  for (const s of [-1, 1]) {
    addBox('Post', g, 0.12, 2.0, 0.12, MATS.wood, s * 0.8, 1.0, 0);
    addBox('Rail', g, 0.12, 0.1, 0.6, MATS.wood, s * 0.8, 1.85, 0);
  }
  addBox('BackRail', g, 1.7, 0.1, 0.1, MATS.wood, 0, 1.7, 0);
  for (let i = 0; i < 4; i += 1) {
    const px = -0.6 + i * 0.4;
    addCyl('Spear', g, 0.03, 0.03, 1.9, 6, MATS.wood, px, 1.0, 0);
    addCyl('Spearhead', g, 0.0, 0.07, 0.28, 6, MATS.iron, px, 2.0, 0);
  }
  addCyl('Shield', g, 0.4, 0.4, 0.1, 12, MATS.blue, 0.0, 1.1, -0.28);
  addSphere('ShieldBoss', g, 0.12, MATS.gold, 0.0, 1.1, -0.2, 8);
  return g;
}

function addMapTable(parent, name, x, z, ry) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Top', g, 2.4, 0.14, 1.3, MATS.wood, 0, 0.92, 0);
  addBox('Map', g, 2.2, 0.03, 1.1, MATS.painting, 0, 1.0, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox('Leg', g, 0.14, 0.88, 0.14, MATS.wood, sx * 1.0, 0.44, sz * 0.48);
    }
  }
  for (let i = 0; i < 3; i += 1) {
    const roll = addCyl('Scroll', g, 0.06, 0.06, 0.5, 8, MATS.creamFabric, -0.6 + i * 0.6, 1.03, 0.36);
    roll.rotation.z = Math.PI / 2;
  }
  return g;
}

function addKitchenShelf(parent, name, x, z, ry, w = 1.8) {
  const g = addGroup(name, parent, x, 0, z, ry);
  addBox('Back', g, w, 1.9, 0.1, MATS.wood, 0, 0.95, -0.2);
  for (const s of [-1, 1]) addBox('Side', g, 0.1, 1.9, 0.44, MATS.wood, s * w / 2, 0.95, 0);
  for (let i = 0; i < 4; i += 1) {
    const y = 0.2 + i * 0.55;
    addBox('Shelf', g, w - 0.08, 0.06, 0.4, MATS.wood, 0, y, 0);
    for (let j = 0; j < 5; j += 1) {
      addCyl('Jar', g, 0.09, 0.09, 0.2, 8, j % 2 ? MATS.creamFabric : MATS.terracotta, -w / 2 + 0.25 + j * ((w - 0.5) / 4), y + 0.13, 0.02);
    }
  }
  return g;
}

//__PART_E__
function furnishGround(f) {
  const g = addGroup('GroundFloor', f, 0, 0, 0);
  // å…¥å£å¤§åŽ…
  addRug(g, 'EntranceRug', 0, 9.3, 5.6, 3.4, 0.02);
  addBench(g, 'EntranceBenchW', -5.5, 9.2, Math.PI / 2, 2.4);
  addBench(g, 'EntranceBenchE', 5.5, 9.2, Math.PI / 2, 2.4);
  addPlant(g, 'EntrancePlantW', -5.6, 11.7, 0.95);
  addPlant(g, 'EntrancePlantE', 5.6, 11.7, 0.95);
  addSideTable(g, 'EntranceTableW', -5.4, 7.0);
  addSideTable(g, 'EntranceTableE', 5.4, 7.0);
  addCandelabra(g, 'EntranceCandleW', -5.4, 7.0, 1.0);
  addChandelier(g, 'EntranceChandelier', 0, 3.3, 9.2, 0.95);
  for (const z of [7.0, 9.2, 11.4]) {
    addSconce(g, 'EntranceSconce', -6.28, 2.25, z, Math.PI / 2, 0.95);
    addSconce(g, 'EntranceSconce', 6.28, 2.25, z, -Math.PI / 2, 0.95);
  }
  for (const s of [-1, 1]) {
    addBanner(g, 'EntranceBanner', s * 6.3, 3.0, 10.3, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.15, 2.5);
  }

  // æŽ¥å¾…å¤§åŽ…
  addRug(g, 'ReceptionRug', 0, 2.7, 6.2, 4.2, 0.02);
  addFireplace(g, 'ReceptionFireplace', -6.15, 2.7, Math.PI / 2);
  addSofa(g, 'ReceptionSofa', -2.1, 2.7, -Math.PI / 2, 2.7);
  addArmchair(g, 'ReceptionChairN', -4.3, 1.0, -Math.PI / 2);
  addArmchair(g, 'ReceptionChairS', -4.3, 4.4, -Math.PI / 2);
  addTable(g, 'ReceptionCoffee', -3.6, 2.7, 1.1, 0.7, 0.44);
  addChandelier(g, 'ReceptionChandelier', 0, 3.3, 2.7, 1.05);
  addArmchair(g, 'ReceptionChairE1', 4.4, 1.2, -Math.PI / 2);
  addArmchair(g, 'ReceptionChairE2', 4.4, 4.2, -Math.PI / 2);
  addSideTable(g, 'ReceptionTableE', 5.4, 2.7);
  addCandelabra(g, 'ReceptionCandleE', 5.4, 2.7, 1.0);
  addBanner(g, 'ReceptionBanner', 6.3, 3.0, 3.0, -Math.PI / 2, 1.2, 2.6);
  addPlant(g, 'ReceptionPlant', 5.7, 0.2, 0.9);

  // é¤åŽ…ï¼ˆä¸œå‰ï¼‰
  addRug(g, 'DiningRug', 13.1, 7.9, 7.2, 3.6, 0.02);
  addTable(g, 'DiningTable', 13.1, 7.9, 6.0, 1.6, 0.8);
  for (const x of [10.9, 12.1, 13.3, 14.5, 15.7]) {
    addChair(g, 'DiningChair', x, 6.5, 0, true);
    addChair(g, 'DiningChair', x, 9.3, Math.PI, true);
  }
  addChair(g, 'DiningChairHeadW', 9.7, 7.9, Math.PI / 2, true);
  addChair(g, 'DiningChairHeadE', 16.5, 7.9, -Math.PI / 2, true);
  addChandelier(g, 'DiningChandelier', 13.1, 3.3, 7.9, 1.15);
  addBox('Sideboard', g, 2.8, 0.95, 0.6, MATS.wood, 13.1, 0.48, 11.9);
  addBox('SideboardTop', g, 2.95, 0.1, 0.7, MATS.trim, 13.1, 0.98, 11.9);
  for (const x of [12.2, 13.1, 14.0]) {
    const t = addGroup('DiningCandelabra', g, x, 1.03, 11.9);
    addCandelabra(t, 'Candelabra', 0, 0, 0.6);
  }
  for (const x of [9.7, 16.4]) {
    addBanner(g, 'DiningBanner', x, 3.0, 12.32, Math.PI, 1.0, 2.3);
  }
  addPlant(g, 'DiningPlant', 16.9, 11.6, 0.9);

  // å®¢åŽ…ï¼ˆè¥¿å‰ï¼‰
  addRug(g, 'DrawingRug', -14.0, 8.0, 5.4, 4.4, 0.02);
  addFireplace(g, 'DrawingFireplace', -17.1, 8.0, Math.PI / 2);
  addSofa(g, 'DrawingSofa', -12.3, 8.0, -Math.PI / 2, 2.7);
  addArmchair(g, 'DrawingChairN', -14.2, 5.7, 0);
  addArmchair(g, 'DrawingChairS', -14.2, 10.3, Math.PI);
  addTable(g, 'DrawingCoffee', -13.8, 8.0, 1.3, 0.8, 0.44);
  addPainting(g, 'DrawingPainting', -16.85, 3.0, 8.0, Math.PI / 2, 1.5, 1.0);
  addBookshelf(g, 'DrawingBookcase', -11.2, 3.75, 0, 2.4, 2.9, 0.48);
  addSideTable(g, 'DrawingTable', -10.4, 8.0);
  addCandelabra(g, 'DrawingCandle', -10.4, 8.0, 1.0);
  addChandelier(g, 'DrawingChandelier', -13.5, 3.3, 8.0, 0.9);
  addPlant(g, 'DrawingPlant', -16.6, 11.7, 0.95);
  addBanner(g, 'DrawingBanner', -6.3, 3.0, 6.2, Math.PI / 2, 1.0, 2.3);

  // ä¹¦æˆ¿ï¼ˆè¥¿ä¸­ï¼‰
  addRug(g, 'StudyRug', -13.0, -0.7, 3.8, 3.2, 0.02);
  addTable(g, 'StudyDesk', -13.0, 0.4, 2.0, 0.9, 0.78);
  addChair(g, 'StudyChair', -13.0, -0.5, 0, false);
  addBookshelf(g, 'StudyBookcaseN', -16.9, 1.6, Math.PI / 2, 2.2, 2.9, 0.48);
  addBookshelf(g, 'StudyBookcaseS', -16.9, -3.2, Math.PI / 2, 2.2, 2.9, 0.48);
  addGlobe(g, 'StudyGlobe', -10.2, -3.8);
  addSideTable(g, 'StudyTable', -10.5, 1.6);
  addCandelabra(g, 'StudyCandle', -10.5, 1.6, 1.0);
  addPainting(g, 'StudyPainting', -11.0, 2.2, 3.34, Math.PI, 1.2, 0.85);
  addChandelier(g, 'StudyChandelier', -13.0, 3.3, -0.7, 0.75);
  addSconce(g, 'StudySconce', -16.95, 2.2, -1.0, Math.PI / 2, 0.9);

  // åŽ¨æˆ¿ï¼ˆè¥¿åŽï¼‰
  addFireplace(g, 'KitchenHearth', -17.0, -8.8, Math.PI / 2);
  addTable(g, 'KitchenTable', -12.8, -8.2, 3.0, 1.4, 0.82);
  addKitchenShelf(g, 'KitchenShelf', -12.4, -11.9, 0, 2.6);
  addBarrel(g, 'KitchenBarrel', -9.7, -10.9);
  addBarrel(g, 'KitchenBarrel', -9.5, -9.8);
  addCrate(g, 'KitchenCrate', -16.0, -11.3, 0.3, 0.85);
  addCrate(g, 'KitchenCrate', -15.0, -11.5, -0.2, 0.7);
  addSconce(g, 'KitchenSconce', -8.9, 2.2, -8.0, -Math.PI / 2, 0.85);
  addChandelier(g, 'KitchenChandelier', -13.0, 3.3, -8.2, 0.7);

  // å«å…µå®¤ï¼ˆä¸œä¸­ï¼‰
  addTable(g, 'GuardTable', 12.5, -2.6, 2.4, 1.1, 0.78);
  addBench(g, 'GuardBenchN', 12.5, -1.5, 0, 2.3);
  addBench(g, 'GuardBenchS', 12.5, -3.7, 0, 2.3);
  addWeaponRack(g, 'GuardRack', 17.0, -0.4, -Math.PI / 2);
  addChest(g, 'GuardChest', 10.2, 2.2, 0, 1.2);
  addSconce(g, 'GuardSconce', 17.1, 2.2, -3.0, -Math.PI / 2, 0.9);
  addChandelier(g, 'GuardChandelier', 13.0, 3.3, -2.4, 0.7);

  // å‚¨è—å®¤ï¼ˆä¸œåŽï¼‰
  addCrate(g, 'StoreCrate', 11.0, -11.0, 0.3, 0.9);
  addCrate(g, 'StoreCrate', 12.1, -11.2, -0.15, 0.75);
  addCrate(g, 'StoreCrate', 11.5, -9.9, 0.4, 0.65);
  addBarrel(g, 'StoreBarrel', 15.6, -11.0);
  addBarrel(g, 'StoreBarrel', 16.3, -10.1);
  addKitchenShelf(g, 'StorageShelf', 14.3, -11.9, 0, 2.6);
  addChest(g, 'StoreChest', 10.2, -6.0, 0, 1.1);
  addSconce(g, 'StoreSconce', 8.9, 2.2, -9.5, Math.PI / 2, 0.8);

  // åŽéƒ¨æœåŠ¡é—´
  addTable(g, 'ServiceTable', 0, -9.1, 2.4, 1.2, 0.78);
  addChair(g, 'ServiceChair', -1.0, -10.0, Math.PI, false);
  addChair(g, 'ServiceChair', 1.0, -10.0, Math.PI, false);
  addKitchenShelf(g, 'ServiceShelf', 0, -11.9, 0, 2.4);
  addRug(g, 'ServiceRug', 0, -8.4, 3.4, 3.0, 0.02);
  addChandelier(g, 'ServiceChandelier', 0, 3.3, -8.8, 0.65);
}

function furnishFloor2(f) {
  const g = addGroup('Floor2', f, 0, 3.6, 0);
  // å¤§åž‹å›¾ä¹¦é¦†
  addBookshelf(g, 'LibraryShelfW1', -6.0, 4.4, Math.PI / 2, 2.6, 3.0, 0.5);
  addBookshelf(g, 'LibraryShelfW2', -6.0, 7.1, Math.PI / 2, 2.6, 3.0, 0.5);
  addBookshelf(g, 'LibraryShelfE1', 6.0, 4.4, -Math.PI / 2, 2.6, 3.0, 0.5);
  addBookshelf(g, 'LibraryShelfE2', 6.0, 7.1, -Math.PI / 2, 2.6, 3.0, 0.5);
  addTable(g, 'LibraryTableW', -2.5, 6.4, 2.6, 1.2, 0.78);
  addTable(g, 'LibraryTableE', 2.5, 6.4, 2.6, 1.2, 0.78);
  for (const x of [-2.5, 2.5]) {
    addChair(g, 'LibraryChairN', x - 0.7, 5.5, 0, false);
    addChair(g, 'LibraryChairN2', x + 0.7, 5.5, 0, false);
    addChair(g, 'LibraryChairS', x - 0.7, 7.3, Math.PI, false);
    addChair(g, 'LibraryChairS2', x + 0.7, 7.3, Math.PI, false);
    addRug(g, 'LibraryRug', x, 6.4, 3.4, 2.2, 0.02);
  }
  addGlobe(g, 'LibraryGlobe', 4.7, 3.6);
  addChandelier(g, 'LibraryChandelier', 0, 3.3, 6.4, 1.2);
  addPainting(g, 'LibraryPainting', 0, 2.4, 12.32, Math.PI, 1.6, 1.0);
  for (const s of [-1, 1]) {
    addSconce(g, 'LibrarySconce', s * 6.28, 2.3, 4.0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0.9);
    addSconce(g, 'LibrarySconce', s * 6.28, 2.3, 8.0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0.9);
    addPlant(g, 'LibraryPlant', s * 5.5, 11.7, 0.9);
  }
  addBench(g, 'LibraryBench', 0, 11.6, 0, 2.4);
  // ä¸»å§ï¼ˆè¥¿å‰ï¼‰
  addBed(g, 'MasterBed', -14.6, 7.6, Math.PI / 2);
  addSideTable(g, 'MasterNightstand', -15.9, 6.1);
  addSideTable(g, 'MasterNightstand', -15.9, 9.1);
  addWardrobe(g, 'MasterWardrobe', -10.2, 3.7, 0, 2.0);
  addTable(g, 'MasterVanity', -9.4, 11.5, 1.4, 0.6, 0.78);
  addChair(g, 'MasterChair', -9.4, 10.6, 0, false);
  addMirror(g, 'MasterMirror', -9.4, 2.2, 12.28, Math.PI, 0.9, 1.5);
  addRug(g, 'MasterRug', -12.1, 7.6, 3.6, 4.4, 0.02);
  addArmchair(g, 'MasterArmchair', -10.4, 9.6, Math.PI / 2);
  addChandelier(g, 'MasterChandelier', -13.0, 3.3, 7.6, 0.85);
  addPlant(g, 'MasterPlant', -16.7, 11.8, 0.9);
  addSconce(g, 'MasterSconce', -17.1, 2.2, 7.6, Math.PI / 2, 0.85);
  addBanner(g, 'MasterBanner', -6.3, 3.0, 7.6, Math.PI / 2, 1.0, 2.4);
  // ä¼‘æ¯å®¤ï¼ˆè¥¿ä¸­ï¼‰
  addFireplace(g, 'SittingFireplace', -17.1, -0.9, Math.PI / 2);
  addSofa(g, 'SittingSofa', -12.3, -0.9, -Math.PI / 2, 2.6);
  addArmchair(g, 'SittingChairN', -14.2, -3.1, 0);
  addArmchair(g, 'SittingChairS', -14.2, 1.3, Math.PI);
  addTable(g, 'SittingTable', -13.7, -0.9, 1.2, 0.7, 0.44);
  addBookshelf(g, 'SittingBookcase', -9.1, -3.4, -Math.PI / 2, 2.4, 2.9, 0.48);
  addRug(g, 'SittingRug', -13.8, -0.9, 5.0, 4.0, 0.02);
  addChandelier(g, 'SittingChandelier', -13.0, 3.3, -0.9, 0.8);
  addPainting(g, 'SittingPainting', -16.8, 2.9, -0.9, Math.PI / 2, 1.3, 0.9);
  // æ›´è¡£å®¤ï¼ˆè¥¿åŽï¼‰
  addWardrobe(g, 'DressingWardrobeW', -16.9, -8.0, Math.PI / 2, 2.2);
  addWardrobe(g, 'DressingWardrobeN', -11.2, -11.8, 0, 2.0);
  addBench(g, 'DressingBench', -14.0, -7.6, 0, 2.0);
  addChest(g, 'DressingChest', -16.2, -11.4, Math.PI / 2, 1.1);
  addMirror(g, 'DressingMirror', -17.15, 2.1, -4.4, Math.PI / 2, 0.9, 1.6);
  addRug(g, 'DressingRug', -14.0, -8.0, 4.0, 3.6, 0.02);
  addChandelier(g, 'DressingChandelier', -14.0, 3.3, -8.0, 0.65);
  // ä¼šè®®å®¤ï¼ˆä¸œå‰ï¼‰
  addTable(g, 'CouncilTable', 13.0, 7.6, 5.4, 1.5, 0.8);
  for (const x of [10.8, 11.9, 13.0, 14.1, 15.2]) {
    addChair(g, 'CouncilChair', x, 6.3, 0, true);
    addChair(g, 'CouncilChair', x, 8.9, Math.PI, true);
  }
  addRug(g, 'CouncilRug', 13.0, 7.6, 6.6, 3.4, 0.02);
  addChandelier(g, 'CouncilChandelier', 13.0, 3.3, 7.6, 1.1);
  addBox('CouncilSideboard', g, 2.4, 0.95, 0.55, MATS.wood, 10.0, 0.48, 11.9);
  addBanner(g, 'CouncilBanner', 16.4, 3.0, 12.32, Math.PI, 1.0, 2.3);
  addBanner(g, 'CouncilBanner', 9.7, 3.0, 12.32, Math.PI, 1.0, 2.3);
  addPlant(g, 'CouncilPlant', 16.9, 11.6, 0.9);
  // å°å®¢åŽ…ï¼ˆä¸œä¸­ï¼‰
  addSofa(g, 'ParlorSofa', 12.4, -0.9, Math.PI / 2, 2.6);
  addArmchair(g, 'ParlorChairN', 14.3, -3.1, 0);
  addArmchair(g, 'ParlorChairS', 14.3, 1.3, Math.PI);
  addTable(g, 'ParlorTable', 13.9, -0.9, 1.2, 0.7, 0.44);
  addFireplace(g, 'ParlorFireplace', 17.1, -0.9, -Math.PI / 2);
  addTable(g, 'ParlorCard', 11.4, 2.0, 1.2, 1.2, 0.75);
  addChair(g, 'ParlorCardChair', 10.5, 2.0, Math.PI / 2, false);
  addChair(g, 'ParlorCardChair', 12.3, 2.0, -Math.PI / 2, false);
  addRug(g, 'ParlorRug', 13.6, -0.9, 4.6, 4.0, 0.02);
  addChandelier(g, 'ParlorChandelier', 13.4, 3.3, -0.6, 0.8);
  addPainting(g, 'ParlorPainting', 16.9, 2.9, -0.9, -Math.PI / 2, 1.2, 0.9);
  // ä¾ä»Žå®¤ï¼ˆä¸œåŽï¼‰
  addBed(g, 'AttendantBed', 13.2, -9.3, 0);
  addWardrobe(g, 'AttendantWardrobe', 16.9, -6.2, -Math.PI / 2, 1.8);
  addTable(g, 'AttendantDesk', 10.8, -6.6, 1.6, 0.8, 0.76);
  addChair(g, 'AttendantChair', 10.8, -7.6, Math.PI, false);
  addChest(g, 'AttendantChest', 10.4, -11.4, 0, 1.0);
  addRug(g, 'AttendantRug', 13.0, -8.8, 3.8, 3.2, 0.02);
  addChandelier(g, 'AttendantChandelier', 13.0, 3.3, -8.8, 0.65);
  // åŽå»ŠåŽ…
  addRug(g, 'RearHallRug2', 0, -8.6, 4.4, 3.0, 0.02);
  addSideTable(g, 'RearHallTable2', 0, -11.6);
  addCandelabra(g, 'RearHallCandle2', 0, -11.6, 1.0);
  addBanner(g, 'RearHallBanner2', -6.3, 3.0, -8.6, Math.PI / 2, 1.0, 2.3);
  addBanner(g, 'RearHallBanner2', 6.3, 3.0, -8.6, -Math.PI / 2, 1.0, 2.3);
  // é˜³å°
  addBench(g, 'RoyalBalconyBench', 0, 14.85, 0, 2.6);
  addPlant(g, 'BalconyPlant', -3.85, 15.2, 0.8);
  addPlant(g, 'BalconyPlant', 3.85, 15.2, 0.8);
  addSideTable(g, 'BalconyTable', 0, 14.0);
}

function furnishFloor3(f) {
  const g = addGroup('Floor3', f, 0, 7.2, 0);
  // çš‡å®¶å¤§åŽ…
  addRug(g, 'RoyalRunner', 0, 4.6, 2.8, 9.4, 0.02);
  addBox('RoyalDais', g, 4.8, 0.45, 2.8, MATS.trim, 0, 0.225, 10.3);
  addBox('RoyalDaisEdge', g, 5.0, 0.1, 3.0, MATS.gold, 0, 0.5, 10.3);
  for (let i = 0; i < 2; i += 1) {
    addBox('RoyalStep', g, 4.8, 0.15, 0.34, MATS.trim, 0, 0.075 + i * 0.15, 9.75 - i * 0.34);
  }
  const throne = addGroup('ThroneGroup', g, 0, 0.45, 10.3);
  addThrone(throne, 'RoyalThrone', 0, 0, Math.PI);
  const consortL = addGroup('ConsortSeat', g, -2.7, 0.45, 10.2);
  addThrone(consortL, 'ConsortThrone', 0, 0, Math.PI);
  consortL.scale.setScalar(0.72);
  const consortR = addGroup('ConsortSeat', g, 2.7, 0.45, 10.2);
  addThrone(consortR, 'ConsortThrone', 0, 0, Math.PI);
  consortR.scale.setScalar(0.72);
  for (const s of [-1, 1]) {
    for (const z of [3.2, 6.8]) {
      addCyl('RoyalColumn', g, 0.26, 0.3, 3.3, 12, MATS.trim, s * 4.9, 1.65, z);
      addCyl('RoyalColumnBase', g, 0.4, 0.42, 0.22, 12, MATS.trim, s * 4.9, 0.11, z);
      addTorus('RoyalColumnCollar', g, 0.3, 0.05, MATS.gold, s * 4.9, 0.85, z, 0, Math.PI * 2);
      addTorus('RoyalColumnCollar', g, 0.3, 0.05, MATS.gold, s * 4.9, 2.5, z, 0, Math.PI * 2);
    }
    addBanner(g, 'RoyalBanner', s * 6.3, 3.0, 4.8, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.25, 2.9);
    addBanner(g, 'RoyalBanner', s * 6.3, 3.0, 8.4, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.25, 2.9);
    addSideTable(g, 'RoyalSideTable', s * 5.5, 6.0);
    addCandelabra(g, 'RoyalCandle', s * 5.5, 6.0, 1.2);
    addSconce(g, 'RoyalSconce', s * 6.28, 2.3, 2.0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.0);
  }
  addChandelier(g, 'RoyalChandelierA', 0, 3.3, 3.4, 1.2);
  addChandelier(g, 'RoyalChandelierB', 0, 3.3, 7.4, 1.2);
  // è§‚æ™¯å®¤ï¼ˆè¥¿å‰ï¼‰
  addRug(g, 'ObserveRug', -13.0, 8.6, 4.6, 4.0, 0.02);
  addTelescope(g, 'ObserveTelescope', -13.0, 9.4, 0);
  addArmchair(g, 'ObserveChairW', -15.4, 10.2, -Math.PI / 2);
  addArmchair(g, 'ObserveChairE', -10.6, 10.2, Math.PI / 2);
  addTable(g, 'ObserveTable', -13.0, 11.3, 1.2, 0.7, 0.44);
  addPlant(g, 'ObservePlant', -16.7, 5.6, 0.9);
  addChandelier(g, 'ObserveChandelier', -12.8, 3.3, 8.6, 0.8);
  addBanner(g, 'ObserveBanner', -6.3, 3.0, 8.0, Math.PI / 2, 1.0, 2.3);
  // æ™¨é—´èµ·å±…ï¼ˆè¥¿ä¸­ï¼‰
  addTable(g, 'MorningTable', -12.6, -0.6, 1.8, 1.1, 0.78);
  addChair(g, 'MorningChairN', -13.3, -1.5, 0, false);
  addChair(g, 'MorningChairN', -11.9, -1.5, 0, false);
  addChair(g, 'MorningChairS', -13.3, 0.3, Math.PI, false);
  addChair(g, 'MorningChairS', -11.9, 0.3, Math.PI, false);
  addSofa(g, 'MorningSofa', -15.8, -3.4, 0, 2.4);
  addSideTable(g, 'MorningSide', -13.0, 2.1);
  addCandelabra(g, 'MorningCandle', -13.0, 2.1, 1.0);
  addRug(g, 'MorningRug', -13.4, -0.6, 4.6, 4.2, 0.02);
  addChandelier(g, 'MorningChandelier', -13.4, 3.3, -0.6, 0.75);
  addPainting(g, 'MorningPainting', -9.0, 2.3, -1.0, -Math.PI / 2, 1.2, 0.9);
  // ç”»å»Šï¼ˆä¸œå‰ï¼‰
  addRug(g, 'GalleryRug', 13.0, 7.8, 5.6, 7.6, 0.02);
  for (const z of [4.6, 7.0, 9.4]) {
    addPainting(g, 'GalleryPainting', 17.32, 2.5, z, -Math.PI / 2, 1.5, 1.05);
    addPainting(g, 'GalleryPainting', 8.92, 2.5, z, Math.PI / 2, 1.5, 1.05);
  }
  for (const [x, z] of [[10.6, 5.4], [10.6, 9.2], [16.2, 5.2]]) {
    addCyl('Pedestal', g, 0.3, 0.36, 1.1, 10, MATS.trim, x, 0.55, z);
    addCyl('Vase', g, 0.22, 0.14, 0.6, 10, MATS.gold, x, 1.38, z);
    addSphere('VaseTop', g, 0.2, MATS.gold, x, 1.72, z, 10);
  }
  addBench(g, 'GalleryBench', 13.0, 4.0, 0, 2.4);
  addBench(g, 'GalleryBench', 13.0, 11.2, 0, 2.4);
  addChandelier(g, 'GalleryChandelier', 13.0, 3.3, 7.8, 0.95);
  // éŸ³ä¹å®¤ï¼ˆä¸œä¸­ï¼‰
  addRug(g, 'MusicRug', 13.0, -1.6, 4.6, 3.6, 0.02);
  addClavichord(g, 'MusicClavichord', 13.0, -2.0, 0);
  addChair(g, 'MusicChair', 13.0, -0.6, Math.PI, false);
  addArmchair(g, 'MusicArmchair', 10.9, -3.6, Math.PI / 2);
  addArmchair(g, 'MusicArmchair', 15.1, -3.6, -Math.PI / 2);
  addSideTable(g, 'MusicTable', 16.4, -1.2);
  addCandelabra(g, 'MusicCandle', 16.4, -1.2, 1.0);
  addChandelier(g, 'MusicChandelier', 13.0, 3.3, -1.6, 0.8);
  // å¯†å®¤å‰å»Šï¼ˆè¥¿åŽï¼‰
  addRug(g, 'SecretHallRug', -13.0, -8.8, 4.4, 3.4, 0.02);
  addSideTable(g, 'SecretHallTable', -13.0, -11.4);
  addCandelabra(g, 'SecretHallCandle', -13.0, -11.4, 1.0);
  addChest(g, 'SecretHallChest', -16.2, -6.0, Math.PI / 2, 1.1);
  addBookshelf(g, 'SecretHallShelf', -9.1, -11.2, -Math.PI / 2, 2.2, 2.9, 0.48);
  addSconce(g, 'SecretHallSconce', -17.0, 2.2, -8.8, Math.PI / 2, 0.9);
  // ç§˜å¯†æˆ¿é—´ï¼ˆä¸œåŽï¼‰
  addRug(g, 'SecretRug', 13.0, -8.8, 4.2, 3.4, 0.02);
  addChest(g, 'SecretChest', 15.9, -10.9, -0.4, 1.2);
  addTable(g, 'SecretTable', 12.6, -8.4, 1.5, 0.9, 0.76);
  addChair(g, 'SecretChair', 12.6, -9.5, Math.PI, false);
  addBookshelf(g, 'SecretShelf', 9.1, -11.4, Math.PI / 2, 2.2, 2.9, 0.48);
  addBookshelf(g, 'SecretShelfHidden', 9.1, -6.2, Math.PI / 2, 1.8, 2.9, 0.48);
  addCandelabra(g, 'SecretCandle', 12.6, -8.4, 0.85);
  const t2 = addGroup('SecretTableCandle', g, 12.6, 0.78, -8.4);
  addCandelabra(t2, 'Candelabra', 0, 0, 0.55);
  addChandelier(g, 'SecretChandelier', 13.0, 3.3, -8.8, 0.6);
  addCrate(g, 'SecretCrate', 16.4, -7.4, 0.4, 0.7);
  // åŽå»ŠåŽ…
  addRug(g, 'RearHallRug3', 0, -8.6, 4.4, 3.0, 0.02);
  addSideTable(g, 'RearHallTable3', 0, -11.6);
  addCandelabra(g, 'RearHallCandle3', 0, -11.6, 1.0);
  addBanner(g, 'RearHallBanner3', -6.3, 3.0, -8.6, Math.PI / 2, 1.0, 2.3);
  addBanner(g, 'RearHallBanner3', 6.3, 3.0, -8.6, -Math.PI / 2, 1.0, 2.3);
  // è§‚æ™¯é˜³å°
  addTable(g, 'ObsBalconyTable', -12.6, 14.2, 1.2, 0.7, 0.44);
  addChair(g, 'ObsBalconyChair', -14.0, 14.2, Math.PI / 2, false);
  addChair(g, 'ObsBalconyChair', -11.2, 14.2, -Math.PI / 2, false);
  addPlant(g, 'ObsBalconyPlant', -16.0, 15.1, 0.85);
}

function furnishFloor4(f) {
  const g = addGroup('Floor4', f, 0, 10.8, 0);
  // çž­æœ›å¤§åŽ…
  addRug(g, 'LookoutRug', 0, 6.8, 4.4, 3.6, 0.02);
  addMapTable(g, 'LookoutMap', 0, 6.6, 0);
  addTelescope(g, 'LookoutTelescope', -3.4, 10.4, -0.3);
  addArmchair(g, 'LookoutChair', -2.2, 4.0, Math.PI / 2);
  addTable(g, 'LookoutTable', 2.6, 4.2, 1.4, 0.8, 0.76);
  addChair(g, 'LookoutChair', 2.6, 3.2, 0, false);
  addBox('Brazier', g, 0.9, 0.5, 0.9, MATS.iron, -4.8, 0.25, 8.6);
  addBox('BrazierFire', g, 0.7, 0.25, 0.7, MATS.fire, -4.8, 0.55, 8.6);
  addSphere('BrazierGlow', g, 0.3, MATS.flame, -4.8, 0.7, 8.6, 8);
  addBox('Brazier', g, 0.9, 0.5, 0.9, MATS.iron, 4.8, 0.25, 8.6);
  addBox('BrazierFire', g, 0.7, 0.25, 0.7, MATS.fire, 4.8, 0.55, 8.6);
  addSphere('BrazierGlow', g, 0.3, MATS.flame, 4.8, 0.7, 8.6, 8);
  for (const s of [-1, 1]) {
    addBanner(g, 'LookoutBanner', s * 6.3, 3.0, 5.0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.15, 2.6);
    addBanner(g, 'LookoutBanner', s * 6.3, 3.0, 9.2, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.15, 2.6);
    addSconce(g, 'LookoutSconce', s * 6.28, 2.3, 7.0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0.9);
  }
  addChandelier(g, 'LookoutChandelier', 0, 3.3, 6.6, 0.9);
  // éšè—é˜æ¥¼ï¼ˆåŽéƒ¨ä¸­å¤®ï¼‰
  addRug(g, 'AtticRug', 0, -8.8, 3.8, 3.0, 0.02);
  addTable(g, 'AtticTable', 0, -9.0, 1.6, 0.9, 0.76);
  addCrate(g, 'AtticCrate', -4.8, -11.2, 0.3, 0.9);
  addCrate(g, 'AtticCrate', -3.8, -11.3, -0.2, 0.75);
  addCrate(g, 'AtticCrate', 4.8, -11.2, 0.1, 0.85);
  addBarrel(g, 'AtticBarrel', -5.6, -7.0);
  addChest(g, 'AtticChest', 4.9, -7.0, 0, 1.2);
  addBookshelf(g, 'AtticShelf', 0, -11.9, 0, 2.2, 2.9, 0.48);
  const ac = addGroup('AtticCandle', g, 0, 0.78, -9.0);
  addCandelabra(ac, 'Candelabra', 0, 0, 0.6);
  addChandelier(g, 'AtticChandelier', 0, 3.3, -8.6, 0.55);
  addSconce(g, 'AtticSconce', -6.28, 2.2, -9.0, Math.PI / 2, 0.8);
  // è¥¿å‰é˜æ¥¼å‚¨è—
  addCrate(g, 'WestAtticCrate', -13.0, 10.8, 0.2, 0.9);
  addCrate(g, 'WestAtticCrate', -14.1, 11.0, -0.3, 0.8);
  addKitchenShelf(g, 'WestAtticShelf', -13.0, 4.0, 0, 2.4);
  addChair(g, 'WestAtticChair', -10.6, 7.0, Math.PI / 2, false);
  addRug(g, 'WestAtticRug', -13.0, 8.0, 3.6, 3.0, 0.02);
  addChandelier(g, 'WestAtticChandelier', -13.0, 3.3, 8.0, 0.6);
  // è¥¿ä¸­é˜æ¥¼
  addBarrel(g, 'WestMidBarrel', -16.4, -1.0);
  addBarrel(g, 'WestMidBarrel', -15.6, -1.6);
  addCrate(g, 'WestMidCrate', -11.0, -3.6, 0.4, 0.85);
  addKitchenShelf(g, 'WestMidShelf', -16.9, -8.6, Math.PI / 2, 2.4);
  addRug(g, 'WestMidRug', -13.0, -1.0, 3.4, 3.0, 0.02);
  // è¥¿åŽé˜æ¥¼
  addBed(g, 'WestRearBed', -13.2, -9.0, Math.PI / 2);
  addChest(g, 'WestRearChest', -16.2, -6.4, 0, 1.0);
  addCrate(g, 'WestRearCrate', -10.0, -11.2, 0.3, 0.8);
  addRug(g, 'WestRearRug', -13.0, -9.0, 3.6, 3.0, 0.02);
  addChandelier(g, 'WestRearChandelier', -13.0, 3.3, -9.0, 0.6);
  // ä¸œå‰å¡”æ¥¼ä¹¦æˆ¿
  addTable(g, 'EastAtticDesk', 13.0, 8.0, 2.0, 0.9, 0.78);
  addChair(g, 'EastAtticChair', 13.0, 7.0, 0, false);
  addBookshelf(g, 'EastAtticShelf', 17.0, 7.0, -Math.PI / 2, 2.6, 2.9, 0.48);
  addRug(g, 'EastAtticRug', 13.0, 8.0, 4.0, 3.4, 0.02);
  addChandelier(g, 'EastAtticChandelier', 13.0, 3.3, 8.0, 0.65);
  addCandelabra(g, 'EastAtticCandle', 13.0, 8.0, 0.8);
  // ä¸œä¸­æš—å®¤
  addChest(g, 'EastMidChest', 15.8, -3.4, 0, 1.1);
  addTable(g, 'EastMidTable', 12.4, -0.8, 1.4, 0.8, 0.76);
  addCrate(g, 'EastMidCrate', 10.0, -4.2, 0.4, 0.8);
  addRug(g, 'EastMidRug', 13.0, -1.0, 3.4, 3.0, 0.02);
  addCandelabra(g, 'EastMidCandle', 12.4, -0.8, 0.9);
  addChandelier(g, 'EastMidChandelier', 13.0, 3.3, -1.0, 0.55);
  // ä¸œåŽé˜æ¥¼
  addCrate(g, 'EastRearCrate', 11.0, -11.0, 0.2, 0.9);
  addBarrel(g, 'EastRearBarrel', 15.4, -11.0);
  addChair(g, 'EastRearChair', 14.0, -7.0, Math.PI, false);
  addRug(g, 'EastRearRug', 13.0, -9.0, 3.2, 2.8, 0.02);
}

function furnishTowers(f) {
  const levels = [
    { y: 0, name: 'TowerRoomG' },
    { y: 3.6, name: 'TowerRoom2' },
    { y: 7.2, name: 'TowerRoom3' },
    { y: 10.8, name: 'TowerRoom4' },
  ];
  D.towerCenters.forEach((t, ti) => {
    levels.forEach((lv, li) => {
      if (t.front && li === 3) return;
      const g = addGroup(`${lv.name}_${ti}_${li}`, f, 0, lv.y, 0);
      const out = Math.atan2(t.z, t.x);
      const inward = out + Math.PI;
      addRug(g, 'TowerRug', t.x, t.z, 2.6, 2.6, 0.02);
      if (li % 2 === 0) {
        addSideTable(g, 'TowerTable', t.x + 0.9, t.z - 0.9);
        addCandelabra(g, 'TowerCandle', t.x + 0.9, t.z - 0.9, 0.9);
      } else {
        addChest(g, 'TowerChest', t.x + 0.8, t.z - 0.9, 0.6, 0.95);
      }
      addChair(g, 'TowerChair', t.x - 0.9, t.z + 0.8, Math.PI / 2, false);
      addSconce(g, 'TowerSconce', t.x + Math.cos(out) * 2.7, 2.2, t.z + Math.sin(out) * 2.7, Math.PI / 2 - inward, 0.85);
      if (ti === 0 || ti === 1) {
        addBanner(g, 'TowerBanner', t.x + Math.cos(out - 0.7) * 2.68, 2.9, t.z + Math.sin(out - 0.7) * 2.68, Math.PI / 2 - (inward - 0.7), 0.9, 2.2);
      }
    });
  });
}

function furnishCirculation(f) {
  for (let level = 0; level < 4; level += 1) {
    const g = addGroup('Circulation', f, 0, level * 3.6, 0);
    for (const s of [-1, 1]) {
      addRug(g, 'CorridorRug', s * 7.6, 0, 1.5, 23.2, 0.02);
      for (const z of [-9.0, -3.0, 3.0, 9.0]) {
        addSconce(g, 'CorridorSconce', s * 8.55, 2.25, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0.85);
      }
      for (const z of [-7.5, 4.5]) {
        addPainting(g, 'CorridorPainting', s * 8.55, 2.2, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0.9, 0.7);
      }
    }
  }
}

function furnishCastle(root) {
  const f = addGroup('Furnishing', root);
  furnishGround(f);
  furnishFloor2(f);
  furnishFloor3(f);
  furnishFloor4(f);
  furnishTowers(f);
  furnishCirculation(f);
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);
  MATS = createMaterials();
  GEO = new Map();
  SEED = 20261127;

  const root = new THREE.Group();
  root.name = 'RoyalCastle';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  buildExterior(root);
  buildInterior(root);
  furnishCastle(root);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('Royal castle model built: 4 floors, 4 towers, openable gate');
};



