const THREE = require('three');

/* =========================================================================
   城堡组件 大型建筑02 — 可进入城堡（几何模型）
   参考：石砌大型城堡，方形主楼 + 四角圆塔 + 凸出门楼 + 东侧楼梯翼
   坐标：+Y 向上，+Z 正面（大门方向），入口完成面局部 Y=0
   主要尺寸：主楼 13.6 x 10.4，檐口 7.6，屋脊 10.4；角塔至 13.0
   ========================================================================= */

const ASSET_BRIEF = {
  object: 'enterable fairytale ivory castle keep',
  silhouette: 'tall rectangular ivory keep with four round corner towers, projecting pointed-arch gatehouse and an east stair wing under blue-grey gabled roofs',
  orientation: { up: '+Y', front: '+Z' },
  parts: [
    { name: 'KeepWalls', role: 'main volume', shape: 'ivory ashlar walls with arched window openings, white stone surrounds and soft blue shutters', material: 'ivoryStone' },
    { name: 'Gatehouse', role: 'main entrance identity', shape: 'projecting gate block, pointed arch with white hood, portcullis, double oak doors, silver medallion, crenellated top', material: 'ivoryStoneAndOak' },
    { name: 'CornerTowers', role: 'castle silhouette', shape: 'four round ivory towers, bands, machicolation, crenellations and conical blue-grey roofs with silver finials', material: 'ivoryStoneAndSlate' },
    { name: 'StairWing', role: 'vertical circulation', shape: 'east wing with U-shaped stone stair, gabled blue-grey roof and a round stair window', material: 'ivoryStoneAndSlate' },
    { name: 'Roof', role: 'weather enclosure', shape: 'blue-grey gable roof with slate courses, two dormers, ridge, chimneys and white gable walls with silver pinnacles', material: 'slate' },
    { name: 'GreatHall', role: 'main interior', shape: 'flagstone floor, ivory stone walls, timber beam ceiling, two rows of stone columns, fireplace, dais, chandeliers', material: 'stoneTimber' },
    { name: 'UpperRooms', role: 'exploration', shape: 'corridor, lord chamber, solar and library with ivory plaster partitions, doors and windows', material: 'plasterTimber' },
  ],
  materialRoles: {
    lightStone: 'ivory fairytale masonry',
    midStone: 'silver-grey dressings, bands, plinths, arch surrounds',
    slate: 'blue-grey roof and tower cones',
    oak: 'warm honey doors, beams, furniture and trusses',
    iron: 'portcullis, hinges, chandeliers, sconces',
    plaster: 'upper room partitions',
    fabric: 'soft blue and silver hangings, rugs, canopies, cushions',
  },
  detailBudget: {
    must: ['pointed gate arch', 'four corner towers', 'slate roof with dormers', 'hall columns and beam ceiling', 'double-run stone stair', 'corridor and three upper rooms', 'real window openings'],
    optional: ['buttresses', 'shutters', 'wall banners', 'books', 'armour stand'],
  },
  readiness: { colliderIntent: 'static mesh collision; no rigidbody on the building root' },
};

const K = {
  halfW: 6.8,
  halfD: 5.2,
  wallT: 0.6,
  eaves: 7.6,
  ridge: 10.4,
  inW: 6.2,
  inD: 4.6,
  floor1: 4.4,
  gateHW: 2.4,
  gateZ0: 5.2,
  gateZ1: 6.9,
  gateH: 8.4,
  wingInX0: 6.8,
  wingInX1: 10.0,
  wingCX: 10.2,
  wingInZ0: -2.7,
  wingInZ1: 3.9,
  wingCZ0: -2.9,
  wingCZ1: 4.1,
  wingRidge: 9.4,
  towerR: 1.55,
  towerH: 10.4,
  towerRoofH: 2.6,
  towerCenters: [[-6.5, -4.9], [6.5, -4.9], [-6.5, 4.9], [6.5, 4.9]],
};

let _uid = 0;
function nm(base) {
  _uid += 1;
  return `${base}_${_uid}`;
}

function createMaterials() {
  const s = (color, roughness, metalness = 0.02, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    m.side = THREE.FrontSide;
    return m;
  };
  return {
    stoneLight: s(0xede6d6, 0.92),
    stoneLight2: s(0xf6f0e3, 0.88),
    stoneMid: s(0xc8c3b7, 0.92),
    stoneDark: s(0x9a958a, 0.94),
    stoneWarm: s(0xf1eada, 0.9),
    plaster: s(0xf5f0e4, 0.96),
    slate: [s(0x5a7692, 0.74, 0.05), s(0x66839d, 0.76, 0.05), s(0x4b657f, 0.72, 0.05)],
    roofRidge: s(0x3d5568, 0.7, 0.1),
    timber: s(0x6b5137, 0.86),
    timberLight: s(0x8a6c4a, 0.84),
    timberDark: s(0x4a3626, 0.9),
    iron: s(0x3a3f45, 0.5, 0.62),
    ironSoft: s(0x5a6168, 0.62, 0.42),
    silver: s(0xd3d9de, 0.36, 0.6),
    shutter: s(0x7e96ac, 0.85),
    floor: [s(0xa9a9a2, 0.9), s(0x9e9e97, 0.92), s(0xb4b3aa, 0.88), s(0xa3a29a, 0.93), s(0xb8b6ad, 0.89)],
    grout: s(0x6d6961, 1.0),
    fabricSky: s(0x7a9bc0, 1.0),
    fabricBlue: s(0x4e7099, 1.0),
    fabricSilver: s(0xd8dde2, 0.45, 0.35),
    leather: s(0x6b4a33, 0.9),
    glass: new THREE.MeshStandardMaterial({
      color: 0x4a6070,
      roughness: 0.16,
      metalness: 0.12,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
    flame: new THREE.MeshStandardMaterial({ color: 0xff9a3c, emissive: 0xff7a1e, emissiveIntensity: 2.2, roughness: 1 }),
    flameCore: new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffd27a, emissiveIntensity: 2.6, roughness: 1 }),
    ember: new THREE.MeshStandardMaterial({ color: 0x3a1c0a, emissive: 0xff5a12, emissiveIntensity: 1.4, roughness: 1 }),
    soot: s(0x1c1916, 1.0),
    wax: s(0xe8dfc7, 0.8),
    parchment: s(0xd9c9a3, 0.95),
    book: [s(0x6d2b2b, 0.9), s(0x2e4468, 0.9), s(0x3c5a3a, 0.9), s(0x6b5430, 0.9), s(0x4b3357, 0.9)],
    green: s(0x4c5a3a, 0.95),
  };
}

const mats = createMaterials();

/* ------------------------------ primitives ------------------------------ */

function addMesh(parent, name, geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = nm(name);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent, name, w, h, d, x, y, z, material, rx = 0, ry = 0, rz = 0) {
  return addMesh(parent, name, new THREE.BoxGeometry(w, h, d), material, x, y, z, rx, ry, rz);
}

function cyl(parent, name, rTop, rBottom, h, x, y, z, material, seg = 16, rx = 0, ry = 0, rz = 0) {
  return addMesh(parent, name, new THREE.CylinderGeometry(rTop, rBottom, h, seg), material, x, y, z, rx, ry, rz);
}

function cone(parent, name, r, h, x, y, z, material, seg = 16, rx = 0, ry = 0, rz = 0) {
  return addMesh(parent, name, new THREE.ConeGeometry(r, h, seg), material, x, y, z, rx, ry, rz);
}

function sphere(parent, name, r, x, y, z, material, wSeg = 12, hSeg = 8) {
  return addMesh(parent, name, new THREE.SphereGeometry(r, wSeg, hSeg), material, x, y, z);
}

function torus(parent, name, r, tube, x, y, z, material, rx = 0, ry = 0, rz = 0, radial = 6, tubular = 20) {
  return addMesh(parent, name, new THREE.TorusGeometry(r, tube, radial, tubular), material, x, y, z, rx, ry, rz);
}

function group(parent, name, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.Group();
  g.name = nm(name);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}

/* --------------------------- arch / wall helpers ------------------------ */

function appendArch(path, w, h, arch, cx = 0, y0 = 0) {
  const l = cx - w / 2;
  const r = cx + w / 2;
  const top = y0 + h;
  const spring = top - arch;
  path.moveTo(l, y0);
  path.lineTo(r, y0);
  path.lineTo(r, spring);
  if (arch > 0.0001) {
    path.quadraticCurveTo(r, spring + arch * 0.62, cx, top);
    path.quadraticCurveTo(l, spring + arch * 0.62, l, spring);
  } else {
    path.lineTo(r, top);
    path.lineTo(l, top);
  }
  path.lineTo(l, y0);
}

function wallGeometry(width, height, thickness, holes = []) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  for (const hole of holes) {
    const p = new THREE.Path();
    appendArch(p, hole.w, hole.h, hole.arch || 0, hole.x, hole.y || 0);
    shape.holes.push(p);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 8,
    steps: 1,
  });
  geo.translate(0, 0, -thickness / 2);
  geo.computeVertexNormals();
  return geo;
}

function archPaneGeometry(w, h, arch) {
  const shape = new THREE.Shape();
  appendArch(shape, w, h, arch, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false, curveSegments: 8 });
  geo.translate(0, 0, -0.025);
  return geo;
}

function archRing(w, h, arch, band, depth) {
  const outer = new THREE.Shape();
  appendArch(outer, w + band * 2, h + band * 2, arch + band, 0, -band);
  const inner = new THREE.Path();
  appendArch(inner, w, h, arch, 0, 0);
  outer.holes.push(inner);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: false,
    curveSegments: 10,
    steps: 1,
  });
  geo.computeVertexNormals();
  return geo;
}

function addWall(parent, name, cfg) {
  const g = group(parent, name, cfg.x || 0, cfg.y || 0, cfg.z || 0, cfg.rotY || 0);
  const panel = new THREE.Mesh(
    wallGeometry(cfg.width, cfg.height, cfg.thickness, cfg.holes || []),
    cfg.material || mats.stoneLight,
  );
  panel.name = nm(name + '_Panel');
  panel.castShadow = true;
  panel.receiveShadow = true;
  g.add(panel);
  return g;
}

/* ----------------------------- window unit ------------------------------ */

function addWindow(wall, name, cfg) {
  const { x, y, w, h, arch = 0, side = 1, thickness = 0.6, shutters = true } = cfg;
  const out = side * thickness / 2;
  const g = new THREE.Group();
  g.name = nm(name);
  wall.add(g);

  addMesh(g, 'Glass', archPaneGeometry(w - 0.06, h - 0.04, Math.max(0.001, arch - 0.03)), mats.glass, x, y + 0.02, 0);
  box(g, 'JambL', 0.14, h + 0.02, thickness * 0.78, x - w / 2 - 0.07, y + h / 2, 0, mats.stoneLight2);
  box(g, 'JambR', 0.14, h + 0.02, thickness * 0.78, x + w / 2 + 0.07, y + h / 2, 0, mats.stoneLight2);
  box(g, 'Sill', w + 0.52, 0.16, thickness + 0.22, x, y - 0.08, side * 0.02, mats.stoneMid);
  box(g, 'SillBracketL', 0.12, 0.22, 0.16, x - w / 2 - 0.08, y - 0.24, side * (thickness / 2 + 0.02), mats.stoneMid);
  box(g, 'SillBracketR', 0.12, 0.22, 0.16, x + w / 2 + 0.08, y - 0.24, side * (thickness / 2 + 0.02), mats.stoneMid);
  addMesh(g, 'Arch', archRing(w, h, arch, 0.2, 0.16), mats.stoneLight2, x, y, side * (thickness / 2 + 0.06), 0, side > 0 ? 0 : Math.PI, 0);
  box(g, 'Keystone', 0.2, 0.32, 0.16, x, y + h - 0.06, side * (thickness / 2 + 0.1), mats.stoneMid);
  // slim silver glazing bars: vertical panes only, no cross tracery
  for (const gx of [-w / 6, 0, w / 6]) {
    box(g, 'Mullion', 0.035, h - 0.12, 0.05, x + gx, y + (h - 0.12) / 2, side * 0.05, mats.silver);
  }
  if (arch > 0.5) {
    torus(g, 'TraceryRing', w * 0.16, 0.018, x, y + h - arch * 0.5, side * 0.055, mats.silver, 5, 14);
  }
  if (shutters && w > 0.6) {
    for (const s of [-1, 1]) {
      const sx = x + s * (w / 2 + w / 4 + 0.09);
      box(g, 'Shutter', w / 2, h - 0.1, 0.05, sx, y + h / 2, side * (thickness / 2 + 0.09), mats.shutter);
      box(g, 'ShutterBrace', w / 2 - 0.04, 0.06, 0.06, sx, y + h * 0.28, side * (thickness / 2 + 0.12), mats.silver);
      box(g, 'ShutterHinge', 0.1, 0.06, 0.08, sx - s * (w / 4 - 0.06), y + h * 0.78, side * (thickness / 2 + 0.12), mats.iron);
    }
  }
  return g;
}

/* ------------------------------ door unit ------------------------------- */

function addDoorLeaf(parent, name, cfg) {
  const { leafW, h, dir, openAngle, side } = cfg;
  const pivot = new THREE.Group();
  pivot.name = nm(name + '_Pivot');
  parent.add(pivot);
  const leaf = new THREE.Group();
  leaf.name = nm(name + '_Leaf');
  leaf.position.x = dir * leafW / 2;
  pivot.add(leaf);

  box(leaf, 'PlankField', leafW, h - 0.06, 0.09, 0, (h - 0.06) / 2, 0, mats.timber);
  for (let i = 1; i <= 3; i += 1) {
    box(leaf, 'PlankGroove', 0.014, h - 0.16, 0.1, -leafW / 2 + (leafW * i) / 4, (h - 0.06) / 2, 0, mats.timberDark);
  }
  box(leaf, 'IronBand', leafW * 0.94, 0.1, 0.11, 0, h * 0.24, 0, mats.iron);
  box(leaf, 'IronBand', leafW * 0.94, 0.1, 0.11, 0, h * 0.78, 0, mats.iron);
  for (let i = 0; i < 4; i += 1) {
    sphere(leaf, 'Stud', 0.028, -leafW / 2 + 0.12 + (i * (leafW - 0.24)) / 3, h * 0.51, 0.06, mats.iron, 6, 4);
  }
  torus(leaf, 'RingHandle', 0.07, 0.014, dir * (leafW / 2 - 0.15), h * 0.44, 0.065, mats.iron, Math.PI / 2, 0, 0, 5, 12);
  box(leaf, 'HingeTop', 0.14, 0.1, 0.06, -dir * (leafW / 2 - 0.02), h * 0.82, 0.06, mats.iron);
  box(leaf, 'HingeBottom', 0.14, 0.1, 0.06, -dir * (leafW / 2 - 0.02), h * 0.2, 0.06, mats.iron);

  pivot.rotation.y = dir * side * openAngle;
  return pivot;
}

function addDoorway(wall, name, cfg) {
  const { x, y = 0, w, h, arch = 0, side = 1, thickness = 0.6, double = true, openAngle = 1.78 } = cfg;
  const g = new THREE.Group();
  g.name = nm(name);
  wall.add(g);
  box(g, 'Threshold', w + 0.24, 0.1, thickness + 0.34, x, y + 0.05, 0, mats.stoneMid);
  addMesh(g, 'Arch', archRing(w, h, arch, 0.2, 0.18), mats.stoneMid, x, y, side * (thickness / 2 + 0.06), 0, side > 0 ? 0 : Math.PI, 0);
  box(g, 'Keystone', 0.24, 0.36, 0.2, x, y + h - 0.06, side * (thickness / 2 + 0.1), mats.stoneLight2);
  box(g, 'JambL', 0.16, h, thickness * 0.85, x - w / 2 - 0.08, y + h / 2, 0, mats.stoneMid);
  box(g, 'JambR', 0.16, h, thickness * 0.85, x + w / 2 + 0.08, y + h / 2, 0, mats.stoneMid);

  if (double) {
    const leafW = w / 2 - 0.03;
    for (const s of [-1, 1]) {
      const piv = addDoorLeaf(g, name + (s < 0 ? '_Left' : '_Right'), {
        leafW,
        h: h - 0.04,
        dir: -s,
        openAngle,
        side,
      });
      piv.position.set(x + s * (w / 2), y, 0);
    }
  } else {
    const piv = addDoorLeaf(g, name + '_Single', {
      leafW: w - 0.06,
      h: h - 0.04,
      dir: 1,
      openAngle,
      side,
    });
    piv.position.set(x - w / 2, y, 0);
  }
  return g;
}

/* ------------------------------- floors -------------------------------- */

function addFlagstones(parent, name, x0, x1, z0, z1, y, tile = 0.86, palette = mats.floor) {
  box(parent, name + '_Bed', x1 - x0, 0.06, z1 - z0, (x0 + x1) / 2, y - 0.05, (z0 + z1) / 2, mats.grout);
  let i = 0;
  for (let x = x0; x < x1 - 0.02; x += tile) {
    const w = Math.min(tile - 0.022, x1 - x);
    for (let z = z0; z < z1 - 0.02; z += tile) {
      const d = Math.min(tile - 0.022, z1 - z);
      box(parent, name + '_Tile', w, 0.04, d, x + w / 2, y - 0.02, z + d / 2, palette[i % palette.length]);
      i += 1;
    }
  }
}

/* ------------------------------ lighting props ------------------------- */

function addCandle(parent, name, x, y, z, scale = 1) {
  cyl(parent, name + '_Wax', 0.035 * scale, 0.04 * scale, 0.22 * scale, x, y + 0.11 * scale, z, mats.wax, 8);
  cone(parent, name + '_Flame', 0.045 * scale, 0.14 * scale, x, y + 0.29 * scale, z, mats.flame, 6);
  cone(parent, name + '_Core', 0.022 * scale, 0.09 * scale, x, y + 0.27 * scale, z, mats.flameCore, 6);
}

function addTorch(parent, name, x, y, z, ry = 0) {
  const g = group(parent, name, x, y, z, ry);
  box(g, 'Arm', 0.07, 0.08, 0.34, 0, 0, 0.17, mats.iron);
  box(g, 'WallPlate', 0.16, 0.3, 0.06, 0, -0.08, 0.03, mats.iron);
  cyl(g, 'Cup', 0.13, 0.08, 0.18, 0, 0.08, 0.34, mats.iron, 10);
  cone(g, 'Flame', 0.1, 0.34, 0, 0.32, 0.34, mats.flame, 7);
  cone(g, 'FlameCore', 0.05, 0.2, 0, 0.3, 0.34, mats.flameCore, 6);
  return g;
}

function addChandelier(parent, name, x, y, z) {
  const g = group(parent, name, x, y, z);
  cyl(g, 'Chain', 0.018, 0.018, 0.6, 0, 0.3, 0, mats.iron, 6);
  torus(g, 'Ring', 0.62, 0.05, 0, 0, 0, mats.iron, Math.PI / 2, 0, 0, 6, 24);
  torus(g, 'RingInner', 0.34, 0.035, 0, 0.03, 0, mats.iron, Math.PI / 2, 0, 0, 5, 18);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    box(g, 'Spoke', 0.5, 0.03, 0.03, Math.cos(a) * 0.3, 0.01, Math.sin(a) * 0.3, mats.iron, 0, -a, 0);
  }
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * 0.62;
    const cz = Math.sin(a) * 0.62;
    cyl(g, 'CandleCup', 0.055, 0.035, 0.06, cx, 0.06, cz, mats.iron, 8);
    addCandle(g, 'ChandCandle', cx, 0.09, cz, 1.0);
  }
  return g;
}

function addFire(parent, name, x, y, z, w = 1.6, h = 0.55) {
  const g = group(parent, name, x, y, z);
  for (let i = 0; i < 3; i += 1) {
    cyl(g, 'Log', 0.1, 0.11, w * 0.8, 0, 0.12 + i * 0.05, (i - 1) * 0.17, mats.timberDark, 8, 0, 0, Math.PI / 2);
  }
  box(g, 'Embers', w * 0.9, 0.05, 0.5, 0, 0.06, 0, mats.ember);
  cone(g, 'FlameA', 0.22, h, -w * 0.2, 0.12 + h / 2, 0, mats.flame, 7);
  cone(g, 'FlameB', 0.28, h * 1.3, 0, 0.12 + h * 0.65, 0.03, mats.flame, 7);
  cone(g, 'FlameC', 0.18, h * 0.8, w * 0.2, 0.12 + h / 2, 0.02, mats.flame, 7);
  cone(g, 'Core', 0.1, h * 0.7, 0, 0.12 + h * 0.4, 0.02, mats.flameCore, 6);
  return g;
}

/* ------------------------------ furniture ------------------------------- */

function addBench(parent, name, x, y, z, len, ry = 0) {
  const g = group(parent, name, x, y, z, ry);
  box(g, 'Seat', len, 0.08, 0.34, 0, 0.46, 0, mats.timber);
  for (const s of [-1, 1]) {
    box(g, 'Leg', 0.1, 0.44, 0.3, s * (len / 2 - 0.18), 0.22, 0, mats.timberDark);
    box(g, 'Stretcher', len - 0.36, 0.06, 0.08, 0, 0.2, 0, mats.timberDark);
  }
  return g;
}

function addChair(parent, name, x, y, z, ry = 0) {
  const g = group(parent, name, x, y, z, ry);
  box(g, 'Seat', 0.5, 0.07, 0.48, 0, 0.45, 0, mats.timber);
  box(g, 'Cushion', 0.44, 0.06, 0.42, 0, 0.51, 0, mats.fabricSky);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(g, 'Leg', 0.07, 0.45, 0.07, sx * 0.2, 0.225, sz * 0.19, mats.timberDark);
    }
  }
  box(g, 'BackPostL', 0.07, 1.0, 0.07, -0.2, 0.95, -0.2, mats.timberDark);
  box(g, 'BackPostR', 0.07, 1.0, 0.07, 0.2, 0.95, -0.2, mats.timberDark);
  box(g, 'BackPanel', 0.42, 0.55, 0.05, 0, 0.92, -0.2, mats.timber);
  box(g, 'BackTop', 0.5, 0.08, 0.09, 0, 1.4, -0.2, mats.timberDark);
  return g;
}

function addTable(parent, name, x, y, z, w, d, h, ry = 0) {
  const g = group(parent, name, x, y, z, ry);
  box(g, 'Top', w, 0.09, d, 0, h, 0, mats.timber);
  box(g, 'ApronX', w - 0.14, 0.1, 0.06, 0, h - 0.11, d / 2 - 0.08, mats.timberDark);
  box(g, 'ApronX', w - 0.14, 0.1, 0.06, 0, h - 0.11, -d / 2 + 0.08, mats.timberDark);
  box(g, 'ApronZ', 0.06, 0.1, d - 0.14, w / 2 - 0.08, h - 0.11, 0, mats.timberDark);
  box(g, 'ApronZ', 0.06, 0.1, d - 0.14, -w / 2 + 0.08, h - 0.11, 0, mats.timberDark);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(g, 'Leg', 0.1, h - 0.08, 0.1, sx * (w / 2 - 0.12), (h - 0.08) / 2, sz * (d / 2 - 0.12), mats.timberDark);
    }
  }
  return g;
}

function addChest(parent, name, x, y, z, w, h, d, ry = 0) {
  const g = group(parent, name, x, y, z, ry);
  box(g, 'Body', w, h, d, 0, h / 2, 0, mats.timber);
  box(g, 'Lid', w + 0.04, 0.1, d + 0.04, 0, h + 0.03, 0, mats.timberDark);
  for (const s of [-1, 1]) {
    box(g, 'IronBand', 0.06, h + 0.1, d + 0.06, s * (w / 2 - 0.08), h / 2, 0, mats.iron);
  }
  box(g, 'Lock', 0.12, 0.16, 0.06, 0, h * 0.72, d / 2 + 0.02, mats.iron);
  return g;
}

function addRug(parent, name, x, z, w, d, y = 0.045, colorMat = mats.fabricSky) {
  const g = group(parent, name, x, y, z);
  box(g, 'Body', w, 0.02, d, 0, 0, 0, colorMat);
  box(g, 'Border', w - 0.18, 0.012, d - 0.18, 0, 0.012, 0, mats.fabricSilver);
  box(g, 'Field', w - 0.32, 0.014, d - 0.32, 0, 0.02, 0, colorMat);
  return g;
}

function addBed(parent, name, x, y, z, ry = 0) {
  const g = group(parent, name, x, y, z, ry);
  box(g, 'Frame', 1.16, 0.3, 2.1, 0, 0.3, 0, mats.timberDark);
  box(g, 'Mattress', 1.06, 0.22, 1.98, 0, 0.53, 0, mats.parchment);
  box(g, 'Blanket', 1.08, 0.08, 1.2, 0, 0.67, 0.35, mats.fabricSky);
  box(g, 'Pillow', 0.62, 0.14, 0.38, 0, 0.68, -0.78, mats.parchment);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(g, 'Post', 0.1, 2.15, 0.1, sx * 0.58, 1.08, sz * 1.02, mats.timberDark);
    }
  }
  box(g, 'Canopy', 1.3, 0.1, 2.24, 0, 2.18, 0, mats.timberDark);
  box(g, 'Valance', 1.3, 0.24, 0.04, 0, 2.02, 1.1, mats.fabricSky);
  box(g, 'Valance', 1.3, 0.24, 0.04, 0, 2.02, -1.1, mats.fabricSky);
  box(g, 'CurtainL', 0.04, 1.6, 0.42, -0.62, 1.28, 0.85, mats.fabricSky);
  box(g, 'CurtainR', 0.04, 1.6, 0.42, 0.62, 1.28, 0.85, mats.fabricSky);
  for (const s of [-1, 1]) sphere(g, 'Finial', 0.09, s * 0.58, 2.22, 1.02, mats.timberDark, 8, 6);
  addRug(g, 'BedRug', 0, 0.7, 1.9, 1.4, 0.02, mats.fabricBlue);
  return g;
}

function addBookshelf(parent, name, x, y, z, w, h, ry = 0) {
  const g = group(parent, name, x, y, z, ry);
  const d = 0.36;
  box(g, 'Back', w, h, 0.04, 0, h / 2, -d / 2, mats.timberDark);
  for (const s of [-1, 1]) box(g, 'Side', 0.05, h, d, s * (w / 2 - 0.025), h / 2, 0, mats.timberDark);
  box(g, 'Top', w, 0.07, d, 0, h - 0.035, 0, mats.timberDark);
  box(g, 'Base', w, 0.12, d, 0, 0.06, 0, mats.timberDark);
  const shelfCount = 4;
  for (let i = 0; i < shelfCount; i += 1) {
    const sy = 0.3 + i * ((h - 0.6) / (shelfCount - 1));
    box(g, 'Shelf', w - 0.1, 0.045, d - 0.03, 0, sy, 0.01, mats.timber);
    let bx = -w / 2 + 0.09;
    let k = 0;
    while (bx < w / 2 - 0.14) {
      const bw = 0.055 + ((k * 7) % 5) * 0.012;
      const bh = 0.18 + ((k * 3) % 4) * 0.022;
      if (bx + bw > w / 2 - 0.06) break;
      box(g, 'Book', bw, bh, 0.2, bx + bw / 2, sy + 0.025 + bh / 2, 0.07, mats.book[(i + k) % mats.book.length]);
      bx += bw + 0.012;
      k += 1;
      if (k % 7 === 0) bx += 0.06;
    }
  }
  return g;
}

function addBooks(parent, name, x, y, z, w) {
  let bx = 0;
  let k = 0;
  while (bx < w) {
    const bw = 0.07;
    box(parent, name + '_Book', bw, 0.1 + (k % 3) * 0.02, 0.26, x + bx + bw / 2, y + 0.06, z, mats.book[k % mats.book.length]);
    bx += bw + 0.012;
    k += 1;
  }
}

function addBanner(parent, name, x, y, z, w, h, ry = 0, color = mats.fabricSky) {
  const g = group(parent, name, x, y, z, ry);
  cyl(g, 'Pole', 0.03, 0.03, w + 0.4, 0, h / 2 + 0.12, 0, mats.iron, 6, 0, 0, Math.PI / 2);
  box(g, 'Cloth', w, h, 0.03, 0, h / 2, 0.02, color);
  for (let i = 0; i < 7; i += 1) {
    box(g, 'Fringe', w / 9, 0.14, 0.035, -w / 2 + (i + 0.5) * (w / 7) * 0.94, -0.03, 0.02, mats.fabricSilver);
  }
  // simple silver roundel instead of heraldic cross bars
  torus(g, 'EmblemRing', w * 0.17, 0.014, 0, h * 0.55, 0.045, mats.fabricSilver, 0, 0, 0, 5, 16);
  sphere(g, 'EmblemBoss', w * 0.05, 0, h * 0.55, 0.05, mats.fabricSilver, 8, 6);
  return g;
}

function addTapestry(parent, name, x, y, z, w, h, ry = 0, color = mats.fabricBlue) {
  const g = group(parent, name, x, y, z, ry);
  box(g, 'Cloth', w, h, 0.03, 0, h / 2, 0, color);
  box(g, 'BorderTop', w, 0.1, 0.045, 0, h - 0.06, 0.01, mats.fabricSilver);
  box(g, 'BorderBottom', w, 0.1, 0.045, 0, 0.06, 0.01, mats.fabricSilver);
  box(g, 'BorderL', 0.08, h, 0.045, -w / 2 + 0.05, h / 2, 0.01, mats.fabricSilver);
  box(g, 'BorderR', 0.08, h, 0.045, w / 2 - 0.05, h / 2, 0.01, mats.fabricSilver);
  box(g, 'MotifA', w * 0.5, h * 0.05, 0.01, 0, h * 0.68, 0.04, mats.fabricSilver);
  box(g, 'MotifB', w * 0.34, h * 0.05, 0.01, 0, h * 0.42, 0.04, mats.fabricSilver);
  sphere(g, 'MotifC', w * 0.09, 0, h * 0.55, 0.04, mats.fabricSilver, 10, 6);
  return g;
}

function addArmorStand(parent, name, x, y, z, ry = 0) {
  const g = group(parent, name, x, y, z, ry);
  box(g, 'Base', 0.5, 0.08, 0.5, 0, 0.04, 0, mats.stoneDark);
  box(g, 'Pole', 0.06, 1.0, 0.06, 0, 0.55, 0, mats.ironSoft);
  box(g, 'Torso', 0.42, 0.52, 0.26, 0, 1.18, 0, mats.ironSoft);
  box(g, 'PauldronL', 0.19, 0.16, 0.3, -0.3, 1.34, 0, mats.iron);
  box(g, 'PauldronR', 0.19, 0.16, 0.3, 0.3, 1.34, 0, mats.iron);
  box(g, 'Skirt', 0.44, 0.22, 0.3, 0, 0.86, 0, mats.ironSoft);
  cyl(g, 'Helm', 0.14, 0.16, 0.26, 0, 1.62, 0, mats.iron, 10);
  box(g, 'Visor', 0.24, 0.05, 0.05, 0, 1.62, 0.14, mats.iron);
  for (const s of [-1, 1]) {
    cyl(g, 'Leg', 0.08, 0.07, 0.45, s * 0.12, 0.48, 0, mats.ironSoft, 8);
    box(g, 'Sabaton', 0.15, 0.09, 0.26, s * 0.12, 0.2, 0.05, mats.iron);
  }
  return g;
}

/* ------------------------------- roof tiles ---------------------------- */

function addSlopeTiles(root, width, slopeLen, rows, perRow) {
  const tileW = width / perRow;
  const rowH = slopeLen / rows;
  for (let r = 0; r < rows; r += 1) {
    const z = rowH * (r + 0.5);
    for (let i = 0; i < perRow; i += 1) {
      const offset = r % 2 === 0 ? 0 : tileW * 0.5;
      let x = -width / 2 + tileW * (i + 0.5) + offset;
      if (x > width / 2) x -= width;
      box(root, 'Slate', tileW - 0.012, 0.045, rowH * 1.14, x, 0.02, z, mats.slate[(r + i) % 3]);
    }
  }
}

/* ------------------------------- builders ------------------------------- */

function buildKeepWalls(exterior) {
  const w = addWall(exterior, 'KeepWalls', {
    width: 13.6,
    height: K.eaves,
    thickness: K.wallT,
    x: 0,
    z: K.halfD,
    holes: [
      { x: 0, y: 0, w: 2.6, h: 3.5, arch: 1.3 },
      { x: -3.4, y: 1.5, w: 0.95, h: 2.6, arch: 0.7 },
      { x: 3.4, y: 1.5, w: 0.95, h: 2.6, arch: 0.7 },
      { x: -4.6, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 },
      { x: -1.8, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 },
      { x: 1.4, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 },
      { x: 3.2, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 },
    ],
  });
  addWindow(w, 'SouthWinGL', { x: -3.4, y: 1.5, w: 0.95, h: 2.6, arch: 0.7 });
  addWindow(w, 'SouthWinGR', { x: 3.4, y: 1.5, w: 0.95, h: 2.6, arch: 0.7 });
  addWindow(w, 'SouthWinU1', { x: -4.6, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 });
  addWindow(w, 'SouthWinU2', { x: -1.8, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 });
  addWindow(w, 'SouthWinU3', { x: 1.4, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 });
  addWindow(w, 'SouthWinU4', { x: 3.2, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 });
  addDoorway(w, 'InnerGate', { x: 0, y: 0, w: 2.6, h: 3.5, arch: 1.3, side: 1, double: true, openAngle: 1.72 });

  const n = addWall(exterior, 'KeepWallNorth', {
    width: 13.6,
    height: K.eaves,
    thickness: K.wallT,
    z: -K.halfD,
    rotY: Math.PI,
    holes: [
      { x: -2.6, y: 1.5, w: 0.95, h: 2.6, arch: 0.7 },
      { x: 2.6, y: 1.5, w: 0.95, h: 2.6, arch: 0.7 },
      { x: -4.2, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 },
      { x: 0.4, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 },
      { x: 3.0, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 },
    ],
  });
  addWindow(n, 'NorthWinGL', { x: -2.6, y: 1.5, w: 0.95, h: 2.6, arch: 0.7 });
  addWindow(n, 'NorthWinGR', { x: 2.6, y: 1.5, w: 0.95, h: 2.6, arch: 0.7 });
  addWindow(n, 'NorthWinU1', { x: -4.2, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 });
  addWindow(n, 'NorthWinU2', { x: 0.4, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 });
  addWindow(n, 'NorthWinU3', { x: 3.0, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 });

  const we = addWall(exterior, 'KeepWallWest', {
    width: 10.4,
    height: K.eaves,
    thickness: K.wallT,
    x: -K.halfW,
    rotY: -Math.PI / 2,
    holes: [
      { x: -1.8, y: 1.5, w: 0.95, h: 2.6, arch: 0.7 },
      { x: -0.4, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 },
      { x: 1.2, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 },
    ],
  });
  addWindow(we, 'WestWinGL', { x: -1.8, y: 1.5, w: 0.95, h: 2.6, arch: 0.7 });
  addWindow(we, 'WestWinU2', { x: -0.4, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 });
  addWindow(we, 'WestWinU3', { x: 1.2, y: 5.2, w: 0.9, h: 1.7, arch: 0.45 });

  const ea = addWall(exterior, 'KeepWallEast', {
    width: 10.4,
    height: K.eaves,
    thickness: K.wallT,
    x: K.halfW,
    rotY: Math.PI / 2,
    holes: [
      { x: -3.0, y: 0, w: 1.4, h: 2.6, arch: 0.5 },
      { x: -3.0, y: 4.4, w: 1.4, h: 2.5, arch: 0.45 },
      { x: 1.0, y: 5.2, w: 1.1, h: 1.6, arch: 0.4 },
      { x: -1.6, y: 5.2, w: 1.1, h: 1.6, arch: 0.4 },
    ],
  });
  addDoorway(ea, 'StairDoorGround', { x: -3.0, y: 0, w: 1.4, h: 2.6, arch: 0.5, side: 1, double: true, openAngle: 1.8 });
  addDoorway(ea, 'StairDoorUpper', { x: -3.0, y: 4.4, w: 1.4, h: 2.5, arch: 0.45, side: 1, double: true, openAngle: 1.8 });
  // interior openings borrow light from the stair wing
  for (const lx of [1.0, -1.6]) {
    addMesh(ea, 'LightOpeningFrame', archRing(1.1, 1.6, 0.4, 0.12, 0.12), mats.stoneMid, lx, 5.2, 0.3, 0, 0, 0);
    box(ea, 'LightOpeningSill', 1.3, 0.1, 0.5, lx, 5.15, 0.3, mats.stoneMid);
  }
}

function buildGatehouse(exterior) {
  const g = group(exterior, 'Gatehouse');

  // front wall
  const front = addWall(g, 'GateFront', {
    width: 4.8,
    height: K.gateH,
    thickness: 0.5,
    z: K.gateZ1,
    holes: [
      { x: 0, y: 0, w: 2.8, h: 3.8, arch: 1.4 },
      { x: -1.5, y: 5.4, w: 0.7, h: 1.2, arch: 0.3 },
      { x: 1.5, y: 5.4, w: 0.7, h: 1.2, arch: 0.3 },
    ],
  });
  addDoorway(front, 'MainGate', { x: 0, y: 0, w: 2.8, h: 3.8, arch: 1.4, side: 1, thickness: 0.5, double: true, openAngle: 1.9 });
  addWindow(front, 'GateWinL', { x: -1.5, y: 5.4, w: 0.7, h: 1.2, arch: 0.3, thickness: 0.5, shutters: false });
  addWindow(front, 'GateWinR', { x: 1.5, y: 5.4, w: 0.7, h: 1.2, arch: 0.3, thickness: 0.5, shutters: false });

  // side walls
  for (const s of [-1, 1]) {
    const sideWall = addWall(g, s < 0 ? 'GateSideL' : 'GateSideR', {
      width: 1.7,
      height: K.gateH,
      thickness: 0.5,
      x: s * K.gateHW,
      z: 6.05,
      rotY: s < 0 ? -Math.PI / 2 : Math.PI / 2,
      holes: [
        { x: -0.35, y: 2.2, w: 0.16, h: 0.85, arch: 0 },
        { x: 0.45, y: 4.9, w: 0.16, h: 0.85, arch: 0 },
      ],
    });
    for (const sx of [-0.35, 0.45]) {
      box(sideWall, 'ArrowInset', 0.2, 0.9, 0.1, sx, 2.65, 0.2, mats.soot);
    }
  }

  // gatehouse floor and ceiling
  addFlagstones(g, 'GateFloor', -2.15, 2.15, 5.2, 6.65, 0.03, 0.82);
  box(g, 'GateCeiling', 4.3, 0.3, 1.45, 0, 3.95, 5.93, mats.stoneMid);
  for (let i = 0; i < 3; i += 1) {
    box(g, 'CeilingRib', 4.3, 0.16, 0.18, 0, 3.82, 5.35 + i * 0.55, mats.stoneDark);
  }
  // benches and torches
  for (const s of [-1, 1]) {
    box(g, 'GuardBench', 0.42, 0.42, 1.5, s * 1.85, 0.21, 5.9, mats.timberDark);
    addTorch(g, 'GateTorch', s * 2.0, 2.4, 5.55, s < 0 ? Math.PI / 2 : -Math.PI / 2);
    addBanner(g, 'GateBanner', s * 2.02, 2.2, 6.45, 0.8, 1.7, s < 0 ? Math.PI / 2 : -Math.PI / 2, s < 0 ? mats.fabricSky : mats.fabricBlue);
  }

  // portcullis, fully raised above the opening so the passage is clear
  const p = group(g, 'Portcullis', 0, 0.95, 6.55);
  for (let i = 0; i < 7; i += 1) {
    const x = -1.26 + i * 0.42;
    box(p, 'Bar', 0.07, 0.9, 0.07, x, 3.5, 0, mats.iron);
    cone(p, 'Spike', 0.065, 0.22, x, 2.98, 0, mats.iron, 5, Math.PI, 0, 0);
  }
  for (let i = 0; i < 3; i += 1) {
    box(p, 'Rail', 2.7, 0.07, 0.07, 0, 3.15 + i * 0.3, 0, mats.iron);
  }
  box(g, 'PortcullisHousing', 3.1, 0.25, 0.24, 0, 3.95, 6.55, mats.stoneDark);

  // engaged columns and hood
  for (const s of [-1, 1]) {
    cyl(g, 'GateColumn', 0.18, 0.2, 4.0, s * 1.95, 2.0, K.gateZ1 + 0.3, mats.stoneLight2, 14);
    box(g, 'GateColumnBase', 0.5, 0.3, 0.5, s * 1.95, 0.15, K.gateZ1 + 0.3, mats.stoneMid);
    box(g, 'GateColumnCap', 0.5, 0.26, 0.5, s * 1.95, 4.05, K.gateZ1 + 0.3, mats.stoneMid);
  }
  addMesh(g, 'GateHood', archRing(2.8, 3.8, 1.4, 0.22, 0.2), mats.stoneLight2, 0, 0, K.gateZ1 + 0.34, 0, 0, 0);
  // silver medallion with a soft blue disc instead of a heraldic coat of arms
  torus(g, 'GateMedallionRing', 0.42, 0.07, 0, 5.0, K.gateZ1 + 0.34, mats.silver, 0, 0, 0, 8, 24);
  cyl(g, 'GateMedallionDisc', 0.36, 0.36, 0.05, 0, 5.0, K.gateZ1 + 0.31, mats.fabricBlue, 20, Math.PI / 2, 0, 0);
  sphere(g, 'GateMedallionBoss', 0.1, 0, 5.0, K.gateZ1 + 0.37, mats.silver, 10, 8);

  // crenellated parapet and roof terrace
  box(g, 'GateTopSlab', 5.4, 0.32, 2.0, 0, K.gateH + 0.16, 6.05, mats.stoneMid);
  for (let i = 0; i < 7; i += 1) {
    box(g, 'GateMerlon', 0.52, 0.62, 0.32, -2.4 + i * 0.8, K.gateH + 0.63, K.gateZ1 - 0.08, mats.stoneLight);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i += 1) {
      box(g, 'GateSideMerlon', 0.3, 0.62, 0.5, s * (K.gateHW - 0.06), K.gateH + 0.63, 5.55 + i * 0.85, mats.stoneLight);
    }
  }
  // small watch turret
  box(g, 'WatchTurret', 1.9, 1.3, 1.7, 0, K.gateH + 0.65, 5.95, mats.stoneLight);
  for (const sx of [-1, 1]) {
    box(g, 'TurretSlit', 0.14, 0.5, 0.06, sx * 0.55, K.gateH + 0.75, 6.81, mats.soot);
  }
  addMesh(g, 'TurretRoof', new THREE.ConeGeometry(1.55, 1.2, 4), mats.slate[0], 0, K.gateH + 1.5, 5.95, 0, Math.PI / 4, 0);
  cone(g, 'TurretSpike', 0.05, 0.5, 0, K.gateH + 2.25, 5.95, mats.silver, 6);

  // approach apron
  box(g, 'GateApron', 3.6, 0.08, 1.1, 0, 0.04, K.gateZ1 + 0.55, mats.stoneMid);
}

function buildTowers(exterior) {
  const g = group(exterior, 'CornerTowers');
  K.towerCenters.forEach(([cx, cz], index) => {
    const t = group(g, 'Tower' + (index + 1), cx, 0, cz);
    cyl(t, 'Shaft', K.towerR, K.towerR * 1.02, K.towerH, 0, K.towerH / 2, 0, mats.stoneLight, 22);
    for (const y of [1.2, 3.0, 5.2, 7.4]) {
      // the front-east tower's lowest band would pass through the stair-wing doorway
      if (index === 3 && y === 1.2) continue;
      cyl(t, 'StoneBand', K.towerR + 0.03, K.towerR + 0.03, 0.12, 0, y, 0, mats.stoneMid, 22);
    }
    // corbels and machicolation
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      box(t, 'Corbel', 0.26, 0.34, 0.34, Math.sin(a) * (K.towerR + 0.1), 9.8, Math.cos(a) * (K.towerR + 0.1), mats.stoneMid, 0, a, 0);
    }
    cyl(t, 'Machicolation', K.towerR + 0.2, K.towerR + 0.2, 0.6, 0, 10.1, 0, mats.stoneLight2, 22);
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      box(t, 'Merlon', 0.42, 0.5, 0.34, Math.sin(a) * (K.towerR + 0.18), 10.65, Math.cos(a) * (K.towerR + 0.18), mats.stoneLight, 0, a, 0);
    }
    // cone roof
    addMesh(t, 'ConeRoof', new THREE.ConeGeometry(1.95, K.towerRoofH, 18), mats.slate[1], 0, K.towerH + K.towerRoofH / 2, 0);
    for (let i = 1; i <= 6; i += 1) {
      const f = i / 7;
      const r = 1.95 * (1 - f);
      torus(t, 'ConeBand', Math.max(0.08, r), 0.035, 0, K.towerH + K.towerRoofH * f, 0, mats.slate[2], Math.PI / 2, 0, 0, 4, 18);
    }
    sphere(t, 'Finial', 0.13, 0, K.towerH + K.towerRoofH + 0.1, 0, mats.silver, 8, 6);
    cyl(t, 'Spike', 0.03, 0.03, 0.6, 0, K.towerH + K.towerRoofH + 0.4, 0, mats.silver, 6);
    // arrow slits
    const baseAngle = Math.atan2(cx, cz);
    for (const yo of [3.6, 6.6, 9.0]) {
      for (const off of [-0.55, 0.55]) {
        const a = baseAngle + off;
        const sx = Math.sin(a) * (K.towerR + 0.005);
        const sz = Math.cos(a) * (K.towerR + 0.005);
        box(t, 'SlitFrame', 0.3, 0.95, 0.16, sx, yo, sz, mats.stoneMid, 0, a, 0);
        box(t, 'Slit', 0.13, 0.8, 0.1, sx * 1.015, yo, sz * 1.015, mats.soot, 0, a, 0);
      }
    }
    // front towers get banners
    if (cz > 0) {
      addBanner(t, 'TowerBanner', Math.sin(baseAngle) * (K.towerR + 0.12), 6.9, Math.cos(baseAngle) * (K.towerR + 0.12), 1.0, 2.0, baseAngle, index === 2 ? mats.fabricSky : mats.fabricBlue);
    }
  });
}

function buildStairWing(exterior) {
  const g = group(exterior, 'StairWing');
  // east wall
  const ew = addWall(g, 'WingWallEast', {
    width: 7.0,
    height: K.eaves,
    thickness: 0.4,
    x: K.wingCX,
    z: 0.6,
    rotY: Math.PI / 2,
    holes: [
      { x: 2.0, y: 5.2, w: 1.0, h: 1.7, arch: 0.5 },
      { x: -1.4, y: 5.2, w: 1.0, h: 1.7, arch: 0.5 },
      { x: 0.3, y: 2.4, w: 0.16, h: 0.8, arch: 0 },
      { x: 2.6, y: 1.6, w: 0.16, h: 0.8, arch: 0 },
      { x: -2.1, y: 1.6, w: 0.16, h: 0.8, arch: 0 },
    ],
  });
  addWindow(ew, 'WingWinE1', { x: 2.0, y: 5.2, w: 1.0, h: 1.7, arch: 0.5, thickness: 0.4, shutters: false });
  addWindow(ew, 'WingWinE2', { x: -1.4, y: 5.2, w: 1.0, h: 1.7, arch: 0.5, thickness: 0.4, shutters: false });
  box(ew, 'ArrowInset', 0.2, 0.85, 0.1, 0.3, 2.8, 0.18, mats.soot);
  box(ew, 'ArrowInset', 0.2, 0.85, 0.1, 2.6, 2.0, 0.18, mats.soot);
  box(ew, 'ArrowInset', 0.2, 0.85, 0.1, -2.1, 2.0, 0.18, mats.soot);

  // north and south walls
  const nw = addWall(g, 'WingWallNorth', {
    width: 3.4,
    height: K.eaves,
    thickness: 0.4,
    x: 8.5,
    z: K.wingCZ0,
    rotY: Math.PI,
    holes: [{ x: 0, y: 5.2, w: 0.9, h: 1.5, arch: 0.4 }],
  });
  addWindow(nw, 'WingWinN', { x: 0, y: 5.2, w: 0.9, h: 1.5, arch: 0.4, thickness: 0.4, shutters: false });
  const sw = addWall(g, 'WingWallSouth', {
    width: 3.4,
    height: K.eaves,
    thickness: 0.4,
    x: 8.5,
    z: K.wingCZ1,
    holes: [{ x: 0, y: 5.2, w: 0.9, h: 1.5, arch: 0.4 }],
  });
  addWindow(sw, 'WingWinS', { x: 0, y: 5.2, w: 0.9, h: 1.5, arch: 0.4, thickness: 0.4, shutters: false });

  // wing floor and walls pockets
  addFlagstones(g, 'WingFloor', K.wingInX0 + 0.02, K.wingInX1 - 0.02, K.wingInZ0 + 0.02, K.wingInZ1 - 0.02, 0.03, 0.8);

  // gable walls
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.7, K.eaves);
  gableShape.lineTo(1.7, K.eaves);
  gableShape.lineTo(0, K.wingRidge);
  gableShape.closePath();
  for (const [zz, ry] of [[K.wingCZ1, 0], [K.wingCZ0, 0]]) {
    const gg = group(g, 'WingGable', 8.5, 0, zz, ry);
    const geo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.4, bevelEnabled: false });
    geo.translate(0, 0, -0.2);
    const m = new THREE.Mesh(geo, mats.stoneLight);
    m.name = nm('WingGablePanel');
    m.castShadow = true;
    m.receiveShadow = true;
    gg.add(m);
  }
  // round window in south gable
  torus(g, 'WingGableRing', 0.36, 0.07, 8.5, 8.35, K.wingCZ1 + 0.21, mats.stoneMid, 0, 0, 0, 6, 18);
  cyl(g, 'WingGableGlass', 0.3, 0.3, 0.06, 8.5, 8.35, K.wingCZ1 + 0.21, mats.glass, 14, Math.PI / 2, 0, 0);

  // round stair window on the east face of the wing
  torus(g, 'WingRoundRing', 0.44, 0.08, K.wingCX + 0.23, 3.45, 0.9, mats.stoneLight2, 0, Math.PI / 2, 0, 8, 22);
  cyl(g, 'WingRoundGlass', 0.36, 0.36, 0.05, K.wingCX + 0.21, 3.45, 0.9, mats.glass, 18, 0, 0, Math.PI / 2);
  for (const gy of [-0.18, 0, 0.18]) {
    box(g, 'WingRoundBar', 0.04, 0.03, 0.5, K.wingCX + 0.245, 3.45 + gy, 0.9, mats.silver);
  }
  addBanner(g, 'WingBanner', K.wingCX + 0.23, 4.6, 0.9, 1.0, 2.0, Math.PI / 2, mats.fabricBlue);

  // wing roof
  const wingSlope = Math.atan2(1.8, 2.1);
  const wingSlopeLen = 2.77;
  for (const s of [1, -1]) {
    const outer = group(g, 'WingRoofSlope', 8.5, K.wingRidge, 0.6, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    const inner = group(outer, 'WingRoofPitch', 0, 0, 0, 0);
    inner.rotation.x = wingSlope;
    box(inner, 'WingRoofSlab', 7.4, 0.18, wingSlopeLen, 0, -0.1, wingSlopeLen / 2, mats.slate[0]);
    const rows = 5;
    const rowH = wingSlopeLen / rows;
    for (let r = 0; r < rows; r += 1) {
      for (let i = 0; i < 16; i += 1) {
        box(inner, 'WingSlate', 0.44, 0.04, rowH * 1.14, -3.52 + 0.46 * (i + 0.5) + (r % 2 ? 0.23 : 0), 0.02, rowH * (r + 0.5), mats.slate[(r + i) % 3]);
      }
    }
    box(inner, 'WingFascia', 7.4, 0.2, 0.08, 0, -0.2, wingSlopeLen - 0.05, mats.timberDark);
  }
  box(g, 'WingRidgeCap', 0.5, 0.2, 7.2, 8.5, K.wingRidge + 0.06, 0.6, mats.roofRidge);
}

function buildRoof(exterior) {
  const g = group(exterior, 'Roof');
  const angle = Math.atan2(2.8, 5.2);
  const slopeLen = Math.sqrt(5.6 * 5.6 + 3.02 * 3.02);
  for (const dir of [1, -1]) {
    const outer = group(g, 'RoofSlope', 0, K.ridge, 0, dir > 0 ? 0 : Math.PI);
    const inner = group(outer, 'RoofPitch', 0, 0, 0, 0);
    inner.rotation.x = angle;
    box(inner, 'RoofSlab', 14.4, 0.2, slopeLen, 0, -0.1, slopeLen / 2, mats.slate[0]);
    addSlopeTiles(inner, 14.4, slopeLen, 10, 32);
    box(inner, 'Fascia', 14.4, 0.22, 0.08, 0, -0.2, slopeLen - 0.06, mats.timberDark);
    for (let i = 0; i < 21; i += 1) {
      box(inner, 'RafterTail', 0.1, 0.16, 0.5, -7.2 + i * 0.72, -0.25, slopeLen - 0.35, mats.timberDark);
    }
  }
  // ridge
  box(g, 'RidgeCap', 14.4, 0.18, 0.55, 0, K.ridge + 0.09, 0, mats.roofRidge);
  box(g, 'RidgeTop', 14.4, 0.12, 0.32, 0, K.ridge + 0.2, 0, mats.slate[2]);

  // gable walls
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(-K.halfD, K.eaves);
    shape.lineTo(K.halfD, K.eaves);
    shape.lineTo(0, K.ridge);
    shape.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 9.0, 0.44, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const gg = group(g, 'Gable', s * (K.halfW - 0.6), 0, 0, s * Math.PI / 2);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false, curveSegments: 16 });
    const m = new THREE.Mesh(geo, mats.stoneLight);
    m.name = nm('GablePanel');
    m.castShadow = true;
    m.receiveShadow = true;
    gg.add(m);
    torus(g, 'GableRing', 0.5, 0.08, s * (K.halfW - 0.01), 9.0, 0, mats.stoneMid, 0, Math.PI / 2, 0, 6, 20);
    cyl(g, 'GableGlass', 0.4, 0.4, 0.06, s * (K.halfW - 0.01), 9.0, 0, mats.glass, 16, 0, 0, Math.PI / 2);
    // bargeboards along the gable edges
    for (const d of [-1, 1]) {
      const len = Math.sqrt(5.6 * 5.6 + 3.015 * 3.015);
      box(g, 'Bargeboard', 0.12, 0.26, len, s * K.halfW, 8.9, d * 2.8, mats.timberDark, d * angle, 0, 0);
    }
    // silver pinnacle on the gable apex
    sphere(g, 'GablePinnacleBall', 0.12, s * (K.halfW - 0.6), K.ridge + 0.14, 0, mats.silver, 8, 6);
    cone(g, 'GablePinnacleSpike', 0.075, 0.72, s * (K.halfW - 0.6), K.ridge + 0.55, 0, mats.silver, 8);
  }

  // dormers on the south slope
  for (const sx of [-3.5, 3.5]) {
    const d = group(g, 'Dormer', sx, 0, 4.05);
    box(d, 'Body', 1.5, 1.5, 1.5, 0, 8.55, 0, mats.stoneLight);
    box(d, 'Sill', 1.7, 0.14, 1.7, 0, 7.88, 0.1, mats.stoneMid);
    box(d, 'WindowGlass', 0.72, 0.92, 0.06, 0, 8.62, 0.77, mats.glass);
    box(d, 'WindowFrameTop', 0.9, 0.1, 0.1, 0, 9.13, 0.79, mats.stoneMid);
    box(d, 'WindowFrameL', 0.1, 1.0, 0.1, -0.41, 8.6, 0.79, mats.stoneMid);
    box(d, 'WindowFrameR', 0.1, 1.0, 0.1, 0.41, 8.6, 0.79, mats.stoneMid);
    addMesh(d, 'DormerRoof', new THREE.ConeGeometry(1.25, 0.85, 4), mats.slate[1], 0, 9.65, 0, 0, Math.PI / 4, 0);
    sphere(d, 'DormerFinial', 0.07, 0, 10.1, 0, mats.silver, 6, 4);
  }

  // chimney stack follows the new fireplace position
  const chimneys = [
    { x: -6.75, z: 1.7, w: 0.62, d: 1.3, y0: 0, y1: 11.7 },
    { x: -6.75, z: -2.0, w: 0.62, d: 1.3, y0: 4.0, y1: 11.2 },
  ];
  for (const c of chimneys) {
    box(g, 'ChimneyShaft', c.w, c.y1 - c.y0, c.d, c.x, (c.y0 + c.y1) / 2, c.z, mats.stoneMid);
    box(g, 'ChimneyCap', c.w + 0.22, 0.18, c.d + 0.22, c.x, c.y1, c.z, mats.stoneDark);
    box(g, 'ChimneyPot', c.w * 0.7, 0.4, c.d * 0.5, c.x, c.y1 + 0.3, c.z, mats.stoneDark);
  }
}

function buildExteriorDetails(exterior) {
  const g = group(exterior, 'ExteriorDetails');
  // plinth — split around the south gate and the east stair doorway so both routes stay clear
  const plinthSegments = [
    { w: 5.45, d: 0.14, x: -4.275, z: K.halfD + 0.02, ry: 0 },
    { w: 5.45, d: 0.14, x: 4.275, z: K.halfD + 0.02, ry: 0 },
    { w: 14.0, d: 0.14, x: 0, z: -K.halfD - 0.02, ry: 0 },
    { w: 7.5, d: 0.14, x: K.halfW + 0.02, z: -1.65, ry: Math.PI / 2 },
    { w: 1.5, d: 0.14, x: K.halfW + 0.02, z: 4.65, ry: Math.PI / 2 },
    { w: 10.8, d: 0.14, x: -K.halfW - 0.02, z: 0, ry: Math.PI / 2 },
  ];
  for (const p of plinthSegments) {
    box(g, 'Plinth', p.w, 0.42, p.d + 0.1, p.x, 0.16, p.z, mats.stoneMid, 0, p.ry, 0);
  }
  // string courses and cornice on the keep
  for (const side of [1, -1]) {
    box(g, 'StringCourse', 14.1, 0.18, 0.14, 0, 4.42, side * (K.halfD + 0.04), mats.stoneMid);
    box(g, 'Cornice', 14.2, 0.22, 0.24, 0, 7.42, side * (K.halfD + 0.06), mats.stoneLight2);
    box(g, 'CorniceShadow', 14.1, 0.12, 0.18, 0, 7.28, side * (K.halfD + 0.04), mats.stoneDark);
  }
  box(g, 'StringCourse', 0.14, 0.18, 10.9, -K.halfW - 0.04, 4.42, 0, mats.stoneMid);
  box(g, 'Cornice', 0.24, 0.22, 11.0, -K.halfW - 0.06, 7.42, 0, mats.stoneLight2);
  box(g, 'CorniceShadow', 0.18, 0.12, 10.9, -K.halfW - 0.04, 7.28, 0, mats.stoneDark);
  // east side is enclosed by the stair wing; its dressings belong to the wing

  // low ashlar bands on the plain north, south and west faces; the south band is split at the gate opening
  for (const y of [0.92, 1.32]) {
    box(g, 'AshlarBand', 5.4, 0.12, 0.1, -4.3, y, K.halfD + 0.035, mats.stoneMid);
    box(g, 'AshlarBand', 5.4, 0.12, 0.1, 4.3, y, K.halfD + 0.035, mats.stoneMid);
    box(g, 'AshlarBand', 13.4, 0.12, 0.1, 0, y, -(K.halfD + 0.035), mats.stoneMid);
  }
  box(g, 'AshlarBand', 0.1, 0.12, 9.9, -K.halfW - 0.035, 0.92, 0, mats.stoneMid);
  box(g, 'AshlarBand', 0.1, 0.12, 9.9, -K.halfW - 0.035, 1.32, 0, mats.stoneMid);

  // wing plinth, courses and cornice
  const wingMidX = 8.5;
  box(g, 'WingPlinth', 0.14, 0.42, 7.0, K.wingCX + 0.06, 0.16, 0.6, mats.stoneMid, 0, 0, 0);
  box(g, 'WingPlinth', 3.5, 0.42, 0.14, wingMidX, 0.16, K.wingCZ0 - 0.06, mats.stoneMid);
  box(g, 'WingPlinth', 3.5, 0.42, 0.14, wingMidX, 0.16, K.wingCZ1 + 0.06, mats.stoneMid);
  for (const y of [1.0, 2.0, 4.42]) {
    box(g, 'WingBand', 0.1, 0.12, 7.0, K.wingCX + 0.04, y, 0.6, mats.stoneMid);
    box(g, 'WingBand', 3.5, 0.12, 0.1, wingMidX, y, K.wingCZ0 - 0.04, mats.stoneMid);
    box(g, 'WingBand', 3.5, 0.12, 0.1, wingMidX, y, K.wingCZ1 + 0.04, mats.stoneMid);
  }
  box(g, 'WingCornice', 0.2, 0.2, 7.1, K.wingCX + 0.06, 7.42, 0.6, mats.stoneLight2);
  box(g, 'WingCornice', 3.6, 0.2, 0.2, wingMidX, 7.42, K.wingCZ0 - 0.06, mats.stoneLight2);
  box(g, 'WingCornice', 3.6, 0.2, 0.2, wingMidX, 7.42, K.wingCZ1 + 0.06, mats.stoneLight2);

  // gatehouse bands and plinth
  for (const y of [4.3, 7.0]) {
    box(g, 'GateBand', 4.9, 0.16, 0.12, 0, y, K.gateZ1 + 0.26, mats.stoneMid);
    box(g, 'GateBand', 0.12, 0.16, 1.7, K.gateHW + 0.26, y, 6.05, mats.stoneMid);
    box(g, 'GateBand', 0.12, 0.16, 1.7, -K.gateHW - 0.26, y, 6.05, mats.stoneMid);
  }
  box(g, 'GatePlinth', 0.12, 0.42, 1.7, K.gateHW + 0.26, 0.16, 6.05, mats.stoneMid);
  box(g, 'GatePlinth', 0.12, 0.42, 1.7, -K.gateHW - 0.26, 0.16, 6.05, mats.stoneMid);

  // corner quoin stacks on the wing and gatehouse
  const quoins = (x, z, yFrom, yTo, faceX, faceZ) => {
    let i = 0;
    for (let y = yFrom; y < yTo; y += 0.62) {
      const long = i % 2 === 0;
      const sx = long ? 0.68 : 0.38;
      const sz = long ? 0.38 : 0.68;
      box(g, 'Quoin', sx, 0.28, sz, x + faceX * 0.05, y, z + faceZ * 0.05, mats.stoneLight2);
      i += 1;
    }
  };
  quoins(K.wingCX - 0.02, K.wingCZ1 - 0.02, 0.4, 7.4, 1, 1);
  quoins(K.wingCX - 0.02, K.wingCZ0 + 0.02, 0.4, 7.4, 1, -1);
  quoins(K.gateHW, K.gateZ1, 0.5, 7.9, 1, 1);
  quoins(-K.gateHW, K.gateZ1, 0.5, 7.9, -1, 1);

  // buttresses
  const addButtress = (x, z, ry, h) => {
    const b = group(g, 'Buttress', x, 0, z, ry);
    box(b, 'Body', 0.55, h, 0.72, 0, h / 2, 0.36, mats.stoneMid);
    box(b, 'Cap', 0.66, 0.2, 0.86, 0, h - 0.1, 0.4, mats.stoneLight2);
    box(b, 'Cap2', 0.5, 0.32, 0.66, 0, h + 0.12, 0.34, mats.stoneMid);
    box(b, 'Foot', 0.72, 0.35, 0.9, 0, 0.17, 0.45, mats.stoneDark);
  };
  addButtress(-3.6, -K.halfD - 0.02, Math.PI, 6.9);
  addButtress(3.6, -K.halfD - 0.02, Math.PI, 6.9);
  addButtress(-K.halfW - 0.02, -2.5, -Math.PI / 2, 6.9);
  addButtress(-K.halfW - 0.02, -0.7, -Math.PI / 2, 6.9);
  addButtress(K.wingCX, -0.4, Math.PI / 2, 6.9);

  // approach lantern posts beside the gate
  for (const s of [-1, 1]) {
    cyl(g, 'LanternPost', 0.07, 0.09, 2.1, s * 2.15, 1.05, 7.5, mats.iron, 8);
    box(g, 'LanternArm', 0.08, 0.08, 0.4, s * 2.15, 2.1, 7.3, mats.iron);
    box(g, 'LanternCage', 0.26, 0.34, 0.26, s * 2.15, 1.98, 7.12, mats.ironSoft);
    addCandle(g, 'LanternCandle', s * 2.15, 1.84, 7.12, 1.0);
  }
}

function buildHall(interior) {
  const g = group(interior, 'GreatHall');
  addFlagstones(g, 'HallFloor', -6.18, 6.18, -4.58, 4.58, 0.03, 0.86);

  // wall bases / stone wainscot
  const skirt = (w, x, z, ry) => {
    box(g, 'Wainscot', w, 1.15, 0.08, x, 0.575, z, mats.stoneLight2, 0, ry, 0);
    box(g, 'WainscotCap', w, 0.1, 0.14, x, 1.18, z, mats.stoneMid, 0, ry, 0);
  };
  // south wall segments beside the gate arch
  skirt(4.9, -3.75, 4.55, 0);
  skirt(4.9, 3.75, 4.55, 0);
  // north wall full
  skirt(12.3, 0, -4.55, 0);
  // west wall, skip fireplace zone and the corner towers
  skirt(1.4, -6.19, -1.9, Math.PI / 2);
  skirt(1.5, -6.19, -0.1, Math.PI / 2);
  // east wall, skip stair door and corner towers
  skirt(2.5, 6.19, 0.85, Math.PI / 2);
  skirt(2.0, 6.19, -1.4, Math.PI / 2);

  // ceiling (the upper floor slab is the structural ceiling)
  for (let i = 0; i < 12; i += 1) {
    box(g, 'CeilingPlank', 12.3, 0.1, 0.74, 0, 4.14, -4.05 + i * 0.74, mats.timberLight);
  }
  for (const z of [-3.1, 0, 3.1]) {
    box(g, 'MainBeam', 12.4, 0.3, 0.32, 0, 3.92, z, mats.timberDark);
  }
  for (let i = 0; i < 9; i += 1) {
    box(g, 'Joist', 0.2, 0.22, 9.2, -5.6 + i * 1.4, 3.99, 0, mats.timber);
  }
  for (const z of [-3.1, 0, 3.1]) {
    for (const x of [-6.05, 6.05]) {
      box(g, 'Corbel', 0.34, 0.32, 0.42, x, 3.7, z, mats.stoneMid);
    }
  }

  // columns
  for (const x of [-3.9, 3.9]) {
    for (const z of [-2.6, 0, 2.6]) {
      const c = group(g, 'Column', x, 0, z);
      box(c, 'Base', 0.62, 0.22, 0.62, 0, 0.11, 0, mats.stoneMid);
      box(c, 'Base2', 0.52, 0.14, 0.52, 0, 0.28, 0, mats.stoneLight2);
      cyl(c, 'Shaft', 0.23, 0.26, 3.05, 0, 1.85, 0, mats.stoneLight, 18);
      for (let i = 0; i < 3; i += 1) {
        cyl(c, 'NeckRing', 0.29, 0.29, 0.07, 0, 3.3 + i * 0.08, 0, mats.stoneMid, 18);
      }
      box(c, 'Capital', 0.56, 0.24, 0.56, 0, 3.52, 0, mats.stoneLight2);
      box(c, 'Abacus', 0.68, 0.14, 0.68, 0, 3.7, 0, mats.stoneMid);
      // timber braces
      for (const s of [-1, 1]) {
        box(c, 'BraceX', 0.14, 0.14, 0.95, s * 0.36, 3.8, 0, mats.timberDark, 0, 0, s * 0.5);
        box(c, 'BraceZ', 0.95, 0.14, 0.14, 0, 3.8, s * 0.36, mats.timberDark, s * 0.5, 0, 0);
      }
      addTorch(c, 'ColumnTorch', 0, 2.55, 0.38, 0);
    }
  }

  // fireplace (west wall, z=1.7)
  const fp = group(g, 'Fireplace', -6.18, 0, 1.7);
  box(fp, 'BackPanel', 0.2, 2.2, 2.8, -0.12, 1.1, 0, mats.soot);
  for (const s of [-1, 1]) {
    box(fp, 'Pier', 0.55, 2.35, 0.5, -0.02, 1.17, s * 1.2, mats.stoneMid);
  }
  box(fp, 'BreastUpper', 0.55, 2.0, 2.9, -0.02, 3.2, 0, mats.stoneLight2);
  box(fp, 'Lintel', 0.5, 0.36, 2.8, 0.0, 2.25, 0, mats.stoneLight2);
  box(fp, 'Mantel', 0.62, 0.2, 3.1, 0.08, 2.55, 0, mats.stoneMid);
  box(fp, 'Hearth', 1.0, 0.18, 3.0, 0.36, 0.09, 0, mats.stoneDark);
  addFire(fp, 'HearthFire', 0.1, 0.18, 0, 1.5, 0.7);
  box(fp, 'Fender', 0.1, 0.3, 2.6, 0.82, 0.15, 0, mats.iron);

  // dais
  box(g, 'DaisBase', 8.4, 0.2, 1.3, 0, 0.1, -3.95, mats.stoneMid);
  box(g, 'DaisTop', 8.0, 0.18, 1.05, 0, 0.28, -4.0, mats.stoneLight2);
  box(g, 'DaisStep', 6.6, 0.16, 0.38, 0, 0.08, -3.28, mats.stoneMid);
  addRug(g, 'DaisRug', 0, -3.95, 4.4, 0.9, 0.4, mats.fabricSky);
  addRug(g, 'HallRunner', 0, 1.1, 1.5, 5.6, 0.055, mats.fabricBlue);

  // throne
  const th = group(g, 'Throne', 0, 0.37, -4.15);
  box(th, 'Base', 1.0, 0.5, 0.9, 0, 0.25, 0, mats.stoneDark);
  box(th, 'Seat', 0.92, 0.16, 0.8, 0, 0.58, 0, mats.timberDark);
  box(th, 'Cushion', 0.8, 0.1, 0.68, 0, 0.68, 0.02, mats.fabricSky);
  box(th, 'Back', 1.0, 1.5, 0.16, 0, 1.35, -0.36, mats.timberDark);
  box(th, 'BackPanel', 0.78, 1.2, 0.07, 0, 1.34, -0.27, mats.fabricSky);
  for (const s of [-1, 1]) {
    box(th, 'Arm', 0.14, 0.3, 0.8, s * 0.46, 0.85, 0, mats.timberDark);
    sphere(th, 'Finial', 0.11, s * 0.46, 1.86, -0.36, mats.timberDark, 8, 6);
  }
  torus(th, 'Crest', 0.13, 0.032, 0, 2.02, -0.36, mats.fabricSilver, 0, 0, 0, 5, 16);
  addBanner(g, 'ThroneBanner', 0, 2.0, -4.55, 2.2, 1.8, 0, mats.fabricSky);

  // long table and benches
  addTable(g, 'FeastTable', 0, 0, 1.9, 4.4, 1.1, 0.78);
  addBench(g, 'BenchFront', 0, 0, 2.62, 4.5, 0);
  addBench(g, 'BenchBack', 0, 0, 1.18, 4.5, 0);
  for (let i = 0; i < 5; i += 1) {
    cyl(g, 'Plate', 0.14, 0.15, 0.03, -1.7 + i * 0.85, 0.83, 1.9, mats.stoneLight2, 12);
    cyl(g, 'Tankard', 0.06, 0.07, 0.15, -1.7 + i * 0.85 + 0.3, 0.86, 2.1, mats.ironSoft, 8);
  }
  for (const x of [-1.5, 0, 1.5]) addCandle(g, 'TableCandle', x, 0.82, 1.9, 1.2);

  // side chest and stool
  addChest(g, 'HallChest', 5.55, 0, 0.1, 1.2, 0.65, 0.62, Math.PI / 2);
  for (const z of [-3.0, -1.6]) {
    box(g, 'StoolSeat', 0.4, 0.08, 0.4, 4.9, 0.45, z, mats.timber);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 'StoolLeg', 0.06, 0.45, 0.06, 4.9 + sx * 0.15, 0.22, z + sz * 0.15, mats.timberDark);
  }

  // wall banners and tapestries
  addTapestry(g, 'NorthTapestry', -4.5, 1.3, -4.54, 2.6, 2.3, 0, mats.fabricBlue);
  addTapestry(g, 'NorthTapestry2', 4.5, 1.3, -4.54, 2.6, 2.3, 0, mats.fabricSky);
  for (const x of [-2.2, 2.2]) {
    addBanner(g, 'HallBanner', x, 2.1, 4.52, 0.95, 1.9, Math.PI, mats.fabricSky);
  }
  for (const z of [-2.4, 1.2]) {
    addTorch(g, 'HallTorchEast', 6.18, 2.6, z, -Math.PI / 2);
  }
  for (const z of [-2.6, -0.5]) {
    addTorch(g, 'HallTorchWest', -6.18, 2.6, z, Math.PI / 2);
  }

  addChandelier(g, 'HallChandelier1', 0, 3.35, -1.4);
  addChandelier(g, 'HallChandelier2', 0, 3.35, 2.0);
}

function buildStairs(interior) {
  const g = group(interior, 'StairWing');
  const riseTotal = K.floor1 - 0.03;
  const riser = riseTotal / 24;
  const tread = 0.3;
  const laneE0 = 8.5;
  const laneE1 = 9.95;
  const laneW0 = 6.85;
  const laneW1 = 8.3;

  // ground entry landing
  box(g, 'EntryLanding', 3.15, 0.12, 1.6, 8.4, 0.06, 3.1, mats.stoneLight2);
  box(g, 'EntryLandingBase', 3.15, 0.1, 1.6, 8.4, 0.0, 3.1, mats.stoneMid);

  // flight A: south -> north on east lane
  for (let i = 1; i <= 12; i += 1) {
    const top = 0.03 + i * riser;
    const zc = 2.3 - (i - 0.5) * tread;
    box(g, 'StepA', laneE1 - laneE0, top, tread, (laneE0 + laneE1) / 2, top / 2, zc, i % 2 ? mats.stoneLight2 : mats.stoneLight);
  }
  // north landing at 2.2
  const northTop = 0.03 + 12 * riser;
  box(g, 'NorthLanding', 3.15, northTop, 1.4, 8.4, northTop / 2, -2.0, mats.stoneLight2);
  box(g, 'NorthLandingEdge', 3.15, 0.12, 0.14, 8.4, northTop + 0.06, -1.32, mats.stoneMid);

  // flight B: north -> south on west lane
  for (let i = 1; i <= 12; i += 1) {
    const top = northTop + i * riser;
    const zc = -1.3 + (i - 0.5) * tread;
    box(g, 'StepB', laneW1 - laneW0, top, tread, (laneW0 + laneW1) / 2, top / 2, zc, i % 2 ? mats.stoneLight : mats.stoneLight2);
  }
  // top landing
  box(g, 'TopLanding', 3.15, 0.2, 1.7, 8.4, K.floor1 - 0.1, 3.15, mats.stoneLight2);

  // central spine wall between flights
  box(g, 'SpineWall', 0.16, K.floor1, 3.6, 8.4, K.floor1 / 2, 0.5, mats.stoneMid);
  box(g, 'SpineCap', 0.24, 0.12, 3.7, 8.4, K.floor1 + 0.02, 0.5, mats.stoneLight2);

  // stone balustrade along the top landing edge over the east stairwell
  for (let i = 0; i < 5; i += 1) {
    const x = 8.62 + i * 0.31;
    box(g, 'Baluster', 0.12, 0.85, 0.12, x, K.floor1 + 0.42, 2.32, mats.stoneLight);
    sphere(g, 'BalusterKnob', 0.08, x, K.floor1 + 0.9, 2.32, mats.stoneLight2, 8, 5);
  }
  box(g, 'Handrail', 1.55, 0.12, 0.2, 9.25, K.floor1 + 0.92, 2.32, mats.stoneLight2);
  box(g, 'Newel', 0.26, 1.15, 0.26, 8.5, K.floor1 + 0.55, 2.32, mats.stoneLight2);
  sphere(g, 'NewelFinial', 0.13, 8.5, K.floor1 + 1.18, 2.32, mats.stoneMid, 8, 6);

  // small understair store
  box(g, 'StoreWall', 1.3, 1.2, 0.16, 9.3, 0.6, -2.65, mats.stoneLight2);
  box(g, 'StoreDoor', 1.0, 1.1, 0.08, 9.3, 0.58, -2.55, mats.timberDark);

  // torches and banners inside stair wing
  addTorch(g, 'StairTorch', 9.98, 2.6, 0.2, -Math.PI / 2);
  addTorch(g, 'StairTorch2', 9.98, 4.8, 2.8, -Math.PI / 2);
  addBanner(g, 'StairBanner', 9.96, 3.4, -1.6, 0.8, 1.6, -Math.PI / 2, mats.fabricBlue);
}

function buildUpperFloor(interior) {
  const g = group(interior, 'UpperFloor');
  // slab
  box(g, 'FloorSlab', 12.6, 0.2, 9.4, 0, K.floor1 - 0.1, 0, mats.stoneDark);
  addFlagstones(g, 'CorridorFloor', 4.45, 6.17, -4.57, 4.57, K.floor1 + 0.01, 0.78);
  addFlagstones(g, 'LordsFloor', -6.17, 4.38, -4.57, -1.24, K.floor1 + 0.01, 0.8);
  addFlagstones(g, 'SolarFloor', 0.4, 4.38, -1.24, 4.57, K.floor1 + 0.01, 0.8);
  addFlagstones(g, 'LibraryFloor', -6.17, 0.1, -1.24, 4.57, K.floor1 + 0.01, 0.8);

  // wall lining / ceiling
  for (let i = 0; i < 11; i += 1) {
    box(g, 'UpperCeilingPlank', 12.3, 0.09, 0.78, 0, 7.36, -4.0 + i * 0.8, mats.timberLight);
  }
  for (let i = 0; i < 8; i += 1) {
    box(g, 'UpperJoist', 12.3, 0.16, 0.16, 0, 7.25, -4.1 + i * 1.15, mats.timberDark);
  }

  // partitions
  const corridorWest = addWall(g, 'CorridorWestWall', {
    width: 9.2,
    height: 3.0,
    thickness: 0.3,
    x: 4.4,
    y: K.floor1,
    z: 0,
    rotY: Math.PI / 2,
    material: mats.plaster,
    holes: [
      { x: 2.8, y: 0, w: 1.1, h: 2.2, arch: 0.4 },
      { x: -1.4, y: 0, w: 1.1, h: 2.2, arch: 0.4 },
    ],
  });
  addDoorway(corridorWest, 'LordsDoor', { x: 2.8, y: 0, w: 1.1, h: 2.2, arch: 0.4, side: 1, thickness: 0.3, double: false, openAngle: 1.75 });
  addDoorway(corridorWest, 'SolarDoor', { x: -1.4, y: 0, w: 1.1, h: 2.2, arch: 0.4, side: 1, thickness: 0.3, double: false, openAngle: 1.75 });

  addWall(g, 'BedroomWall', {
    width: 10.6,
    height: 3.0,
    thickness: 0.3,
    x: -0.9,
    y: K.floor1,
    z: -1.2,
    rotY: 0,
    material: mats.plaster,
  });

  const solarWall = addWall(g, 'SolarLibraryWall', {
    width: 5.8,
    height: 3.0,
    thickness: 0.3,
    x: 0.25,
    y: K.floor1,
    z: 1.7,
    rotY: Math.PI / 2,
    material: mats.plaster,
    holes: [{ x: -0.9, y: 0, w: 1.0, h: 2.2, arch: 0.35 }],
  });
  addDoorway(solarWall, 'LibraryDoor', { x: -0.9, y: 0, w: 1.0, h: 2.2, arch: 0.35, side: 1, thickness: 0.3, double: false, openAngle: 1.75 });

  // timber trim on partitions
  for (const z of [-1.2]) {
    box(g, 'TrimRail', 10.5, 0.08, 0.06, -0.9, K.floor1 + 1.0, z + 0.18, mats.timber);
  }
  box(g, 'TrimRail', 0.06, 0.08, 5.7, 4.58, K.floor1 + 1.0, 1.7, mats.timber);

  // corridor furnishings
  addRug(g, 'CorridorRug', 5.3, 0.0, 1.2, 5.0, K.floor1 + 0.03, mats.fabricSky);
  addBench(g, 'CorridorBench', 6.0, K.floor1, -0.4, 1.1, Math.PI / 2);
  addArmorStand(g, 'ArmorStand', 5.85, K.floor1, 2.0);
  addTorch(g, 'CorridorTorch1', 4.62, K.floor1 + 2.3, -2.3, Math.PI / 2);
  addTorch(g, 'CorridorTorch2', 4.62, K.floor1 + 2.3, 0.4, Math.PI / 2);
  addTorch(g, 'CorridorTorch3', 4.62, K.floor1 + 2.3, 2.7, Math.PI / 2);
  addTapestry(g, 'CorridorTapestry', 4.62, K.floor1 + 1.0, 2.8, 1.5, 1.7, Math.PI / 2, mats.fabricBlue);

  // lord's chamber
  const lc = group(g, 'LordsChamber');
  addBed(lc, 'CanopyBed', -2.0, K.floor1, -3.5, 0);
  addRug(lc, 'LordsRug', 0.4, -2.9, 4.2, 2.3, K.floor1 + 0.035, mats.fabricSky);
  addTable(lc, 'LordsTable', 2.1, K.floor1, -2.3, 1.4, 0.8, 0.76);
  addChair(lc, 'LordsChair1', 1.5, K.floor1, -1.6, Math.PI);
  addChair(lc, 'LordsChair2', 2.7, K.floor1, -1.6, Math.PI);
  addChest(lc, 'LordsChest', 3.6, K.floor1, -4.1, 1.0, 0.6, 0.55, Math.PI);
  addBanner(lc, 'LordsBanner', 1.7, K.floor1 + 0.5, -4.53, 1.5, 2.2, 0, mats.fabricBlue);
  addTapestry(lc, 'LordsTapestry', 3.3, K.floor1 + 0.9, -1.36, 2.2, 1.8, Math.PI, mats.fabricSky);
  // upper fireplace on west wall
  const ufp = group(lc, 'LordsFireplace', -6.18, K.floor1, -2.0);
  box(ufp, 'Back', 0.2, 1.9, 1.4, -0.12, 0.95, 0, mats.soot);
  for (const s of [-1, 1]) {
    box(ufp, 'Pier', 0.5, 1.6, 0.3, -0.02, 0.8, s * 0.6, mats.stoneMid);
  }
  box(ufp, 'Lintel', 0.48, 0.32, 1.5, 0, 1.76, 0, mats.stoneLight2);
  box(ufp, 'Mantel', 0.58, 0.18, 1.7, 0.06, 1.98, 0, mats.stoneMid);
  box(ufp, 'BreastUpper', 0.48, 0.96, 1.5, -0.02, 2.48, 0, mats.stoneLight2);
  box(ufp, 'Hearth', 0.72, 0.14, 1.7, 0.28, 0.07, 0, mats.stoneDark);
  addFire(ufp, 'LordsFire', 0.12, 0.14, 0, 0.9, 0.45);
  addCandle(lc, 'LordsCandle', 1.4, K.floor1 + 0.76, -2.3, 1.3);

  // solar
  const so = group(g, 'Solar');
  addRug(so, 'SolarRug', 2.2, 1.9, 3.0, 2.4, K.floor1 + 0.035, mats.fabricBlue);
  addTable(so, 'SolarTable', 2.3, K.floor1, 1.9, 1.8, 0.95, 0.76);
  addChair(so, 'SolarChair1', 2.3, K.floor1, 1.2, Math.PI);
  addChair(so, 'SolarChair2', 2.3, K.floor1, 2.6, 0);
  addChair(so, 'SolarChair3', 1.2, K.floor1, 1.9, -Math.PI / 2);
  addChest(so, 'SolarSideboard', 1.2, K.floor1, 3.2, 1.5, 0.75, 0.5, 0);
  for (let i = 0; i < 3; i += 1) {
    cyl(so, 'Jug', 0.07, 0.08, 0.2, 0.85 + i * 0.3, K.floor1 + 0.86, 3.2, mats.ironSoft, 8);
  }
  addTapestry(so, 'SolarTapestry', 4.24, K.floor1 + 0.9, 3.0, 1.9, 1.8, -Math.PI / 2, mats.fabricSky);
  addCandle(so, 'SolarCandle', 2.3, K.floor1 + 0.76, 1.9, 1.4);
  // window seat
  box(so, 'WindowSeat', 1.4, 0.42, 0.55, 1.4, K.floor1 + 0.21, 4.28, mats.timberDark);
  box(so, 'WindowSeatCushion', 1.3, 0.1, 0.45, 1.4, K.floor1 + 0.47, 4.28, mats.fabricBlue);
  addTapestry(so, 'SolarTapestry2', 2.4, K.floor1 + 1.0, -1.04, 2.0, 1.6, 0, mats.fabricSilver);

  // library
  const li = group(g, 'Library');
  addBookshelf(li, 'ShelfWest', -4.9, K.floor1, 2.5, 2.2, 2.5, 0);
  addBookshelf(li, 'ShelfNorth', -2.9, K.floor1, -0.9, 2.4, 2.4, 0);
  addBookshelf(li, 'ShelfSouth', -2.0, K.floor1, 4.15, 2.4, 2.4, Math.PI);
  addTable(li, 'ReadingTable', -2.6, K.floor1, 2.2, 1.5, 0.9, 0.76, 0);
  addChair(li, 'ReadingChair1', -2.6, K.floor1, 1.5, Math.PI);
  addChair(li, 'ReadingChair2', -2.6, K.floor1, 2.9, 0);
  // open book on the table
  box(li, 'OpenBookL', 0.26, 0.04, 0.34, -2.75, K.floor1 + 0.79, 2.2, mats.parchment, 0, 0.12, 0);
  box(li, 'OpenBookR', 0.26, 0.04, 0.34, -2.48, K.floor1 + 0.79, 2.2, mats.parchment, 0, -0.12, 0);
  addRug(li, 'LibraryRug', -2.6, 2.2, 3.2, 2.2, K.floor1 + 0.035, mats.fabricSky);
  addCandle(li, 'ReadingCandle', -2.2, K.floor1 + 0.76, 2.2, 1.2);
  // ladder leaning on the west shelf
  const lad = group(li, 'Ladder', -4.9, K.floor1, 2.05, 0);
  lad.rotation.x = 0.14;
  box(lad, 'RailL', 0.07, 2.6, 0.07, -0.28, 1.3, 0, mats.timber);
  box(lad, 'RailR', 0.07, 2.6, 0.07, 0.28, 1.3, 0, mats.timber);
  for (let i = 0; i < 6; i += 1) box(lad, 'Rung', 0.62, 0.05, 0.06, 0, 0.25 + i * 0.42, 0, mats.timber);
  addTapestry(li, 'LibraryTapestry', -2.4, K.floor1 + 1.1, -1.04, 2.4, 1.7, 0, mats.fabricBlue);

  // ceiling lanterns in corridor
  for (const z of [-2.2, 0.2, 2.4]) {
    box(g, 'CorridorLanternBar', 0.06, 0.5, 0.06, 5.3, K.floor1 + 2.5, z, mats.iron);
    box(g, 'CorridorLantern', 0.3, 0.34, 0.3, 5.3, K.floor1 + 2.2, z, mats.ironSoft);
    addCandle(g, 'CorridorLanternFlame', 5.3, K.floor1 + 2.0, z, 1.1);
  }
}

/* -------------------------------- assemble ------------------------------ */

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'CastleKeep';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const exterior = group(root, 'Exterior');
  const interior = group(root, 'Interior');

  buildKeepWalls(exterior);
  buildGatehouse(exterior);
  buildTowers(exterior);
  buildStairWing(exterior);
  buildRoof(exterior);
  buildExteriorDetails(exterior);

  buildHall(interior);
  buildStairs(interior);
  buildUpperFloor(interior);

  // stair wing roof trusses visible from the stairwell
  const truss = group(interior, 'WingTrusses');
  for (const z of [-1.4, 0.6, 2.6]) {
    box(truss, 'TieBeam', 3.2, 0.18, 0.18, 8.4, 7.3, z, mats.timberDark);
    box(truss, 'Rafter', 0.14, 0.18, 2.2, 7.4, 8.4, z, mats.timberDark, 0, 0, 0.72);
    box(truss, 'Rafter', 0.14, 0.18, 2.2, 9.4, 8.4, z, mats.timberDark, 0, 0, -0.72);
  }

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('Castle keep built: exterior shell, gatehouse, towers, stair wing, roof and furnished interior.');
};
