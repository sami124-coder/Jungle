const THREE = require('three');

// ç«¥è¯å¹»æƒ³åŸŽå ¡å¤§åŽ… â€”â€” ä¸‰å±‚å¯è¿›å…¥å»ºç­‘ï¼Œ+Z ä¸ºæ­£é¢ï¼Œå…¥å£å®Œæˆé¢ Y=0ã€‚
const ASSET_BRIEF = {
  identity: {
    objectClass: 'enterable three-storey fairytale castle hall',
    confidence: 1,
    assumptions: [
      'No existing map resource in this workspace; building delivered as a standalone model.',
      'Player height 0.84m; door clear heights 2.2-3.6m and stair risers 0.17-0.18m.',
    ],
  },
  orientation: { up: '+Y', front: '+Z', entry: 'centre of +Z facade at Y=0' },
  silhouette: {
    primaryMasses: ['MainHallBlock', 'EastTower', 'WestTower', 'NorthTower'],
    proportions: '26m wide x 17m deep main block; 12.6m eaves; 17.6m ridge; east tower 25m',
    identityCues: ['steep dark-blue roof', 'two front round towers', 'gothic lit windows', 'gold trim', 'blue banners'],
  },
  parts: [
    { id: 'MainHallBlock', level: 'macro', role: 'three-storey masonry block', parent: 'Castle', geometryStrategy: 'extruded wall panels with real openings, slabs with stair wells', materialRole: 'creamStone', moving: false },
    { id: 'EastTower', level: 'macro', role: 'tallest round tower with internal spiral stair to lookout', parent: 'Castle', geometryStrategy: 'annular sector walls, 101 wedge steps, conical roof', materialRole: 'creamStoneAndRoof', moving: false },
    { id: 'WestTower', level: 'macro', role: 'two-storey round tower rooms', parent: 'Castle', geometryStrategy: 'annular sector walls, two floors, conical roof', materialRole: 'creamStoneAndRoof', moving: false },
    { id: 'NorthTower', level: 'macro', role: 'rear tower with rooms on all three floors', parent: 'Castle', geometryStrategy: 'annular sector walls, three floors, tall conical roof', materialRole: 'creamStoneAndRoof', moving: false },
    { id: 'Interior', level: 'meso', role: 'rooms, gallery, stair wells, railings', parent: 'Castle', geometryStrategy: 'slab pieces, interior walls with door openings, stairs', materialRole: 'stoneAndWood', moving: false },
    { id: 'Furnishing', level: 'meso', role: 'tables, chairs, sofas, beds, shelves, telescopes, chests', parent: 'Castle', geometryStrategy: 'batched frame boxes with real thickness', materialRole: 'woodAndFabric', moving: false },
    { id: 'LightingFixtures', level: 'micro', role: 'chandeliers, wall lanterns, candles, window glow', parent: 'Castle', geometryStrategy: 'gold rings, candle cylinders, emissive flames and panes', materialRole: 'goldAndGlow', moving: false },
    { id: 'RoyalDecor', level: 'micro', role: 'blue banners and gold fleur-de-lis emblems', parent: 'Castle', geometryStrategy: 'shaped cloth panels, extruded heraldic lily', materialRole: 'fabricBlueAndGold', moving: false },
    { id: 'DoorRoot', level: 'micro', role: 'animated double entrance gate', parent: 'ModelRoot', geometryStrategy: 'two hinged pivot groups with timber leaves', materialRole: 'timberAndGold', moving: true, pivotStrategy: 'pivot at each hinge, leaf offset by half width, rotate local Y only' },
  ],
  materialRoles: {
    creamStone: 'cream-white plaster walls',
    paleStone: 'light beige dressings, columns, arch voussoirs, sills',
    deepStone: 'darker base course and stair treads',
    roofSlate: 'dark blue-grey steep roof and tower cones',
    gold: 'metal trim, finials, fittings, heraldry',
    timber: 'doors, beams, furniture frames',
    fabricBlue: 'royal banners, carpet, upholstery',
    warmGlow: 'lit window glass, lamp shades, candles',
  },
  detailBudget: {
    must: ['three real floors with slabs', 'two usable staircases', 'spiral tower stair to lookout', 'openable main gate', 'lit gothic windows', 'banners with fleur-de-lis', 'furnished rooms'],
    optional: ['chimneys', 'roof ribs', 'paintings', 'potted plants'],
  },
};

const FLOOR = { L1: 0, L2: 4.8, L3: 8.8, EAVE: 12.6, RIDGE: 17.6 };
const SLAB = 0.35;
const WALL_T = 0.45;
const INNER_T = 0.24;
const HALF_W = 13;
const HALF_D = 8.5;

function makeMat(name, color, roughness, metalness, emissive, emissiveIntensity) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: metalness || 0,
    side: THREE.FrontSide,
  });
  if (emissive) {
    material.emissive = new THREE.Color(emissive);
    material.emissiveIntensity = emissiveIntensity || 1;
  }
  material.name = name;
  return material;
}

function makeMaterials() {
  return {
    wall: makeMat('creamStone', 0xefe2cd, 0.92, 0.02),
    stone: makeMat('paleStone', 0xdcc8a8, 0.86, 0.03),
    stoneDark: makeMat('deepStone', 0xc0a98a, 0.88, 0.03),
    roof: makeMat('roofSlate', 0x33425c, 0.55, 0.16),
    roofRib: makeMat('roofRib', 0x2f3d54, 0.6, 0.14),
    gold: makeMat('gold', 0xc9a227, 0.28, 0.85),
    goldDark: makeMat('goldDark', 0x8f6b18, 0.38, 0.8),
    wood: makeMat('timber', 0x6f4a30, 0.74, 0.02),
    woodDark: makeMat('timberDark', 0x4c3222, 0.78, 0.02),
    woodLight: makeMat('timberLight', 0x96704a, 0.72, 0.02),
    fabric: makeMat('fabricBlue', 0x2e4a85, 0.94, 0.01),
    fabricDark: makeMat('fabricBlueDark', 0x223760, 0.95, 0.01),
    carpet: makeMat('carpetBlue', 0x2b3e6c, 0.97, 0.01),
    rug: makeMat('rug', 0xb9a27e, 0.9, 0.01),
    glass: makeMat('warmGlow', 0xffe3b0, 0.35, 0.05, 0xffc878, 1.35),
    flame: makeMat('candleFlame', 0xffd28a, 0.4, 0, 0xff9a3c, 2.2),
    parchment: makeMat('parchment', 0xeadcb8, 0.92, 0.01),
    metalDark: makeMat('metalDark', 0x2e2e33, 0.55, 0.5),
    plant: makeMat('foliage', 0x4c7a52, 0.9, 0.02),
    terracotta: makeMat('terracotta', 0xa65b3e, 0.9, 0.02),
    canvas: makeMat('canvasArt', 0x93a9c4, 0.95, 0),
    bookA: makeMat('bookA', 0x7b3b34, 0.9, 0),
    bookB: makeMat('bookB', 0x3e5a78, 0.9, 0),
    bookC: makeMat('bookC', 0x5c6b3a, 0.9, 0),
    bookD: makeMat('bookD', 0x8a6a3a, 0.9, 0),
    bookE: makeMat('bookE', 0x4a3a5e, 0.9, 0),
    bookF: makeMat('bookF', 0x2f5b5b, 0.9, 0),
  };
}

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

function mergeGeometries(list) {
  let vertexCount = 0;
  const prepared = [];
  for (let i = 0; i < list.length; i += 1) {
    const source = list[i];
    const geometry = source.index ? source.toNonIndexed() : source;
    prepared.push(geometry);
    vertexCount += geometry.attributes.position.count;
  }
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  let pOffset = 0;
  let uOffset = 0;
  for (let i = 0; i < prepared.length; i += 1) {
    const geometry = prepared[i];
    const position = geometry.attributes.position;
    positions.set(position.array, pOffset);
    if (geometry.attributes.normal) {
      normals.set(geometry.attributes.normal.array, pOffset);
    }
    if (geometry.attributes.uv) {
      uvs.set(geometry.attributes.uv.array, uOffset);
    }
    pOffset += position.count * 3;
    uOffset += position.count * 2;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingSphere();
  return merged;
}

function createBatcher() {
  const buckets = new Map();
  function push(material, geometry) {
    if (!buckets.has(material)) buckets.set(material, []);
    buckets.get(material).push(geometry);
  }
  return {
    boxQ(material, w, h, d, position, quaternion) {
      if (w <= 0 || h <= 0 || d <= 0) return;
      const geometry = UNIT_BOX.clone();
      const matrix = new THREE.Matrix4().compose(
        position,
        quaternion,
        new THREE.Vector3(w, h, d),
      );
      geometry.applyMatrix4(matrix);
      push(material, geometry);
    },
    box(material, w, h, d, x, y, z, ry, rx, rz) {
      const quaternion = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'),
      );
      this.boxQ(material, w, h, d, new THREE.Vector3(x, y, z), quaternion);
    },
    geo(material, geometry, x, y, z, rx, ry, rz) {
      const quaternion = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'),
      );
      const matrix = new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        quaternion,
        new THREE.Vector3(1, 1, 1),
      );
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      g.applyMatrix4(matrix);
      push(material, g);
    },
    raw(material, geometry) {
      push(material, geometry);
    },
    beam(material, from, to, w, h) {
      const direction = new THREE.Vector3().subVectors(to, from);
      const length = direction.length();
      if (length < 0.0001) return;
      const quaternion = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        direction.clone().normalize(),
      );
      const center = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
      this.boxQ(material, w, h, length, center, quaternion);
    },
    flush(parent) {
      buckets.forEach((geometries, material) => {
        if (!geometries.length) return;
        const merged = mergeGeometries(geometries);
        const mesh = new THREE.Mesh(merged, material);
        mesh.name = parent.name + '_' + material.name;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
      });
      buckets.clear();
    },
  };
}

// è£…é¥°ç±»æž„ä»¶éœ€è¦ç‹¬ç«‹å­èŠ‚ç‚¹æ—¶ä½¿ç”¨è¯¥çˆ¶çº§ï¼›ä¼ å…¥ Batcher æ—¶è‡ªåŠ¨è½åˆ°å½“å‰è£…é¥°æ ¹ã€‚
let DECOR_PARENT = null;

function localBatch(parent, name, position, rotY, build) {
  const target = parent && parent.isObject3D ? parent : DECOR_PARENT;
  if (!target) return null;
  const group = new THREE.Group();
  group.name = name;
  group.position.set(position[0], position[1], position[2]);
  if (rotY) group.rotation.y = rotY;
  const batcher = createBatcher();
  build(batcher);
  batcher.flush(group);
  target.add(group);
  return group;
}

function archMetrics(w, h) {
  const rise = Math.min(w * 0.55, h * 0.35);
  return { rise, spring: h - rise };
}

function archShape(w, h) {
  const shape = new THREE.Shape();
  const { rise, spring } = archMetrics(w, h);
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, spring);
  shape.quadraticCurveTo(w / 2, spring + rise * 0.55, 0, h);
  shape.quadraticCurveTo(-w / 2, spring + rise * 0.55, -w / 2, spring);
  shape.lineTo(-w / 2, 0);
  return shape;
}

function archGeometry(w, h, depth) {
  return new THREE.ExtrudeGeometry(archShape(w, h), {
    depth,
    bevelEnabled: false,
    curveSegments: 6,
    steps: 1,
  });
}

function addArchHole(shape, centerX, bottom, w, h) {
  const { rise, spring } = archMetrics(w, h);
  const springY = bottom + spring;
  const path = new THREE.Path();
  path.moveTo(centerX - w / 2, bottom);
  path.lineTo(centerX - w / 2, springY);
  path.quadraticCurveTo(centerX - w / 2, springY + rise * 0.55, centerX, bottom + h);
  path.quadraticCurveTo(centerX + w / 2, springY + rise * 0.55, centerX + w / 2, springY);
  path.lineTo(centerX + w / 2, bottom);
  path.closePath();
  shape.holes.push(path);
}

// å¢™ä½“å¸¦çœŸå®žæ´žå£ï¼šopenings ä½¿ç”¨å¢™å±€éƒ¨åæ ‡ï¼ˆbottom è‡ªå¢™åº•ç®—èµ·ï¼‰ã€‚
function addWallPanel(batcher, options) {
  const shape = new THREE.Shape();
  shape.moveTo(-options.width / 2, 0);
  shape.lineTo(options.width / 2, 0);
  shape.lineTo(options.width / 2, options.height);
  shape.lineTo(-options.width / 2, options.height);
  shape.closePath();
  const openings = options.openings || [];
  for (let i = 0; i < openings.length; i += 1) {
    const opening = openings[i];
    addArchHole(shape, opening.centerX, opening.bottom, opening.width, opening.height);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: options.thickness,
    bevelEnabled: false,
    curveSegments: 6,
    steps: 1,
  });
  batcher.geo(options.material, geometry, options.x, options.baseY, options.z, 0, options.rotY, 0);
}

// æ²¿ X çš„ç«‹é¢å¢™ï¼ˆæ­£é¢ outward=+1ï¼ŒèƒŒé¢ outward=-1ï¼‰ã€‚
function addFacadeWall(batcher, options) {
  const outward = options.outward;
  const rotY = outward > 0 ? 0 : Math.PI;
  const z = outward > 0 ? options.faceZ - options.thickness : options.faceZ;
  const openings = [];
  for (let i = 0; i < (options.openings || []).length; i += 1) {
    const source = options.openings[i];
    openings.push({
      centerX: outward > 0 ? source.x - options.centerX : options.centerX - source.x,
      bottom: source.y - options.baseY,
      width: source.width,
      height: source.height,
    });
  }
  addWallPanel(batcher, {
    width: options.width,
    height: options.height,
    thickness: options.thickness,
    x: options.centerX,
    z,
    rotY,
    baseY: options.baseY,
    material: options.material,
    openings,
  });
}

// æ²¿ Z çš„ä¾§å¢™ï¼ˆä¸œ outward=+1ï¼Œè¥¿ outward=-1ï¼‰ã€‚
function addSideWall(batcher, options) {
  const outward = options.outward;
  const rotY = outward > 0 ? Math.PI / 2 : -Math.PI / 2;
  const x = outward > 0 ? options.faceX - options.thickness : options.faceX;
  const openings = [];
  for (let i = 0; i < (options.openings || []).length; i += 1) {
    const source = options.openings[i];
    openings.push({
      centerX: outward > 0 ? options.centerZ - source.z : source.z - options.centerZ,
      bottom: source.y - options.baseY,
      width: source.width,
      height: source.height,
    });
  }
  addWallPanel(batcher, {
    width: options.width,
    height: options.height,
    thickness: options.thickness,
    x,
    z: options.centerZ,
    rotY,
    baseY: options.baseY,
    material: options.material,
    openings,
  });
}

// å†…å¢™ï¼šä»¥å¢™ä¸­å¿ƒçº¿å®šä½ï¼Œä¿è¯è£…ä¿®ä¸Žé—¨å¥—å¯¹é½ã€‚
function addInteriorWallX(batcher, options) {
  const openings = [];
  const doors = options.doors || [];
  for (let i = 0; i < doors.length; i += 1) {
    openings.push({
      centerX: doors[i].x - options.xCenter,
      bottom: doors[i].y - options.baseY,
      width: doors[i].w,
      height: doors[i].h,
    });
  }
  addWallPanel(batcher, {
    width: options.length,
    height: options.height,
    thickness: INNER_T,
    x: options.xCenter,
    z: options.zCenter - INNER_T / 2,
    rotY: 0,
    baseY: options.baseY,
    material: M.wall,
    openings,
  });
}

function addInteriorWallZ(batcher, options) {
  const openings = [];
  const doors = options.doors || [];
  for (let i = 0; i < doors.length; i += 1) {
    openings.push({
      centerX: -(doors[i].z - options.zCenter),
      bottom: doors[i].y - options.baseY,
      width: doors[i].w,
      height: doors[i].h,
    });
  }
  addWallPanel(batcher, {
    width: options.length,
    height: options.height,
    thickness: INNER_T,
    x: options.xCenter - INNER_T / 2,
    z: options.zCenter,
    rotY: Math.PI / 2,
    baseY: options.baseY,
    material: M.wall,
    openings,
  });
}

function addArchTrim(batcher, w, h, z, material, count) {
  const { rise, spring } = archMetrics(w, h);
  const points = [];
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const inv = 1 - t;
    const px = inv * inv * (-w / 2) + 2 * inv * t * (-w / 2) + t * t * 0;
    const py = inv * inv * spring + 2 * inv * t * (spring + rise * 0.55) + t * t * h;
    const dx = 2 * inv * (-w / 2 - -w / 2) + 2 * t * (0 - -w / 2);
    const dy = 2 * inv * (rise * 0.55) + 2 * t * (h - spring - rise * 0.55);
    points.push({ x: px, y: py, angle: Math.atan2(dy, dx || 0.0001) });
  }
  for (let i = count - 1; i >= 0; i -= 1) {
    const t = i / count;
    const inv = 1 - t;
    const px = inv * inv * (w / 2) + 2 * inv * t * (w / 2) + t * t * 0;
    const py = inv * inv * spring + 2 * inv * t * (spring + rise * 0.55) + t * t * h;
    const dx = 2 * inv * (w / 2 - w / 2) + 2 * t * (0 - w / 2);
    const dy = 2 * inv * (rise * 0.55) + 2 * t * (h - spring - rise * 0.55);
    points.push({ x: px, y: py, angle: Math.atan2(dy, dx || -0.0001) });
  }
  for (let i = 0; i < points.length; i += 1) {
    const point = points[i];
    batcher.box(material, 0.24, 0.15, 0.26, point.x, point.y, z, 0, 0, point.angle);
  }
  batcher.box(material, 0.18, 0.3, 0.3, 0, h, z + 0.02, 0);
  batcher.box(material, 0.16, spring, 0.2, -w / 2 - 0.07, spring / 2, z, 0);
  batcher.box(material, 0.16, spring, 0.2, w / 2 + 0.07, spring / 2, z, 0);
}

const M = makeMaterials();

const WINDOWS = {
  L1: { width: 1.8, height: 2.6, sill: 1.0 },
  L2: { width: 1.6, height: 2.3, sill: 0.9 },
  L3: { width: 1.5, height: 2.1, sill: 0.9 },
};

function addGothicWindow(parent, name, options) {
  localBatch(parent, name, [options.x, options.y0, options.z], options.rotY, (b) => {
    const w = options.width;
    const h = options.height;
    b.geo(M.glass, archGeometry(w, h, 0.05), 0, 0, -0.02);
    const spring = archMetrics(w, h).spring;
    b.box(M.stone, 0.08, spring * 0.97, 0.11, -w / 4, spring * 0.48, 0.05);
    b.box(M.stone, 0.08, spring * 0.97, 0.11, w / 4, spring * 0.48, 0.05);
    b.box(M.stone, w + 0.52, 0.16, options.wallT + 0.34, 0, -0.08, 0.01);
    addArchTrim(b, w, h, 0.11, M.stone, 6);
    b.box(M.gold, 0.1, 0.1, 0.08, 0, h - 0.35, 0.1);
  });
}

function addArchDoorway(parent, name, options) {
  // options: x,z,baseY,rotY,w,h, openSign(0=no leaf), leafMaterial
  localBatch(parent, name, [options.x, options.baseY, options.z], options.rotY, (b) => {
    const w = options.w;
    const h = options.h;
    const { spring } = archMetrics(w, h);
    addArchTrim(b, w, h, 0.12, M.stone, 6);
    b.box(M.stoneDark, w + 0.3, 0.08, 0.4, 0, 0.02, 0.0);
    if (options.openSign) {
      const leafW = w - 0.12;
      const leafH = spring * 0.96;
      const hingeX = options.openSign > 0 ? w / 2 - 0.06 : -w / 2 + 0.06;
      const extend = options.openSign > 0 ? -leafW : leafW;
      b.box(options.leafMaterial || M.wood, 0.07, leafH, leafW, hingeX, leafH / 2, 0.07 + extend / 2);
      b.box(M.woodDark, 0.09, leafH * 0.32, leafW * 0.72, hingeX, leafH * 0.28, 0.07 + extend / 2);
      b.box(M.woodDark, 0.09, leafH * 0.3, leafW * 0.72, hingeX, leafH * 0.7, 0.07 + extend / 2);
      b.box(M.gold, 0.08, 0.08, 0.12, hingeX, leafH * 0.48, 0.07 + extend * 0.92);
    }
  });
}

function addEmbrasure(parent, name, options) {
  const angle = options.angle;
  const px = options.cx + Math.cos(angle) * options.radius;
  const pz = options.cz - Math.sin(angle) * options.radius;
  localBatch(parent, name, [px, options.baseY, pz], Math.PI / 2 + angle, (b) => {
    const centerY = options.height * 0.55;
    b.box(M.stoneDark, 1.0, 1.85, 0.16, 0, centerY, -0.06);
    b.box(M.glass, 0.82, 1.68, 0.05, 0, centerY, 0.0);
    b.box(M.stone, 1.18, 0.15, 0.3, 0, centerY + 0.95, 0.04);
    b.box(M.stone, 1.18, 0.15, 0.3, 0, centerY - 0.95, 0.04);
    b.box(M.stone, 0.15, 2.05, 0.3, -0.58, centerY, 0.04);
    b.box(M.stone, 0.15, 2.05, 0.3, 0.58, centerY, 0.04);
    b.box(M.stone, 1.3, 0.16, 0.36, 0, centerY - 1.05, 0.02);
    b.box(M.gold, 0.9, 0.06, 0.1, 0, centerY + 0.72, 0.13);
  });
}

function addRailing(batcher, name, options) {
  // options: x1,z1,x2,z2, y, height, material
  const dx = options.x2 - options.x1;
  const dz = options.z2 - options.z1;
  const length = Math.sqrt(dx * dx + dz * dz);
  if (length < 0.05) return;
  const rotY = Math.atan2(-dz, dx);
  const midX = (options.x1 + options.x2) / 2;
  const midZ = (options.z1 + options.z2) / 2;
  const height = options.height || 1.0;
  batcher.box(options.material || M.stone, length, 0.1, 0.16, midX, options.y + height, midZ, rotY);
  batcher.box(options.material || M.stone, length, 0.08, 0.12, midX, options.y + 0.14, midZ, rotY);
  const count = Math.max(2, Math.round(length / 0.62));
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const px = options.x1 + dx * t;
    const pz = options.z1 + dz * t;
    batcher.box(options.material || M.stone, 0.07, height, 0.07, px, options.y + height / 2, pz, rotY);
  }
  const capMaterial = options.capMaterial || M.gold;
  batcher.box(capMaterial, 0.2, 0.1, 0.3, options.x1, options.y + height + 0.1, options.z1, rotY);
  batcher.box(capMaterial, 0.2, 0.1, 0.3, options.x2, options.y + height + 0.1, options.z2, rotY);
}

function addFleur(batcher, x, y, z, scale, rotY, material, flat) {
  const mat = material || M.gold;
  const sx = scale;
  // central petal
  const center = new THREE.Shape();
  center.moveTo(0, 0.06 * sx);
  center.bezierCurveTo(0.12 * sx, 0.22 * sx, 0.13 * sx, 0.5 * sx, 0, 0.74 * sx);
  center.bezierCurveTo(-0.13 * sx, 0.5 * sx, -0.12 * sx, 0.22 * sx, 0, 0.06 * sx);
  // left petal
  const left = new THREE.Shape();
  left.moveTo(-0.02 * sx, 0.3 * sx);
  left.bezierCurveTo(-0.2 * sx, 0.46 * sx, -0.42 * sx, 0.36 * sx, -0.38 * sx, 0.16 * sx);
  left.bezierCurveTo(-0.34 * sx, 0.0, -0.14 * sx, 0.02 * sx, -0.08 * sx, 0.14 * sx);
  left.bezierCurveTo(-0.14 * sx, 0.2 * sx, -0.1 * sx, 0.28 * sx, -0.02 * sx, 0.3 * sx);
  // right petal
  const right = new THREE.Shape();
  right.moveTo(0.02 * sx, 0.3 * sx);
  right.bezierCurveTo(0.2 * sx, 0.46 * sx, 0.42 * sx, 0.36 * sx, 0.38 * sx, 0.16 * sx);
  right.bezierCurveTo(0.34 * sx, 0.0, 0.14 * sx, 0.02 * sx, 0.08 * sx, 0.14 * sx);
  right.bezierCurveTo(0.14 * sx, 0.2 * sx, 0.1 * sx, 0.28 * sx, 0.02 * sx, 0.3 * sx);
  const shapes = [center, left, right];
  const quaternion = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(flat ? -Math.PI / 2 : 0, flat ? 0 : (rotY || 0), flat ? (rotY || 0) : 0, 'YXZ'),
  );
  for (let i = 0; i < shapes.length; i += 1) {
    const geometry = new THREE.ExtrudeGeometry(shapes[i], {
      depth: 0.045 * sx,
      bevelEnabled: false,
      curveSegments: 8,
      steps: 1,
    });
    geometry.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      quaternion,
      new THREE.Vector3(1, 1, 1),
    ));
    batcher.raw(mat, geometry);
  }
  batcher.boxQ(
    mat,
    0.5 * sx,
    0.075 * sx,
    0.07 * sx,
    new THREE.Vector3(x, y + 0.2 * sx, z),
    quaternion,
  );
}

function addBanner(parent, name, options) {
  localBatch(parent, name, [options.x, options.y, options.z], options.rotY, (b) => {
    const w = options.width || 0.86;
    const h = options.height || 2.3;
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(w / 2, -h * 0.78);
    shape.lineTo(0, -h);
    shape.lineTo(-w / 2, -h * 0.78);
    shape.closePath();
    const border = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false, curveSegments: 4, steps: 1 });
    border.scale(1.04, 1.02, 1);
    b.geo(M.gold, border, 0, 0, -0.02);
    const cloth = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false, curveSegments: 4, steps: 1 });
    b.geo(M.fabric, cloth, 0, 0, 0.0);
    b.box(M.gold, w + 0.28, 0.06, 0.06, 0, 0.04, 0.03);
    addFleur(b, 0, -h * 0.42, 0.08, 0.42, 0, M.gold);
    b.box(M.gold, 0.06, 0.18, 0.06, -w / 2, -h * 0.78, 0.02);
    b.box(M.gold, 0.06, 0.18, 0.06, w / 2, -h * 0.78, 0.02);
  });
}

function addChandelier(parent, name, options) {
  localBatch(parent, name, [options.x, options.y, options.z], 0, (b) => {
    const radius = options.radius || 0.9;
    const ring = new THREE.TorusGeometry(radius, 0.045, 8, 32);
    b.geo(M.gold, ring, 0, 0, 0, Math.PI / 2, 0, 0);
    b.geo(M.gold, new THREE.TorusGeometry(radius * 0.62, 0.03, 8, 28), 0, 0.16, 0, Math.PI / 2, 0, 0);
    b.box(M.gold, 0.1, 0.32, 0.1, 0, 0.05, 0);
    b.box(M.gold, 0.4, 0.05, 0.05, 0, 0.42, 0);
    b.box(M.gold, 0.05, 0.05, 0.4, 0, 0.42, 0);
    const candleCount = options.candles || 8;
    for (let i = 0; i < candleCount; i += 1) {
      const angle = (i / candleCount) * Math.PI * 2;
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;
      b.box(M.goldDark, 0.1, 0.1, 0.1, px, 0.05, pz);
      b.box(M.parchment, 0.07, 0.3, 0.07, px, 0.24, pz);
      b.box(M.flame, 0.075, 0.16, 0.075, px, 0.46, pz);
    }
    for (let i = 0; i < 3; i += 1) {
      const angle = (i / 3) * Math.PI * 2;
      b.beam(M.metalDark, new THREE.Vector3(0, 0.42, 0), new THREE.Vector3(Math.cos(angle) * 0.1, options.chain || 1.1, Math.sin(angle) * 0.1), 0.025, 0.025);
    }
  });
}

function addSconce(parent, name, options) {
  localBatch(parent, name, [options.x, options.y, options.z], options.rotY || 0, (b) => {
    b.box(M.gold, 0.12, 0.3, 0.12, 0, 0.15, 0.02);
    b.box(M.gold, 0.08, 0.08, 0.36, 0, 0.34, 0.18);
    b.box(M.goldDark, 0.34, 0.05, 0.34, 0, 0.44, 0.34);
    b.box(M.glass, 0.3, 0.42, 0.3, 0, 0.68, 0.34);
    b.box(M.gold, 0.4, 0.06, 0.4, 0, 0.92, 0.34);
    b.box(M.gold, 0.1, 0.12, 0.1, 0, 1.02, 0.34);
    b.box(M.flame, 0.1, 0.14, 0.1, 0, 0.74, 0.34);
  });
}

function addPottedPlant(parent, name, x, z, baseY, scale) {
  localBatch(parent, name, [x, baseY, z], 0, (b) => {
    const s = scale || 1;
    b.geo(M.terracotta, new THREE.CylinderGeometry(0.24 * s, 0.17 * s, 0.36 * s, 14), 0, 0.18 * s, 0);
    b.geo(M.plant, new THREE.SphereGeometry(0.34 * s, 12, 8), 0, 0.62 * s, 0);
    b.geo(M.plant, new THREE.SphereGeometry(0.26 * s, 12, 8), 0.2 * s, 0.8 * s, 0.08 * s);
    b.geo(M.plant, new THREE.SphereGeometry(0.24 * s, 12, 8), -0.18 * s, 0.78 * s, -0.06 * s);
  });
}

function addPainting(parent, name, options) {
  localBatch(parent, name, [options.x, options.y, options.z], options.rotY || 0, (b) => {
    const w = options.width || 1.4;
    const h = options.height || 1.0;
    b.box(M.gold, w + 0.16, h + 0.16, 0.1, 0, 0, 0);
    b.box(M.canvas, w, h, 0.06, 0, 0, 0.07);
    b.box(M.plant, w * 0.8, h * 0.24, 0.02, 0, -h * 0.24, 0.1);
    b.box(M.stone, w * 0.26, h * 0.1, 0.02, -w * 0.2, h * 0.24, 0.1);
  });
}

function addTable(b, x, z, rotY, baseY, w, d, h, topMaterial, legMaterial) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  function put(material, lx, ly, lz, sw, sh, sd) {
    b.box(material, sw, sh, sd, x + lx * c + lz * s, baseY + ly, z - lx * s + lz * c, rotY);
  }
  put(topMaterial, 0, h, 0, w, 0.09, d);
  put(legMaterial, 0, h - 0.15, 0, w - 0.24, 0.1, d - 0.24);
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      put(legMaterial, sx * (w / 2 - 0.14), (h - 0.09) / 2, sz * (d / 2 - 0.14), 0.1, h - 0.09, 0.1);
    }
  }
}

function addChair(b, x, z, rotY, baseY, seatMaterial, frameMaterial) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  function put(material, lx, ly, lz, sw, sh, sd) {
    b.box(material, sw, sh, sd, x + lx * c + lz * s, baseY + ly, z - lx * s + lz * c, rotY);
  }
  put(seatMaterial, 0, 0.45, 0, 0.46, 0.09, 0.46);
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      put(frameMaterial, sx * 0.18, 0.21, sz * 0.18, 0.06, 0.42, 0.06);
    }
  }
  put(frameMaterial, 0, 0.8, -0.2, 0.46, 0.7, 0.07);
  put(seatMaterial, 0, 0.8, -0.16, 0.38, 0.5, 0.05);
  put(frameMaterial, -0.2, 0.62, 0, 0.05, 0.05, 0.4);
  put(frameMaterial, 0.2, 0.62, 0, 0.05, 0.05, 0.4);
}

function addSofa(b, x, z, rotY, baseY, width) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  function put(material, lx, ly, lz, sw, sh, sd) {
    b.box(material, sw, sh, sd, x + lx * c + lz * s, baseY + ly, z - lx * s + lz * c, rotY);
  }
  const w = width || 2.0;
  put(M.woodDark, 0, 0.2, 0, w, 0.4, 0.9);
  put(M.fabric, 0, 0.52, 0, w - 0.1, 0.28, 0.86);
  put(M.fabricDark, 0, 0.86, -0.32, w - 0.1, 0.72, 0.24);
  put(M.fabricDark, -(w / 2 - 0.11), 0.72, 0.02, 0.22, 0.5, 0.92);
  put(M.fabricDark, w / 2 - 0.11, 0.72, 0.02, 0.22, 0.5, 0.92);
  put(M.fabric, 0, 0.7, 0.24, w - 0.42, 0.16, 0.38);
  for (let sx = -1; sx <= 1; sx += 2) {
    put(M.woodDark, sx * (w / 2 - 0.18), 0.08, 0.36, 0.12, 0.16, 0.12);
    put(M.woodDark, sx * (w / 2 - 0.18), 0.08, -0.36, 0.12, 0.16, 0.12);
  }
}

function addArmchair(b, x, z, rotY, baseY) {
  addSofa(b, x, z, rotY, baseY, 1.05);
}

function addBed(b, x, z, rotY, baseY) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  function put(material, lx, ly, lz, sw, sh, sd) {
    b.box(material, sw, sh, sd, x + lx * c + lz * s, baseY + ly, z - lx * s + lz * c, rotY);
  }
  put(M.woodDark, 0, 0.2, 0, 1.7, 0.3, 2.2);
  put(M.parchment, 0, 0.44, 0.05, 1.58, 0.22, 2.02);
  put(M.fabric, 0, 0.6, 0.24, 1.62, 0.16, 1.5);
  put(M.fabricDark, 0, 0.66, 0.72, 1.62, 0.08, 0.42);
  put(M.woodDark, 0, 0.85, -1.02, 1.74, 1.2, 0.16);
  put(M.fabricBlue || M.fabric, 0, 0.7, -0.8, 0.6, 0.16, 0.36);
  put(M.fabricBlue || M.fabric, 0, 0.7, -0.8, 0.6, 0.16, 0.36);
  put(M.parchment, -0.36, 0.68, -0.72, 0.62, 0.14, 0.34);
  put(M.parchment, 0.36, 0.68, -0.72, 0.62, 0.14, 0.34);
}

function addBookshelf(b, x, z, rotY, baseY, width, height, depth, bookRows) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  function put(material, lx, ly, lz, sw, sh, sd) {
    b.box(material, sw, sh, sd, x + lx * c + lz * s, baseY + ly, z - lx * s + lz * c, rotY);
  }
  const w = width || 2.2;
  const h = height || 3.0;
  const d = depth || 0.4;
  put(M.woodDark, -w / 2 + 0.05, h / 2, 0, 0.1, h, d);
  put(M.woodDark, w / 2 - 0.05, h / 2, 0, 0.1, h, d);
  put(M.woodDark, 0, h - 0.05, 0, w, 0.1, d);
  put(M.woodDark, 0, 0.05, 0, w, 0.1, d);
  put(M.woodDark, 0, h / 2, -d / 2 + 0.03, w, h, 0.06);
  const rows = bookRows || 4;
  const books = [M.bookA, M.bookB, M.bookC, M.bookD, M.bookE, M.bookF];
  for (let row = 0; row < rows; row += 1) {
    const shelfY = 0.25 + row * ((h - 0.4) / rows);
    put(M.wood, 0, shelfY, 0, w - 0.2, 0.05, d - 0.04);
    let cursor = -w / 2 + 0.18;
    let index = row * 3;
    while (cursor < w / 2 - 0.3) {
      const bw = 0.19 + ((index * 7) % 5) * 0.04;
      const bh = 0.34 + ((index * 5) % 4) * 0.035;
      put(books[index % books.length], cursor + bw / 2, shelfY + 0.03 + bh / 2, 0.02, bw, bh, 0.24);
      cursor += bw + 0.05;
      index += 1;
    }
  }
}

function addChest(b, x, z, rotY, baseY) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  function put(material, lx, ly, lz, sw, sh, sd) {
    b.box(material, sw, sh, sd, x + lx * c + lz * s, baseY + ly, z - lx * s + lz * c, rotY);
  }
  put(M.wood, 0, 0.3, 0, 1.3, 0.6, 0.8);
  put(M.woodDark, 0, 0.66, -0.18, 1.34, 0.24, 0.5);
  put(M.gold, 0, 0.5, 0.41, 1.3, 0.08, 0.04);
  put(M.gold, -0.5, 0.3, 0.41, 0.08, 0.6, 0.04);
  put(M.gold, 0.5, 0.3, 0.41, 0.08, 0.6, 0.04);
  put(M.gold, 0, 0.36, 0.43, 0.14, 0.14, 0.06);
}

function addCandelabra(b, x, z, baseY, scale) {
  const s = scale || 1;
  b.geo(M.gold, new THREE.CylinderGeometry(0.18 * s, 0.22 * s, 0.05 * s, 16), x, baseY + 0.03, z);
  b.geo(M.gold, new THREE.CylinderGeometry(0.04 * s, 0.05 * s, 0.62 * s, 10), x, baseY + 0.34, z);
  b.box(M.gold, 0.62 * s, 0.04 * s, 0.04 * s, x, baseY + 0.64 * s, z);
  for (let i = -1; i <= 1; i += 1) {
    const px = x + i * 0.28 * s;
    b.box(M.gold, 0.05 * s, 0.12 * s, 0.05 * s, px, baseY + 0.7 * s, z);
    b.box(M.parchment, 0.05 * s, 0.22 * s, 0.05 * s, px, baseY + 0.86 * s, z);
    b.box(M.flame, 0.06 * s, 0.12 * s, 0.06 * s, px, baseY + 1.02 * s, z);
  }
}

function addTelescope(parent, name, x, z, baseY, rotY, tilt) {
  localBatch(parent, name, [x, baseY, z], rotY, (b) => {
    b.geo(M.woodDark, new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16), 0, 0.04, 0);
    b.geo(M.woodDark, new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), 0, 0.52, 0);
    const angle = tilt || 0.6;
    const dir = new THREE.Vector3(0, Math.sin(angle), Math.cos(angle)).normalize();
    const start = new THREE.Vector3(0, 1.0, 0);
    const end = start.clone().addScaledVector(dir, 1.7);
    b.beam(M.goldDark, start, end, 0.16, 0.16);
    b.beam(M.gold, end.clone().addScaledVector(dir, -0.16), end, 0.24, 0.24);
    b.beam(M.gold, start.clone().addScaledVector(dir, 0.1), start.clone().addScaledVector(dir, 0.22), 0.22, 0.22);
    b.geo(M.gold, new THREE.SphereGeometry(0.07, 10, 8), 0, 1.02, 0.28);
  });
}

function addGlobe(parent, name, x, z, baseY, scale) {
  localBatch(parent, name, [x, baseY, z], 0, (b) => {
    const s = scale || 1;
    b.geo(M.woodDark, new THREE.CylinderGeometry(0.3 * s, 0.34 * s, 0.06 * s, 16), 0, 0.03 * s, 0);
    b.geo(M.wood, new THREE.CylinderGeometry(0.04 * s, 0.05 * s, 0.7 * s, 8), 0, 0.38 * s, 0);
    b.geo(M.canvas, new THREE.SphereGeometry(0.34 * s, 16, 12), 0, 0.86 * s, 0);
    b.geo(M.gold, new THREE.TorusGeometry(0.38 * s, 0.02 * s, 6, 24), 0, 0.86 * s, 0, 0.4, 0, 0);
  });
}

function buildFoundations(b) {
  b.box(M.stoneDark, 26.8, 0.42, 17.8, 0, -0.21, 0);
  b.box(M.stone, 26.4, 0.12, 17.4, 0, 0.02, 0);
}

function buildFloors(b) {
  // ä¸€å±‚åœ°é¢ï¼šè“æ¯¯ä¸Žé‡‘è‰²åŽ‹è¾¹ï¼ˆä¿æŒå…¥å£å®Œæˆé¢ Y=0ï¼‰
  b.box(M.carpet, 3.2, 0.024, 10.2, 0, 0.012, 3.0);
  b.box(M.gold, 3.4, 0.012, 0.16, 0, 0.026, 8.12);
  b.box(M.gold, 3.4, 0.012, 0.16, 0, 0.026, -2.1);
  // äºŒå±‚æ¥¼æ¿ï¼Œé¢„ç•™å¤§æ¥¼æ¢¯ä¸ŽäºŒå±‚æ¥¼æ¢¯æ´žå£
  const L2 = FLOOR.L2 - SLAB;
  b.box(M.stone, 26, SLAB, 7.2, 0, L2 + SLAB / 2, 4.9); // Z 1.3..8.5
  b.box(M.stone, 11.1, SLAB, 2.6, -7.45, L2 + SLAB / 2, 0); // X -13..-1.9, Z -1.3..1.3
  b.box(M.stone, 11.1, SLAB, 2.6, 7.45, L2 + SLAB / 2, 0);
  b.box(M.stone, 11.1, SLAB, 4.42, -7.45, L2 + SLAB / 2, -3.51); // Z -5.72..-1.3
  b.box(M.stone, 1.0, SLAB, 4.42, 2.4, L2 + SLAB / 2, -3.51); // X 1.9..2.9
  b.box(M.stone, 7.5, SLAB, 4.42, 9.25, L2 + SLAB / 2, -3.51); // X 5.5..13
  b.box(M.stone, 15.9, SLAB, 1.78, -5.05, L2 + SLAB / 2, -6.61); // Z -7.5..-5.72
  b.box(M.stone, 7.5, SLAB, 1.78, 9.25, L2 + SLAB / 2, -6.61);
  b.box(M.stone, 26, SLAB, 1.0, 0, L2 + SLAB / 2, -8.0); // Z -8.5..-7.5
  // ä¸‰å±‚æ¥¼æ¿ï¼Œé¢„ç•™äºŒå±‚åˆ°ä¸‰å±‚æ¥¼æ¢¯æ´žå£
  const L3 = FLOOR.L3 - SLAB;
  b.box(M.stone, 26, SLAB, 9.8, 0, L3 + SLAB / 2, 3.6); // Z -1.3..8.5
  b.box(M.stone, 15.9, SLAB, 6.2, -5.05, L3 + SLAB / 2, -4.4); // Z -7.5..-1.3
  b.box(M.stone, 7.5, SLAB, 6.2, 9.25, L3 + SLAB / 2, -4.4);
  b.box(M.stone, 26, SLAB, 1.0, 0, L3 + SLAB / 2, -8.0);
  // ä¸‰å±‚é¡¶æ¿
  b.box(M.wall, 26, SLAB, 17, 0, FLOOR.EAVE - SLAB / 2, 0);
}

function buildExteriorWalls(b) {
  // ä¸€å±‚æ­£ç«‹é¢
  addFacadeWall(b, {
    width: 26, height: 4.85, thickness: WALL_T, centerX: 0, faceZ: HALF_D, outward: 1, baseY: FLOOR.L1 - 0.05, material: M.wall,
    openings: [
      { x: 0, y: 0, width: 3.4, height: 3.6 },
      { x: -9.7, y: 0, width: 2.4, height: 3.0 },
      { x: 9.7, y: 0, width: 2.4, height: 3.0 },
      { x: -4.6, y: WINDOWS.L1.sill, width: WINDOWS.L1.width, height: WINDOWS.L1.height },
      { x: 4.6, y: WINDOWS.L1.sill, width: WINDOWS.L1.width, height: WINDOWS.L1.height },
    ],
  });
  // ä¸€å±‚èƒŒç«‹é¢
  addFacadeWall(b, {
    width: 26, height: 4.85, thickness: WALL_T, centerX: 0, faceZ: -HALF_D, outward: -1, baseY: FLOOR.L1 - 0.05, material: M.wall,
    openings: [
      { x: 0, y: 0, width: 2.2, height: 3.0 },
      { x: -4.8, y: WINDOWS.L1.sill, width: 1.6, height: 2.6 },
      { x: 4.8, y: WINDOWS.L1.sill, width: 1.6, height: 2.6 },
      { x: -9.6, y: WINDOWS.L1.sill, width: 1.5, height: 2.6 },
      { x: 9.6, y: WINDOWS.L1.sill, width: 1.5, height: 2.6 },
    ],
  });
  // ä¸€å±‚ä¾§ç«‹é¢
  addSideWall(b, {
    width: 17, height: 4.85, thickness: WALL_T, centerZ: 0, faceX: -HALF_W, outward: -1, baseY: FLOOR.L1 - 0.05, material: M.wall,
    openings: [
      { z: -5.6, y: WINDOWS.L1.sill, width: 1.7, height: 2.6 },
      { z: -2.4, y: WINDOWS.L1.sill, width: 1.7, height: 2.6 },
      { z: 2.4, y: WINDOWS.L1.sill, width: 1.7, height: 2.6 },
      { z: 5.6, y: WINDOWS.L1.sill, width: 1.7, height: 2.6 },
    ],
  });
  addSideWall(b, {
    width: 17, height: 4.85, thickness: WALL_T, centerZ: 0, faceX: HALF_W, outward: 1, baseY: FLOOR.L1 - 0.05, material: M.wall,
    openings: [
      { z: -5.6, y: WINDOWS.L1.sill, width: 1.7, height: 2.6 },
      { z: -2.4, y: WINDOWS.L1.sill, width: 1.7, height: 2.6 },
      { z: 2.4, y: WINDOWS.L1.sill, width: 1.7, height: 2.6 },
      { z: 5.6, y: WINDOWS.L1.sill, width: 1.7, height: 2.6 },
    ],
  });

  // äºŒå±‚æ­£ç«‹é¢
  addFacadeWall(b, {
    width: 26, height: 4.05, thickness: WALL_T, centerX: 0, faceZ: HALF_D, outward: 1, baseY: FLOOR.L2 - 0.05, material: M.wall,
    openings: [
      { x: 0, y: FLOOR.L2 + 0.04, width: 2.6, height: 2.8 },
      { x: -9.7, y: FLOOR.L2, width: 2.2, height: 2.6 },
      { x: -4.8, y: FLOOR.L2 + 0.8, width: 1.3, height: 2.0 },
      { x: 4.8, y: FLOOR.L2 + 0.8, width: 1.3, height: 2.0 },
    ],
  });
  // äºŒå±‚èƒŒç«‹é¢
  addFacadeWall(b, {
    width: 26, height: 4.05, thickness: WALL_T, centerX: 0, faceZ: -HALF_D, outward: -1, baseY: FLOOR.L2 - 0.05, material: M.wall,
    openings: [
      { x: 0, y: FLOOR.L2, width: 2.0, height: 2.8 },
      { x: -4.8, y: FLOOR.L2 + 0.8, width: 1.5, height: 2.2 },
      { x: 4.8, y: FLOOR.L2 + 0.8, width: 1.5, height: 2.2 },
      { x: -9.6, y: FLOOR.L2 + 0.8, width: 1.5, height: 2.2 },
      { x: 9.6, y: FLOOR.L2 + 0.8, width: 1.5, height: 2.2 },
    ],
  });
  addSideWall(b, {
    width: 17, height: 4.05, thickness: WALL_T, centerZ: 0, faceX: -HALF_W, outward: -1, baseY: FLOOR.L2 - 0.05, material: M.wall,
    openings: [
      { z: -5.6, y: FLOOR.L2 + 0.8, width: 1.6, height: 2.3 },
      { z: -2.4, y: FLOOR.L2 + 0.8, width: 1.6, height: 2.3 },
      { z: 2.4, y: FLOOR.L2 + 0.8, width: 1.6, height: 2.3 },
      { z: 5.6, y: FLOOR.L2 + 0.8, width: 1.6, height: 2.3 },
    ],
  });
  addSideWall(b, {
    width: 17, height: 4.05, thickness: WALL_T, centerZ: 0, faceX: HALF_W, outward: 1, baseY: FLOOR.L2 - 0.05, material: M.wall,
    openings: [
      { z: -5.6, y: FLOOR.L2 + 0.8, width: 1.6, height: 2.3 },
      { z: -2.4, y: FLOOR.L2 + 0.8, width: 1.6, height: 2.3 },
      { z: 2.4, y: FLOOR.L2 + 0.8, width: 1.6, height: 2.3 },
      { z: 5.6, y: FLOOR.L2 + 0.8, width: 1.6, height: 2.3 },
    ],
  });

  // ä¸‰å±‚æ­£ç«‹é¢
  addFacadeWall(b, {
    width: 26, height: 3.85, thickness: WALL_T, centerX: 0, faceZ: HALF_D, outward: 1, baseY: FLOOR.L3 - 0.05, material: M.wall,
    openings: [
      { x: 0, y: FLOOR.L3 + 0.7, width: 3.0, height: 2.4 },
      { x: -5.6, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
      { x: 5.6, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
      { x: -9.7, y: FLOOR.L3, width: 2.0, height: 2.6 },
    ],
  });
  addFacadeWall(b, {
    width: 26, height: 3.85, thickness: WALL_T, centerX: 0, faceZ: -HALF_D, outward: -1, baseY: FLOOR.L3 - 0.05, material: M.wall,
    openings: [
      { x: 0, y: FLOOR.L3, width: 1.8, height: 2.6 },
      { x: -4.8, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
      { x: 4.8, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
      { x: -9.6, y: FLOOR.L3 + 0.8, width: 1.4, height: 2.1 },
      { x: 9.6, y: FLOOR.L3 + 0.8, width: 1.4, height: 2.1 },
    ],
  });
  addSideWall(b, {
    width: 17, height: 3.85, thickness: WALL_T, centerZ: 0, faceX: -HALF_W, outward: -1, baseY: FLOOR.L3 - 0.05, material: M.wall,
    openings: [
      { z: -5.6, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
      { z: -2.4, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
      { z: 2.4, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
      { z: 5.6, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
    ],
  });
  addSideWall(b, {
    width: 17, height: 3.85, thickness: WALL_T, centerZ: 0, faceX: HALF_W, outward: 1, baseY: FLOOR.L3 - 0.05, material: M.wall,
    openings: [
      { z: -5.6, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
      { z: -2.4, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
      { z: 2.4, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
      { z: 5.6, y: FLOOR.L3 + 0.8, width: 1.5, height: 2.2 },
    ],
  });
}

function buildWindowAssemblies(parent) {
  const front = [
    { x: -4.6, z: HALF_D - WALL_T / 2, y0: WINDOWS.L1.sill, w: WINDOWS.L1.width, h: WINDOWS.L1.height, rotY: 0 },
    { x: 4.6, z: HALF_D - WALL_T / 2, y0: WINDOWS.L1.sill, w: WINDOWS.L1.width, h: WINDOWS.L1.height, rotY: 0 },
    { x: -4.8, z: HALF_D - WALL_T / 2, y0: FLOOR.L2 + 0.8, w: 1.3, h: 2.0, rotY: 0 },
    { x: 4.8, z: HALF_D - WALL_T / 2, y0: FLOOR.L2 + 0.8, w: 1.3, h: 2.0, rotY: 0 },
    { x: 0, z: HALF_D - WALL_T / 2, y0: FLOOR.L3 + 0.7, w: 3.0, h: 2.4, rotY: 0 },
    { x: -5.6, z: HALF_D - WALL_T / 2, y0: FLOOR.L3 + 0.8, w: 1.5, h: 2.2, rotY: 0 },
    { x: 5.6, z: HALF_D - WALL_T / 2, y0: FLOOR.L3 + 0.8, w: 1.5, h: 2.2, rotY: 0 },
  ];
  const back = [
    { x: -4.8, z: -HALF_D + WALL_T / 2, y0: WINDOWS.L1.sill, w: 1.6, h: 2.6, rotY: Math.PI },
    { x: 4.8, z: -HALF_D + WALL_T / 2, y0: WINDOWS.L1.sill, w: 1.6, h: 2.6, rotY: Math.PI },
    { x: -9.6, z: -HALF_D + WALL_T / 2, y0: WINDOWS.L1.sill, w: 1.5, h: 2.6, rotY: Math.PI },
    { x: 9.6, z: -HALF_D + WALL_T / 2, y0: WINDOWS.L1.sill, w: 1.5, h: 2.6, rotY: Math.PI },
    { x: -4.8, z: -HALF_D + WALL_T / 2, y0: FLOOR.L2 + 0.8, w: 1.5, h: 2.2, rotY: Math.PI },
    { x: 4.8, z: -HALF_D + WALL_T / 2, y0: FLOOR.L2 + 0.8, w: 1.5, h: 2.2, rotY: Math.PI },
    { x: -9.6, z: -HALF_D + WALL_T / 2, y0: FLOOR.L2 + 0.8, w: 1.5, h: 2.2, rotY: Math.PI },
    { x: 9.6, z: -HALF_D + WALL_T / 2, y0: FLOOR.L2 + 0.8, w: 1.5, h: 2.2, rotY: Math.PI },
    { x: -4.8, z: -HALF_D + WALL_T / 2, y0: FLOOR.L3 + 0.8, w: 1.5, h: 2.2, rotY: Math.PI },
    { x: 4.8, z: -HALF_D + WALL_T / 2, y0: FLOOR.L3 + 0.8, w: 1.5, h: 2.2, rotY: Math.PI },
    { x: -9.6, z: -HALF_D + WALL_T / 2, y0: FLOOR.L3 + 0.8, w: 1.4, h: 2.1, rotY: Math.PI },
    { x: 9.6, z: -HALF_D + WALL_T / 2, y0: FLOOR.L3 + 0.8, w: 1.4, h: 2.1, rotY: Math.PI },
  ];
  const sideZ = [-5.6, -2.4, 2.4, 5.6];
  const side = [];
  for (let i = 0; i < sideZ.length; i += 1) {
    side.push({ x: -HALF_W + WALL_T / 2, z: sideZ[i], y0: WINDOWS.L1.sill, w: 1.7, h: 2.6, rotY: -Math.PI / 2 });
    side.push({ x: HALF_W - WALL_T / 2, z: sideZ[i], y0: WINDOWS.L1.sill, w: 1.7, h: 2.6, rotY: Math.PI / 2 });
    side.push({ x: -HALF_W + WALL_T / 2, z: sideZ[i], y0: FLOOR.L2 + 0.8, w: 1.6, h: 2.3, rotY: -Math.PI / 2 });
    side.push({ x: HALF_W - WALL_T / 2, z: sideZ[i], y0: FLOOR.L2 + 0.8, w: 1.6, h: 2.3, rotY: Math.PI / 2 });
    side.push({ x: -HALF_W + WALL_T / 2, z: sideZ[i], y0: FLOOR.L3 + 0.8, w: 1.5, h: 2.2, rotY: -Math.PI / 2 });
    side.push({ x: HALF_W - WALL_T / 2, z: sideZ[i], y0: FLOOR.L3 + 0.8, w: 1.5, h: 2.2, rotY: Math.PI / 2 });
  }
  const all = front.concat(back, side);
  for (let i = 0; i < all.length; i += 1) {
    const w = all[i];
    const name = 'Window_' + i;
    const group = new THREE.Group();
    group.name = name;
    group.position.set(w.x, w.y0, w.z);
    group.rotation.y = w.rotY;
    const batcher = createBatcher();
    const width = w.w;
    const height = w.h;
    batcher.geo(M.glass, archGeometry(width, height, 0.05), 0, 0, -0.02);
    const spring = archMetrics(width, height).spring;
    batcher.box(M.stone, 0.07, spring * 0.97, 0.11, -width / 4, spring * 0.48, 0.05);
    batcher.box(M.stone, 0.07, spring * 0.97, 0.11, width / 4, spring * 0.48, 0.05);
    batcher.box(M.stone, width + 0.52, 0.16, WALL_T + 0.34, 0, -0.08, 0.01);
    addArchTrim(batcher, width, height, 0.11, M.stone, 8);
    batcher.box(M.gold, 0.1, 0.1, 0.08, 0, height - 0.36, 0.1);
    batcher.flush(group);
    parent.add(group);
  }
}

function buildInteriorWalls(b) {
  // ä¸€å±‚ï¼šè¥¿ç¿¼ï¼ˆæŽ¥å¾…/ä¼‘æ¯ï¼‰ä¸Žä¸œç¿¼ï¼ˆå®¢æˆ¿/å‚¨è—ï¼‰
  addInteriorWallZ(b, {
    xCenter: -7.0, zCenter: 0, length: 17, baseY: FLOOR.L1 - 0.05, height: 4.85,
    doors: [
      { z: 4.6, y: FLOOR.L1, w: 1.35, h: 2.45 },
      { z: -4.4, y: FLOOR.L1, w: 1.35, h: 2.45 },
    ],
  });
  addInteriorWallZ(b, {
    xCenter: 7.0, zCenter: 0, length: 17, baseY: FLOOR.L1 - 0.05, height: 4.85,
    doors: [
      { z: 4.6, y: FLOOR.L1, w: 1.35, h: 2.45 },
      { z: -4.4, y: FLOOR.L1, w: 1.35, h: 2.45 },
    ],
  });
  addInteriorWallX(b, { xCenter: -10.0, zCenter: 0, length: 5.8, baseY: FLOOR.L1 - 0.05, height: 4.85, doors: [] });
  addInteriorWallX(b, { xCenter: 10.0, zCenter: 0, length: 5.8, baseY: FLOOR.L1 - 0.05, height: 4.85, doors: [] });

  // äºŒå±‚ï¼šå›¾ä¹¦é¦†/ä¼šè®®å®¤ï¼ˆè¥¿ï¼‰ï¼Œå®¢æˆ¿/èµ·å±…å®¤ï¼ˆä¸œï¼‰
  addInteriorWallZ(b, {
    xCenter: -7.0, zCenter: 0, length: 17, baseY: FLOOR.L2 - 0.05, height: 4.05,
    doors: [
      { z: 4.4, y: FLOOR.L2, w: 1.35, h: 2.45 },
      { z: -4.4, y: FLOOR.L2, w: 1.35, h: 2.45 },
    ],
  });
  addInteriorWallZ(b, {
    xCenter: 7.0, zCenter: 0, length: 17, baseY: FLOOR.L2 - 0.05, height: 4.05,
    doors: [
      { z: 4.4, y: FLOOR.L2, w: 1.35, h: 2.45 },
      { z: -4.4, y: FLOOR.L2, w: 1.35, h: 2.45 },
    ],
  });
  addInteriorWallX(b, { xCenter: -10.0, zCenter: 0, length: 5.8, baseY: FLOOR.L2 - 0.05, height: 4.05, doors: [] });
  addInteriorWallX(b, { xCenter: 10.0, zCenter: 0, length: 5.8, baseY: FLOOR.L2 - 0.05, height: 4.05, doors: [] });

  // ä¸‰å±‚ï¼šè¥¿ç¿¼ç”»å»Š/ç§˜å¯†æˆ¿é—´ï¼Œä¸œç¿¼æ˜Ÿå›¾å®¤
  addInteriorWallZ(b, {
    xCenter: -7.0, zCenter: 0, length: 17, baseY: FLOOR.L3 - 0.05, height: 3.85,
    doors: [
      { z: 3.2, y: FLOOR.L3, w: 1.35, h: 2.45 },
      { z: -5.0, y: FLOOR.L3, w: 1.3, h: 2.4 },
    ],
  });
  addInteriorWallZ(b, {
    xCenter: 7.0, zCenter: 0, length: 17, baseY: FLOOR.L3 - 0.05, height: 3.85,
    doors: [
      { z: 6.2, y: FLOOR.L3, w: 1.35, h: 2.45 },
      { z: -5.5, y: FLOOR.L3, w: 1.35, h: 2.45 },
    ],
  });
  addInteriorWallX(b, { xCenter: -10.0, zCenter: -1.6, length: 5.8, baseY: FLOOR.L3 - 0.05, height: 3.85, doors: [] });
  // è¿žæŽ¥èµ°å»Šä¸Žè§‚æ™¯å®¤ä¹‹é—´çš„éš”å¢™ï¼Œé¿å¼€äºŒå±‚ä¸Šä¸‰å±‚æ¥¼æ¢¯æ´žå£
  addInteriorWallX(b, {
    xCenter: -2.2, zCenter: -3.4, length: 9.6, baseY: FLOOR.L3 - 0.05, height: 3.85,
    doors: [{ x: -1.0, y: FLOOR.L3, w: 1.6, h: 2.6 }],
  });
  addInteriorWallX(b, { xCenter: 6.35, zCenter: -3.4, length: 1.3, baseY: FLOOR.L3 - 0.05, height: 3.85, doors: [] });
}

function buildDoorDecor(parent) {
  const doors = [
    { x: -7.0, z: 4.6, baseY: FLOOR.L1, rotY: -Math.PI / 2, w: 1.35, h: 2.45, openSign: -1, name: 'Door_L1_Reception' },
    { x: -7.0, z: -4.4, baseY: FLOOR.L1, rotY: -Math.PI / 2, w: 1.35, h: 2.45, openSign: -1, name: 'Door_L1_Lounge' },
    { x: 7.0, z: 4.6, baseY: FLOOR.L1, rotY: Math.PI / 2, w: 1.35, h: 2.45, openSign: 1, name: 'Door_L1_Guest' },
    { x: 7.0, z: -4.4, baseY: FLOOR.L1, rotY: Math.PI / 2, w: 1.35, h: 2.45, openSign: 1, name: 'Door_L1_Store' },
    { x: -7.0, z: 4.4, baseY: FLOOR.L2, rotY: -Math.PI / 2, w: 1.35, h: 2.45, openSign: -1, name: 'Door_L2_Meeting' },
    { x: -7.0, z: -4.4, baseY: FLOOR.L2, rotY: -Math.PI / 2, w: 1.35, h: 2.45, openSign: -1, name: 'Door_L2_Library' },
    { x: 7.0, z: 4.4, baseY: FLOOR.L2, rotY: Math.PI / 2, w: 1.35, h: 2.45, openSign: 1, name: 'Door_L2_Sitting' },
    { x: 7.0, z: -4.4, baseY: FLOOR.L2, rotY: Math.PI / 2, w: 1.35, h: 2.45, openSign: 1, name: 'Door_L2_Guest' },
    { x: -7.0, z: 3.2, baseY: FLOOR.L3, rotY: -Math.PI / 2, w: 1.35, h: 2.45, openSign: -1, name: 'Door_L3_Gallery' },
    { x: -7.0, z: -5.0, baseY: FLOOR.L3, rotY: -Math.PI / 2, w: 1.3, h: 2.4, openSign: 0, name: 'Door_L3_Secret' },
    { x: 7.0, z: 6.2, baseY: FLOOR.L3, rotY: Math.PI / 2, w: 1.35, h: 2.45, openSign: 1, name: 'Door_L3_Map' },
    { x: 7.0, z: -5.5, baseY: FLOOR.L3, rotY: Math.PI / 2, w: 1.35, h: 2.45, openSign: 1, name: 'Door_L3_MapBack' },
  ];
  for (let i = 0; i < doors.length; i += 1) {
    // 室内门洞保持常开，确保每个房间可通行；仅主门保留可开合门扇。
    addArchDoorway(parent, doors[i].name, { ...doors[i], openSign: 0 });
  }
  // äºŒå±‚è§‚æ™¯é˜³å°çš„è½åœ°é—¨æ´žçŸ³æ¡†
  addArchDoorway(parent, 'BalconyDoorTrim', {
    x: 0, z: HALF_D - 0.03, baseY: FLOOR.L2, rotY: Math.PI, w: 2.6, h: 2.8, openSign: 0,
  });
}

function buildGrandStair(b) {
  const steps = 27;
  const rise = FLOOR.L2 / steps;
  const tread = 0.26;
  const width = 3.2;
  const zStart = 1.3;
  const x = 0;
  for (let i = 0; i < steps; i += 1) {
    const top = (i + 1) * rise;
    const z = zStart - (i + 0.5) * tread;
    b.box(M.stoneDark, width, top, tread, x, top / 2, z);
    b.box(M.carpet, width - 0.7, 0.02, tread + 0.01, x, top + 0.011, z);
    b.box(M.gold, width + 0.24, 0.04, 0.06, x, top - 0.02, z + tread / 2);
  }
  // ä¾§å‘æ æ¿ä¸Žæ‰¶æ‰‹
  for (let side = -1; side <= 1; side += 2) {
    const px = side * (width / 2 + 0.08);
    for (let i = 0; i < steps; i += 3) {
      const top = (i + 1) * rise;
      b.box(M.stone, 0.16, 0.95, 0.16, px, top + 0.47, zStart - (i + 0.5) * tread);
      b.box(M.gold, 0.2, 0.08, 0.2, px, top + 0.95, zStart - (i + 0.5) * tread);
    }
    b.beam(
      M.gold,
      new THREE.Vector3(px, rise + 0.95, zStart - 0.1),
      new THREE.Vector3(px, FLOOR.L2 + 0.95, zStart - steps * tread + 0.1),
      0.11,
      0.09,
    );
    b.box(M.stone, 0.12, 0.5, steps * tread, px, 0.25, zStart - steps * tread / 2);
  }
}

function buildUpperStair(b) {
  const steps = 23;
  const rise = (FLOOR.L3 - FLOOR.L2) / steps;
  const tread = 0.26;
  const width = 2.4;
  const zStart = -1.5;
  const x = 4.2;
  for (let i = 0; i < steps; i += 1) {
    const top = FLOOR.L2 + (i + 1) * rise;
    const z = zStart - (i + 0.5) * tread;
    b.box(M.stoneDark, width, (i + 1) * rise, tread, x, FLOOR.L2 + ((i + 1) * rise) / 2, z);
    b.box(M.carpet, width - 0.5, 0.02, tread + 0.01, x, top + 0.011, z);
  }
  for (let side = -1; side <= 1; side += 2) {
    if (side < 0) continue; // è¥¿ä¾§æ˜¯æ¢¯äº•æ æ†ï¼Œå¦è®¾
    const px = x + side * (width / 2 + 0.06);
    for (let i = 0; i < steps; i += 3) {
      const top = FLOOR.L2 + (i + 1) * rise;
      b.box(M.stone, 0.14, 0.95, 0.14, px, top + 0.47, zStart - (i + 0.5) * tread);
    }
    b.beam(M.gold, new THREE.Vector3(px, FLOOR.L2 + rise + 0.95, zStart), new THREE.Vector3(px, FLOOR.L3 + 0.95, zStart - steps * tread), 0.1, 0.08);
  }
}

function buildRailings(b) {
  // äºŒå±‚å¤§æ¥¼æ¢¯æ´žå£ï¼ˆèƒŒé¢æ˜¯æ¥¼æ¢¯åˆ°è¾¾æ–¹å‘ï¼Œç•™ç©ºï¼‰
  addRailing(b, 'Rail_L2_StairWest', { x1: -1.95, z1: -5.72, x2: -1.95, z2: 1.3, y: FLOOR.L2, height: 0.95 });
  addRailing(b, 'Rail_L2_StairEast', { x1: 1.95, z1: -5.72, x2: 1.95, z2: 1.3, y: FLOOR.L2, height: 0.95 });
  addRailing(b, 'Rail_L2_StairFront', { x1: -1.95, z1: 1.3, x2: 1.95, z2: 1.3, y: FLOOR.L2, height: 0.95 });
  // äºŒå±‚ä¸Šä¸‰å±‚æ¥¼æ¢¯æ´žå£
  addRailing(b, 'Rail_L2_UpStairWest', { x1: 2.85, z1: -7.5, x2: 2.85, z2: -1.3, y: FLOOR.L2, height: 0.95 });
  addRailing(b, 'Rail_L2_UpStairNorth', { x1: 2.85, z1: -7.5, x2: 5.55, z2: -7.5, y: FLOOR.L2, height: 0.95 });
  addRailing(b, 'Rail_L2_UpStairEast', { x1: 5.55, z1: -7.5, x2: 5.55, z2: -1.3, y: FLOOR.L2, height: 0.95 });
  // ä¸‰å±‚æ´žå£ï¼šåŒ—ä¾§æ˜¯æ¥¼æ¢¯åˆ°è¾¾æ–¹å‘ï¼Œå—ä¾§ç•™æ æ†
  addRailing(b, 'Rail_L3_UpStairWest', { x1: 2.85, z1: -7.5, x2: 2.85, z2: -1.3, y: FLOOR.L3, height: 0.95 });
  addRailing(b, 'Rail_L3_UpStairEast', { x1: 5.55, z1: -7.5, x2: 5.55, z2: -1.3, y: FLOOR.L3, height: 0.95 });
  addRailing(b, 'Rail_L3_UpStairSouth', { x1: 2.85, z1: -1.3, x2: 5.55, z2: -1.3, y: FLOOR.L3, height: 0.95 });
}

function buildBalcony(b) {
  b.box(M.stone, 8.4, 0.3, 2.3, 0, FLOOR.L2 - 0.15, 9.65);
  b.box(M.stoneDark, 8.6, 0.14, 2.4, 0, FLOOR.L2 - 0.33, 9.65);
  for (let x = -3.6; x <= 3.6; x += 2.4) {
    b.box(M.stone, 0.28, 0.5, 0.8, x, FLOOR.L2 - 0.55, 9.9);
  }
  addRailing(b, 'Rail_BalconyFront', { x1: -4.2, z1: 10.8, x2: 4.2, z2: 10.8, y: FLOOR.L2, height: 1.0 });
  addRailing(b, 'Rail_BalconyWest', { x1: -4.2, z1: 8.5, x2: -4.2, z2: 10.8, y: FLOOR.L2, height: 1.0 });
  addRailing(b, 'Rail_BalconyEast', { x1: 4.2, z1: 8.5, x2: 4.2, z2: 10.8, y: FLOOR.L2, height: 1.0 });
}

function buildPortal(b) {
  // ä¸»é—¨é—¨å»Šï¼šä¸‰å±‚å æ‹±ã€ç«‹æŸ±ã€é‡‘è‰²å±±èŠ±ä¸Žç™¾åˆå¾½ç« 
  localBatch(b, 'Portal', [0, 0, HALF_D], 0, (bb) => {
    addArchTrim(bb, 3.4, 3.6, 0.18, M.stone, 9);
    addArchTrim(bb, 4.0, 4.15, 0.06, M.stone, 9);
    for (let side = -1; side <= 1; side += 2) {
      bb.geo(M.stone, new THREE.CylinderGeometry(0.22, 0.26, 3.0, 12), side * 1.98, 1.5, 0.24);
      bb.box(M.gold, 0.56, 0.14, 0.56, side * 1.98, 3.03, 0.24);
      bb.box(M.stone, 0.62, 0.16, 0.62, side * 1.98, 0.08, 0.24);
      bb.box(M.stone, 0.5, 0.5, 0.18, side * 2.55, 3.3, 0.16);
      bb.box(M.gold, 0.2, 0.2, 0.2, side * 2.55, 3.64, 0.2);
    }
    bb.box(M.stone, 4.6, 0.18, 0.5, 0, 3.74, 0.16);
    const tri = new THREE.Shape();
    tri.moveTo(-2.3, 0);
    tri.lineTo(2.3, 0);
    tri.lineTo(0, 0.55);
    tri.closePath();
    bb.geo(M.stone, new THREE.ExtrudeGeometry(tri, { depth: 0.45, bevelEnabled: false, steps: 1 }), 0, 3.86, 0.02);
    addFleur(bb, 0, 3.96, 0.5, 0.72, 0, M.gold);
    bb.box(M.gold, 5.0, 0.08, 0.12, 0, 3.84, 0.46);
  });
  // é—¨ä¸Šæ–¹çš„æš–å…‰å°–æ‹±æ°”çª—
  const lunette = new THREE.Shape();
  lunette.moveTo(-1.7, 0);
  lunette.quadraticCurveTo(-1.7, 0.693, 0, 1.26);
  lunette.quadraticCurveTo(1.7, 0.693, 1.7, 0);
  lunette.closePath();
  b.geo(M.glass, new THREE.ExtrudeGeometry(lunette, { depth: 0.06, bevelEnabled: false, curveSegments: 6, steps: 1 }), 0, 2.34, HALF_D - 0.22);
  b.box(M.gold, 0.06, 0.9, 0.08, -0.4, 2.8, HALF_D - 0.17);
  b.box(M.gold, 0.06, 0.9, 0.08, 0.4, 2.8, HALF_D - 0.17);
  // é—¨å‰çŸ³ç¯
  addSconce(b, 'PortalLampWest', { x: -2.75, y: 2.35, z: HALF_D + 0.2, rotY: 0 });
  addSconce(b, 'PortalLampEast', { x: 2.75, y: 2.35, z: HALF_D + 0.2, rotY: 0 });
  // ä¸»é—¨é—¨æ§›
  b.box(M.stoneDark, 3.7, 0.08, 0.9, 0, 0.04, HALF_D - 0.1);
  // ç«‹é¢æ——å¸œ
  addBanner(b, 'Banner_FrontWest', { x: -3.35, y: 4.3, z: HALF_D + 0.24, rotY: 0, width: 0.9, height: 2.3 });
  addBanner(b, 'Banner_FrontEast', { x: 3.35, y: 4.3, z: HALF_D + 0.24, rotY: 0, width: 0.9, height: 2.3 });
}

function buildFacadeTrim(b) {
  const shaftH = 12.3;
  function frontButtress(x, sign) {
    const z = sign * (HALF_D + 0.14);
    b.box(M.stone, 0.8, 0.6, 0.62, x, 0.3, z);
    b.box(M.stone, 0.55, shaftH, 0.42, x, shaftH / 2, z);
    b.box(M.stone, 0.72, 0.3, 0.58, x, shaftH + 0.12, z);
    b.box(M.stoneDark, 0.26, 1.1, 0.26, x, 13.0, z);
    b.geo(M.gold, new THREE.SphereGeometry(0.14, 10, 8), x, 13.65, z);
  }
  function sideButtress(x, sign, z) {
    const px = sign * (HALF_W + 0.02);
    b.box(M.stone, 0.62, 0.6, 0.8, px, 0.3, z);
    b.box(M.stone, 0.42, shaftH, 0.55, px, shaftH / 2, z);
    b.box(M.stone, 0.58, 0.3, 0.72, px, shaftH + 0.12, z);
    b.box(M.stoneDark, 0.26, 1.1, 0.26, px, 13.0, z);
    b.geo(M.gold, new THREE.SphereGeometry(0.14, 10, 8), px, 13.65, z);
  }
  const frontXs = [-7.0, -3.2, 3.2, 7.0];
  for (let i = 0; i < frontXs.length; i += 1) {
    frontButtress(frontXs[i], 1);
    frontButtress(frontXs[i], -1);
  }
  for (let side = -1; side <= 1; side += 2) {
    sideButtress(0, side, 0);
    sideButtress(0, side, -7.2);
    sideButtress(0, side, 7.2);
  }
  // 转角石柱
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      b.box(M.stone, 0.95, 13.2, 0.95, sx * (HALF_W + 0.02), 6.6, sz * (HALF_D + 0.02));
      b.box(M.stoneDark, 0.7, 0.34, 0.7, sx * (HALF_W + 0.02), 13.3, sz * (HALF_D + 0.02));
      b.box(M.stoneDark, 0.28, 1.15, 0.28, sx * (HALF_W + 0.02), 14.0, sz * (HALF_D + 0.02));
      b.geo(M.gold, new THREE.SphereGeometry(0.15, 10, 8), sx * (HALF_W + 0.02), 14.65, sz * (HALF_D + 0.02));
    }
  }
  // 腰线
  const bands = [4.62, 8.62, 12.42];
  for (let i = 0; i < bands.length; i += 1) {
    b.box(M.stone, 26.1, 0.16, 0.14, 0, bands[i], HALF_D + 0.06);
    b.box(M.stone, 26.1, 0.16, 0.14, 0, bands[i], -HALF_D - 0.06);
    b.box(M.stone, 0.14, 0.16, 17.0, HALF_W + 0.06, bands[i], 0);
    b.box(M.stone, 0.14, 0.16, 17.0, -HALF_W - 0.06, bands[i], 0);
  }
  // 中央山花
  }

function buildMainRoof(b) {
  const angle = Math.atan2(5.0, 13.0);
  const slopeLength = Math.sqrt(13.0 * 13.0 + 5.0 * 5.0) + 0.5;
  const midX = 6.5;
  const midY = 15.1;
  // 东西两坡，山墙朝前后
  b.box(M.roof, slopeLength, 0.3, 17.9, midX, midY, 0, 0, 0, -angle);
  b.box(M.roof, slopeLength, 0.3, 17.9, -midX, midY, 0, 0, 0, angle);
  // 屋脊与檐口金饰
  b.box(M.gold, 0.34, 0.18, 18.0, 0, 17.72, 0);
  b.box(M.gold, 0.2, 0.14, 18.0, HALF_W + 0.02, 12.64, 0);
  b.box(M.gold, 0.2, 0.14, 18.0, -HALF_W - 0.02, 12.64, 0);
  // 顺坡瓦筋
  for (let i = -4; i <= 4; i += 1) {
    const z = i * 2.1;
    b.box(M.roofRib, slopeLength - 0.4, 0.1, 0.14, midX + 0.06, midY + 0.15, z, 0, 0, -angle);
    b.box(M.roofRib, slopeLength - 0.4, 0.1, 0.14, -midX - 0.06, midY + 0.15, z, 0, 0, angle);
  }
  // 前后大山墙
  const gable = new THREE.Shape();
  gable.moveTo(-HALF_W, 0);
  gable.lineTo(HALF_W, 0);
  gable.lineTo(0, 5.0);
  gable.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gable, { depth: WALL_T, bevelEnabled: false, steps: 1 });
  b.geo(M.wall, gableGeo, 0, FLOOR.EAVE, HALF_D - WALL_T, 0, 0, 0);
  b.geo(M.wall, gableGeo, 0, FLOOR.EAVE, -HALF_D, 0, 0, 0);
  // 山墙金边与徽章
  b.beam(M.gold, new THREE.Vector3(-HALF_W, 12.64, HALF_D + 0.06), new THREE.Vector3(0, 17.64, HALF_D + 0.06), 0.16, 0.12);
  b.beam(M.gold, new THREE.Vector3(HALF_W, 12.64, HALF_D + 0.06), new THREE.Vector3(0, 17.64, HALF_D + 0.06), 0.16, 0.12);
  b.beam(M.gold, new THREE.Vector3(-HALF_W, 12.64, -HALF_D - 0.06), new THREE.Vector3(0, 17.64, -HALF_D - 0.06), 0.16, 0.12);
  b.beam(M.gold, new THREE.Vector3(HALF_W, 12.64, -HALF_D - 0.06), new THREE.Vector3(0, 17.64, -HALF_D - 0.06), 0.16, 0.12);
  b.geo(M.gold, new THREE.TorusGeometry(1.45, 0.075, 8, 40), 0, 14.55, HALF_D + 0.04);
  addFleur(b, 0, 13.55, HALF_D + 0.1, 2.1, 0, M.gold);
  b.geo(M.gold, new THREE.TorusGeometry(1.3, 0.06, 8, 36), 0, 14.55, -HALF_D - 0.04);
  addFleur(b, 0, 13.55, -HALF_D - 0.1, 2.0, Math.PI, M.gold);
  // 山墙尖饰
  for (let side = -1; side <= 1; side += 2) {
    b.box(M.gold, 0.2, 0.9, 0.2, 0, 17.8, side * (HALF_D + 0.1));
    b.geo(M.gold, new THREE.SphereGeometry(0.15, 10, 8), 0, 18.2, side * (HALF_D + 0.1));
  }
  // 烟囱
  for (let side = -1; side <= 1; side += 2) {
    b.box(M.stone, 1.1, 3.4, 1.1, side * 9.0, 15.5, -3.2);
    b.box(M.stoneDark, 1.42, 0.24, 1.42, side * 9.0, 17.3, -3.2);
    b.box(M.gold, 1.22, 0.12, 1.22, side * 9.0, 17.44, -3.2);
  }
}

function buildTowerBaseFloor(b, cx, cz, radius, topY) {
  b.geo(M.stoneDark, new THREE.CylinderGeometry(radius, radius, 0.42, 28), cx, topY - 0.21, cz);
}

function addTowerLevelShell(b, options) {
  const outer = options.outer;
  const inner = options.inner;
  const base = options.baseY;
  const height = options.height;
  const gapHalf = options.gapHalf || 0;
  const gapAngle = options.gapAngle !== undefined ? options.gapAngle : 90;
  if (gapHalf > 0) {
    const wallStart = THREE.MathUtils.degToRad(gapAngle + gapHalf);
    const wallEnd = THREE.MathUtils.degToRad(gapAngle + 360 - gapHalf);
    addArcWall(b, options.cx, options.cz, base, height, outer, inner, wallStart, wallEnd, M.wall);
    const aboveBase = base + options.gapTop;
    addArcWall(
      b,
      options.cx,
      options.cz,
      aboveBase,
      base + height - aboveBase,
      outer,
      inner,
      THREE.MathUtils.degToRad(gapAngle - gapHalf),
      THREE.MathUtils.degToRad(gapAngle + gapHalf),
      M.wall,
    );
  } else {
    addArcWall(b, options.cx, options.cz, base, height, outer, inner, 0.001, Math.PI - 0.001, M.wall);
    addArcWall(b, options.cx, options.cz, base, height, outer, inner, Math.PI + 0.001, Math.PI * 2 - 0.001, M.wall);
  }
}

function addArcWall(batcher, cx, cz, baseY, height, outer, inner, startAngle, endAngle, material) {
  if (height <= 0.01) return;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, startAngle, endAngle, false);
  shape.lineTo(Math.cos(endAngle) * inner, Math.sin(endAngle) * inner);
  shape.absarc(0, 0, inner, endAngle, startAngle, true);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 16,
    steps: 1,
  });
  const matrix = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  matrix.setPosition(cx, baseY, cz);
  geometry.applyMatrix4(matrix);
  batcher.raw(material, geometry);
}

function addTowerBands(b, cx, cz, y, radiusOuter, radiusInner) {
  b.geo(M.stone, new THREE.CylinderGeometry(radiusOuter + 0.12, radiusOuter + 0.12, 0.22, 32), cx, y, cz);
  b.geo(M.gold, new THREE.CylinderGeometry(radiusOuter + 0.16, radiusOuter + 0.16, 0.08, 32), cx, y - 0.12, cz);
}

function addTowerRoof(b, cx, cz, baseY, radius, height, finialTop) {
  b.geo(M.roof, new THREE.CylinderGeometry(0, radius + 0.35, height, 20), cx, baseY + height / 2, cz);
  b.geo(M.gold, new THREE.CylinderGeometry(radius + 0.38, radius + 0.38, 0.12, 24), cx, baseY + 0.06, cz);
  b.box(M.gold, 0.16, finialTop - (baseY + height) + 0.2, 0.16, cx, (baseY + height + finialTop) / 2, cz);
  b.geo(M.gold, new THREE.SphereGeometry(0.2, 12, 8), cx, baseY + height + 0.18, cz);
  b.geo(M.gold, new THREE.SphereGeometry(0.11, 10, 8), cx, finialTop, cz);
}

function buildEastTower(b) {
  const cx = 9.7;
  const cz = 10.8;
  const outer = 2.7;
  const inner = 2.4;
  buildTowerBaseFloor(b, cx, cz, outer - 0.05, 0);
  addTowerLevelShell(b, { cx, cz, outer, inner, baseY: -0.05, height: 4.85, gapAngle: 90, gapHalf: 27, gapTop: 3.2 });
  addTowerLevelShell(b, { cx, cz, outer, inner, baseY: FLOOR.L2 - 0.05, height: 4.05, gapHalf: 0 });
  addTowerLevelShell(b, { cx, cz, outer, inner, baseY: FLOOR.L3 - 0.05, height: 3.85, gapHalf: 0 });
  addTowerLevelShell(b, { cx, cz, outer, inner, baseY: FLOOR.EAVE - 0.05, height: 5.65, gapHalf: 0 });
  // å¡”é¡¶å¼€æ•žè§‚æ™¯å±‚
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const px = cx + Math.cos(angle) * (outer - 0.2);
    const pz = cz - Math.sin(angle) * (outer - 0.2);
    b.box(M.stone, 0.28, 2.4, 0.28, px, 19.4, pz);
    b.box(M.gold, 0.34, 0.12, 0.34, px, 20.62, pz);
  }
  addArcWall(b, cx, cz, 18.2, 0.3, outer + 0.1, inner, 0, Math.PI * 2 - 0.01, M.stone);
  // è§‚æ™¯å±‚åœ°é¢ï¼ˆç•™å‡ºæ—‹æ¢¯å‡ºå£ï¼‰
  addArcWall(b, cx, cz, 18.2, 0.06, outer - 0.1, 0.55, Math.PI, Math.PI * 2.5, M.stoneDark);
  // å¤–åœˆæ å¢™ä¸Žå¼€æ•žå°–é¡¶
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    const px = cx + Math.cos(angle) * (outer - 0.12);
    const pz = cz - Math.sin(angle) * (outer - 0.12);
    b.box(M.stone, 0.5, 0.9, 0.24, px, 18.65, pz, Math.PI / 2 - angle);
  }
  addArcWall(b, cx, cz, 20.6, 0.3, outer + 0.12, inner, 0, Math.PI * 2 - 0.01, M.stone);
  addTowerBands(b, cx, cz, 4.8, outer, inner);
  addTowerBands(b, cx, cz, 8.8, outer, inner);
  addTowerBands(b, cx, cz, 12.6, outer, inner);
  addTowerBands(b, cx, cz, 18.2, outer, inner);
  addTowerRoof(b, cx, cz, 20.9, outer + 0.2, 4.4, 26.2);
  // å¡”èº«å‘å…‰çª—é¾›
  const levels = [
    { y: 0.05, h: 4.8, angles: [0, 150, 210] },
    { y: 4.8, h: 4.0, angles: [0, 150, 210] },
    { y: 8.8, h: 3.8, angles: [0, 150, 210] },
    { y: 12.6, h: 5.6, angles: [0, 60, 150, 210, 300] },
  ];
  for (let l = 0; l < levels.length; l += 1) {
    for (let i = 0; i < levels[l].angles.length; i += 1) {
      addEmbrasure(b, 'EastTowerWindow_' + l + '_' + i, {
        cx, cz, radius: outer + 0.02, baseY: levels[l].y, height: levels[l].h,
        angle: THREE.MathUtils.degToRad(levels[l].angles[i]),
      });
    }
  }
  // èžºæ—‹æ¥¼æ¢¯ï¼š101 çº§ï¼Œç›´è¾¾è§‚æ™¯å±‚
  const stair = buildSpiralStair(b, cx, cz, 0.4, 2.28, 0.18);
  stair.build(0, 101, 18.18);
  // è§‚æ™¯å±‚å‡ºå£ä¾§æ æ†
  addRailing(b, 'Rail_EastTowerGap', { x1: cx, z1: cz - 0.55, x2: cx, z2: cz - 2.45, y: 18.2, height: 0.95 });
}

function buildSpiralStair(b, cx, cz, innerR, outerR, rise) {
  return {
    build(startY, count, topY) {
      const angleStep = (Math.PI * 2) / 24;
      const baseAngle = Math.PI / 2;
      b.geo(M.metalDark, new THREE.CylinderGeometry(innerR, innerR, topY, 12), cx, topY / 2, cz);
      for (let i = 0; i < count; i += 1) {
        const y = startY + (i + 1) * rise;
        const a0 = baseAngle + i * angleStep;
        const a1 = a0 + angleStep + 0.008;
        const shape = new THREE.Shape();
        shape.absarc(0, 0, outerR, a0, a1, false);
        shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
        shape.absarc(0, 0, innerR, a1, a0, true);
        shape.closePath();
        const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false, curveSegments: 4, steps: 1 });
        const matrix = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
        matrix.setPosition(cx, y - 0.12, cz);
        geometry.applyMatrix4(matrix);
        b.raw(M.stoneDark, geometry);
        const strip = new THREE.Shape();
        strip.absarc(0, 0, outerR - 0.03, a0, a1, false);
        strip.lineTo(Math.cos(a1) * (outerR - 0.16), Math.sin(a1) * (outerR - 0.16));
        strip.absarc(0, 0, outerR - 0.16, a1, a0, true);
        strip.closePath();
        const stripGeo = new THREE.ExtrudeGeometry(strip, { depth: 0.03, bevelEnabled: false, curveSegments: 4, steps: 1 });
        const stripMatrix = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
        stripMatrix.setPosition(cx, y, cz);
        stripGeo.applyMatrix4(stripMatrix);
        b.raw(M.gold, stripGeo);
      }
    },
  };
}

function buildWestTower(b) {
  const cx = -9.7;
  const cz = 10.5;
  const outer = 2.5;
  const inner = 2.2;
  buildTowerBaseFloor(b, cx, cz, outer - 0.05, 0);
  buildTowerBaseFloor(b, cx, cz, outer - 0.05, FLOOR.L2);
  buildTowerBaseFloor(b, cx, cz, outer - 0.05, FLOOR.L3);
  addTowerLevelShell(b, { cx, cz, outer, inner, baseY: -0.05, height: 4.85, gapAngle: 90, gapHalf: 30, gapTop: 3.1 });
  addTowerLevelShell(b, { cx, cz, outer, inner, baseY: FLOOR.L2 - 0.05, height: 4.05, gapAngle: 90, gapHalf: 30, gapTop: 2.8 });
  addTowerLevelShell(b, { cx, cz, outer, inner, baseY: FLOOR.L3 - 0.05, height: 3.85, gapAngle: 90, gapHalf: 30, gapTop: 2.7 });
  addTowerBands(b, cx, cz, 4.8, outer, inner);
  addTowerBands(b, cx, cz, 8.8, outer, inner);
  addTowerBands(b, cx, cz, 12.6, outer, inner);
  addTowerRoof(b, cx, cz, 12.6, outer, 4.8, 18.2);
  const levels = [
    { y: 0.05, h: 4.8, angles: [0, 150, 210, 300] },
    { y: 4.8, h: 4.0, angles: [0, 150, 210, 300] },
    { y: 8.8, h: 3.8, angles: [0, 150, 210, 300] },
  ];
  for (let l = 0; l < levels.length; l += 1) {
    for (let i = 0; i < levels[l].angles.length; i += 1) {
      addEmbrasure(b, 'WestTowerWindow_' + l + '_' + i, {
        cx, cz, radius: outer + 0.02, baseY: levels[l].y, height: levels[l].h,
        angle: THREE.MathUtils.degToRad(levels[l].angles[i]),
      });
    }
  }
}

function buildNorthTower(b) {
  const cx = 0;
  const cz = -10.35;
  const outer = 2.35;
  const inner = 2.0;
  buildTowerBaseFloor(b, cx, cz, outer - 0.05, 0);
  buildTowerBaseFloor(b, cx, cz, outer - 0.05, FLOOR.L2);
  buildTowerBaseFloor(b, cx, cz, outer - 0.05, FLOOR.L3);
  addTowerLevelShell(b, { cx, cz, outer, inner, baseY: -0.05, height: 4.85, gapAngle: 270, gapHalf: 30, gapTop: 3.0 });
  addTowerLevelShell(b, { cx, cz, outer, inner, baseY: FLOOR.L2 - 0.05, height: 4.05, gapAngle: 270, gapHalf: 30, gapTop: 2.8 });
  addTowerLevelShell(b, { cx, cz, outer, inner, baseY: FLOOR.L3 - 0.05, height: 3.85, gapAngle: 270, gapHalf: 30, gapTop: 2.6 });
  addTowerBands(b, cx, cz, 4.8, outer, inner);
  addTowerBands(b, cx, cz, 8.8, outer, inner);
  addTowerBands(b, cx, cz, 12.6, outer, inner);
  addTowerRoof(b, cx, cz, 12.6, outer, 7.6, 21.2);
  const angles = [0, 45, 135, 180, 225, 315];
  for (let l = 0; l < 3; l += 1) {
    for (let i = 0; i < angles.length; i += 1) {
      addEmbrasure(b, 'NorthTowerWindow_' + l + '_' + i, {
        cx, cz, radius: outer + 0.02, baseY: l === 0 ? 0.05 : (l === 1 ? 4.85 : 8.85), height: 3.8,
        angle: THREE.MathUtils.degToRad(angles[i]),
      });
    }
  }
}

function buildTowerLinks(parent) {
  // å¡”ä¸Žä¸»æ¥¼è¿žæŽ¥çš„é—¨æ´žçŸ³æ¡†ï¼ˆæ­£é¢ï¼‰
  localBatch(parent, 'TowerLinkTrim_West', [-9.7, 0, HALF_D + 0.02], 0, (b) => {
    addArchTrim(b, 2.4, 3.0, 0.18, M.stone, 6);
  });
  localBatch(parent, 'TowerLinkTrim_East', [9.7, 0, HALF_D + 0.02], 0, (b) => {
    addArchTrim(b, 2.4, 3.0, 0.18, M.stone, 6);
  });
  // è¥¿å¡”äºŒå±‚ã€ä¸‰å±‚é—¨æ´ž
  localBatch(parent, 'TowerLinkTrim_WestUpper', [-9.7, FLOOR.L2, HALF_D + 0.02], 0, (b) => {
    addArchTrim(b, 2.2, 2.6, 0.18, M.stone, 6);
  });
  localBatch(parent, 'TowerLinkTrim_WestTop', [-9.7, FLOOR.L3, HALF_D + 0.02], 0, (b) => {
    addArchTrim(b, 2.0, 2.6, 0.18, M.stone, 6);
  });
  // åŒ—å¡”ä¸‰å±‚é—¨æ´ž
  for (let level = 0; level < 3; level += 1) {
    localBatch(parent, 'NorthTowerTrim_' + level, [0, level === 0 ? 0 : (level === 1 ? FLOOR.L2 : FLOOR.L3), -HALF_D - 0.02], Math.PI, (b) => {
      addArchTrim(b, 2.0, 2.8, 0.18, M.stone, 6);
    });
  }
}

function buildHallDetails(b) {
  // å¤§åŽ…å£æŸ±ä¸Žé¡¶é¢çº¿è„š
  for (let i = -2; i <= 2; i += 1) {
    if (i === 0) continue;
    b.box(M.stone, 0.55, 4.4, 0.55, i * 4.6, 2.2, HALF_D - WALL_T - 0.3);
    b.box(M.gold, 0.7, 0.14, 0.7, i * 4.6, 4.4, HALF_D - WALL_T - 0.3);
  }
  b.box(M.stone, 25.6, 0.2, 0.5, 0, 4.62, HALF_D - WALL_T - 0.25);
  b.box(M.stone, 25.6, 0.2, 0.5, 0, 4.62, -HALF_D + WALL_T + 0.25);
  // ä¸€å±‚ä¾§å¢™æ——å¸œ
  addBanner(b, 'Banner_HallWest1', { x: -HALF_W + 0.34, y: 4.1, z: 1.4, rotY: Math.PI / 2, width: 0.9, height: 2.4 });
  addBanner(b, 'Banner_HallEast1', { x: HALF_W - 0.34, y: 4.1, z: 1.4, rotY: -Math.PI / 2, width: 0.9, height: 2.4 });
  addBanner(b, 'Banner_HallWest2', { x: -HALF_W + 0.34, y: 4.1, z: -5.2, rotY: Math.PI / 2, width: 0.9, height: 2.4 });
  addBanner(b, 'Banner_HallEast2', { x: HALF_W - 0.34, y: 4.1, z: -5.2, rotY: -Math.PI / 2, width: 0.9, height: 2.4 });
  // å¤§åŽ…åœ°é¢ç™¾åˆå¾½ç« 
  addFleur(b, 0, 0.05, 4.6, 3.2, 0, M.gold, true);
  // äºŒå±‚å›žå»Šæ——å¸œ
  addBanner(b, 'Banner_GalleryWest', { x: -6.7, y: 8.1, z: 2.0, rotY: Math.PI / 2, width: 0.8, height: 2.1 });
  addBanner(b, 'Banner_GalleryEast', { x: 6.7, y: 8.1, z: 2.0, rotY: -Math.PI / 2, width: 0.8, height: 2.1 });
  // äºŒå±‚æ æ†æŸ±å¤´
  for (let i = -2; i <= 2; i += 1) {
    b.geo(M.gold, new THREE.SphereGeometry(0.1, 10, 8), i * 1.95, FLOOR.L2 + 1.12, 1.3);
  }
}

function buildLibrary(b) {
  const y = FLOOR.L2;
  addBookshelf(b, -12.35, -2.2, -Math.PI / 2, y, 2.4, 3.2, 0.42, 5);
  addBookshelf(b, -12.35, -5.0, -Math.PI / 2, y, 2.4, 3.2, 0.42, 5);
  addBookshelf(b, -9.4, -7.9, Math.PI, y, 2.2, 3.0, 0.42, 4);
  addBookshelf(b, -11.6, -7.9, Math.PI, y, 2.2, 3.0, 0.42, 4);
  addBookshelf(b, -7.5, -6.8, Math.PI / 2, y, 1.8, 2.8, 0.4, 4);
  addTable(b, -9.9, -3.6, 0, y, 2.6, 1.2, 0.78, M.wood, M.woodDark);
  addChair(b, -10.9, -3.6, Math.PI / 2, y, M.fabric, M.woodDark);
  addChair(b, -8.9, -3.6, -Math.PI / 2, y, M.fabric, M.woodDark);
  addChair(b, -9.9, -2.6, 0, y, M.fabric, M.woodDark);
  addChair(b, -9.9, -4.6, Math.PI, y, M.fabric, M.woodDark);
  addGlobe(b, 'LibraryGlobe', -8.2, -7.3, y, 1.1);
  addTable(b, -8.3, -5.9, 0, y, 1.0, 0.7, 0.55, M.woodDark, M.wood);
  addCandelabra(b, -8.3, -5.9, y + 0.55, 0.7);
  b.box(M.carpet, 3.8, 0.02, 2.6, -9.9, y + 0.012, -3.6);
  addBanner(b, 'Banner_Library', { x: -7.45, y: y + 3.3, z: -1.2, rotY: Math.PI / 2, width: 0.8, height: 2.1 });
  addSconce(b, 'Sconce_Library1', { x: -12.6, y: y + 2.1, z: -1.0, rotY: Math.PI / 2 });
  addSconce(b, 'Sconce_Library2', { x: -12.6, y: y + 2.1, z: -6.2, rotY: Math.PI / 2 });
}

function buildReception(b) {
  const y = FLOOR.L1;
  addTable(b, -11.6, 4.4, Math.PI / 2, y, 3.0, 0.9, 1.05, M.wood, M.woodDark);
  addChair(b, -9.8, 3.3, -Math.PI / 2, y, M.fabric, M.woodDark);
  addChair(b, -9.8, 5.5, -Math.PI / 2, y, M.fabric, M.woodDark);
  b.box(M.carpet, 4.0, 0.02, 3.4, -9.9, y + 0.012, 4.4);
  addTable(b, -8.1, 2.4, 0, y, 0.9, 0.9, 0.6, M.woodLight, M.woodDark);
  addPottedPlant(b, 'ReceptionPlant', -8.0, 7.4, y, 0.9);
  addPottedPlant(b, 'ReceptionPlant2', -12.0, 7.4, y, 0.9);
  addBookshelf(b, -12.3, 4.4, -Math.PI / 2, y, 2.4, 2.4, 0.38, 3);
  addSconce(b, 'Sconce_Reception1', { x: -7.3, y: y + 2.2, z: 2.2, rotY: -Math.PI / 2 });
  addSconce(b, 'Sconce_Reception2', { x: -7.3, y: y + 2.2, z: 6.6, rotY: -Math.PI / 2 });
  addBanner(b, 'Banner_Reception', { x: -12.65, y: y + 3.4, z: 1.4, rotY: Math.PI / 2, width: 0.8, height: 2.2 });
}

function buildLounge(b) {
  const y = FLOOR.L1;
  // å£ç‚‰
  localBatch(b, 'LoungeFireplace', [-12.55, y, -4.2], Math.PI / 2, (fb) => {
    fb.box(M.stone, 0.5, 0.3, 3.0, 0, 0.15, 0);
    fb.box(M.stone, 0.55, 2.0, 0.5, 0, 1.0, -1.25);
    fb.box(M.stone, 0.55, 2.0, 0.5, 0, 1.0, 1.25);
    fb.box(M.stone, 0.55, 0.55, 3.0, 0, 2.1, 0);
    fb.box(M.stoneDark, 0.4, 1.6, 2.1, 0.08, 0.95, 0);
    fb.box(M.flame, 0.2, 0.7, 1.7, 0.2, 0.5, 0);
    fb.box(M.woodDark, 0.16, 0.16, 1.6, 0.26, 0.2, 0);
    fb.box(M.gold, 0.6, 0.12, 3.1, 0, 2.42, 0);
    addFleur(fb, 0.32, 2.6, 0, 0.5, Math.PI / 2, M.gold);
  });
  addSofa(b, -9.9, -4.2, -Math.PI / 2, y, 2.3);
  addArmchair(b, -9.8, -2.1, Math.PI, y);
  addArmchair(b, -9.8, -6.3, 0, y);
  addTable(b, -11.0, -4.2, 0, y, 1.0, 1.6, 0.5, M.wood, M.woodDark);
  b.box(M.carpet, 4.2, 0.02, 4.2, -10.0, y + 0.012, -4.2);
  b.box(M.rug, 2.8, 0.02, 2.6, -9.9, y + 0.02, -4.2);
  addBookshelf(b, -12.2, -1.2, -Math.PI / 2, y, 1.8, 2.6, 0.38, 3);
  addPottedPlant(b, 'LoungePlant', -8.0, -7.4, y, 1.0);
  addCandelabra(b, -11.0, -4.2, y + 0.5, 0.8);
  addSconce(b, 'Sconce_Lounge1', { x: -7.3, y: y + 2.2, z: -2.2, rotY: -Math.PI / 2 });
  addSconce(b, 'Sconce_Lounge2', { x: -7.3, y: y + 2.2, z: -6.4, rotY: -Math.PI / 2 });
  addBanner(b, 'Banner_Lounge', { x: -12.65, y: y + 3.35, z: -6.8, rotY: Math.PI / 2, width: 0.8, height: 2.2 });
}

function buildGuestRoom(b, options) {
  const y = options.y;
  const dir = options.dir;
  const cx = options.cx;
  const cz = options.cz;
  const rotY = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
  addBed(b, cx, cz, rotY, y);
  addBookshelf(b, cx - dir * 2.3, cz + 2.4, dir > 0 ? Math.PI / 2 : -Math.PI / 2, y, 1.2, 2.4, 0.36, 3);
  addTable(b, cx - dir * 1.9, cz - 1.9, 0, y, 0.8, 0.6, 0.55, M.woodLight, M.woodDark);
  addCandelabra(b, cx - dir * 1.9, cz - 1.9, y + 0.55, 0.55);
  b.box(M.rug, 2.2, 0.02, 2.2, cx, y + 0.012, cz + 0.8);
  addSconce(b, options.sconceName, { x: options.wallX, y: y + 2.1, z: cz, rotY: options.sconceRot });
  addPottedPlant(b, options.plantName, cx - dir * 2.0, cz + 2.8, y, 0.7);
}

function buildMeetingRoom(b) {
  const y = FLOOR.L2;
  addTable(b, -9.9, 4.6, 0, y, 2.2, 4.2, 0.8, M.wood, M.woodDark);
  for (let i = 0; i < 4; i += 1) {
    addChair(b, -11.2, 2.8 + i * 1.2, Math.PI / 2, y, M.fabric, M.woodDark);
    addChair(b, -8.6, 2.8 + i * 1.2, -Math.PI / 2, y, M.fabric, M.woodDark);
  }
  b.box(M.carpet, 4.3, 0.02, 5.6, -9.9, y + 0.012, 4.6);
  addBookshelf(b, -12.3, 4.6, -Math.PI / 2, y, 2.8, 2.2, 0.36, 3);
  addCandelabra(b, -9.9, 3.4, y + 0.8, 0.9);
  addCandelabra(b, -9.9, 5.8, y + 0.8, 0.9);
  addBanner(b, 'Banner_MeetingWest', { x: -12.65, y: y + 3.3, z: 1.6, rotY: Math.PI / 2, width: 0.8, height: 2.1 });
  addBanner(b, 'Banner_MeetingEast', { x: -7.45, y: y + 3.3, z: 7.0, rotY: Math.PI / 2, width: 0.8, height: 2.1 });
  addSconce(b, 'Sconce_Meeting1', { x: -12.6, y: y + 2.1, z: 2.2, rotY: Math.PI / 2 });
  addSconce(b, 'Sconce_Meeting2', { x: -7.4, y: y + 2.1, z: 6.8, rotY: -Math.PI / 2 });
}

function buildObservatory(b) {
  const y = FLOOR.L3;
  addTelescope(b, 'ObservatoryTelescope', 0, 6.6, y, Math.PI, 0.72);
  addGlobe(b, 'ObservatoryGlobe', 4.4, 6.4, y, 1.25);
  addTable(b, -4.0, 4.4, 0.5, y, 1.2, 1.2, 0.62, M.wood, M.woodDark);
  addChair(b, -4.9, 3.8, Math.PI / 3, y, M.fabric, M.woodDark);
  addChair(b, -3.1, 3.9, -Math.PI / 3, y, M.fabric, M.woodDark);
  addTable(b, 3.4, 1.4, 0, y, 2.0, 0.9, 0.72, M.woodLight, M.woodDark);
  addChair(b, 2.6, 0.6, Math.PI / 4, y, M.fabric, M.woodDark);
  addChair(b, 4.2, 0.6, -Math.PI / 4, y, M.fabric, M.woodDark);
  b.box(M.carpet, 6.4, 0.02, 5.0, 0, y + 0.012, 3.4);
  addFleur(b, 0, y + 0.07, 3.4, 2.6, 0, M.gold, true);
  addPottedPlant(b, 'ObservatoryPlant1', -5.8, 7.2, y, 1.0);
  addPottedPlant(b, 'ObservatoryPlant2', 5.8, 7.2, y, 1.0);
  addBanner(b, 'Banner_ObsWest', { x: -6.65, y: y + 3.0, z: 1.2, rotY: Math.PI / 2, width: 0.8, height: 2.1 });
  addBanner(b, 'Banner_ObsEast', { x: 6.65, y: y + 3.0, z: 1.2, rotY: -Math.PI / 2, width: 0.8, height: 2.1 });
  addBanner(b, 'Banner_ObsBack', { x: -3.6, y: y + 3.0, z: -3.05, rotY: Math.PI, width: 0.8, height: 2.1 });
  addSconce(b, 'Sconce_Obs1', { x: -6.7, y: y + 2.1, z: -1.2, rotY: Math.PI / 2 });
  addSconce(b, 'Sconce_Obs2', { x: 6.7, y: y + 2.1, z: -1.2, rotY: -Math.PI / 2 });
  addSconce(b, 'Sconce_Obs3', { x: -6.7, y: y + 2.1, z: 5.8, rotY: Math.PI / 2 });
  addSconce(b, 'Sconce_Obs4', { x: 6.7, y: y + 2.1, z: 5.8, rotY: -Math.PI / 2 });
}

function buildMapRoom(b) {
  const y = FLOOR.L3;
  addTable(b, 9.9, -1.2, 0, y, 2.4, 1.2, 0.78, M.wood, M.woodDark);
  addChair(b, 8.8, -1.2, Math.PI / 2, y, M.fabric, M.woodDark);
  addChair(b, 11.0, -1.2, -Math.PI / 2, y, M.fabric, M.woodDark);
  addChair(b, 9.9, -0.2, 0, y, M.fabric, M.woodDark);
  addBookshelf(b, 12.3, 1.2, Math.PI / 2, y, 2.0, 2.6, 0.4, 4);
  addBookshelf(b, 12.3, -3.6, Math.PI / 2, y, 2.0, 2.6, 0.4, 4);
  addTable(b, 9.9, 3.4, 0, y, 1.6, 0.9, 0.72, M.woodLight, M.woodDark);
  for (let i = -1; i <= 1; i += 1) {
    b.geo(M.parchment, new THREE.CylinderGeometry(0.08, 0.08, 0.7, 8), 9.9 + i * 0.4, y + 0.78, 3.4, 0, 0, Math.PI / 2);
  }
  addGlobe(b, 'MapRoomGlobe', 11.4, 6.6, y, 1.2);
  b.box(M.carpet, 4.2, 0.02, 3.0, 9.9, y + 0.012, -1.0);
  addSconce(b, 'Sconce_Map1', { x: 7.4, y: y + 2.1, z: 2.2, rotY: Math.PI / 2 });
  addSconce(b, 'Sconce_Map2', { x: 12.6, y: y + 2.1, z: -6.4, rotY: -Math.PI / 2 });
  addBanner(b, 'Banner_Map', { x: 12.65, y: y + 3.1, z: 6.4, rotY: -Math.PI / 2, width: 0.8, height: 2.1 });
}

function buildSecretRoom(b) {
  const y = FLOOR.L3;
  addChest(b, -10.6, -5.2, Math.PI / 2, y);
  // çŸ³å°ä¸Žå‘å…‰å®ç 
  localBatch(b, 'SecretPedestal', [-8.8, y, -6.6], 0, (sb) => {
    sb.box(M.stoneDark, 0.9, 0.9, 0.9, 0, 0.45, 0);
    sb.box(M.stone, 1.0, 0.12, 1.0, 0, 0.94, 0);
    sb.geo(M.flame, new THREE.SphereGeometry(0.24, 16, 12), 0, 1.24, 0);
    sb.box(M.gold, 1.04, 0.06, 1.04, 0, 0.98, 0);
  });
  addCandelabra(b, -11.6, -2.6, y, 1.0);
  addCandelabra(b, -8.2, -2.6, y, 1.0);
  addBookshelf(b, -12.3, -4.2, -Math.PI / 2, y, 2.4, 2.4, 0.38, 3);
  addTable(b, -9.9, -2.6, 0, y, 1.2, 0.7, 0.56, M.woodDark, M.wood);
  b.box(M.carpet, 3.6, 0.02, 3.4, -9.9, y + 0.012, -5.0);
  addSconce(b, 'Sconce_Secret1', { x: -7.4, y: y + 2.1, z: -2.6, rotY: -Math.PI / 2 });
  addSconce(b, 'Sconce_Secret2', { x: -12.6, y: y + 2.1, z: -7.4, rotY: Math.PI / 2 });
  addBanner(b, 'Banner_Secret', { x: -12.65, y: y + 3.0, z: -3.4, rotY: Math.PI / 2, width: 0.75, height: 2.0 });
  // ä¹¦æž¶æš—é—¨ï¼ˆæ‰“å¼€çŠ¶æ€ï¼Œéœ²å‡ºå…¥å£ï¼‰
  localBatch(b, 'SecretBookshelfDoor', [-7.25, y, -5.65], -1.78, (sb) => {
    sb.box(M.woodDark, 0.4, 2.5, 1.28, 0, 1.25, 0.64);
    sb.box(M.wood, 0.44, 0.1, 1.3, 0, 2.46, 0.64);
    for (let row = 0; row < 3; row += 1) {
      const sy = 0.45 + row * 0.72;
      sb.box(M.wood, 0.36, 0.06, 1.2, 0.02, sy, 0.64);
      const books = [M.bookA, M.bookB, M.bookC, M.bookD, M.bookE, M.bookF];
      for (let i = 0; i < 4; i += 1) {
        sb.box(books[(row + i) % books.length], 0.24, 0.42, 0.24, -0.06, sy + 0.24, 0.16 + i * 0.27);
      }
    }
    sb.box(M.gold, 0.1, 0.7, 0.08, 0.22, 1.1, 1.2);
  });
}

function buildGalleryRoom(b) {
  const y = FLOOR.L3;
  addPainting(b, 'Painting_Gallery1', { x: -12.6, y: y + 2.6, z: 1.0, rotY: Math.PI / 2, width: 1.8, height: 1.2 });
  addPainting(b, 'Painting_Gallery2', { x: -12.6, y: y + 2.6, z: 3.4, rotY: Math.PI / 2, width: 1.4, height: 1.0 });
  addPainting(b, 'Painting_Gallery3', { x: -12.6, y: y + 2.6, z: 6.2, rotY: Math.PI / 2, width: 1.8, height: 1.2 });
  addTable(b, -9.9, 4.0, 0, y, 1.4, 0.8, 0.7, M.woodLight, M.woodDark);
  addChair(b, -9.9, 5.2, Math.PI, y, M.fabric, M.woodDark);
  addChair(b, -9.9, 2.8, 0, y, M.fabric, M.woodDark);
  b.box(M.rug, 3.2, 0.02, 3.6, -9.9, y + 0.012, 4.0);
  addPottedPlant(b, 'GalleryPlant', -12.0, 7.6, y, 0.9);
  addSconce(b, 'Sconce_Gallery1', { x: -7.4, y: y + 2.1, z: 6.4, rotY: -Math.PI / 2 });
  addSconce(b, 'Sconce_Gallery2', { x: -12.6, y: y + 2.1, z: 7.4, rotY: Math.PI / 2 });
}

function buildWestTowerRooms(b) {
  const cx = -9.7;
  const cz = 10.5;
  // ä¸€å±‚å®ˆæœ›å®¤
  addTable(b, cx, cz - 0.2, 0, FLOOR.L1, 1.3, 0.8, 0.62, M.wood, M.woodDark);
  addChair(b, cx - 1.1, cz - 0.2, Math.PI / 2, FLOOR.L1, M.fabric, M.woodDark);
  addChair(b, cx + 1.1, cz - 0.2, -Math.PI / 2, FLOOR.L1, M.fabric, M.woodDark);
  addCandelabra(b, cx, cz - 0.2, FLOOR.L1 + 0.62, 0.7);
  b.box(M.rug, 2.4, 0.02, 2.2, cx, FLOOR.L1 + 0.012, cz - 0.2);
  addSconce(b, 'Sconce_WestTower1', { x: cx, y: FLOOR.L1 + 2.2, z: cz + 2.25, rotY: Math.PI });
  addSconce(b, 'Sconce_WestTower2', { x: cx - 2.2, y: FLOOR.L1 + 2.2, z: cz, rotY: Math.PI / 2 });
  addBanner(b, 'Banner_WestTower1', { x: cx + 2.15, y: FLOOR.L1 + 3.0, z: cz - 0.6, rotY: -Math.PI / 2, width: 0.7, height: 1.9 });
  // äºŒå±‚ä¹¦æˆ¿
  addBookshelf(b, cx - 1.4, cz + 1.55, Math.PI, FLOOR.L2, 2.0, 2.4, 0.38, 3);
  addTable(b, cx, cz - 0.3, 0, FLOOR.L2, 1.2, 0.7, 0.6, M.woodLight, M.woodDark);
  addChair(b, cx, cz + 0.7, Math.PI, FLOOR.L2, M.fabric, M.woodDark);
  addGlobe(b, 'WestTowerGlobe', cx + 1.7, cz + 1.0, FLOOR.L2, 0.9);
  b.box(M.rug, 2.2, 0.02, 2.0, cx, FLOOR.L2 + 0.012, cz);
  addSconce(b, 'Sconce_WestTower3', { x: cx, y: FLOOR.L2 + 2.1, z: cz + 2.3, rotY: Math.PI });
  addBanner(b, 'Banner_WestTower2', { x: cx + 2.2, y: FLOOR.L2 + 2.9, z: cz - 0.6, rotY: -Math.PI / 2, width: 0.7, height: 1.9 });
  // ä¸‰å±‚è§‚æ˜Ÿå°å®¤
  addTable(b, cx, cz - 0.2, 0, FLOOR.L3, 1.0, 0.7, 0.6, M.wood, M.woodDark);
  addChair(b, cx - 0.9, cz - 0.2, Math.PI / 2, FLOOR.L3, M.fabric, M.woodDark);
  addBookshelf(b, cx + 1.6, cz + 1.2, Math.PI / 2, FLOOR.L3, 1.5, 2.2, 0.36, 3);
  addGlobe(b, 'WestTowerGlobeTop', cx - 1.5, cz + 1.1, FLOOR.L3, 0.8);
  addCandelabra(b, cx, cz - 0.2, FLOOR.L3 + 0.6, 0.65);
  b.box(M.rug, 2.1, 0.02, 2.0, cx, FLOOR.L3 + 0.012, cz);
  addSconce(b, 'Sconce_WestTower4', { x: cx, y: FLOOR.L3 + 2.0, z: cz + 2.25, rotY: Math.PI });
  addBanner(b, 'Banner_WestTower3', { x: cx + 2.14, y: FLOOR.L3 + 2.8, z: cz - 0.4, rotY: -Math.PI / 2, width: 0.65, height: 1.8 });
}

function buildEastTowerTop(b) {
  const cx = 9.7;
  const cz = 10.8;
  addTelescope(b, 'EastTowerTelescope', cx, cz + 0.9, 18.26, 0, 0.55);
  addCandelabra(b, cx + 1.1, cz + 1.0, 18.26, 0.75);
  addBanner(b, 'Banner_EastTowerTop', { x: cx, y: 19.1, z: cz + 2.3, rotY: Math.PI, width: 0.8, height: 2.2 });
  addSconce(b, 'Sconce_EastTowerTop', { x: cx + 2.35, y: 18.4, z: cz, rotY: -Math.PI / 2 });
}

function buildNorthTowerRooms(b) {
  // ä¸€å±‚å‚¨ç‰©
  addChest(b, 0.0, -10.9, 0, FLOOR.L1);
  addChest(b, -1.5, -11.4, Math.PI / 2, FLOOR.L1);
  b.geo(M.wood, new THREE.CylinderGeometry(0.32, 0.32, 0.72, 14), 1.5, FLOOR.L1 + 0.36, -11.0);
  b.geo(M.metalDark, new THREE.CylinderGeometry(0.34, 0.34, 0.06, 14), 1.5, FLOOR.L1 + 0.7, -11.0);
  addSconce(b, 'Sconce_NorthTower1', { x: 0, y: FLOOR.L1 + 2.2, z: -12.3, rotY: 0 });
  addBanner(b, 'Banner_NorthTower1', { x: -2.0, y: FLOOR.L1 + 3.0, z: -10.2, rotY: Math.PI / 2, width: 0.65, height: 1.8 });
  // äºŒå±‚é˜…è¯»è§’
  addBookshelf(b, -1.2, -11.9, Math.PI, FLOOR.L2, 1.6, 2.3, 0.36, 3);
  addSofa(b, 1.0, -10.6, -Math.PI / 2, FLOOR.L2, 1.4);
  addTable(b, 0.0, -10.2, 0, FLOOR.L2, 0.8, 0.6, 0.5, M.woodLight, M.woodDark);
  addCandelabra(b, 0.0, -10.2, FLOOR.L2 + 0.5, 0.6);
  b.box(M.rug, 2.4, 0.02, 2.0, 0.0, FLOOR.L2 + 0.012, -11.0);
  addSconce(b, 'Sconce_NorthTower2', { x: 2.2, y: FLOOR.L2 + 2.1, z: -11.0, rotY: -Math.PI / 2 });
  // ä¸‰å±‚æ˜Ÿå›¾å®¤
  addTable(b, 0, -11.0, 0, FLOOR.L3, 1.1, 0.8, 0.6, M.wood, M.woodDark);
  addGlobe(b, 'NorthTowerGlobe', 0.0, -12.0, FLOOR.L3, 0.8);
  addCandelabra(b, 0, -11.0, FLOOR.L3 + 0.6, 0.7);
  b.box(M.rug, 2.2, 0.02, 2.0, 0, FLOOR.L3 + 0.012, -11.0);
  addSconce(b, 'Sconce_NorthTower3', { x: 0, y: FLOOR.L3 + 2.0, z: -12.3, rotY: 0 });
  addBanner(b, 'Banner_NorthTower3', { x: 2.0, y: FLOOR.L3 + 2.8, z: -10.4, rotY: -Math.PI / 2, width: 0.65, height: 1.8 });
}

function buildCorridorDetails(b) {
  // ä¸‰å±‚è¿žæŽ¥èµ°å»Š
  addSconce(b, 'Sconce_Corridor1', { x: -6.7, y: FLOOR.L3 + 2.1, z: -4.4, rotY: Math.PI / 2 });
  addSconce(b, 'Sconce_Corridor2', { x: 6.7, y: FLOOR.L3 + 2.1, z: -6.2, rotY: -Math.PI / 2 });
  addBanner(b, 'Banner_Corridor', { x: 0, y: FLOOR.L3 + 2.9, z: -8.2, rotY: Math.PI, width: 0.8, height: 2.1 });
  // äºŒå±‚å›žå»Šå£ç¯
  addSconce(b, 'Sconce_Gallery3', { x: -6.7, y: FLOOR.L2 + 2.1, z: -6.6, rotY: Math.PI / 2 });
  addSconce(b, 'Sconce_Gallery4', { x: 6.7, y: FLOOR.L2 + 2.1, z: -6.6, rotY: -Math.PI / 2 });
}

function buildChandeliers(b) {
  addChandelier(b, 'Chandelier_Hall', { x: 0, y: 3.45, z: 4.6, radius: 1.05, candles: 10, chain: 1.0 });
  addChandelier(b, 'Chandelier_L2', { x: 0, y: 7.55, z: 4.6, radius: 0.8, candles: 8, chain: 0.85 });
  addChandelier(b, 'Chandelier_L3', { x: 0, y: 11.35, z: 4.4, radius: 1.2, candles: 12, chain: 0.85 });
  addChandelier(b, 'Chandelier_Library', { x: -9.9, y: 7.6, z: -3.6, radius: 0.65, candles: 6, chain: 0.8 });
  addChandelier(b, 'Chandelier_Meeting', { x: -9.9, y: 7.55, z: 4.6, radius: 0.7, candles: 8, chain: 0.85 });
}

function buildDoorRoot(moduleRoot) {
  const doorRoot = new THREE.Group();
  doorRoot.name = 'DoorRoot';
  const leftPivot = new THREE.Group();
  leftPivot.name = 'MainGateLeftPivot';
  leftPivot.position.set(-1.7, 0.02, HALF_D - 0.22);
  const rightPivot = new THREE.Group();
  rightPivot.name = 'MainGateRightPivot';
  rightPivot.position.set(1.7, 0.02, HALF_D - 0.22);
  rightPivot.rotation.y = Math.PI;
  const leftBatcher = createBatcher();
  const rightBatcher = createBatcher();
  buildGateLeaf(leftBatcher, 1.66, 2.3);
  buildGateLeaf(rightBatcher, 1.66, 2.3);
  leftBatcher.flush(leftPivot);
  rightBatcher.flush(rightPivot);
  doorRoot.add(leftPivot);
  doorRoot.add(rightPivot);
  moduleRoot.add(doorRoot);
  return { doorRoot, leftPivot, rightPivot };
}

function buildGateLeaf(b, width, height) {
  const cx = width / 2;
  b.box(M.wood, width, height, 0.12, cx, height / 2, 0);
  // ç«–å‘æœ¨æ¿åˆ†ç¼
  for (let i = 1; i < 4; i += 1) {
    b.box(M.woodDark, 0.025, height * 0.96, 0.02, cx + (i / 4 - 0.5) * width, height / 2, -0.07);
  }
  // é‡‘è‰²åŒ…è¾¹ä¸Žæ¨ªå¸¦
  b.box(M.gold, width + 0.02, 0.09, 0.16, cx, height - 0.16, 0);
  b.box(M.gold, width + 0.02, 0.09, 0.16, cx, 0.18, 0);
  b.box(M.gold, width + 0.02, 0.07, 0.15, cx, height * 0.62, 0);
  b.box(M.gold, 0.07, height, 0.15, 0.06, height / 2, 0);
  b.box(M.gold, 0.07, height, 0.15, width - 0.06, height / 2, 0);
  // é—¨æ¿å‡¹æ§½
  b.box(M.woodDark, width * 0.7, height * 0.3, 0.03, cx, height * 0.78, 0.065);
  b.box(M.woodDark, width * 0.7, height * 0.3, 0.03, cx, height * 0.3, 0.065);
  // é—¨çŽ¯
  b.geo(M.gold, new THREE.TorusGeometry(0.12, 0.025, 6, 16), width - 0.22, height * 0.5, 0.11, 0, 0, 0);
  b.box(M.gold, 0.06, 0.2, 0.06, width - 0.22, height * 0.5 + 0.1, 0.1);
}

function buildInteriorCeilings(b) {
  // å¤§åŽ…ä¸Žå›žå»Šé¡¶éƒ¨æœ¨æ¢
  for (let i = -3; i <= 3; i += 1) {
    b.box(M.woodDark, 12.4, 0.18, 0.22, 0, FLOOR.L2 - SLAB - 0.1, i * 2.2);
  }
  for (let i = -3; i <= 3; i += 1) {
    b.box(M.woodDark, 12.4, 0.18, 0.22, 0, FLOOR.L3 - SLAB - 0.1, i * 2.0);
  }
  for (let i = -3; i <= 3; i += 1) {
    b.box(M.woodDark, 13.4, 0.2, 0.24, 0, FLOOR.EAVE - SLAB - 0.12, i * 2.4);
  }
  // å¤§åŽ…æŸ±ç¡€
  for (let i = -2; i <= 2; i += 1) {
    if (i === 0) continue;
    b.box(M.stoneDark, 0.8, 0.3, 0.8, i * 4.6, 0.15, HALF_D - WALL_T - 0.3);
  }
}

function buildDecor(b) {
  // å¤§åŽ…é•¿å‡³ä¸Žè¡£å¸½æž¶
  addBench(b, -5.6, 3.6, 0, FLOOR.L1);
  addBench(b, 5.6, 3.6, 0, FLOOR.L1);
  addCoatRack(b, -5.4, -2.6, FLOOR.L1);
  addCoatRack(b, 5.4, -2.6, FLOOR.L1);
  addPottedPlant(b, 'HallPlant1', -6.2, 7.4, FLOOR.L1, 1.2);
  addPottedPlant(b, 'HallPlant2', 6.2, 7.4, FLOOR.L1, 1.2);
  addPottedPlant(b, 'HallPlant3', -6.2, -6.8, FLOOR.L1, 1.0);
  addPottedPlant(b, 'HallPlant4', 6.2, -6.8, FLOOR.L1, 1.0);
  // äºŒå±‚å›žå»Šé•¿å‡³
  addBench(b, -5.2, 6.8, Math.PI / 2, FLOOR.L2);
  addBench(b, 5.2, 6.8, -Math.PI / 2, FLOOR.L2);
  // é˜³å°ç›†æ ½
  addPottedPlant(b, 'BalconyPlant1', -3.6, 10.2, FLOOR.L2, 0.8);
  addPottedPlant(b, 'BalconyPlant2', 3.6, 10.2, FLOOR.L2, 0.8);
}

function addBench(b, x, z, rotY, baseY) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  function put(material, lx, ly, lz, sw, sh, sd) {
    b.box(material, sw, sh, sd, x + lx * c + lz * s, baseY + ly, z - lx * s + lz * c, rotY);
  }
  put(M.wood, 0, 0.46, 0, 1.8, 0.1, 0.5);
  for (let sx = -1; sx <= 1; sx += 2) {
    put(M.woodDark, sx * 0.72, 0.23, 0, 0.1, 0.46, 0.44);
    put(M.woodDark, sx * 0.72, 0.8, -0.2, 0.1, 0.7, 0.1);
  }
  put(M.fabric, 0, 0.52, 0, 1.6, 0.06, 0.42);
}

function addCoatRack(b, x, z, baseY) {
  b.geo(M.woodDark, new THREE.CylinderGeometry(0.28, 0.32, 0.08, 12), x, baseY + 0.04, z);
  b.geo(M.woodDark, new THREE.CylinderGeometry(0.05, 0.06, 1.8, 8), x, baseY + 0.9, z);
  b.box(M.woodDark, 0.7, 0.06, 0.06, x, baseY + 1.6, z);
  b.box(M.woodDark, 0.06, 0.06, 0.7, x, baseY + 1.55, z);
  b.box(M.fabric, 0.4, 0.7, 0.1, x + 0.2, baseY + 1.2, z + 0.1);
}

module.exports = function previewModule(moduleRoot, runtime) {
  runtime.helpers.clearGroup(moduleRoot);
  const castle = new THREE.Group();
  castle.name = 'Castle';
  castle.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(castle);

  const architecture = new THREE.Group();
  architecture.name = 'Architecture';
  castle.add(architecture);

  DECOR_PARENT = architecture;
  const b = createBatcher();
  buildFoundations(b);
  buildFloors(b);
  buildExteriorWalls(b);
  buildInteriorWalls(b);
  buildGrandStair(b);
  buildUpperStair(b);
  buildRailings(b);
  buildBalcony(b);
  buildPortal(b);
  buildMainRoof(b);
  buildFacadeTrim(b);
  buildHallDetails(b);
  buildInteriorCeilings(b);
  b.flush(architecture);

  const windows = new THREE.Group();
  windows.name = 'Windows';
  castle.add(windows);
  buildWindowAssemblies(windows);

  const towers = new THREE.Group();
  towers.name = 'Towers';
  castle.add(towers);
  DECOR_PARENT = towers;
  const tb = createBatcher();
  buildEastTower(tb);
  buildWestTower(tb);
  buildNorthTower(tb);
  tb.flush(towers);
  const linkGroup = new THREE.Group();
  linkGroup.name = 'TowerLinks';
  castle.add(linkGroup);
  buildTowerLinks(linkGroup);

  const doorDecor = new THREE.Group();
  doorDecor.name = 'DoorDecor';
  castle.add(doorDecor);
  DECOR_PARENT = doorDecor;
  buildDoorDecor(doorDecor);

  const furniture = new THREE.Group();
  furniture.name = 'Furnishing';
  castle.add(furniture);
  DECOR_PARENT = furniture;
  const fb = createBatcher();
  buildReception(fb);
  buildLounge(fb);
  buildLibrary(fb);
  buildMeetingRoom(fb);
  buildGuestRoom(fb, { y: FLOOR.L1, dir: 1, cx: 9.9, cz: 4.4, wallX: 7.4, sconceRot: Math.PI / 2, sconceName: 'Sconce_Guest1', plantName: 'GuestPlant1' });
  buildGuestRoom(fb, { y: FLOOR.L2, dir: 1, cx: 9.9, cz: -4.4, wallX: 7.4, sconceRot: Math.PI / 2, sconceName: 'Sconce_Guest2', plantName: 'GuestPlant2' });
  buildSittingRoom(fb);
  buildStoreroom(fb);
  buildObservatory(fb);
  buildMapRoom(fb);
  buildSecretRoom(fb);
  buildGalleryRoom(fb);
  buildWestTowerRooms(fb);
  buildNorthTowerRooms(fb);
  buildEastTowerTop(fb);
  buildCorridorDetails(fb);
  buildDecor(fb);
  fb.flush(furniture);

  const lighting = new THREE.Group();
  lighting.name = 'LightingFixtures';
  castle.add(lighting);
  DECOR_PARENT = lighting;
  buildChandeliers();
  DECOR_PARENT = null;

  const doorParts = buildDoorRoot(moduleRoot);

  const allMeshes = [];
  castle.traverse((object) => { if (object.isMesh) allMeshes.push(object); });
  doorParts.doorRoot.traverse((object) => { if (object.isMesh) allMeshes.push(object); });
  for (let i = 0; i < allMeshes.length; i += 1) {
    allMeshes[i].castShadow = true;
    allMeshes[i].receiveShadow = true;
  }

  runtime.logger.info(
    'Fairytale castle hall built: ' + allMeshes.length + ' meshes, ' +
    'floors L1/L2/L3, east tower spiral stair, openable main gate',
  );
};

function buildSittingRoom(b) {
  const y = FLOOR.L2;
  localBatch(b, 'SittingFireplace', [12.55, y, 4.4], -Math.PI / 2, (fb) => {
    fb.box(M.stone, 0.5, 0.3, 2.8, 0, 0.15, 0);
    fb.box(M.stone, 0.55, 1.9, 0.5, 0, 0.95, -1.15);
    fb.box(M.stone, 0.55, 1.9, 0.5, 0, 0.95, 1.15);
    fb.box(M.stone, 0.55, 0.5, 2.8, 0, 2.0, 0);
    fb.box(M.stoneDark, 0.4, 1.5, 1.9, 0.08, 0.9, 0);
    fb.box(M.flame, 0.2, 0.62, 1.5, 0.2, 0.46, 0);
    fb.box(M.gold, 0.6, 0.12, 2.9, 0, 2.3, 0);
    addFleur(fb, 0.32, 2.46, 0, 0.45, -Math.PI / 2, M.gold);
  });
  addArmchair(b, 9.9, 3.4, -Math.PI / 2, y);
  addArmchair(b, 9.9, 5.4, -Math.PI / 2, y);
  addTable(b, 11.0, 4.4, Math.PI / 2, y, 1.6, 0.9, 0.5, M.wood, M.woodDark);
  b.box(M.carpet, 3.6, 0.02, 3.8, 10.0, y + 0.012, 4.4);
  addBookshelf(b, 12.2, 7.4, Math.PI / 2, y, 1.8, 2.4, 0.36, 3);
  addPottedPlant(b, 'SittingPlant', 8.0, 7.4, y, 0.8);
  addSconce(b, 'Sconce_Sitting1', { x: 7.4, y: y + 2.1, z: 2.4, rotY: Math.PI / 2 });
  addSconce(b, 'Sconce_Sitting2', { x: 7.4, y: y + 2.1, z: 6.4, rotY: Math.PI / 2 });
  addBanner(b, 'Banner_Sitting', { x: 12.65, y: y + 3.0, z: 1.4, rotY: -Math.PI / 2, width: 0.75, height: 2.0 });
}

function buildStoreroom(b) {
  const y = FLOOR.L1;
  addChest(b, 10.2, -6.6, Math.PI, y);
  addChest(b, 11.4, -6.6, Math.PI, y);
  addChest(b, 10.8, -5.2, 0, y);
  b.geo(M.wood, new THREE.CylinderGeometry(0.34, 0.34, 0.74, 14), 8.2, y + 0.37, -7.4);
  b.geo(M.metalDark, new THREE.CylinderGeometry(0.36, 0.36, 0.06, 14), 8.2, y + 0.72, -7.4);
  addBookshelf(b, 8.2, -3.0, Math.PI / 2, y, 1.6, 2.2, 0.4, 3);
  addBookshelf(b, 12.3, -4.2, -Math.PI / 2, y, 2.0, 2.2, 0.4, 3);
  addSconce(b, 'Sconce_Store1', { x: 7.4, y: y + 2.1, z: -5.8, rotY: Math.PI / 2 });
  addSconce(b, 'Sconce_Store2', { x: 7.4, y: y + 2.1, z: -2.4, rotY: Math.PI / 2 });
}

function buildTowerTopRoomPlaceholder() {
  // ä¿ç•™å‡½æ•°åä»¥ä¾¿åŽç»­æ‰©å±•ï¼›å½“å‰å¡”é¡¶é™ˆè®¾åœ¨ buildEastTowerTop ä¸­å®Œæˆã€‚
}

