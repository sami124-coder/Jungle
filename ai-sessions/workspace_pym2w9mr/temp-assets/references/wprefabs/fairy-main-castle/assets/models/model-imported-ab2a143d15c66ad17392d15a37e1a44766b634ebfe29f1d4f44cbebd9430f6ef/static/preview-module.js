const THREE = require('three');

const ASSET_BRIEF = {
  identity: {
    objectClass: 'enterable fairy-tale main castle',
    confidence: 1,
    assumptions: [
      'player height 0.84m; castle built at landmark scale with enterable interiors',
      'entrance finished floor is local Y=0; model lowest point is local Y=-0.45',
      'front faces +Z',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['KeepBlock', 'WingBlocks', 'GatehouseBlock', 'TowerCluster', 'SteepKeepRoof'],
    proportions: 'about 26m wide x 20m deep, 21m front towers, 14.6m keep ridge, 10m eaves',
    identityCues: [
      'steep blue-grey gable roof',
      'four round towers with conical roofs and gold finials',
      'pointed-arch gate with grand stair terrace and balustrade',
      'crenellated walkable ramparts on both wings',
    ],
  },
  parts: [
    { id: 'KeepBlock', role: 'central keep with double-height hall and top-floor rooms' },
    { id: 'WingBlocks', role: 'lower side wings with flat walkable ramparts and rooms' },
    { id: 'GatehouseBlock', role: 'projecting entrance block with pointed arch and crenellations' },
    { id: 'TowerCluster', role: 'four round towers; front-left tower contains spiral stair' },
    { id: 'SteepKeepRoof', role: 'blue-grey gable roof with ridge, dormers and barge boards' },
    { id: 'InteriorCirculation', role: 'grand straight stair, spiral stair, gallery, rampart walk' },
    { id: 'InteriorRooms', role: 'great hall, library, lounge, storage, guard room, solar, study' },
    { id: 'Details', role: 'gothic windows, banners, wall lanterns, flags, planters, furniture' },
  ],
  materialRoles: {
    stone: 'cream limestone walls',
    stoneLight: 'pale carved trim, sills, balustrades',
    stoneDark: 'plinth, reveals, stair sides',
    roof: 'blue-grey slate',
    roofDark: 'roof ridges and fascia',
    gold: 'finials, crests, chandelier',
    glass: 'pale daylight glass',
    wood: 'floors, beams, furniture',
    woodDark: 'frames, table legs, beams',
    fabric: 'blue banners, carpet, upholstery',
    fabricLight: 'lighter blue textiles',
    flame: 'warm lamp and candle light',
    leaf: 'planter foliage',
    flower: 'purple flowers',
  },
  detailBudget: {
    must: [
      'main gate + terrace + steps',
      'four towers with conical roofs',
      'crenellated walkable ramparts',
      'great hall with grand stair',
      'spiral stair in tower',
      'library / lounge / top-floor furnished rooms',
      'gothic windows with tracery',
      'banners, lanterns, flags',
    ],
    optional: ['dormers', 'planters', 'crates and barrels', 'candle details'],
  },
};

// ---------------------------------------------------------------------------
// Dimensions (metres). Entrance finished floor = Y 0, lowest point = -0.45.
// ---------------------------------------------------------------------------
const K = {
  baseY: -0.45,
  wallT: 0.5,
  keepHalfX: 6.0,
  keepBack: -6.0,
  keepFront: 7.0,
  eaveY: 10.0,
  ridgeY: 14.6,
  wingOuterX: 11.5,
  wingFront: 6.4,
  wingBack: -5.2,
  l2Slab: 3.4,
  l2Floor: 3.8,
  l2Ceil: 6.8,
  l3Floor: 7.2,
  gateHalfX: 3.6,
  gateFront: 9.8,
  gateTop: 9.4,
  terraceHalfX: 4.6,
  terraceFront: 12.6,
  frontTower: { x: 9.6, z: 6.9, r: 2.2, shaft: 15.6, cone: 5.4 },
  rearTower: { x: 9.6, z: -5.6, r: 1.8, shaft: 12.6, cone: 4.2 },
};

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------
function createMaterials() {
  const m = {};
  const std = (name, color, roughness, metalness, extra) => {
    const mat = new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness,
      metalness,
      side: THREE.FrontSide,
    }, extra || {}));
    mat.name = name;
    m[name] = mat;
  };
  std('stone', 0xece3d3, 0.86, 0.02);
  std('stoneLight', 0xf8f3e9, 0.8, 0.02);
  std('stoneDark', 0xd6ccbb, 0.9, 0.02);
  std('plaster', 0xefe6d8, 0.95, 0.0);
  std('roof', 0x6c7fa8, 0.62, 0.06);
  std('roofDark', 0x556a92, 0.58, 0.08);
  std('gold', 0xd9b45c, 0.32, 0.85);
  std('glass', 0x6f8db5, 0.24, 0.15, { emissive: 0x2f4d72, emissiveIntensity: 0.35 });
  std('glassDark', 0x415a79, 0.25, 0.25, { emissive: 0x2c415c, emissiveIntensity: 0.2 });
  std('wood', 0x8a6242, 0.75, 0.03);
  std('woodDark', 0x5e4130, 0.8, 0.03);
  std('fabric', 0x4c5f9c, 0.9, 0.0);
  std('fabricLight', 0x7f92cc, 0.9, 0.0);
  std('carpet', 0x5b70b2, 0.98, 0.0);
  std('carpetTrim', 0xd9b45c, 0.7, 0.2);
  std('flame', 0xffd9a0, 0.4, 0.0, { emissive: 0xffc46b, emissiveIntensity: 1.5 });
  std('leaf', 0x6f9a63, 0.9, 0.0);
  std('flower', 0xa892e0, 0.85, 0.0);
  std('book1', 0x7a3f45, 0.8, 0.0);
  std('book2', 0x3f567a, 0.8, 0.0);
  std('book3', 0x6b6a45, 0.8, 0.0);
  std('book4', 0x8a6a3f, 0.8, 0.0);
  return m;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
function addMesh(parent, name, geometry, material, x, y, z, rx, ry, rz) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  mesh.rotation.set(rx || 0, ry || 0, rz || 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addBox(parent, name, w, h, d, x, y, z, material, rx, ry, rz) {
  return addMesh(parent, name, new THREE.BoxGeometry(w, h, d), material, x, y, z, rx, ry, rz);
}

function addCyl(parent, name, rTop, rBottom, h, x, y, z, material, seg) {
  return addMesh(parent, name, new THREE.CylinderGeometry(rTop, rBottom, h, seg || 12, 1, false), material, x, y, z);
}

function addCylBetween(parent, name, p1, p2, radius, material, seg) {
  const a = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const b = new THREE.Vector3(p2[0], p2[1], p2[2]);
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-4) return null;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, seg || 8, 1, false), material);
  mesh.name = name;
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Pointed arch helpers -------------------------------------------------------
function archParams(width, spring, apex) {
  const h = Math.max(0.02, apex - spring);
  const halfW = width / 2;
  let c = (h * h - halfW * halfW) / width;
  if (!isFinite(c)) c = 0;
  if (c < 0) c = 0;
  const R = halfW + c;
  const theta = Math.atan2(h, Math.max(1e-4, c || 1e-4));
  return { c, R, theta, h };
}

function appendArch(path, cx, width, spring, apex) {
  const halfW = width / 2;
  const { c, R, theta } = archParams(width, spring, apex);
  path.lineTo(cx - halfW, spring);
  path.absarc(cx + c, spring, R, Math.PI, Math.PI - theta, true);
  path.absarc(cx - c, spring, R, theta, 0, true);
  path.lineTo(cx + halfW, spring);
  return path;
}

function archShape(width, spring, apex) {
  const s = new THREE.Shape();
  s.moveTo(-width / 2, 0);
  appendArch(s, 0, width, spring, apex);
  s.lineTo(width / 2, 0);
  s.closePath();
  return s;
}

function archBandShape(wOuter, wInner, spring, apexOuter, apexInner) {
  const s = new THREE.Shape();
  const halfOut = wOuter / 2;
  const o = archParams(wOuter, spring, apexOuter);
  const i = archParams(wInner, spring, apexInner);
  s.moveTo(-halfOut, spring);
  s.absarc(o.c, spring, o.R, Math.PI, Math.PI - o.theta, true);
  s.absarc(-o.c, spring, o.R, o.theta, 0, true);
  s.lineTo(wInner / 2, spring);
  s.absarc(-i.c, spring, i.R, 0, i.theta, false);
  s.absarc(i.c, spring, i.R, Math.PI - i.theta, Math.PI, false);
  s.lineTo(-halfOut, spring);
  s.closePath();
  return s;
}

function traceOpening(path, opening) {
  const x = opening.x || 0;
  const w = opening.w;
  const bottom = opening.bottom !== undefined ? opening.bottom : 0;
  const spring = opening.spring;
  const apex = opening.apex;
  path.moveTo(x - w / 2, bottom);
  if (opening.kind === 'rect') {
    path.lineTo(x - w / 2, apex);
    path.lineTo(x + w / 2, apex);
    path.lineTo(x + w / 2, bottom);
  } else {
    path.lineTo(x - w / 2, spring);
    const halfW = w / 2;
    const p = archParams(w, spring, apex);
    path.absarc(x + p.c, spring, p.R, Math.PI, Math.PI - p.theta, true);
    path.absarc(x - p.c, spring, p.R, p.theta, 0, true);
    path.lineTo(x + halfW, spring);
    path.lineTo(x + halfW, bottom);
  }
  path.closePath();
  return path;
}

function wallGeometry(len, height, thickness, doors, holes) {
  const s = new THREE.Shape();
  s.moveTo(-len / 2, 0);
  const sortedDoors = (doors || []).slice().sort((a, b) => (a.x || 0) - (b.x || 0));
  sortedDoors.forEach((door) => {
    const x = door.x || 0;
    const w = door.w;
    const spring = door.spring;
    const apex = door.apex;
    s.lineTo(x - w / 2, 0);
    if (door.kind === 'rect') {
      s.lineTo(x - w / 2, apex);
      s.lineTo(x + w / 2, apex);
    } else {
      s.lineTo(x - w / 2, spring);
      const p = archParams(w, spring, apex);
      s.absarc(x + p.c, spring, p.R, Math.PI, Math.PI - p.theta, true);
      s.absarc(x - p.c, spring, p.R, p.theta, 0, true);
      s.lineTo(x + w / 2, spring);
    }
    s.lineTo(x + w / 2, 0);
  });
  s.lineTo(len / 2, 0);
  s.lineTo(len / 2, height);
  s.lineTo(-len / 2, height);
  s.closePath();
  (holes || []).forEach((hole) => {
    s.holes.push(traceOpening(new THREE.Path(), hole));
  });
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 8,
    steps: 1,
  });
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

// Window / door joinery ------------------------------------------------------
function addWindowUnit(parent, spec, materials, wallThickness) {
  const w = spec.w;
  const springLocal = spec.spring - spec.bottom;
  const apexLocal = spec.apex - spec.bottom;
  const name = spec.name;
  const group = new THREE.Group();
  group.name = name;
  group.position.set(spec.x, spec.bottom, spec.frontOffset !== undefined ? spec.frontOffset : 0.002);
  parent.add(group);

  const grow = spec.trimGrow !== undefined ? spec.trimGrow : 0.14;
  const trimDepth = spec.trimDepth !== undefined ? spec.trimDepth : 0.16;

  if (spec.trim !== false) {
    const band = archBandShape(w + grow * 2, w, springLocal, apexLocal + grow, apexLocal);
    addMesh(group, name + '_Trim', new THREE.ExtrudeGeometry(band, {
      depth: trimDepth,
      bevelEnabled: false,
      curveSegments: 8,
      steps: 1,
    }), materials.stoneLight, 0, 0, 0);
    const jambH = Math.max(0.05, springLocal);
    addBox(group, name + '_JambL', grow, jambH, trimDepth, -(w / 2 + grow / 2), jambH / 2, trimDepth / 2, materials.stoneLight);
    addBox(group, name + '_JambR', grow, jambH, trimDepth, w / 2 + grow / 2, jambH / 2, trimDepth / 2, materials.stoneLight);
  }

  if (spec.glass !== false) {
    const glassShape = archShape(Math.max(0.2, w - 0.05), springLocal, apexLocal - 0.02);
    addMesh(group, name + '_Glass', new THREE.ExtrudeGeometry(glassShape, {
      depth: 0.05,
      bevelEnabled: false,
      curveSegments: 8,
      steps: 1,
    }), materials.glass, 0, 0, -wallThickness * 0.42);

    const mullionH = Math.max(0.1, springLocal);
    addBox(group, name + '_MullionL', 0.055, mullionH, 0.06, -w / 6, mullionH / 2, -wallThickness * 0.3, materials.stoneLight);
    addBox(group, name + '_MullionR', 0.055, mullionH, 0.06, w / 6, mullionH / 2, -wallThickness * 0.3, materials.stoneLight);
    addBox(group, name + '_Transom', w - 0.12, 0.06, 0.06, 0, springLocal, -wallThickness * 0.3, materials.stoneLight);
    addBox(group, name + '_Oculus', 0.05, 0.32, 0.06, 0, springLocal + (apexLocal - springLocal) * 0.45, -wallThickness * 0.3, materials.stoneLight);
  }

  if (spec.sill !== false) {
    addBox(group, name + '_Sill', w + grow * 2.4, 0.12, wallThickness + 0.34, 0, -0.06, -0.02, materials.stoneLight);
  }
  return group;
}

// Wall assembly ---------------------------------------------------------------
function addWall(parent, name, opts, materials) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(opts.x, opts.baseY || 0, opts.z);
  group.rotation.y = opts.ry || 0;
  parent.add(group);

  const geo = wallGeometry(opts.len, opts.h, opts.t, opts.doors || [], opts.holes || []);
  addMesh(group, name + '_Stone', geo, materials.stone, 0, 0, 0);

  (opts.holes || []).forEach((hole) => {
    addWindowUnit(group, Object.assign({}, hole, {
      bottom: hole.bottom,
      spring: hole.spring,
      apex: hole.apex,
    }), materials, opts.t);
  });

  (opts.doors || []).forEach((door, index) => {
    const trimName = name + '_DoorTrim' + index;
    const trim = new THREE.Group();
    trim.name = trimName;
    trim.position.set(door.x || 0, 0, opts.t / 2 + 0.002);
    group.add(trim);
    const grow = door.trimGrow !== undefined ? door.trimGrow : 0.16;
    const depth = door.trimDepth !== undefined ? door.trimDepth : 0.18;
    const band = archBandShape(door.w + grow * 2, door.w, door.spring, door.apex + grow, door.apex);
    addMesh(trim, trimName + '_Arch', new THREE.ExtrudeGeometry(band, {
      depth,
      bevelEnabled: false,
      curveSegments: 8,
      steps: 1,
    }), materials.stoneLight, 0, 0, 0);
    addBox(trim, trimName + '_JambL', grow, door.spring, depth, -(door.w / 2 + grow / 2), door.spring / 2, depth / 2, materials.stoneLight);
    addBox(trim, trimName + '_JambR', grow, door.spring, depth, door.w / 2 + grow / 2, door.spring / 2, depth / 2, materials.stoneLight);
  });

  return group;
}

// Balustrade / parapet -------------------------------------------------------
function addBalustrade(parent, name, opts, materials) {
  const dx = opts.x2 - opts.x1;
  const dz = opts.z2 - opts.z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.06) return null;
  const height = opts.height !== undefined ? opts.height : 0.95;
  const group = new THREE.Group();
  group.name = name;
  group.position.set((opts.x1 + opts.x2) / 2, opts.y, (opts.z1 + opts.z2) / 2);
  group.rotation.y = -Math.atan2(dz, dx);
  parent.add(group);

  const baseH = 0.16;
  const topH = 0.12;
  addBox(group, name + '_Base', len, baseH, 0.2, 0, baseH / 2, 0, materials.stoneLight);
  addBox(group, name + '_Rail', len, topH, 0.28, 0, height - topH / 2, 0, materials.stoneLight);
  const balusterH = Math.max(0.1, height - topH - baseH);
  const count = Math.max(2, Math.round(len / 0.8));
  for (let i = 0; i <= count; i += 1) {
    const x = -len / 2 + (len * i) / count;
    addBox(group, name + '_Baluster' + i, 0.095, balusterH, 0.095, x, baseH + balusterH / 2, 0, materials.stoneLight);
  }
  const postCount = Math.max(2, Math.round(len / 3.0));
  for (let i = 0; i <= postCount; i += 1) {
    const x = -len / 2 + (len * i) / postCount;
    addBox(group, name + '_Post' + i, 0.26, height, 0.26, x, height / 2, 0, materials.stoneLight);
  }
  return group;
}

function addCrenellatedParapet(parent, name, opts, materials) {
  const dx = opts.x2 - opts.x1;
  const dz = opts.z2 - opts.z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return null;
  const height = opts.height !== undefined ? opts.height : 1.0;
  const thick = opts.thick !== undefined ? opts.thick : 0.4;
  const merlonW = opts.merlonW !== undefined ? opts.merlonW : 0.7;
  const merlonH = opts.merlonH !== undefined ? opts.merlonH : 0.62;
  const gap = opts.gap !== undefined ? opts.gap : 0.6;
  const group = new THREE.Group();
  group.name = name;
  group.position.set((opts.x1 + opts.x2) / 2, opts.y, (opts.z1 + opts.z2) / 2);
  group.rotation.y = -Math.atan2(dz, dx);
  parent.add(group);

  addBox(group, name + '_Wall', len, height, thick, 0, height / 2, 0, materials.stone);
  addBox(group, name + '_Coping', len, 0.12, thick + 0.12, 0, height + 0.06, 0, materials.stoneLight);
  const step = merlonW + gap;
  const count = Math.floor(len / step);
  const start = -((count - 1) * step) / 2;
  for (let i = 0; i < count; i += 1) {
    addBox(group, name + '_Merlon' + i, merlonW, merlonH, thick + 0.06, start + i * step, height + 0.12 + merlonH / 2, 0, materials.stoneLight);
  }
  return group;
}

// Lanterns, banners, flags, plants ------------------------------------------
function addWallLantern(parent, name, opts, materials) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(opts.x, opts.y, opts.z);
  group.rotation.y = opts.ry || 0;
  parent.add(group);
  addBox(group, name + '_Bracket', 0.08, 0.08, 0.42, 0, 0.16, 0.21, materials.woodDark);
  addBox(group, name + '_BackPlate', 0.14, 0.34, 0.06, 0, 0.0, 0.03, materials.woodDark);
  addBox(group, name + '_Arm', 0.06, 0.3, 0.06, 0, 0.3, 0.4, materials.woodDark);
  addBox(group, name + '_Top', 0.3, 0.05, 0.3, 0, 0.28, 0.4, materials.gold);
  addMesh(group, name + '_Glow', new THREE.BoxGeometry(0.22, 0.3, 0.22), materials.flame, 0, 0.1, 0.4);
  addBox(group, name + '_Base', 0.26, 0.05, 0.26, 0, -0.06, 0.4, materials.gold);
  return group;
}

function starShape(outer, inner, points) {
  const s = new THREE.Shape();
  const n = points || 5;
  for (let i = 0; i < n * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function addBanner(parent, name, opts, materials) {
  const w = opts.w || 1.0;
  const h = opts.h || 2.0;
  const group = new THREE.Group();
  group.name = name;
  group.position.set(opts.x, opts.y, opts.z);
  group.rotation.y = opts.ry || 0;
  parent.add(group);

  addCylBetween(group, name + '_Rod', [-w / 2 - 0.18, h, 0], [w / 2 + 0.18, h, 0], 0.045, materials.gold, 8);
  const cloth = new THREE.Shape();
  cloth.moveTo(-w / 2, h);
  cloth.lineTo(w / 2, h);
  cloth.lineTo(w / 2, 0.28);
  cloth.lineTo(0, -0.05);
  cloth.lineTo(-w / 2, 0.28);
  cloth.closePath();
  addMesh(group, name + '_Cloth', new THREE.ExtrudeGeometry(cloth, {
    depth: 0.04,
    bevelEnabled: false,
    curveSegments: 4,
    steps: 1,
  }), materials.fabric, 0, 0, 0);
  addMesh(group, name + '_Star', new THREE.ExtrudeGeometry(starShape(0.3, 0.13, 5), {
    depth: 0.03,
    bevelEnabled: false,
    steps: 1,
  }), materials.gold, 0, h * 0.52, 0.05);
  addBox(group, name + '_Hem', w, 0.07, 0.055, 0, 0.26, 0.02, materials.gold);
  return group;
}

function addFlag(parent, name, opts, materials) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(opts.x, opts.y, opts.z);
  group.rotation.y = opts.ry || 0;
  parent.add(group);
  addCyl(group, name + '_Pole', 0.045, 0.055, 1.7, 0, 0.85, 0, materials.woodDark, 8);
  addCyl(group, name + '_Ball', 0.09, 0.09, 0.12, 0, 1.76, 0, materials.gold, 12);
  const pennant = new THREE.Shape();
  pennant.moveTo(0, 0.62);
  pennant.lineTo(0.72, 0.42);
  pennant.lineTo(0, 0.18);
  pennant.closePath();
  addMesh(group, name + '_Cloth', new THREE.ExtrudeGeometry(pennant, {
    depth: 0.035,
    bevelEnabled: false,
    steps: 1,
  }), materials.fabricLight, 0.04, 0, 0);
  return group;
}

function addPlanter(parent, name, opts, materials) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(opts.x, opts.y, opts.z);
  parent.add(group);
  addCyl(group, name + '_Pot', 0.34, 0.26, 0.42, 0, 0.21, 0, materials.stoneLight, 16);
  addCyl(group, name + '_Rim', 0.38, 0.38, 0.09, 0, 0.44, 0, materials.stoneLight, 16);
  addCyl(group, name + '_Soil', 0.31, 0.31, 0.05, 0, 0.47, 0, materials.woodDark, 14);
  const leaves = [
    [0.0, 0.62, 0.0], [0.2, 0.58, 0.12], [-0.18, 0.57, 0.1], [0.1, 0.56, -0.18], [-0.12, 0.55, -0.15],
  ];
  leaves.forEach((p, i) => {
    addMesh(group, name + '_Leaf' + i, new THREE.SphereGeometry(0.15, 8, 6), materials.leaf, p[0], p[1], p[2]);
  });
  const buds = [[0.06, 0.78, 0.04], [-0.14, 0.74, 0.12], [0.16, 0.75, -0.1], [0.0, 0.82, -0.06], [-0.06, 0.72, -0.16]];
  buds.forEach((p, i) => {
    addMesh(group, name + '_Flower' + i, new THREE.SphereGeometry(0.085, 7, 5), materials.flower, p[0], p[1], p[2]);
  });
  return group;
}

// Furniture -----------------------------------------------------------------
function addTable(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  const w = opts.w;
  const d = opts.d;
  const h = opts.h;
  addBox(g, name + '_Top', w, 0.08, d, 0, h - 0.04, 0, materials.wood);
  addBox(g, name + '_ApronX', w - 0.18, 0.13, 0.06, 0, h - 0.13, d / 2 - 0.14, materials.woodDark);
  addBox(g, name + '_ApronX2', w - 0.18, 0.13, 0.06, 0, h - 0.13, -d / 2 + 0.14, materials.woodDark);
  addBox(g, name + '_ApronZ', 0.06, 0.13, d - 0.18, w / 2 - 0.14, h - 0.13, 0, materials.woodDark);
  addBox(g, name + '_ApronZ2', 0.06, 0.13, d - 0.18, -w / 2 + 0.14, h - 0.13, 0, materials.woodDark);
  const lx = w / 2 - 0.16;
  const lz = d / 2 - 0.16;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((p, i) => {
    addBox(g, name + '_Leg' + i, 0.1, h - 0.1, 0.1, p[0] * lx, (h - 0.1) / 2, p[1] * lz, materials.woodDark);
  });
  return g;
}

function addChair(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  const seatY = 0.42;
  addBox(g, name + '_Seat', 0.46, 0.07, 0.46, 0, seatY, 0, materials.wood);
  addBox(g, name + '_SeatTrim', 0.4, 0.04, 0.4, 0, seatY + 0.05, 0, materials.fabric);
  addBox(g, name + '_Apron', 0.4, 0.09, 0.4, 0, seatY - 0.08, 0, materials.woodDark);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((p, i) => {
    addBox(g, name + '_Leg' + i, 0.06, seatY - 0.05, 0.06, p[0] * 0.19, (seatY - 0.05) / 2, p[1] * 0.19, materials.woodDark);
  });
  addBox(g, name + '_StileL', 0.055, 0.52, 0.055, -0.19, seatY + 0.28, -0.2, materials.woodDark);
  addBox(g, name + '_StileR', 0.055, 0.52, 0.055, 0.19, seatY + 0.28, -0.2, materials.woodDark);
  addBox(g, name + '_BackTop', 0.43, 0.09, 0.06, 0, seatY + 0.52, -0.2, materials.wood);
  addBox(g, name + '_BackSlat', 0.36, 0.11, 0.045, 0, seatY + 0.36, -0.2, materials.wood);
  addBox(g, name + '_BackPad', 0.34, 0.3, 0.045, 0, seatY + 0.2, -0.18, materials.fabric);
  return g;
}

function addBench(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  const w = opts.w || 1.8;
  addBox(g, name + '_Seat', w, 0.08, 0.46, 0, 0.45, 0, materials.wood);
  addBox(g, name + '_Cushion', w - 0.12, 0.07, 0.38, 0, 0.51, 0, materials.fabric);
  addBox(g, name + '_Apron', w - 0.12, 0.1, 0.06, 0, 0.36, 0.18, materials.woodDark);
  addBox(g, name + '_Apron2', w - 0.12, 0.1, 0.06, 0, 0.36, -0.18, materials.woodDark);
  [-1, 1].forEach((s, i) => {
    addBox(g, name + '_Leg' + i, 0.1, 0.42, 0.42, s * (w / 2 - 0.12), 0.21, 0, materials.woodDark);
  });
  return g;
}

function addBookshelf(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  const w = opts.w || 1.8;
  const h = opts.h || 2.0;
  const d = opts.d || 0.42;
  addBox(g, name + '_SideL', 0.07, h, d, -w / 2 + 0.035, h / 2, 0, materials.woodDark);
  addBox(g, name + '_SideR', 0.07, h, d, w / 2 - 0.035, h / 2, 0, materials.woodDark);
  addBox(g, name + '_Top', w, 0.08, d + 0.06, 0, h - 0.04, 0, materials.wood);
  addBox(g, name + '_Bottom', w, 0.1, d, 0, 0.05, 0, materials.woodDark);
  addBox(g, name + '_Back', w - 0.1, h - 0.1, 0.05, 0, h / 2, -d / 2 + 0.03, materials.wood);
  const shelfCount = 3;
  for (let i = 0; i < shelfCount; i += 1) {
    const y = 0.3 + i * ((h - 0.5) / shelfCount);
    addBox(g, name + '_Shelf' + i, w - 0.14, 0.05, d - 0.06, 0, y, 0.01, materials.wood);
    const bookMats = [materials.book1, materials.book2, materials.book3, materials.book4];
    for (let b = 0; b < 6; b += 1) {
      const bw = 0.07 + ((i * 3 + b * 5) % 4) * 0.015;
      const bh = 0.2 + ((b * 7 + i * 3) % 3) * 0.035;
      addBox(g, name + '_Book' + i + '_' + b, bw, bh, d - 0.12, -w / 2 + 0.2 + b * 0.26, y + 0.03 + bh / 2, 0.02, bookMats[(b + i) % 4]);
    }
  }
  return g;
}

function addSofa(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  const w = opts.w || 2.1;
  addBox(g, name + '_Base', w, 0.2, 0.9, 0, 0.26, 0, materials.woodDark);
  addBox(g, name + '_Seat', w - 0.24, 0.17, 0.76, 0, 0.45, 0.02, materials.fabric);
  addBox(g, name + '_Back', w, 0.55, 0.16, 0, 0.72, -0.36, materials.fabric);
  addBox(g, name + '_BackTop', w, 0.1, 0.2, 0, 1.0, -0.36, materials.fabricLight);
  [-1, 1].forEach((s, i) => {
    addBox(g, name + '_Arm' + i, 0.17, 0.28, 0.84, s * (w / 2 - 0.08), 0.62, 0.0, materials.fabric);
    addBox(g, name + '_ArmTop' + i, 0.19, 0.07, 0.86, s * (w / 2 - 0.08), 0.79, 0.0, materials.fabricLight);
    addBox(g, name + '_Leg' + i, 0.09, 0.16, 0.09, s * (w / 2 - 0.16), 0.08, 0.3, materials.woodDark);
  });
  return g;
}

function addArmchair(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  addBox(g, name + '_Base', 0.78, 0.16, 0.78, 0, 0.24, 0, materials.woodDark);
  addBox(g, name + '_Seat', 0.68, 0.15, 0.68, 0, 0.4, 0.02, materials.fabric);
  addBox(g, name + '_Back', 0.78, 0.62, 0.14, 0, 0.72, -0.32, materials.fabric);
  addBox(g, name + '_BackTop', 0.78, 0.09, 0.18, 0, 0.99, -0.32, materials.fabricLight);
  [-1, 1].forEach((s, i) => {
    addBox(g, name + '_Arm' + i, 0.14, 0.24, 0.7, s * 0.32, 0.58, 0.0, materials.fabric);
    addBox(g, name + '_Leg' + i, 0.08, 0.15, 0.08, s * 0.3, 0.07, 0.28, materials.woodDark);
  });
  return g;
}

function addRug(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  addBox(g, name + '_Border', opts.w, 0.018, opts.d, 0, 0.009, 0, materials.carpetTrim);
  addBox(g, name + '_Field', opts.w - 0.34, 0.024, opts.d - 0.34, 0, 0.012, 0, materials.carpet);
  return g;
}

function addChandelier(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  parent.add(g);
  const ceilingY = opts.ceilY;
  addCylBetween(g, name + '_Chain', [0, 0.18, 0], [0, ceilingY - opts.y, 0], 0.035, materials.gold, 6);
  addCyl(g, name + '_Hub', 0.1, 0.16, 0.2, 0, 0.1, 0, materials.gold, 12);
  addMesh(g, name + '_Ring', new THREE.TorusGeometry(0.82, 0.05, 8, 28), materials.gold, 0, 0, 0, Math.PI / 2, 0, 0);
  addMesh(g, name + '_Ring2', new THREE.TorusGeometry(0.5, 0.035, 8, 24), materials.gold, 0, 0.12, 0, Math.PI / 2, 0, 0);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 0.82;
    const pz = Math.sin(a) * 0.82;
    addCylBetween(g, name + '_Spoke' + i, [0, 0.12, 0], [px, 0.05, pz], 0.02, materials.gold, 5);
    addCyl(g, name + '_Candle' + i, 0.045, 0.045, 0.22, px, 0.16, pz, materials.stoneLight, 8);
    addMesh(g, name + '_Flame' + i, new THREE.ConeGeometry(0.045, 0.13, 8), materials.flame, px, 0.34, pz);
  }
  return g;
}

function addFireplace(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  addBox(g, name + '_Surround', 2.5, 1.7, 0.32, 0, 0.85, 0, materials.stoneLight);
  addBox(g, name + '_Opening', 1.25, 1.0, 0.1, 0, 0.55, 0.16, materials.stoneDark);
  addBox(g, name + '_Inner', 1.05, 0.85, 0.08, 0, 0.5, 0.2, materials.woodDark);
  addBox(g, name + '_Fire', 0.9, 0.2, 0.06, 0, 0.22, 0.24, materials.flame);
  addBox(g, name + '_Hearth', 3.0, 0.14, 0.8, 0, 0.07, 0.32, materials.stoneDark);
  addBox(g, name + '_Mantel', 2.9, 0.16, 0.5, 0, 1.78, 0.1, materials.stoneLight);
  addBox(g, name + '_Back', 1.4, 1.6, 0.1, 0, 0.8, -0.12, materials.stoneDark);
  return g;
}

function addGlobe(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  parent.add(g);
  addCyl(g, name + '_Stand', 0.28, 0.34, 0.08, 0, 0.04, 0, materials.woodDark, 16);
  addCyl(g, name + '_Post', 0.06, 0.06, 0.62, 0, 0.36, 0, materials.woodDark, 10);
  addMesh(g, name + '_Sphere', new THREE.SphereGeometry(0.3, 18, 14), materials.book2, 0, 0.86, 0);
  addMesh(g, name + '_Ring', new THREE.TorusGeometry(0.34, 0.025, 6, 24), materials.gold, 0, 0.86, 0, 0, 0, 0.3);
  addMesh(g, name + '_Arc', new THREE.TorusGeometry(0.36, 0.022, 6, 20, Math.PI), materials.gold, 0, 0.86, 0, 0, 0, Math.PI / 2);
  return g;
}

function addBarrel(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0.3;
  parent.add(g);
  addCyl(g, name + '_Body', 0.34, 0.34, 0.72, 0, 0.36, 0, materials.wood, 16);
  addMesh(g, name + '_Hoop1', new THREE.TorusGeometry(0.345, 0.028, 6, 20), materials.stoneDark, 0, 0.16, 0, Math.PI / 2, 0, 0);
  addMesh(g, name + '_Hoop2', new THREE.TorusGeometry(0.345, 0.028, 6, 20), materials.stoneDark, 0, 0.56, 0, Math.PI / 2, 0, 0);
  addCyl(g, name + '_Top', 0.31, 0.31, 0.05, 0, 0.73, 0, materials.woodDark, 16);
  return g;
}

function addCrate(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  const s = opts.s || 0.7;
  addBox(g, name + '_Body', s, s, s, 0, s / 2, 0, materials.wood);
  addBox(g, name + '_BraceA', s + 0.03, 0.07, 0.07, 0, s * 0.22, s / 2, materials.woodDark, 0, 0, 0.6);
  addBox(g, name + '_BraceB', s + 0.03, 0.07, 0.07, 0, s * 0.78, s / 2, materials.woodDark, 0, 0, -0.6);
  addBox(g, name + '_Edge', s + 0.04, 0.06, 0.06, 0, s, s / 2, materials.woodDark);
  return g;
}

function addWeaponRack(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  addBox(g, name + '_Plate', 1.9, 1.5, 0.1, 0, 1.2, 0, materials.woodDark);
  addBox(g, name + '_Rail', 1.95, 0.1, 0.16, 0, 1.86, 0.1, materials.wood);
  addBox(g, name + '_Rail2', 1.95, 0.1, 0.16, 0, 0.5, 0.1, materials.wood);
  for (let i = 0; i < 3; i += 1) {
    const x = -0.6 + i * 0.6;
    addCylBetween(g, name + '_Shaft' + i, [x, 0.5, 0.12], [x, 1.92, 0.12], 0.035, materials.wood, 6);
    addMesh(g, name + '_Tip' + i, new THREE.ConeGeometry(0.06, 0.22, 6), materials.stoneLight, x, 1.98, 0.12);
    addCyl(g, name + '_Grip' + i, 0.05, 0.05, 0.26, x, 0.95, 0.12, materials.fabric, 8);
  }
  return g;
}

function addCurtain(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  g.rotation.y = opts.ry || 0;
  parent.add(g);
  [-1, 1].forEach((s, i) => {
    addBox(g, name + '_Panel' + i, 0.3, 1.9, 0.1, s * (opts.w / 2 + 0.18), 0.95, 0, materials.fabric);
    addBox(g, name + '_Tie' + i, 0.34, 0.12, 0.12, s * (opts.w / 2 + 0.18), 0.7, 0.02, materials.carpetTrim);
  });
  addBox(g, name + '_Valance', opts.w + 0.75, 0.28, 0.12, 0, 1.98, 0, materials.fabric);
  addCylBetween(g, name + '_Rod', [-opts.w / 2 - 0.36, 2.12, 0], [opts.w / 2 + 0.36, 2.12, 0], 0.035, materials.gold, 8);
  return g;
}

function addBrazier(parent, name, opts, materials) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(opts.x, opts.y, opts.z);
  parent.add(g);
  addCyl(g, name + '_Base', 0.24, 0.3, 0.5, 0, 0.25, 0, materials.stoneDark, 12);
  addCyl(g, name + '_Bowl', 0.46, 0.28, 0.3, 0, 0.64, 0, materials.stoneDark, 16);
  addMesh(g, name + '_Coals', new THREE.SphereGeometry(0.3, 10, 6), materials.flame, 0, 0.76, 0);
  return g;
}

// Ring geometry for towers / spiral -----------------------------------------
function ringBandGeometry(rOuter, rInner, a0, a1, height) {
  let shape;
  if (a1 - a0 >= Math.PI * 1.99) {
    shape = new THREE.Shape();
    shape.absarc(0, 0, rOuter, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, rInner, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  } else {
    shape = new THREE.Shape();
    shape.absarc(0, 0, rOuter, a0, a1, false);
    shape.absarc(0, 0, rInner, a1, a0, true);
    shape.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 8,
    steps: 1,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function ringSectorGeometry(rInner, rOuter, a0, a1, height) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOuter, a0, a1, false);
  shape.absarc(0, 0, rInner, a1, a0, true);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 12,
    steps: 1,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// ---------------------------------------------------------------------------
// Castle build
// ---------------------------------------------------------------------------
function buildCastle(root, runtime, materials) {
  const structure = new THREE.Group();
  structure.name = 'Structure';
  root.add(structure);

  const interior = new THREE.Group();
  interior.name = 'Interior';
  root.add(interior);

  const furnishing = new THREE.Group();
  furnishing.name = 'Furnishing';
  root.add(furnishing);

  const decor = new THREE.Group();
  decor.name = 'Decor';
  root.add(decor);

  // ===== Foundation and level slabs =====
  const foundation = new THREE.Group();
  foundation.name = 'Foundation';
  structure.add(foundation);

  addBox(foundation, 'GroundFloorSlab', 23.0, 0.3, 13.0, 0, -0.15, 0.5, materials.stoneDark);
  addBox(foundation, 'GatePassageFloor', 7.2, 0.3, 2.0, 0, -0.15, 8.0, materials.stoneDark);
  addBox(foundation, 'TerraceSlab', 9.2, 0.45, 3.6, 0, -0.225, 10.8, materials.stone);
  // terrace steps down to the ground plane
  addBox(foundation, 'TerraceStep1', 5.2, 0.3, 0.5, 0, -0.3, 12.85, materials.stone);
  addBox(foundation, 'TerraceStep2', 5.2, 0.15, 0.45, 0, -0.375, 13.3, materials.stone);
  addBox(foundation, 'TerraceStepLip', 5.4, 0.08, 0.5, 0, -0.41, 13.75, materials.stoneDark);
  addBox(foundation, 'KeepPlinth', 12.6, 0.5, 13.6, 0, -0.2, 0.5, materials.stoneDark);
  // wing floors at ground level
  addBox(foundation, 'WingFloorWest', 5.5, 0.3, 11.6, -8.75, -0.15, 0.6, materials.stoneDark);
  addBox(foundation, 'WingFloorEast', 5.5, 0.3, 11.6, 8.75, -0.15, 0.6, materials.stoneDark);

  // ===== L2 gallery slab with stair opening =====
  const l2 = new THREE.Group();
  l2.name = 'L2Floor';
  interior.add(l2);
  const slabH = 0.4;
  const slabY = K.l2Slab + slabH / 2;
  const slab = (name, x0, x1, z0, z1) => {
    addBox(l2, name, x1 - x0, slabH, z1 - z0, (x0 + x1) / 2, slabY, (z0 + z1) / 2, materials.stone);
  };
  slab('GalleryWest', -6, -4.6, -6, 7);
  slab('GalleryEast', 4.6, 6, -6, 7);
  slab('GalleryBackLeft', -4.6, -2.2, -6, -0.6);
  slab('GalleryBackMid', -2.2, 4.4, -6, -4.6);
  slab('GalleryBackFront', -2.2, 4.4, -2.0, -0.6);
  slab('GalleryFront', -4.6, 4.6, 6.2, 7);
  slab('WingL2West', -11.5, -6, -6, 7);
  slab('WingL2East', 6, 11.5, -6, 7);

  // ===== L3 floor and wing roof slabs =====
  const l3 = new THREE.Group();
  l3.name = 'L3Floor';
  interior.add(l3);
  const l3Y = 6.8 + 0.2;
  addBox(l3, 'KeepL3Floor', 12, 0.4, 13, 0, l3Y, 0.5, materials.stone);
  addBox(l3, 'WingRoofWest', 5.5, 0.4, 10.3, -8.75, l3Y, -0.05, materials.stone);
  addBox(l3, 'WingRoofWestCorner', 1.7, 0.4, 1.4, -6.85, l3Y, 5.75, materials.stone);
  addBox(l3, 'WingRoofEast', 5.5, 0.4, 10.3, 8.75, l3Y, -0.05, materials.stone);
  addBox(l3, 'WingRoofEastCorner', 1.7, 0.4, 1.4, 6.85, l3Y, 5.75, materials.stone);
  // rampart paving joints
  for (let i = 0; i < 5; i += 1) {
    addBox(l3, 'RampartSeamW' + i, 5.2, 0.02, 0.06, -8.75, 7.21, -4.2 + i * 2.2, materials.stoneDark);
    addBox(l3, 'RampartSeamE' + i, 5.2, 0.02, 0.06, 8.75, 7.21, -4.2 + i * 2.2, materials.stoneDark);
  }

  // ===== Keep walls =====
  const keepWalls = new THREE.Group();
  keepWalls.name = 'KeepWalls';
  structure.add(keepWalls);

  addWall(keepWalls, 'KeepFrontWall', {
    len: 12, h: K.eaveY, t: K.wallT, baseY: 0, x: 0, z: K.keepFront, ry: 0,
    doors: [{ x: 0, w: 2.6, spring: 1.7, apex: 3.2, trimGrow: 0.3, trimDepth: 0.26 }],
    holes: [
      { x: 0, bottom: 3.8, w: 1.8, spring: 4.9, apex: 6.0, name: 'BalconyDoor', glass: false, sill: false, trimGrow: 0.16 },
      { x: -4.9, bottom: 4.8, w: 1.4, spring: 5.9, apex: 6.6, name: 'FrontL2WindowW' },
      { x: 4.9, bottom: 4.8, w: 1.4, spring: 5.9, apex: 6.6, name: 'FrontL2WindowE' },
      { x: 0, bottom: 7.6, w: 2.6, spring: 8.9, apex: 9.8, name: 'FrontL3Window' },
      { x: -4.9, bottom: 7.8, w: 1.3, spring: 8.7, apex: 9.4, name: 'FrontL3WindowW' },
      { x: 4.9, bottom: 7.8, w: 1.3, spring: 8.7, apex: 9.4, name: 'FrontL3WindowE' },
      { x: -4.8, bottom: 1.4, w: 1.1, spring: 2.4, apex: 3.0, name: 'FrontL1WindowW' },
      { x: 4.8, bottom: 1.4, w: 1.1, spring: 2.4, apex: 3.0, name: 'FrontL1WindowE' },
    ],
  }, materials);

  addWall(keepWalls, 'KeepBackWall', {
    len: 12, h: K.eaveY, t: K.wallT, baseY: 0, x: 0, z: K.keepBack, ry: Math.PI,
    doors: [],
    holes: [
      { x: -3.5, bottom: 4.5, w: 1.5, spring: 5.6, apex: 6.4, name: 'BackL2WindowW' },
      { x: 3.5, bottom: 4.5, w: 1.5, spring: 5.6, apex: 6.4, name: 'BackL2WindowE' },
      { x: -3.5, bottom: 7.8, w: 1.5, spring: 8.8, apex: 9.5, name: 'BackL3WindowW' },
      { x: 3.5, bottom: 7.8, w: 1.5, spring: 8.8, apex: 9.5, name: 'BackL3WindowE' },
    ],
  }, materials);

  // West keep side wall (interior faces the west wing). ry -90: local +X -> +Z
  addWall(keepWalls, 'KeepWestWall', {
    len: 13, h: K.eaveY, t: K.wallT, baseY: 0, x: -6, z: 0.5, ry: -Math.PI / 2,
    doors: [
      { x: -1.5, w: 1.4, spring: 1.6, apex: 2.4 },
    ],
    holes: [
      { x: 1.5, bottom: 3.8, w: 1.4, spring: 5.4, apex: 6.2, name: 'WestL2Door', glass: false, sill: false },
      { x: 3.6, bottom: 7.2, w: 1.6, spring: 8.0, apex: 8.8, name: 'WestRampartDoor', glass: false, sill: false, trimGrow: 0.16 },
      { x: 0.0, bottom: 8.6, w: 1.2, spring: 9.3, apex: 9.7, name: 'WestL3WindowA' },
      { x: -4.5, bottom: 8.6, w: 1.2, spring: 9.3, apex: 9.7, name: 'WestL3WindowB' },
    ],
  }, materials);

  // East keep side wall. ry +90: local +X -> -Z
  addWall(keepWalls, 'KeepEastWall', {
    len: 13, h: K.eaveY, t: K.wallT, baseY: 0, x: 6, z: 0.5, ry: Math.PI / 2,
    doors: [
      { x: 1.5, w: 1.4, spring: 1.6, apex: 2.4 },
    ],
    holes: [
      { x: -1.5, bottom: 3.8, w: 1.4, spring: 5.4, apex: 6.2, name: 'EastL2Door', glass: false, sill: false },
      { x: -3.6, bottom: 7.2, w: 1.6, spring: 8.0, apex: 8.8, name: 'EastRampartDoor', glass: false, sill: false, trimGrow: 0.16 },
      { x: 0.0, bottom: 8.6, w: 1.2, spring: 9.3, apex: 9.7, name: 'EastL3WindowA' },
      { x: 4.5, bottom: 8.6, w: 1.2, spring: 9.3, apex: 9.7, name: 'EastL3WindowB' },
    ],
  }, materials);

  // ===== Wing walls =====
  const wingWalls = new THREE.Group();
  wingWalls.name = 'WingWalls';
  structure.add(wingWalls);

  // West wing outer wall, x = -11.5, z -5.2..6.0 (len 11.2, centre 0.4). ry -90: local +X -> +Z
  addWall(wingWalls, 'WingWestOuter', {
    len: 11.2, h: 7.2, t: 0.5, baseY: 0, x: -11.5, z: 0.4, ry: -Math.PI / 2,
    doors: [],
    holes: [
      { x: -2.9, bottom: 1.5, w: 1.4, spring: 2.6, apex: 3.2, name: 'WWOutL1A' },
      { x: 2.1, bottom: 1.5, w: 1.4, spring: 2.6, apex: 3.2, name: 'WWOutL1B' },
      { x: -3.6, bottom: 4.6, w: 1.2, spring: 5.7, apex: 6.3, name: 'WWOutL2A' },
      { x: 0.6, bottom: 4.6, w: 1.2, spring: 5.7, apex: 6.3, name: 'WWOutL2B' },
      { x: 3.8, bottom: 4.6, w: 1.2, spring: 5.7, apex: 6.3, name: 'WWOutL2C' },
    ],
  }, materials);

  addWall(wingWalls, 'WingEastOuter', {
    len: 11.2, h: 7.2, t: 0.5, baseY: 0, x: 11.5, z: 0.4, ry: Math.PI / 2,
    doors: [],
    holes: [
      { x: 2.9, bottom: 1.5, w: 1.4, spring: 2.6, apex: 3.2, name: 'WEOutL1A' },
      { x: -2.1, bottom: 1.5, w: 1.4, spring: 2.6, apex: 3.2, name: 'WEOutL1B' },
      { x: 3.6, bottom: 4.6, w: 1.2, spring: 5.7, apex: 6.3, name: 'WEOutL2A' },
      { x: -0.6, bottom: 4.6, w: 1.2, spring: 5.7, apex: 6.3, name: 'WEOutL2B' },
      { x: -3.8, bottom: 4.6, w: 1.2, spring: 5.7, apex: 6.3, name: 'WEOutL2C' },
    ],
  }, materials);

  // wing front stubs + back walls
  addWall(wingWalls, 'WingFrontWest', {
    len: 1.5, h: 7.2, t: 0.5, baseY: 0, x: -6.75, z: 6.4, ry: 0, doors: [], holes: [],
  }, materials);
  addWall(wingWalls, 'WingFrontEast', {
    len: 1.5, h: 7.2, t: 0.5, baseY: 0, x: 6.75, z: 6.4, ry: 0, doors: [], holes: [],
  }, materials);
  addWall(wingWalls, 'WingBackWest', {
    len: 5.5, h: 7.2, t: 0.5, baseY: 0, x: -8.75, z: -5.2, ry: Math.PI, doors: [], holes: [],
  }, materials);
  addWall(wingWalls, 'WingBackEast', {
    len: 5.5, h: 7.2, t: 0.5, baseY: 0, x: 8.75, z: -5.2, ry: Math.PI, doors: [], holes: [],
  }, materials);

  // ===== Entrance porch with balcony above =====
  const gatehouse = new THREE.Group();
  gatehouse.name = 'Gatehouse';
  structure.add(gatehouse);
  const porchH = 3.5;
  const porchZ = 9.0;
  addBox(gatehouse, 'GateSideWest', 0.5, porchH, 2.0, -3.6, porchH / 2, 8.0, materials.stone);
  addBox(gatehouse, 'GateSideEast', 0.5, porchH, 2.0, 3.6, porchH / 2, 8.0, materials.stone);
  addWall(gatehouse, 'GateFrontWall', {
    len: 7.2, h: porchH, t: 0.5, baseY: 0, x: 0, z: porchZ, ry: 0,
    doors: [{ x: 0, w: 2.6, spring: 1.7, apex: 3.2, trimGrow: 0.26, trimDepth: 0.26 }],
    holes: [
      { x: -2.45, bottom: 1.2, w: 0.85, spring: 2.0, apex: 2.6, name: 'GateWinLowW' },
      { x: 2.45, bottom: 1.2, w: 0.85, spring: 2.0, apex: 2.6, name: 'GateWinLowE' },
    ],
  }, materials);
  addBox(gatehouse, 'GateBalconySlab', 7.7, 0.4, 2.3, 0, porchH + 0.2, 8.0, materials.stone);
  addBox(gatehouse, 'GateBalconyCoping', 7.8, 0.08, 2.4, 0, porchH + 0.44, 8.0, materials.stoneLight);
  addBalustrade(gatehouse, 'GateBalconyFront', { x1: -2.85, z1: 9.1, x2: 2.85, z2: 9.1, y: 3.9, height: 0.92 }, materials);
  addBalustrade(gatehouse, 'GateBalconyWest', { x1: -3.55, z1: 7.1, x2: -3.55, z2: 8.3, y: 3.9, height: 0.92 }, materials);
  addBalustrade(gatehouse, 'GateBalconyEast', { x1: 3.55, z1: 7.1, x2: 3.55, z2: 8.3, y: 3.9, height: 0.92 }, materials);
  addPlanter(gatehouse, 'GateBalconyUrnW', { x: -2.2, y: 3.9, z: 8.1 }, materials);
  addPlanter(gatehouse, 'GateBalconyUrnE', { x: 2.2, y: 3.9, z: 8.1 }, materials);

  // gate corner turrets
  [-1, 1].forEach((s) => {
    const x = 3.55 * s;
    const tag = s > 0 ? 'E' : 'W';
    addCyl(gatehouse, 'GateTurret' + tag, 0.6, 0.66, 5.6, x, 2.8, porchZ, materials.stone, 16);
    addMesh(gatehouse, 'GateTurretRing' + tag, new THREE.TorusGeometry(0.64, 0.08, 5, 14), materials.stoneLight, x, 5.55, porchZ, Math.PI / 2, 0, 0);
    addMesh(gatehouse, 'GateTurretCone' + tag, new THREE.ConeGeometry(0.78, 2.6, 16), materials.roof, x, 6.9, porchZ);
    addCyl(gatehouse, 'GateTurretFinial' + tag, 0.045, 0.045, 0.45, x, 8.35, porchZ, materials.gold, 6);
    addMesh(gatehouse, 'GateTurretBall' + tag, new THREE.SphereGeometry(0.1, 8, 6), materials.gold, x, 8.6, porchZ);
    const win = new THREE.Group();
    win.name = 'GateTurretWindow' + tag;
    win.position.set(x, 4.25, porchZ + 0.66);
    gatehouse.add(win);
    addMesh(win, 'GateTurretWindowGlass' + tag, new THREE.ExtrudeGeometry(archShape(0.36, 0.8, 1.14), {
      depth: 0.04, bevelEnabled: false, curveSegments: 7, steps: 1,
    }), materials.glassDark, 0, 0, 0);
    addMesh(win, 'GateTurretWindowTrim' + tag, new THREE.ExtrudeGeometry(archBandShape(0.54, 0.36, 0.8, 1.25, 1.14), {
      depth: 0.08, bevelEnabled: false, curveSegments: 7, steps: 1,
    }), materials.stoneLight, 0, 0, 0.01);
  });

  // open wooden gate doors just inside the arch
  [-1, 1].forEach((s) => {
    const door = new THREE.Group();
    const tag = s > 0 ? 'E' : 'W';
    door.name = 'GateDoorLeaf' + tag;
    door.position.set(s * 1.32, 0, 8.75);
    door.rotation.y = s * -1.9;
    gatehouse.add(door);
    addBox(door, 'GateDoorPanel' + tag, 1.28, 2.95, 0.12, -s * 0.64, 1.5, 0, materials.woodDark);
    addBox(door, 'GateDoorBrace' + tag, 1.2, 0.1, 0.05, -s * 0.64, 2.2, 0.09, materials.stoneDark, 0, 0, s * 0.5);
    addBox(door, 'GateDoorBrace2' + tag, 1.2, 0.1, 0.05, -s * 0.64, 0.9, 0.09, materials.stoneDark, 0, 0, -s * 0.5);
    addMesh(door, 'GateDoorRing' + tag, new THREE.TorusGeometry(0.09, 0.02, 4, 10), materials.gold, -s * 0.95, 1.45, 0.1);
  });

  // ===== Towers =====
  const towers = new THREE.Group();
  towers.name = 'Towers';
  structure.add(towers);

  const addTowerTop = (group, name, cx, cz, r, shaftTop, coneH, withFlag) => {
    addMesh(group, name + '_CorbelBand', new THREE.TorusGeometry(r + 0.06, 0.12, 8, 28), materials.stoneLight, cx, shaftTop - 0.55, cz, Math.PI / 2, 0, 0);
    addCyl(group, name + '_Eave', r + 0.28, r + 0.28, 0.32, cx, shaftTop - 0.15, cz, materials.stone, 28);
    addMesh(group, name + '_Cone', new THREE.ConeGeometry(r + 0.32, coneH, 28), materials.roof, cx, shaftTop + coneH / 2, cz);
    addMesh(group, name + '_ConeTrim', new THREE.TorusGeometry(r + 0.32, 0.075, 6, 28), materials.roofDark, cx, shaftTop + 0.02, cz, Math.PI / 2, 0, 0);
    addCyl(group, name + '_FinialStem', 0.06, 0.09, 0.55, cx, shaftTop + coneH + 0.24, cz, materials.gold, 8);
    addMesh(group, name + '_FinialBall', new THREE.SphereGeometry(0.16, 12, 10), materials.gold, cx, shaftTop + coneH + 0.58, cz);
    addMesh(group, name + '_FinialSpike', new THREE.ConeGeometry(0.06, 0.45, 8), materials.gold, cx, shaftTop + coneH + 0.98, cz);
    if (withFlag) {
      addFlag(group, name + '_Flag', { x: cx, y: shaftTop + coneH + 0.9, z: cz, ry: 0.4 }, materials);
    }
  };

  const addTowerWindows = (group, name, cx, cz, r, levels, baseAngle) => {
    const base = baseAngle || 0;
    levels.forEach((level, li) => {
      [-1, 1].forEach((s, si) => {
        const angle = base + s * 0.62;
        const wx = cx + Math.sin(angle) * (r - 0.02);
        const wz = cz + Math.cos(angle) * (r - 0.02);
        const win = new THREE.Group();
        win.name = name + '_Win' + li + '_' + si;
        win.position.set(wx, level, wz);
        win.rotation.y = angle;
        group.add(win);
        addMesh(win, name + '_WinGlass' + li + '_' + si, new THREE.ExtrudeGeometry(archShape(0.62, 1.05, 1.5), {
          depth: 0.05, bevelEnabled: false, curveSegments: 7, steps: 1,
        }), materials.glassDark, 0, 0, 0);
        addMesh(win, name + '_WinTrim' + li + '_' + si, new THREE.ExtrudeGeometry(archBandShape(0.88, 0.62, 1.05, 1.65, 1.5), {
          depth: 0.1, bevelEnabled: false, curveSegments: 7, steps: 1,
        }), materials.stoneLight, 0, 0, 0.01);
        addBox(win, name + '_WinSill' + li + '_' + si, 1.0, 0.1, 0.18, 0, -0.04, 0.03, materials.stoneLight);
      });
    });
  };

  // Front towers (front-left is hollow with spiral stair)
  const ft = K.frontTower;
  const ftDoorArc = { a0: Math.PI / 2 - 0.38, a1: Math.PI / 2 + 0.38 };
  const ftRest = { a0: ftDoorArc.a1, a1: ftDoorArc.a0 + Math.PI * 2 };
  const ftY0 = K.baseY;
  const ftY1 = ft.shaft;
  const ftBands = [
    [ftY0, 3.8], [6.2, 7.2], [9.4, ftY1],
  ];
  [-1, 1].forEach((s) => {
    const cx = ft.x * s;
    const cz = ft.z;
    const name = s < 0 ? 'FrontTowerWest' : 'FrontTowerEast';
    // plinth
    addCyl(towers, name + '_Plinth', ft.r + 0.22, ft.r + 0.3, 1.45, cx, K.baseY + 0.72, cz, materials.stone, 28);
    addMesh(towers, name + '_PlinthCap', new THREE.TorusGeometry(ft.r + 0.28, 0.1, 8, 28), materials.stoneLight, cx, 1.02, cz, Math.PI / 2, 0, 0);

    if (s > 0) {
      // solid tower
      addCyl(towers, name + '_Shaft', ft.r, ft.r, ftY1 - K.baseY, cx, (ftY1 + K.baseY) / 2, cz, materials.stone, 32);
    } else {
      // hollow stair tower: full ring except the door arc, plus bands in the door arc
      const ringMesh = (suffix, a0, a1, y0, y1) => {
        const geo = ringBandGeometry(ft.r, ft.r - 0.4, a0, a1, y1 - y0);
        addMesh(towers, name + '_' + suffix, geo, materials.stone, cx, y0, cz);
      };
      ringMesh('RingMain', ftRest.a0, ftRest.a1, ftY0, ftY1);
      ftBands.forEach((band, i) => {
        if (band[1] - band[0] > 0.02) ringMesh('RingDoorBand' + i, ftDoorArc.a0, ftDoorArc.a1, band[0], band[1]);
      });
      // string courses on the ring
      [3.8, 7.2, 10.6, 13.4].forEach((y, i) => {
        addMesh(towers, name + '_Course' + i, new THREE.TorusGeometry(ft.r + 0.03, 0.06, 6, 32), materials.stoneLight, cx, y, cz, Math.PI / 2, 0, 0);
      });
      // door surrounds on the south face
      const doorPanel = (suffix, bottom, panelH) => {
        const g = new THREE.Group();
        g.name = name + '_' + suffix;
        g.position.set(cx, bottom, cz - ft.r + 0.12);
        g.rotation.y = Math.PI;
        towers.add(g);
        const geo = wallGeometry(2.75, panelH, 0.8, [{ x: 0, w: 1.6, spring: 1.3, apex: 2.2 }], []);
        addMesh(g, name + '_' + suffix + '_Stone', geo, materials.stoneLight, 0, 0, 0);
        addBox(g, name + '_' + suffix + '_Lintel', 2.1, 0.16, 0.86, 0, 2.42, 0, materials.stone);
      };
      doorPanel('DoorL2', 3.8, 3.0);
      doorPanel('DoorTop', 7.2, 3.0);
    }

    addTowerTop(towers, name, cx, cz, ft.r, ftY1, ft.cone, true);
    addTowerWindows(towers, name, cx, cz, ft.r, [2.0, 5.0, 8.6, 12.2]);
  });

  // Rear towers (solid, lower)
  const rt = K.rearTower;
  [-1, 1].forEach((s) => {
    const cx = rt.x * s;
    const cz = rt.z;
    const name = s < 0 ? 'RearTowerWest' : 'RearTowerEast';
    addCyl(towers, name + '_Plinth', rt.r + 0.2, rt.r + 0.26, 1.2, cx, K.baseY + 0.6, cz, materials.stone, 24);
    addCyl(towers, name + '_Shaft', rt.r, rt.r, rt.shaft - K.baseY, cx, (rt.shaft + K.baseY) / 2, cz, materials.stone, 28);
    [3.8, 7.2, 10.2].forEach((y, i) => {
      addMesh(towers, name + '_Course' + i, new THREE.TorusGeometry(rt.r + 0.03, 0.055, 6, 28), materials.stoneLight, cx, y, cz, Math.PI / 2, 0, 0);
    });
    addTowerTop(towers, name, cx, cz, rt.r, rt.shaft, rt.cone, true);
    addTowerWindows(towers, name, cx, cz, rt.r, [2.0, 5.6, 9.2], Math.PI);
  });

  // spiral stair inside front-left tower
  const spiral = new THREE.Group();
  spiral.name = 'SpiralStair';
  interior.add(spiral);
  const spCx = -ft.x;
  const spCz = ft.z;
  const spCenter = [spCx, spCz];
  const stepCount = 20;
  const stepRise = 3.4 / stepCount;
  const stepSpan = (Math.PI * 2) / stepCount;
  const startAngle = Math.PI / 2;
  addCyl(spiral, 'SpiralNewel', 0.3, 0.3, 3.9, spCx, K.l2Floor + 1.9, spCz, materials.stoneDark, 16);
  for (let i = 0; i < stepCount; i += 1) {
    const a0 = startAngle + i * stepSpan;
    const a1 = a0 + stepSpan;
    const top = K.l2Floor + (i + 1) * stepRise;
    const geo = ringSectorGeometry(0.3, 1.72, a0, a1, 0.26);
    addMesh(spiral, 'SpiralStep' + i, geo, materials.stoneLight, spCx, top - 0.26, spCz);
  }
  // handrail posts + rail
  for (let i = 0; i <= stepCount; i += 2) {
    const a = startAngle + i * stepSpan;
    const px = spCx + Math.cos(a) * 1.62;
    const pz = spCz - Math.sin(a) * 1.62;
    const baseY = K.l2Floor + Math.max(0.05, i * stepRise);
    addCyl(spiral, 'SpiralPost' + i, 0.035, 0.035, 0.95, px, baseY + 0.475, pz, materials.gold, 6);
    if (i + 2 <= stepCount) {
      const a2 = startAngle + (i + 2) * stepSpan;
      const qx = spCx + Math.cos(a2) * 1.62;
      const qz = spCz - Math.sin(a2) * 1.62;
      const baseY2 = K.l2Floor + Math.max(0.05, (i + 2) * stepRise);
      addCylBetween(spiral, 'SpiralRail' + i, [px, baseY + 0.95, pz], [qx, baseY2 + 0.95, qz], 0.035, materials.gold, 6);
    }
  }
  addMesh(spiral, 'SpiralTopLanding', ringSectorGeometry(0.3, 1.75, 0.75, 1.6, 0.24), materials.stoneLight, spCx, K.l2Floor + 3.16, spCz);
  addCyl(spiral, 'StairTowerFloorL1', 2.05, 2.05, 0.2, spCx, -0.1, spCz, materials.stoneDark, 28);
  addCyl(spiral, 'StairTowerFloorL2', 1.95, 1.95, 0.4, spCx, K.l2Floor - 0.2, spCz, materials.stone, 28);

  // ===== Roofs =====
  const roofs = new THREE.Group();
  roofs.name = 'Roofs';
  structure.add(roofs);
  const ridgeY = K.ridgeY;
  const eaveY = K.eaveY;
  const halfSpan = 6.9;
  const slopeAngle = Math.atan2(ridgeY - eaveY, halfSpan);
  const slopeLen = Math.hypot(ridgeY - eaveY, halfSpan);
  [-1, 1].forEach((s) => {
    const midX = s * halfSpan / 2;
    const midY = (ridgeY + eaveY) / 2;
    addBox(roofs, 'KeepRoofSlope' + (s > 0 ? 'E' : 'W'), slopeLen, 0.3, 14.2, midX, midY, 0.5, materials.roof, 0, 0, s * -slopeAngle);
    addBox(roofs, 'KeepRoofLining' + (s > 0 ? 'E' : 'W'), slopeLen - 0.3, 0.05, 13.8, midX, midY - 0.18, 0.5, materials.wood, 0, 0, s * -slopeAngle);
  });
  addBox(roofs, 'KeepRidge', 0.5, 0.5, 14.3, 0, ridgeY + 0.08, 0.5, materials.roofDark, 0, 0, Math.PI / 4);
  addBox(roofs, 'KeepEaveFasciaW', 0.4, 0.45, 14.2, -halfSpan, eaveY - 0.1, 0.5, materials.stoneLight);
  addBox(roofs, 'KeepEaveFasciaE', 0.4, 0.45, 14.2, halfSpan, eaveY - 0.1, 0.5, materials.stoneLight);

  // gable triangles (with rose window hole at the front)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-6, 0);
  gableShape.lineTo(6, 0);
  gableShape.lineTo(0, ridgeY - eaveY);
  gableShape.closePath();
  const rose = new THREE.Path();
  rose.absarc(0, 2.2, 1.0, 0, Math.PI * 2, true);
  gableShape.holes.push(rose);
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.5, bevelEnabled: false, curveSegments: 10, steps: 1 });
  gableGeo.translate(0, 0, -0.25);
  addMesh(roofs, 'KeepGableFront', gableGeo, materials.stone, 0, eaveY, K.keepFront);
  const gableBackShape = new THREE.Shape();
  gableBackShape.moveTo(-6, 0);
  gableBackShape.lineTo(6, 0);
  gableBackShape.lineTo(0, ridgeY - eaveY);
  gableBackShape.closePath();
  const roseBack = new THREE.Path();
  roseBack.absarc(0, 2.2, 0.55, 0, Math.PI * 2, true);
  gableBackShape.holes.push(roseBack);
  const gableBackGeo = new THREE.ExtrudeGeometry(gableBackShape, { depth: 0.5, bevelEnabled: false, curveSegments: 16, steps: 1 });
  gableBackGeo.translate(0, 0, -0.25);
  addMesh(roofs, 'KeepGableBack', gableBackGeo, materials.stone, 0, eaveY, K.keepBack);
  addMesh(roofs, 'RoseBackGlass', new THREE.CylinderGeometry(0.55, 0.55, 0.05, 20), materials.glass, 0, eaveY + 2.2, K.keepBack - 0.18, Math.PI / 2, 0, 0);
  addMesh(roofs, 'RoseBackRing', new THREE.TorusGeometry(0.58, 0.07, 5, 22), materials.stoneLight, 0, eaveY + 2.2, K.keepBack - 0.31);
  addCylBetween(roofs, 'RoseBackSpokeA', [0, eaveY + 1.65, K.keepBack - 0.32], [0, eaveY + 2.75, K.keepBack - 0.32], 0.035, materials.stoneLight, 5);
  addCylBetween(roofs, 'RoseBackSpokeB', [-0.55, eaveY + 2.2, K.keepBack - 0.32], [0.55, eaveY + 2.2, K.keepBack - 0.32], 0.035, materials.stoneLight, 5);
  addBox(roofs, 'BackStringCourse', 12.05, 0.18, 0.14, 0, 7.35, K.keepBack - 0.27, materials.stoneLight);
  addBox(roofs, 'BackCornice', 12.4, 0.26, 0.55, 0, 10.03, K.keepBack - 0.24, materials.stoneLight);

  // rose window: glass disc + gold ring + spokes
  addMesh(roofs, 'RoseGlass', new THREE.CylinderGeometry(1.0, 1.0, 0.06, 28), materials.glass, 0, eaveY + 2.2, K.keepFront + 0.06, Math.PI / 2, 0, 0);
  addMesh(roofs, 'RoseRing', new THREE.TorusGeometry(1.02, 0.1, 8, 32), materials.stoneLight, 0, eaveY + 2.2, K.keepFront + 0.31);
  addMesh(roofs, 'RoseRingInner', new THREE.TorusGeometry(0.42, 0.05, 6, 24), materials.gold, 0, eaveY + 2.2, K.keepFront + 0.33);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    addCylBetween(roofs, 'RoseSpoke' + i,
      [Math.cos(a) * 0.4, eaveY + 2.2 + Math.sin(a) * 0.4, K.keepFront + 0.33],
      [Math.cos(a) * 1.0, eaveY + 2.2 + Math.sin(a) * 1.0, K.keepFront + 0.33], 0.045, materials.stoneLight, 6);
  }

  // gable barge boards
  [-1, 1].forEach((s) => {
    const zFront = K.keepFront + 0.28;
    addBox(roofs, 'BargeFront' + (s > 0 ? 'E' : 'W'), slopeLen, 0.16, 0.18, s * halfSpan / 2, (ridgeY + eaveY) / 2 - 0.05, zFront, materials.stoneLight, 0, 0, s * -slopeAngle);
    addBox(roofs, 'BargeBack' + (s > 0 ? 'E' : 'W'), slopeLen, 0.16, 0.18, s * halfSpan / 2, (ridgeY + eaveY) / 2 - 0.05, K.keepBack - 0.28, materials.stoneLight, 0, 0, s * -slopeAngle);
  });

  // roof dormers
  [-3.4, 3.4].forEach((dx, i) => {
    const y = ridgeY - (Math.abs(dx) / halfSpan) * (ridgeY - eaveY);
    const g = new THREE.Group();
    g.name = 'Dormer' + i;
    g.position.set(dx, y + 0.25, 4.6);
    roofs.add(g);
    addBox(g, 'DormerBody' + i, 1.5, 1.5, 1.2, 0, 0.55, 0, materials.stone);
    addBox(g, 'DormerFace' + i, 1.3, 0.8, 0.12, 0, 0.62, 0.62, materials.stoneLight);
    addMesh(g, 'DormerGlass' + i, new THREE.ExtrudeGeometry(archShape(0.6, 0.5, 0.72), {
      depth: 0.05, bevelEnabled: false, curveSegments: 7, steps: 1,
    }), materials.glass, 0, 0.32, 0.66);
    addBox(g, 'DormerRoofA' + i, 1.0, 0.14, 1.4, -0.4, 1.5, 0, materials.roofDark, 0, 0, -0.55);
    addBox(g, 'DormerRoofB' + i, 1.0, 0.14, 1.4, 0.4, 1.5, 0, materials.roofDark, 0, 0, 0.55);
  });

  // ===== Ramparts (walkable wing roofs) =====
  const ramparts = new THREE.Group();
  ramparts.name = 'Ramparts';
  structure.add(ramparts);
  addCrenellatedParapet(ramparts, 'RampartWestOuter', {
    x1: -11.25, z1: -5.2, x2: -11.25, z2: 5.0, y: K.l3Floor, height: 1.0, thick: 0.42,
  }, materials);
  addCrenellatedParapet(ramparts, 'RampartEastOuter', {
    x1: 11.25, z1: -5.2, x2: 11.25, z2: 5.0, y: K.l3Floor, height: 1.0, thick: 0.42,
  }, materials);
  addCrenellatedParapet(ramparts, 'RampartWestFront', {
    x1: -6.05, z1: 6.15, x2: -7.45, z2: 6.15, y: K.l3Floor, height: 1.0, thick: 0.42,
  }, materials);
  addCrenellatedParapet(ramparts, 'RampartEastFront', {
    x1: 6.05, z1: 6.15, x2: 7.45, z2: 6.15, y: K.l3Floor, height: 1.0, thick: 0.42,
  }, materials);
  addCrenellatedParapet(ramparts, 'RampartWestBack', {
    x1: -6.05, z1: -5.0, x2: -7.75, z2: -5.0, y: K.l3Floor, height: 1.0, thick: 0.42,
  }, materials);
  addCrenellatedParapet(ramparts, 'RampartEastBack', {
    x1: 6.05, z1: -5.0, x2: 7.75, z2: -5.0, y: K.l3Floor, height: 1.0, thick: 0.42,
  }, materials);

  // ===== Terrace balustrades =====
  const terrace = new THREE.Group();
  terrace.name = 'Terrace';
  structure.add(terrace);
  addBalustrade(terrace, 'TerraceWest', { x1: -4.55, z1: 9.05, x2: -4.55, z2: 12.55, y: 0, height: 0.95 }, materials);
  addBalustrade(terrace, 'TerraceEast', { x1: 4.55, z1: 9.05, x2: 4.55, z2: 12.55, y: 0, height: 0.95 }, materials);
  addBalustrade(terrace, 'TerraceFrontW', { x1: -4.55, z1: 12.55, x2: -2.65, z2: 12.55, y: 0, height: 0.95 }, materials);
  addBalustrade(terrace, 'TerraceFrontE', { x1: 2.65, z1: 12.55, x2: 4.55, z2: 12.55, y: 0, height: 0.95 }, materials);
  addPlanter(terrace, 'TerraceUrnW', { x: -3.7, y: 0, z: 11.9 }, materials);
  addPlanter(terrace, 'TerraceUrnE', { x: 3.7, y: 0, z: 11.9 }, materials);

  // ===== Interior stairs (grand straight stair) =====
  const stairs = new THREE.Group();
  stairs.name = 'GrandStair';
  interior.add(stairs);
  const stairSteps = 22;
  const stairRise = 3.8 / stairSteps;
  const stairTread = 0.3;
  const stairStartX = 4.4;
  const stairZ0 = -4.4;
  const stairWidth = 2.2;
  for (let i = 0; i < stairSteps; i += 1) {
    const x1 = stairStartX - stairTread * (i + 1);
    const top = (i + 1) * stairRise;
    addBox(stairs, 'GrandStairStep' + i, stairTread + 0.01, top, stairWidth, x1 + stairTread / 2, top / 2, stairZ0 + stairWidth / 2, materials.stoneLight);
    addBox(stairs, 'GrandStairCarpet' + i, stairTread, 0.02, 1.4, x1 + stairTread / 2, top + 0.01, stairZ0 + stairWidth / 2, materials.carpet);
  }
  // solid balustrade wall on the hall side
  addBox(stairs, 'StairBalustradeWall', 7.3, 1.05, 0.28, 1.1, 2.6, stairZ0 + stairWidth + 0.14, materials.stoneLight, 0, 0, -Math.atan2(3.8, 6.6));
  addBox(stairs, 'StairHandrail', 7.5, 0.16, 0.34, 1.1, 3.2, stairZ0 + stairWidth + 0.14, materials.stone, 0, 0, -Math.atan2(3.8, 6.6));
  addBox(stairs, 'StairNewelBase', 0.5, 1.2, 0.5, 4.55, 0.6, stairZ0 + stairWidth + 0.14, materials.stoneLight);
  addMesh(stairs, 'StairNewelBall', new THREE.SphereGeometry(0.28, 12, 10), materials.stoneLight, 4.55, 1.34, stairZ0 + stairWidth + 0.14);

  // ===== Gallery railings =====
  const gallery = new THREE.Group();
  gallery.name = 'Gallery';
  interior.add(gallery);
  addBalustrade(gallery, 'GalleryVoidBack', { x1: -4.55, z1: -0.65, x2: 4.55, z2: -0.65, y: K.l2Floor, height: 0.95 }, materials);
  addBalustrade(gallery, 'GalleryVoidWest', { x1: -4.55, z1: -0.65, x2: -4.55, z2: 6.15, y: K.l2Floor, height: 0.95 }, materials);
  addBalustrade(gallery, 'GalleryVoidEast', { x1: 4.55, z1: -0.65, x2: 4.55, z2: 6.15, y: K.l2Floor, height: 0.95 }, materials);
  addBalustrade(gallery, 'GalleryVoidFront', { x1: -4.55, z1: 6.15, x2: 4.55, z2: 6.15, y: K.l2Floor, height: 0.95 }, materials);
  addBalustrade(gallery, 'StairWellFront', { x1: -2.2, z1: -2.0, x2: 4.4, z2: -2.0, y: K.l2Floor, height: 0.95 }, materials);
  addBalustrade(gallery, 'StairWellEast', { x1: 4.4, z1: -4.6, x2: 4.4, z2: -2.0, y: K.l2Floor, height: 0.95 }, materials);

  // facade trim: front string course, cornice, corner pilasters
  const facadeTrim = new THREE.Group();
  facadeTrim.name = 'FacadeTrim';
  structure.add(facadeTrim);
  addBox(facadeTrim, 'FrontStringCourse', 12.05, 0.18, 0.14, 0, 7.35, 7.27, materials.stoneLight);
  addBox(facadeTrim, 'FrontCornice', 12.4, 0.26, 0.55, 0, 10.03, 7.24, materials.stoneLight);
  addBox(facadeTrim, 'FrontPilasterW', 0.24, 10.0, 0.14, -5.88, 5.0, 7.27, materials.stoneLight);
  addBox(facadeTrim, 'FrontPilasterE', 0.24, 10.0, 0.14, 5.88, 5.0, 7.27, materials.stoneLight);
  addBox(facadeTrim, 'WingStringW', 0.14, 0.16, 11.1, -11.27, 4.1, 0.4, materials.stoneLight);
  addBox(facadeTrim, 'WingStringE', 0.14, 0.16, 11.1, 11.27, 4.1, 0.4, materials.stoneLight);
  // balcony door leaves
  [-1, 1].forEach((s) => {
    const leaf = new THREE.Group();
    leaf.name = 'BalconyDoorLeaf' + (s > 0 ? 'E' : 'W');
    leaf.position.set(s * 0.86, 3.82, 7.1);
    leaf.rotation.y = s * 1.25;
    facadeTrim.add(leaf);
    addBox(leaf, 'BalconyDoorPanel' + (s > 0 ? 'E' : 'W'), 0.84, 2.0, 0.08, -s * 0.42, 1.0, 0, materials.woodDark);
    addBox(leaf, 'BalconyDoorBrace' + (s > 0 ? 'E' : 'W'), 0.78, 0.08, 0.04, -s * 0.42, 1.5, 0.06, materials.stoneDark, 0, 0, s * 0.5);
    addMesh(leaf, 'BalconyDoorRing' + (s > 0 ? 'E' : 'W'), new THREE.TorusGeometry(0.06, 0.015, 4, 10), materials.gold, -s * 0.7, 1.0, 0.07);
  });

  // ===== Interior trim: plinths, pilasters, beams =====
  const trim = new THREE.Group();
  trim.name = 'InteriorTrim';
  interior.add(trim);
  // hall plinth strips
  addBox(trim, 'HallPlinthW', 0.08, 0.3, 12.6, -5.72, 0.15, 0.5, materials.stoneDark);
  addBox(trim, 'HallPlinthE', 0.08, 0.3, 12.6, 5.72, 0.15, 0.5, materials.stoneDark);
  addBox(trim, 'HallPlinthBack', 11.4, 0.3, 0.08, 0, 0.15, -5.72, materials.stoneDark);
  addBox(trim, 'HallPlinthFront', 11.4, 0.3, 0.08, 0, 0.15, 6.72, materials.stoneDark);
  // hall pilasters
  [-5.68, 5.68].forEach((x, si) => {
    for (let i = 0; i < 4; i += 1) {
      const z = -4.0 + i * 3.0;
      addBox(trim, 'HallPilaster' + si + '_' + i, 0.22, 3.3, 0.5, x, 1.65, z, materials.stoneLight);
      addBox(trim, 'HallPilasterCap' + si + '_' + i, 0.3, 0.16, 0.6, x, 3.34, z, materials.stoneLight);
    }
  });
  // hall tie beams at L2 ceiling
  for (let i = 0; i < 5; i += 1) {
    addBox(trim, 'HallTieBeam' + i, 11.5, 0.28, 0.3, 0, K.l2Ceil - 0.14, -5.2 + i * 2.9, materials.woodDark);
  }
  // L3 roof rafters
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 5; i += 1) {
      const z = -5.0 + i * 2.8;
      addBox(trim, 'RoofRafter' + (s > 0 ? 'E' : 'W') + i, slopeLen - 0.4, 0.14, 0.16, s * halfSpan / 2, (ridgeY + eaveY) / 2 - 0.24, z, materials.wood, 0, 0, s * -slopeAngle);
    }
  });
  // L3 partition wall with door
  addWall(trim, 'L3Partition', {
    len: 11.5, h: 2.7, t: 0.3, baseY: K.l3Floor, x: 0, z: -0.5, ry: 0,
    doors: [{ x: 2.6, w: 1.5, spring: 1.5, apex: 2.2 }],
    holes: [],
  }, materials);

  // ===== Windows curtains / interior door frames handled per room =====
  // Hall banners and sconces
  const hallDecor = new THREE.Group();
  hallDecor.name = 'GreatHallDecor';
  furnishing.add(hallDecor);
  addBanner(hallDecor, 'HallBannerW1', { x: -5.55, y: 2.6, z: 0.0, ry: Math.PI / 2, w: 1.1, h: 2.3 }, materials);
  addBanner(hallDecor, 'HallBannerW2', { x: -5.55, y: 2.6, z: 3.2, ry: Math.PI / 2, w: 1.1, h: 2.3 }, materials);
  addBanner(hallDecor, 'HallBannerE1', { x: 5.55, y: 2.6, z: 0.0, ry: -Math.PI / 2, w: 1.1, h: 2.3 }, materials);
  addBanner(hallDecor, 'HallBannerE2', { x: 5.55, y: 2.6, z: 3.2, ry: -Math.PI / 2, w: 1.1, h: 2.3 }, materials);
  addWallLantern(hallDecor, 'HallSconceW1', { x: -5.7, y: 2.3, z: 1.4, ry: Math.PI / 2 }, materials);
  addWallLantern(hallDecor, 'HallSconceW2', { x: -5.7, y: 2.3, z: 4.6, ry: Math.PI / 2 }, materials);
  addWallLantern(hallDecor, 'HallSconceE1', { x: 5.7, y: 2.3, z: 1.4, ry: -Math.PI / 2 }, materials);
  addWallLantern(hallDecor, 'HallSconceE2', { x: 5.7, y: 2.3, z: 4.6, ry: -Math.PI / 2 }, materials);
  addWallLantern(hallDecor, 'HallSconceBack1', { x: -4.4, y: 2.3, z: -5.7, ry: 0 }, materials);
  addWallLantern(hallDecor, 'HallSconceBack2', { x: 4.4, y: 2.3, z: -5.7, ry: 0 }, materials);
  addChandelier(hallDecor, 'HallChandelier', { x: 0, y: 4.7, z: 2.6, ceilY: K.l2Ceil - 0.2 }, materials);
  addPlanter(hallDecor, 'HallUrnW', { x: -2.3, y: 0, z: 6.25 }, materials);
  addPlanter(hallDecor, 'HallUrnE', { x: 2.3, y: 0, z: 6.25 }, materials);
  addBench(hallDecor, 'HallBenchW', { x: -5.1, y: 0, z: -1.2, ry: Math.PI / 2, w: 2.0 }, materials);
  addBench(hallDecor, 'HallBenchE', { x: 5.1, y: 0, z: -1.2, ry: -Math.PI / 2, w: 2.0 }, materials);
  addRug(hallDecor, 'HallCarpet', { x: 0, y: 0.0, z: 2.4, w: 2.8, d: 7.2 }, materials);

  // gate exterior banners + lanterns + crest
  addBanner(decor, 'GateBannerW', { x: -2.6, y: 3.95, z: 7.28, ry: 0, w: 0.8, h: 1.9 }, materials);
  addBanner(decor, 'GateBannerE', { x: 2.6, y: 3.95, z: 7.28, ry: 0, w: 0.8, h: 1.9 }, materials);
  addWallLantern(decor, 'GateLanternW', { x: -1.65, y: 2.35, z: 9.28, ry: 0 }, materials);
  addWallLantern(decor, 'GateLanternE', { x: 1.65, y: 2.35, z: 9.28, ry: 0 }, materials);
  addMesh(decor, 'GateCrest', new THREE.ExtrudeGeometry(starShape(0.42, 0.18, 5), {
    depth: 0.08, bevelEnabled: false, steps: 1,
  }), materials.gold, 0, 6.8, 7.3);
  addMesh(decor, 'GateCrestRing', new THREE.TorusGeometry(0.52, 0.055, 5, 20), materials.stoneLight, 0, 6.8, 7.29);

  // rampart props
  [-1, 1].forEach((s) => {
    addBrazier(ramparts, 'RampartBrazier' + (s > 0 ? 'E' : 'W'), { x: s * 10.5, y: K.l3Floor, z: 0.8 }, materials);
    addPlanter(ramparts, 'RampartUrn' + (s > 0 ? 'E' : 'W'), { x: s * 7.2, y: K.l3Floor, z: -3.8 }, materials);
    addFlag(ramparts, 'RampartFlag' + (s > 0 ? 'E' : 'W'), { x: s * 11.0, y: K.l3Floor, z: -4.4, ry: 0.6 }, materials);
  });

  // ===== Library (west wing, L2) =====
  const library = new THREE.Group();
  library.name = 'Library';
  furnishing.add(library);
  addRug(library, 'LibraryRug', { x: -8.5, y: K.l2Floor, z: -0.2, w: 4.4, d: 3.4 }, materials);
  addTable(library, 'LibraryTable', { x: -8.5, y: K.l2Floor, z: -0.2, w: 2.4, d: 1.1, h: 0.76 }, materials);
  addChair(library, 'LibraryChairA', { x: -8.5, y: K.l2Floor, z: 0.85, ry: Math.PI }, materials);
  addChair(library, 'LibraryChairB', { x: -8.5, y: K.l2Floor, z: -1.25, ry: 0 }, materials);
  addChair(library, 'LibraryChairC', { x: -9.9, y: K.l2Floor, z: -0.2, ry: Math.PI / 2 }, materials);
  addChair(library, 'LibraryChairD', { x: -7.1, y: K.l2Floor, z: -0.2, ry: -Math.PI / 2 }, materials);
  addBookshelf(library, 'LibraryShelfA', { x: -11.1, y: K.l2Floor, z: -3.7, ry: Math.PI / 2, w: 1.8, h: 2.0 }, materials);
  addBookshelf(library, 'LibraryShelfB', { x: -11.1, y: K.l2Floor, z: -1.8, ry: Math.PI / 2, w: 1.8, h: 2.0 }, materials);
  addBookshelf(library, 'LibraryShelfC', { x: -11.1, y: K.l2Floor, z: 0.1, ry: Math.PI / 2, w: 1.8, h: 2.0 }, materials);
  addGlobe(library, 'LibraryGlobe', { x: -6.8, y: K.l2Floor, z: 3.1 }, materials);
  addCurtain(library, 'LibraryCurtainA', { x: -11.2, y: K.l2Floor, z: 1.0, ry: Math.PI / 2, w: 1.4 }, materials);
  addCurtain(library, 'LibraryCurtainB', { x: -11.2, y: K.l2Floor, z: 4.2, ry: Math.PI / 2, w: 1.2 }, materials);
  addTable(library, 'LibrarySideTable', { x: -6.5, y: K.l2Floor, z: -3.8, w: 1.1, d: 0.6, h: 0.72 }, materials);
  addCyl(library, 'LibraryCandle', 0.05, 0.05, 0.26, -6.5, K.l2Floor + 0.85, -3.8, materials.stoneLight, 8);
  addMesh(library, 'LibraryCandleFlame', new THREE.ConeGeometry(0.04, 0.12, 8), materials.flame, -6.5, K.l2Floor + 1.04, -3.8);
  addWallLantern(library, 'LibraryLanternA', { x: -6.25, y: K.l2Floor + 2.2, z: 4.4, ry: -Math.PI / 2 }, materials);
  addWallLantern(library, 'LibraryLanternB', { x: -11.2, y: K.l2Floor + 2.2, z: -2.6, ry: Math.PI / 2 }, materials);

  // ===== Lounge (east wing, L2) =====
  const lounge = new THREE.Group();
  lounge.name = 'Lounge';
  furnishing.add(lounge);
  addRug(lounge, 'LoungeRug', { x: 9.2, y: K.l2Floor, z: -1.4, w: 3.8, d: 3.4 }, materials);
  addFireplace(lounge, 'LoungeFireplace', { x: 11.05, y: K.l2Floor, z: -1.4, ry: -Math.PI / 2 }, materials);
  addSofa(lounge, 'LoungeSofa', { x: 7.9, y: K.l2Floor, z: -1.4, ry: Math.PI / 2, w: 2.2 }, materials);
  addArmchair(lounge, 'LoungeChairA', { x: 9.4, y: K.l2Floor, z: 0.7, ry: Math.PI }, materials);
  addArmchair(lounge, 'LoungeChairB', { x: 9.4, y: K.l2Floor, z: -3.5, ry: 0 }, materials);
  addTable(lounge, 'LoungeLowTable', { x: 9.4, y: K.l2Floor, z: -1.4, w: 1.5, d: 0.9, h: 0.46 }, materials);
  addTable(lounge, 'LoungeSideboard', { x: 10.9, y: K.l2Floor, z: 2.9, ry: -Math.PI / 2, w: 1.6, d: 0.5, h: 0.86 }, materials);
  addCurtain(lounge, 'LoungeCurtainA', { x: 11.2, y: K.l2Floor, z: 4.2, ry: -Math.PI / 2, w: 1.2 }, materials);
  addWallLantern(lounge, 'LoungeLanternA', { x: 6.25, y: K.l2Floor + 2.2, z: 3.6, ry: Math.PI / 2 }, materials);
  addWallLantern(lounge, 'LoungeLanternB', { x: 11.2, y: K.l2Floor + 2.2, z: 3.9, ry: -Math.PI / 2 }, materials);

  // ===== Storage (west wing, L1) =====
  const storage = new THREE.Group();
  storage.name = 'Storage';
  furnishing.add(storage);
  addBox(storage, 'StorageShelfFrame', 0.14, 2.0, 0.14, -11.2, 1.0, -3.6, materials.woodDark);
  addBox(storage, 'StorageShelfFrame2', 0.14, 2.0, 0.14, -9.5, 1.0, -3.6, materials.woodDark);
  addBox(storage, 'StorageShelfBoardA', 1.8, 0.08, 0.5, -10.35, 1.2, -3.6, materials.wood);
  addBox(storage, 'StorageShelfBoardB', 1.8, 0.08, 0.5, -10.35, 1.9, -3.6, materials.wood);
  addCrate(storage, 'CrateA', { x: -10.2, y: 0, z: -1.2, ry: 0.2, s: 0.8 }, materials);
  addCrate(storage, 'CrateB', { x: -9.4, y: 0, z: -1.8, ry: -0.35, s: 0.62 }, materials);
  addCrate(storage, 'CrateC', { x: -10.3, y: 0, z: -1.1, ry: 0.1, s: 0.55 }, materials);
  addBarrel(storage, 'BarrelA', { x: -10.6, y: 0, z: 1.3, ry: 0.3 }, materials);
  addBarrel(storage, 'BarrelB', { x: -9.9, y: 0, z: 1.7, ry: -0.2 }, materials);
  addBarrel(storage, 'BarrelC', { x: -10.9, y: 0.72, z: 1.3, ry: 0.8 }, materials);
  addWallLantern(storage, 'StorageLantern', { x: -6.3, y: 2.3, z: 2.9, ry: -Math.PI / 2 }, materials);

  // ===== Guard room (east wing, L1) =====
  const guard = new THREE.Group();
  guard.name = 'GuardRoom';
  furnishing.add(guard);
  addTable(guard, 'GuardTable', { x: 8.8, y: 0, z: -0.8, w: 1.9, d: 1.0, h: 0.74 }, materials);
  addBench(guard, 'GuardBenchA', { x: 8.8, y: 0, z: 0.4, ry: Math.PI, w: 1.8 }, materials);
  addBench(guard, 'GuardBenchB', { x: 8.8, y: 0, z: -2.0, ry: 0, w: 1.8 }, materials);
  addChair(guard, 'GuardChair', { x: 10.0, y: 0, z: -0.8, ry: Math.PI / 2 }, materials);
  addWeaponRack(guard, 'GuardRack', { x: 11.2, y: 0, z: -3.4, ry: -Math.PI / 2 }, materials);
  addCrate(guard, 'GuardCrateA', { x: 10.6, y: 0, z: 3.4, ry: 0.3, s: 0.7 }, materials);
  addCrate(guard, 'GuardCrateB', { x: 9.8, y: 0, z: 3.6, ry: -0.2, s: 0.55 }, materials);
  addBarrel(guard, 'GuardBarrel', { x: 6.7, y: 0, z: 4.6, ry: 0.4 }, materials);
  addWallLantern(guard, 'GuardLanternA', { x: 6.3, y: 2.3, z: -0.8, ry: Math.PI / 2 }, materials);
  addWallLantern(guard, 'GuardLanternB', { x: 11.2, y: 2.3, z: 1.4, ry: -Math.PI / 2 }, materials);

  // ===== L3 solar (front) =====
  const solar = new THREE.Group();
  solar.name = 'Solar';
  furnishing.add(solar);
  addRug(solar, 'SolarRug', { x: 0, y: K.l3Floor, z: 3.2, w: 5.4, d: 3.6 }, materials);
  addTable(solar, 'SolarTable', { x: 0, y: K.l3Floor, z: 3.2, w: 3.0, d: 1.2, h: 0.78 }, materials);
  addChair(solar, 'SolarChairA', { x: -1.0, y: K.l3Floor, z: 4.25, ry: Math.PI }, materials);
  addChair(solar, 'SolarChairB', { x: 1.0, y: K.l3Floor, z: 4.25, ry: Math.PI }, materials);
  addChair(solar, 'SolarChairC', { x: -1.0, y: K.l3Floor, z: 2.15, ry: 0 }, materials);
  addChair(solar, 'SolarChairD', { x: 1.0, y: K.l3Floor, z: 2.15, ry: 0 }, materials);
  addChair(solar, 'SolarChairE', { x: -2.55, y: K.l3Floor, z: 3.2, ry: Math.PI / 2 }, materials);
  addChair(solar, 'SolarChairF', { x: 2.55, y: K.l3Floor, z: 3.2, ry: -Math.PI / 2 }, materials);
  // table dressing
  addBox(solar, 'SolarCloth', 3.1, 0.02, 1.3, 0, K.l3Floor + 0.79, 3.2, materials.fabric);
  addCyl(solar, 'SolarVase', 0.12, 0.16, 0.3, 0, K.l3Floor + 0.95, 3.2, materials.stoneLight, 12);
  addMesh(solar, 'SolarVaseFlowers', new THREE.SphereGeometry(0.2, 8, 6), materials.flower, 0, K.l3Floor + 1.18, 3.2);
  addChandelier(solar, 'SolarChandelier', { x: 0, y: K.l3Floor + 2.6, z: 3.2, ceilY: K.eaveY - 0.1 }, materials);
  addBanner(solar, 'SolarBannerW', { x: -5.55, y: K.l3Floor + 0.9, z: 5.0, ry: Math.PI / 2, w: 0.9, h: 1.9 }, materials);
  addBanner(solar, 'SolarBannerE', { x: 5.55, y: K.l3Floor + 0.9, z: 5.0, ry: -Math.PI / 2, w: 0.9, h: 1.9 }, materials);
  addWallLantern(solar, 'SolarLanternA', { x: -5.7, y: K.l3Floor + 2.2, z: 2.0, ry: Math.PI / 2 }, materials);
  addWallLantern(solar, 'SolarLanternB', { x: 5.7, y: K.l3Floor + 2.2, z: 2.0, ry: -Math.PI / 2 }, materials);
  addTable(solar, 'SolarSideboard', { x: 5.2, y: K.l3Floor, z: 5.8, ry: -Math.PI / 2, w: 1.6, d: 0.5, h: 0.86 }, materials);

  // ===== L3 study (back) =====
  const study = new THREE.Group();
  study.name = 'Study';
  furnishing.add(study);
  addRug(study, 'StudyRug', { x: 0.5, y: K.l3Floor, z: -3.4, w: 4.0, d: 3.0 }, materials);
  addTable(study, 'StudyDesk', { x: 0.5, y: K.l3Floor, z: -3.4, w: 2.2, d: 1.0, h: 0.76 }, materials);
  addChair(study, 'StudyChair', { x: 0.5, y: K.l3Floor, z: -2.35, ry: 0 }, materials);
  addBookshelf(study, 'StudyShelfA', { x: -4.9, y: K.l3Floor, z: -5.5, ry: 0, w: 1.9, h: 2.1 }, materials);
  addBookshelf(study, 'StudyShelfB', { x: -2.9, y: K.l3Floor, z: -5.5, ry: 0, w: 1.9, h: 2.1 }, materials);
  addBookshelf(study, 'StudyShelfC', { x: -0.9, y: K.l3Floor, z: -5.5, ry: 0, w: 1.9, h: 2.1 }, materials);
  addGlobe(study, 'StudyGlobe', { x: 4.6, y: K.l3Floor, z: -4.6 }, materials);
  addBox(study, 'StudyScrollA', 0.5, 0.02, 0.36, -0.4, K.l3Floor + 0.78, -3.4, materials.carpetTrim);
  addBox(study, 'StudyScrollB', 0.34, 0.02, 0.4, 1.4, K.l3Floor + 0.78, -3.5, materials.stoneLight);
  addCyl(study, 'StudyCandle', 0.05, 0.05, 0.26, 1.9, K.l3Floor + 0.9, -3.1, materials.stoneLight, 8);
  addMesh(study, 'StudyCandleFlame', new THREE.ConeGeometry(0.04, 0.12, 8), materials.flame, 1.9, K.l3Floor + 1.09, -3.1);
  addWallLantern(study, 'StudyLanternA', { x: -5.7, y: K.l3Floor + 2.2, z: -3.0, ry: Math.PI / 2 }, materials);
  addWallLantern(study, 'StudyLanternB', { x: 5.7, y: K.l3Floor + 2.2, z: -3.0, ry: -Math.PI / 2 }, materials);

  // gate interior passage lanterns
  addWallLantern(decor, 'PassageLanternW', { x: -3.3, y: 2.6, z: 8.5, ry: Math.PI / 2 }, materials);
  addWallLantern(decor, 'PassageLanternE', { x: 3.3, y: 2.6, z: 8.5, ry: -Math.PI / 2 }, materials);

  runtime.logger.info('Main castle assembled: keep, wings, gatehouse, 4 towers, interior levels.');
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------
module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'FairyMainCastle';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const materials = createMaterials();
  buildCastle(root, runtime, materials);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('FairyMainCastle built');
};
