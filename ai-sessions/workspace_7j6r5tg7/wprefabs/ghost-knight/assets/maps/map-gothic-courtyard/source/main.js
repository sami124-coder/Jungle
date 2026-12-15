import * as THREE from 'three';

/* =========================================================
   哥特废墟庭院 / Gothic Ruined Courtyard
   26m x 26m 实体石板地面（顶面 y=0），四周约 3m 残破尖拱围墙，
   环状断裂柱列、歪斜墓碑、自发光火盆、中央圆形石雕。
   中央半径 6m 完全空旷。
   ========================================================= */

const scene = new THREE.Scene();
scene.name = 'GothicCourtyard';
scene.background = new THREE.Color(0x070c16);
scene.fog = new THREE.Fog(0x0a1120, 32, 82);

const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 320);
camera.position.set(14.8, 13.8, 16.9);
camera.lookAt(0, 0.4, 0);
camera.updateProjectionMatrix();

/* ---------------- 随机（固定种子，结果可复现） ---------------- */
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261124);
const rand = (a, b) => a + (b - a) * rnd();
const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];

/* ---------------- 灯光（只做基础明暗，无体积光/天空盒） ---------------- */
const moon = new THREE.DirectionalLight(0xadc6ff, 1.95);
moon.position.set(10, 17, 12);
scene.add(moon);

const fill = new THREE.DirectionalLight(0x5b7bae, 0.38);
fill.position.set(-13, 8, -15);
scene.add(fill);

const hemi = new THREE.HemisphereLight(0x3d5b8c, 0x11151d, 0.42);
scene.add(hemi);

const amb = new THREE.AmbientLight(0x27334c, 0.26);
scene.add(amb);

/* ---------------- 材质 ---------------- */
const std = (color, roughness = 0.94, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02, ...extra });

const MAT = {
  grout: std(0x4a5160, 1.0),
  paving: [0x8b95a6, 0x828c9c, 0x939cab, 0x77818f, 0x8a92a1, 0x7d8795].map((c) => std(c, 0.95)),
  pavingLight: [0x99a3b2, 0x8f99a8, 0x9fa9b7].map((c) => std(c, 0.93)),
  wall: [0x828c9d, 0x76808f, 0x8b94a4, 0x7c8595, 0x707a89].map((c) => std(c, 0.96, { flatShading: true })),
  wallDark: std(0x545d6c, 0.97, { flatShading: true }),
  nicheBack: std(0x2b333f, 1.0),
  column: [0x9aa3b1, 0x8d96a5, 0x939cab].map((c) => std(c, 0.9, { flatShading: true })),
  columnBase: std(0x6c7584, 0.95, { flatShading: true }),
  tomb: [0x8e97a6, 0x828b9a, 0x99a2b1].map((c) => std(c, 0.95, { flatShading: true })),
  moss: [0x4a6b55, 0x3f5c4a, 0x557463].map((c) => std(c, 1.0)),
  iron: new THREE.MeshStandardMaterial({ color: 0x282c36, roughness: 0.52, metalness: 0.7 }),
  ember: new THREE.MeshStandardMaterial({
    color: 0x1b0d09,
    emissive: 0x8f2608,
    emissiveIntensity: 0.72,
    roughness: 0.9,
  }),
  coal: new THREE.MeshStandardMaterial({
    color: 0x190b06,
    emissive: 0xff5a15,
    emissiveIntensity: 1.5,
    roughness: 0.95,
  }),
  flame: new THREE.MeshStandardMaterial({
    color: 0x2a0d02,
    emissive: 0xff8a2a,
    emissiveIntensity: 1.0,
    roughness: 1.0,
    transparent: true,
    opacity: 0.92,
  }),
  flameCore: new THREE.MeshStandardMaterial({
    color: 0x3a1c05,
    emissive: 0xffd38f,
    emissiveIntensity: 1.0,
    roughness: 1.0,
    transparent: true,
    opacity: 0.95,
  }),
  flameGlow: new THREE.MeshStandardMaterial({
    color: 0x1a0a02,
    emissive: 0xff7a22,
    emissiveIntensity: 1.0,
    roughness: 1.0,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  }),
  floorGlow: new THREE.MeshStandardMaterial({
    color: 0x1a0a02,
    emissive: 0xff8a35,
    emissiveIntensity: 1.0,
    roughness: 1.0,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
  }),
  ao: new THREE.MeshStandardMaterial({
    color: 0x04070d,
    emissive: 0x04070d,
    emissiveIntensity: 0.35,
    roughness: 1.0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }),
  relief: std(0x8f98a8, 0.9),
  reliefInlay: new THREE.MeshStandardMaterial({
    color: 0x2c3341,
    emissive: 0x0b0e14,
    roughness: 1.0,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  }),
  reliefLight: std(0xa5aebb, 0.87),
};

/* ---------------- 通用构造 ---------------- */
const root = new THREE.Group();
root.name = 'CourtyardRoot';
scene.add(root);

function addMesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], collision = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.userData.collision = collision;
  parent.add(m);
  return m;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);

/* =========================================================
   1. 地面：26 x 26 x 0.8 实体石板（顶面 y = 0）
   ========================================================= */
const GROUND_SIZE = 26;
const ground = addMesh(root, box(GROUND_SIZE, 0.8, GROUND_SIZE), MAT.grout, [0, -0.4, 0]);
ground.name = 'Ground';
ground.userData.collision = true;

/* 铺装石板（6mm 薄层，仅视觉；碰撞由 Ground 提供，避免高差） */
const TILE_PITCH = 2.6;
const TILE_SIZE = 2.555;
for (let ix = -4; ix <= 4; ix++) {
  for (let iz = -4; iz <= 4; iz++) {
    const cx = ix * TILE_PITCH;
    const cz = iz * TILE_PITCH;
    const m = addMesh(root, box(TILE_SIZE, 0.006, TILE_SIZE), pick(MAT.paving), [cx, 0.003, cz], [0, rand(-0.004, 0.004), 0], false);
    m.name = 'PavingTile';
  }
}

/* 外圈边框石材 */
const borderW = 1.4;
addMesh(root, box(GROUND_SIZE, 0.006, borderW), pick(MAT.pavingLight), [0, 0.003, 12.3], [0, 0, 0], false);
addMesh(root, box(GROUND_SIZE, 0.006, borderW), pick(MAT.pavingLight), [0, 0.003, -12.3], [0, 0, 0], false);
addMesh(root, box(borderW, 0.006, GROUND_SIZE - borderW * 2), pick(MAT.pavingLight), [12.3, 0.003, 0], [0, 0, 0], false);
addMesh(root, box(borderW, 0.006, GROUND_SIZE - borderW * 2), pick(MAT.pavingLight), [-12.3, 0.003, 0], [0, 0, 0], false);

/* =========================================================
   2. 中央圆形石雕（厚 12mm，顶面 18mm，不构成台阶）
   ========================================================= */
const reliefGroup = new THREE.Group();
reliefGroup.name = 'CentralRelief';
root.add(reliefGroup);

const reliefDisc = new THREE.Mesh(cyl(3.6, 3.62, 0.012, 72), MAT.relief);
reliefDisc.position.set(0, 0.012, 0);
reliefDisc.userData.collision = false;
reliefGroup.add(reliefDisc);

/* 同心刻线 */
[0.62, 1.42, 2.24, 3.05].forEach((r, i) => {
  const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.045, 72), MAT.reliefInlay);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.0192, 0);
  ring.userData.collision = false;
  reliefGroup.add(ring);
});

/* 放射分格 */
const SPOKES = 12;
for (let i = 0; i < SPOKES; i++) {
  const a = (i / SPOKES) * Math.PI * 2 + Math.PI / SPOKES;
  const spoke = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 2.42), MAT.reliefInlay);
  spoke.rotation.x = -Math.PI / 2;
  spoke.rotation.z = -a;
  spoke.position.set(Math.cos(a) * 1.83, 0.0192, Math.sin(a) * 1.83);
  spoke.userData.collision = false;
  reliefGroup.add(spoke);
}

/* 中心玫瑰窗式小圆盘 + 八瓣 */
const rosetteCore = new THREE.Mesh(cyl(0.52, 0.52, 0.004, 40), MAT.reliefLight);
rosetteCore.position.set(0, 0.0195, 0);
rosetteCore.userData.collision = false;
reliefGroup.add(rosetteCore);

for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  const petal = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.62), MAT.reliefInlay);
  petal.rotation.x = -Math.PI / 2;
  petal.rotation.z = -a + Math.PI / 2;
  petal.position.set(Math.cos(a) * 0.62, 0.0194, Math.sin(a) * 0.62);
  petal.userData.collision = false;
  reliefGroup.add(petal);
}

/* 刻线外圈的收边刻缝（深色嵌线，避免高亮环带造成凸起错觉） */
const reliefRim = new THREE.Mesh(new THREE.RingGeometry(3.34, 3.46, 72), MAT.reliefInlay);
reliefRim.rotation.x = -Math.PI / 2;
reliefRim.position.set(0, 0.0188, 0);
reliefRim.userData.collision = false;
reliefGroup.add(reliefRim);

/* =========================================================
   3. 围墙（4 面，内面 12.03，扶壁前缘 11.5，约 3m 高）
   ========================================================= */
function pointedArchHole(w, baseY, apexY, springY) {
  const s = new THREE.Shape();
  const hw = w / 2;
  s.moveTo(-hw, baseY);
  s.lineTo(-hw, springY);
  s.quadraticCurveTo(-hw * 0.42, apexY, 0, apexY);
  s.quadraticCurveTo(hw * 0.42, apexY, hw, springY);
  s.lineTo(hw, baseY);
  s.closePath();
  return s;
}

function ruinedTopShape(w, h) {
  const s = new THREE.Shape();
  const hw = w / 2;
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, h - rand(0, 0.18));
  const steps = 5;
  for (let i = 1; i <= steps; i++) {
    const x = hw - (w * i) / steps;
    const y = h - rand(0.05, 0.78);
    s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function buildWallRun(breachBay) {
  const g = new THREE.Group();
  g.name = 'WallRun';
  const total = 26;
  const bays = 5;
  const bayW = total / bays; // 5.2
  const pierW = 0.95;
  const panelW = bayW - pierW; // 4.25

  for (let i = 0; i < bays; i++) {
    const cx = -total / 2 + bayW * (i + 0.5);
    const isBreach = i === breachBay;
    const h = isBreach ? rand(1.58, 1.9) : rand(2.6, 3.36);

    const shape = ruinedTopShape(panelW, h);
    const hasArch = h > 2.45;
    if (hasArch) {
      const apex = Math.min(2.18, h - 0.42);
      shape.holes.push(pointedArchHole(1.85, 1.02, apex, 1.46));
    }

    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.46, bevelEnabled: false, curveSegments: 12 });
    addMesh(g, geo, pick(MAT.wall), [cx, 0, -0.14], [0, 0, 0], true);

    /* 壁龛背板：封住进深，形成阴暗自发光感的龛底 */
    addMesh(g, box(panelW + 0.02, h + 0.02, 0.18), MAT.nicheBack, [cx, h / 2, -0.24], [0, 0, 0], true);

    /* 砌缝：水平错缝与竖向接缝，强化石砌质感 */
    [0.34, 0.72].forEach((jy) => {
      addMesh(g, box(panelW - 0.04, 0.03, 0.02), MAT.wallDark, [cx, jy, 0.325], [0, 0, 0], false);
    });
    addMesh(g, box(0.028, 0.66, 0.02), MAT.wallDark, [cx + (i % 2 === 0 ? -0.92 : 0.92), 0.53, 0.325], [0, 0, 0], false);
    if (h > 2.5) {
      addMesh(g, box(panelW - 0.04, 0.03, 0.02), MAT.wallDark, [cx, 2.42, 0.325], [0, 0, 0], false);
      addMesh(g, box(0.028, 0.5, 0.02), MAT.wallDark, [cx + (i % 2 === 0 ? 1.24 : -1.24), h - 0.36, 0.325], [0, 0, 0], false);
    }

    if (hasArch) {
      /* 尖拱窗棂：两根细石柱 */
      const mullH = Math.min(2.1, h - 0.5) - 1.02;
      [-0.32, 0.32].forEach((ox) => {
        addMesh(g, box(0.055, mullH, 0.14), MAT.wallDark, [cx + ox, 1.02 + mullH / 2, 0.12], [0, 0, 0], false);
      });
      /* 龛内石窗台：强化尖拱的进深层次 */
      addMesh(g, box(1.95, 0.1, 0.42), MAT.wallDark, [cx, 1.07, 0.04], [0, 0, 0], false);
    }
  }

  /* 壁柱 + 扶壁 */
  for (let i = 0; i <= bays; i++) {
    const x = -total / 2 + bayW * i;
    const h = 2.95 + rnd() * 0.5;
    addMesh(g, box(pierW, h, 0.8), pick(MAT.wall), [x, h / 2, 0.02], [0, 0, 0], true);
    /* 柱帽石 */
    addMesh(g, box(pierW + 0.14, 0.12, 0.9), MAT.wallDark, [x, h + 0.06, 0.02], [0, 0, 0], true);
    /* 扶壁 */
    addMesh(g, box(0.6, 2.15, 0.46), MAT.wallDark, [x, 1.075, 0.6], [0, 0, 0], true);
    addMesh(g, box(0.62, 0.26, 0.5), MAT.wallDark, [x, 2.28, 0.6], [-0.62, 0, 0], true);
  }

  /* 墙基线脚 */
  addMesh(g, box(total, 0.24, 0.26), MAT.wallDark, [0, 0.12, 0.3], [0, 0, 0], true);
  /* 腰线 */
  addMesh(g, box(total, 0.09, 0.1), MAT.wallDark, [0, 1.0, 0.34], [0, 0, 0], true);

  return g;
}

const wallSpecs = [
  { pos: [0, 0, 12.35], rotY: Math.PI },
  { pos: [0, 0, -12.35], rotY: 0 },
  { pos: [12.35, 0, 0], rotY: -Math.PI / 2 },
  { pos: [-12.35, 0, 0], rotY: Math.PI / 2 },
];
const breachBays = [3, 1, 4, 2];
wallSpecs.forEach((spec, idx) => {
  const run = buildWallRun(breachBays[idx]);
  run.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
  run.rotation.y = spec.rotY;
  root.add(run);
});

/* 角墩 */
[
  [12.35, 12.35],
  [12.35, -12.35],
  [-12.35, 12.35],
  [-12.35, -12.35],
].forEach(([x, z]) => {
  addMesh(root, box(1.5, 3.45, 1.5), pick(MAT.wall), [x, 1.725, z], [0, 0, 0], true);
  addMesh(root, box(1.66, 0.16, 1.66), MAT.wallDark, [x, 3.5, z], [0, 0, 0], true);
});

/* =========================================================
   4. 柱列（距中心 8.8m，8 根，含断裂残柱）
   ========================================================= */
function addMossPatch(parent, x, z, r, y = 0.0072) {
  const patch = new THREE.Mesh(new THREE.CircleGeometry(r, 9), pick(MAT.moss));
  patch.rotation.x = -Math.PI / 2;
  patch.rotation.z = rand(0, Math.PI * 2);
  patch.position.set(x, y, z);
  patch.scale.set(1, rand(0.55, 1.0), 1);
  patch.userData.collision = false;
  parent.add(patch);
  return patch;
}

function buildColumn(x, z, h, capped) {
  const g = new THREE.Group();
  g.name = 'Column';
  g.position.set(x, 0, z);
  g.rotation.y = rand(0, Math.PI);

  /* 阶梯柱础 */
  addMesh(g, box(1.36, 0.14, 1.36), MAT.columnBase, [0, 0.07, 0], [0, 0, 0], true);
  addMesh(g, box(1.1, 0.17, 1.1), pick(MAT.column), [0, 0.215, 0], [0, 0, 0], true);
  addMesh(g, cyl(0.52, 0.58, 0.16, 12), MAT.columnBase, [0, 0.37, 0], [0, 0, 0], true);

  /* 柱身 */
  const shaftBottom = 0.45;
  addMesh(g, cyl(0.37, 0.43, h, 12), pick(MAT.column), [0, shaftBottom + h / 2, 0], [0, 0, 0], true);

  const topY = shaftBottom + h;

  if (capped) {
    addMesh(g, cyl(0.5, 0.38, 0.2, 12), MAT.columnBase, [0, topY + 0.1, 0], [0, 0, 0], true);
    addMesh(g, box(0.94, 0.14, 0.94), pick(MAT.column), [0, topY + 0.27, 0], [0, 0, 0], true);
  } else {
    /* 断裂顶部：参差碎块 */
    for (let i = 0; i < 5; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(0.04, 0.26);
      const m = addMesh(
        g,
        box(rand(0.12, 0.3), rand(0.08, 0.22), rand(0.12, 0.3)),
        pick(MAT.column),
        [Math.cos(a) * r, topY + rand(-0.05, 0.07), Math.sin(a) * r],
        [rand(-0.35, 0.35), rand(0, 3.14), rand(-0.35, 0.35)],
        true
      );
      m.rotation.y = rand(0, 3.14);
    }
  }

  /* 苔痕 */
  addMossPatch(g, rand(-0.5, 0.5), rand(0.55, 0.9), rand(0.16, 0.32));
  addMossPatch(g, rand(-0.55, 0.55), rand(-0.9, -0.5), rand(0.14, 0.28));
  return g;
}

const COLUMNS = [
  [8.8, 8.8, 2.9, true],
  [8.8, -8.8, 1.12, false],
  [-8.8, 8.8, 2.05, false],
  [-8.8, -8.8, 0.92, false],
  [8.8, 0, 2.55, true],
  [0, 8.8, 1.55, false],
  [-8.8, 0, 2.98, true],
  [0, -8.8, 1.3, false],
];
COLUMNS.forEach(([x, z, h, capped]) => root.add(buildColumn(x, z, h, capped)));

/* 倒塌的柱身鼓石（装饰，不参与碰撞） */
[
  [9.7, -6.4, 0.5, 0.9],
  [-9.45, 6.6, -0.3, 1.1],
  [6.3, 9.85, 0.15, 0.8],
  [-6.7, -9.6, -0.6, 1.0],
  [10.4, 2.9, 0.9, 0.7],
].forEach(([x, z, ry, tilt]) => {
  const drum = new THREE.Mesh(cyl(0.42, 0.42, 0.9, 12), pick(MAT.column));
  drum.rotation.set(Math.PI / 2, ry, tilt * 0.12);
  drum.position.set(x, 0.43, z);
  drum.userData.collision = false;
  root.add(drum);
});

/* =========================================================
   5. 墓碑（歪斜，贴墙布置，不侵入中央 12x12）
   ========================================================= */
function buildTombstone(x, z, rotY, lean, style) {
  const g = new THREE.Group();
  g.name = 'Tombstone';
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const mat = pick(MAT.tomb);

  /* 沉陷的泥土斑 */
  const dirt = new THREE.Mesh(new THREE.CircleGeometry(0.72, 12), pick(MAT.moss));
  dirt.rotation.x = -Math.PI / 2;
  dirt.position.set(0, 0.0072, 0);
  dirt.scale.set(1, 0.85, 1);
  dirt.userData.collision = false;
  g.add(dirt);

  const slab = new THREE.Group();
  slab.rotation.z = lean;
  slab.rotation.x = rand(-0.06, 0.06);
  g.add(slab);

  if (style === 'cross') {
    addMesh(slab, box(0.2, 1.25, 0.16), mat, [0, 0.62, 0], [0, 0, 0], true);
    addMesh(slab, box(0.72, 0.2, 0.16), mat, [0, 0.95, 0], [0, 0, 0], true);
    addMesh(slab, box(0.5, 0.14, 0.5), MAT.columnBase, [0, 0.07, 0], [0, 0, 0], true);
  } else {
    addMesh(slab, box(0.86, 1.0, 0.17), mat, [0, 0.55, 0], [0, 0, 0], true);
    const cap = new THREE.Mesh(cyl(0.43, 0.43, 0.17, 16), mat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0, 1.03, 0);
    cap.userData.collision = true;
    slab.add(cap);
    addMesh(slab, box(0.94, 0.12, 0.62), pick(MAT.tomb), [0, 0.06, 0], [0, 0, 0], true);
  }
  addMossPatch(g, rand(-0.35, 0.35), rand(-0.6, -0.2), rand(0.12, 0.24));
  return g;
}

const TOMBS = [
  [4.9, 11.58, 0.06, 0.14, 'round'],
  [-5.15, 11.6, -0.04, -0.18, 'cross'],
  [0.0, 11.62, 0.02, 0.09, 'round'],
  [4.75, -11.58, 3.1, 0.2, 'cross'],
  [-4.95, -11.6, 3.18, -0.12, 'round'],
  [11.58, 4.85, Math.PI / 2 + 0.05, 0.15, 'round'],
  [11.6, -5.05, Math.PI / 2 - 0.04, -0.13, 'cross'],
  [-11.58, 4.6, -Math.PI / 2 + 0.03, 0.17, 'cross'],
  [-11.6, -4.9, -Math.PI / 2 - 0.05, -0.1, 'round'],
  [7.5, 11.55, 0.03, 0.06, 'round'],
];
TOMBS.forEach(([x, z, ry, lean, style]) => root.add(buildTombstone(x, z, ry, lean, style)));

/* =========================================================
   6. 火盆（4 座，自发光炭火 + 火焰 + 地面暖光晕）
   ========================================================= */
function buildBrazier(x, z) {
  const g = new THREE.Group();
  g.name = 'Brazier';
  g.position.set(x, 0, z);
  g.rotation.y = rand(0, Math.PI);

  /* 底座与柱身 */
  addMesh(g, box(0.98, 0.2, 0.98), MAT.columnBase, [0, 0.1, 0], [0, 0, 0], true);
  addMesh(g, box(0.72, 0.1, 0.72), pick(MAT.column), [0, 0.245, 0], [0, 0, 0], true);
  addMesh(g, cyl(0.27, 0.36, 0.92, 8), pick(MAT.column), [0, 0.75, 0], [0, 0, 0], true);
  addMesh(g, cyl(0.4, 0.3, 0.12, 8), MAT.columnBase, [0, 1.26, 0], [0, 0, 0], true);

  /* 石钵（车削） */
  const profile = [
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.34, 0.02),
    new THREE.Vector2(0.48, 0.11),
    new THREE.Vector2(0.6, 0.24),
    new THREE.Vector2(0.66, 0.36),
  ];
  const bowl = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 18),
    new THREE.MeshStandardMaterial({ color: 0x707a89, roughness: 0.92, metalness: 0.03, side: THREE.DoubleSide, flatShading: true })
  );
  bowl.position.set(0, 1.31, 0);
  bowl.userData.collision = true;
  g.add(bowl);

  /* 铁箍 */
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 6, 18), MAT.iron);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 1.67, 0);
  rim.userData.collision = false;
  g.add(rim);

  /* 炭床 */
  const coals = new THREE.Mesh(cyl(0.55, 0.42, 0.07, 14), MAT.coal);
  coals.position.set(0, 1.63, 0);
  coals.userData.collision = false;
  g.add(coals);

  /* 火焰：多股火舌 + 内焰（自发光材质，导出后保留火光） */
  const flameBase = 1.66;
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0x2a0d02,
    emissive: 0xff7d22,
    emissiveIntensity: 1.0,
    roughness: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x3a1c05,
    emissive: 0xffb85e,
    emissiveIntensity: 1.0,
    roughness: 1.0,
    transparent: true,
    opacity: 0.9,
  });

  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rand(-0.35, 0.35);
    const isMain = i === 0;
    const offset = isMain ? 0 : rand(0.07, 0.24);
    const tongueH = isMain ? rand(0.78, 0.92) : rand(0.34, 0.72);
    const tongueR = isMain ? 0.25 : rand(0.08, 0.15);
    const tongue = new THREE.Mesh(new THREE.ConeGeometry(tongueR, tongueH, 7), flameMat);
    tongue.position.set(Math.cos(a) * offset, flameBase + tongueH / 2 - 0.03, Math.sin(a) * offset);
    tongue.rotation.set(Math.cos(a) * rand(0.05, 0.16), rand(0, 3.14), Math.sin(a) * rand(0.05, 0.16));
    tongue.userData.collision = false;
    g.add(tongue);
  }

  const core = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 7), coreMat);
  core.position.set(0, flameBase + 0.16, 0);
  core.userData.collision = false;
  g.add(core);

  const emberBall = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), coreMat);
  emberBall.position.set(0, flameBase + 0.02, 0);
  emberBall.userData.collision = false;
  g.add(emberBall);

  /* 地面暖光晕：三层暖色叠加，模拟火光落在地面上 */
  [
    [1.75, 0.07],
    [1.2, 0.09],
    [0.7, 0.11],
  ].forEach(([radius, opacity]) => {
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x1a0a02,
      emissive: 0xff7a1e,
      emissiveIntensity: 1.0,
      roughness: 1.0,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(new THREE.CircleGeometry(radius, 26), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(0, 0.0078, 0);
    glow.userData.collision = false;
    g.add(glow);
  });

  addMossPatch(g, rand(-0.7, 0.7), rand(0.75, 1.0), rand(0.14, 0.24));
  return g;
}

[
  [7.0, 0],
  [-7.0, 0],
  [0, 7.0],
  [0, -7.0],
].forEach(([x, z]) => root.add(buildBrazier(x, z)));

/* =========================================================
   7. 环境细节：墙基苔痕、碎石、落尘贴片
   ========================================================= */
/* 沿墙苔痕 */
for (let i = 0; i < 40; i++) {
  const side = i % 4;
  const t = rand(-12.2, 12.2);
  const inset = rand(11.45, 11.95);
  let x = 0;
  let z = 0;
  if (side === 0) { x = t; z = inset; }
  else if (side === 1) { x = t; z = -inset; }
  else if (side === 2) { x = inset; z = t; }
  else { x = -inset; z = t; }
  addMossPatch(root, x, z, rand(0.45, 1.05));
}

/* 墙基暗影（增强接地感） */
[
  [0, 11.3, 24, 1.5],
  [0, -11.3, 24, 1.5],
  [11.3, 0, 1.5, 24],
  [-11.3, 0, 1.5, 24],
].forEach(([x, z, w, d]) => {
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(w, d), MAT.ao);
  ao.rotation.x = -Math.PI / 2;
  ao.position.set(x, 0.0072, z);
  ao.userData.collision = false;
  root.add(ao);
});

/* 柱础与火盆下的暗影 */
[
  [8.8, 8.8], [8.8, -8.8], [-8.8, 8.8], [-8.8, -8.8],
  [8.8, 0], [0, 8.8], [-8.8, 0], [0, -8.8],
  [7.0, 0], [-7.0, 0], [0, 7.0], [0, -7.0],
].forEach(([x, z]) => {
  const ao = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), MAT.ao);
  ao.rotation.x = -Math.PI / 2;
  ao.position.set(x, 0.0074, z);
  ao.userData.collision = false;
  root.add(ao);
});

/* 碎石堆（靠墙脚与柱脚，不参与碰撞，避免绊脚） */
for (let i = 0; i < 46; i++) {
  let x;
  let z;
  if (i % 2 === 0) {
    const side = i % 4;
    const t = rand(-12.0, 12.0);
    const inset = rand(11.4, 12.0);
    if (side === 0) { x = t; z = inset; }
    else if (side === 1) { x = t; z = -inset; }
    else if (side === 2) { x = inset; z = t; }
    else { x = -inset; z = t; }
  } else {
    const c = COLUMNS[Math.floor(rnd() * COLUMNS.length)];
    const a = rand(0, Math.PI * 2);
    const r = rand(0.85, 1.5);
    x = c[0] + Math.cos(a) * r;
    z = c[1] + Math.sin(a) * r;
  }
  const size = rand(0.09, 0.26);
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), pick(MAT.tomb));
  rock.position.set(x, size * 0.55, z);
  rock.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
  rock.scale.set(rand(0.8, 1.3), rand(0.55, 0.95), rand(0.8, 1.3));
  rock.userData.collision = false;
  root.add(rock);
}

/* =========================================================
   8. 导出：注册场景 / 相机 / 模组（本 Map 不含独立模组）
   ========================================================= */
if (typeof window !== 'undefined') {
  window.__gddExport = {
    scene,
    camera,
    modules: [],
  };
}
