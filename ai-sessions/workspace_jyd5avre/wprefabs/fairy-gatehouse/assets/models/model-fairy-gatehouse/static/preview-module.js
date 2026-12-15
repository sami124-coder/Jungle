const THREE = require('three');

// ---------------------------------------------------------------------------
// ASSET BRIEF - fairy-tale castle gatehouse matched to the concept sheet
// (upload/references/bd2a4a336ebc7a27.png): pale cream ashlar, twin round
// towers with crenellations, a deep central arch passage, blue-grey banners
// with a gold fleur-de-lis, warm lantern light and blue flower vines.
// ---------------------------------------------------------------------------
const ASSET_BRIEF = {
  identity: {
    objectClass: 'fairy-tale castle gatehouse (walkable, enterable)',
    confidence: 1,
    assumptions: [
      'Style anchor is the provided concept sheet; the workspace has no other map assets to match.',
      'Towers are solid masonry; the enterable volume is the central passage plus the two side chambers.',
      'Tower tops are visual only; the walkable upper surface is the central wall-walk.',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['CentralGateBlock', 'TowerLeft', 'TowerRight', 'WallWalk'],
    proportions: '11.1 wide x 6.4 deep x 6.45 tall; towers rise clearly above the central wall-walk',
    identityCues: ['central arched opening', 'twin crenellated round towers', 'blue banners', 'warm lit windows'],
  },
  parts: [
    {
      id: 'CentralGateBlock',
      level: 'macro',
      role: 'main readable mass carrying the passable arch',
      parent: 'FairyGatehouse',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'hollow masonry box: extruded facades with a true arch, barrel vault, chambers, deck slabs',
      materialRole: 'stoneLight',
      attachment: null,
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'TowerLeft',
      level: 'macro',
      role: 'vertical dominance and gate defence',
      parent: 'FairyGatehouse',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'cylindrical shaft with plinth, bands, window units and a crenellated ring',
      materialRole: 'stoneLight',
      attachment: { parentId: 'CentralGateBlock', contactType: 'overlap', overlap: 0.13, gapTolerance: 0.002 },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'TowerRight',
      level: 'macro',
      role: 'vertical dominance and gate defence',
      parent: 'FairyGatehouse',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'mirrored cylindrical shaft with plinth, bands, window units and a crenellated ring',
      materialRole: 'stoneLight',
      attachment: { parentId: 'CentralGateBlock', contactType: 'overlap', overlap: 0.13, gapTolerance: 0.002 },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'WallWalk',
      level: 'macro',
      role: 'standable upper platform with railing and parapet',
      parent: 'FairyGatehouse',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'deck slabs around a stairwell opening, post railing, back parapet, stairwell curb',
      materialRole: 'stoneLight',
      attachment: { parentId: 'CentralGateBlock', contactType: 'overlap', overlap: 0.03, gapTolerance: 0.002 },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'StairFlight',
      level: 'meso',
      role: 'vertical circulation from the passage to the wall-walk',
      parent: 'CentralGateBlock',
      topologyClass: 'assembled-solid',
      geometryStrategy: '26 closed-riser stone steps, 0.141 rise / 0.16 tread in model space (0.21 / 0.24 at the delivered 1.5x instance scale)',
      materialRole: 'stoneWarm',
      attachment: { parentId: 'CentralGateBlock', contactType: 'overlap', overlap: 0.02, gapTolerance: 0.002 },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'GuardRoom',
      level: 'meso',
      role: 'enterable side chamber with furnishing',
      parent: 'CentralGateBlock',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'masonry room with lit window, barrels, crates, bench, shelf and hanging lantern',
      materialRole: 'stoneLight',
      attachment: null,
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'Fixtures',
      level: 'micro',
      role: 'identity accents: banners, lanterns, window glass, iron hardware',
      parent: 'FairyGatehouse',
      topologyClass: 'surface-relief',
      geometryStrategy: 'bounded solids mounted on real surfaces',
      materialRole: 'goldTrim',
      attachment: { parentId: 'CentralGateBlock', contactType: 'surface-contact', overlap: 0.01, gapTolerance: 0.002 },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'Plants',
      level: 'micro',
      role: 'fairy-tale softening: blue flower vines and beds',
      parent: 'FairyGatehouse',
      topologyClass: 'scatter',
      geometryStrategy: 'small closed blossoms and leaves placed on real surfaces and the ground',
      materialRole: 'flowerBlue',
      attachment: { parentId: 'TowerLeft', contactType: 'surface-contact', overlap: 0.01, gapTolerance: 0.01 },
      moving: false,
      pivotStrategy: null,
    },
  ],
  materialRoles: {
    stoneLight: { baseColor: 0xfdf6e8, roughness: 0.92, metalness: 0.0 },
    stoneWarm: { baseColor: 0xf2ddc2, roughness: 0.9, metalness: 0.0 },
    stoneShadow: { baseColor: 0xd6c2a6, roughness: 0.95, metalness: 0.0 },
    floorStone: { baseColor: 0xefe1ca, roughness: 0.88, metalness: 0.0 },
    clothBlue: { baseColor: 0xffffff, roughness: 0.95, metalness: 0.0 },
    woodBlue: { baseColor: 0x93a2bd, roughness: 0.72, metalness: 0.0 },
    goldTrim: { baseColor: 0xd9b46a, roughness: 0.32, metalness: 0.9 },
    ironDark: { baseColor: 0x3a3a42, roughness: 0.48, metalness: 0.78 },
    glassWarm: { baseColor: 0xffe3bd, roughness: 0.35, metalness: 0.0, emissive: 0xffb968, emissiveIntensity: 1.35 },
    flowerBlue: { baseColor: 0x8fa4e4, roughness: 0.8, metalness: 0.0 },
    flowerPale: { baseColor: 0xb9c6f4, roughness: 0.82, metalness: 0.0 },
    leafGreen: { baseColor: 0x7d956a, roughness: 0.85, metalness: 0.0 },
  },
  detailBudget: {
    must: [
      'passable arch with voussoir ring and keystone',
      'barrel vault with transverse ribs and hanging lanterns',
      'left stair chamber with a real 27-rise flight and stairwell opening',
      'right guard room with doorway, lit window and furnishing',
      'standable wall-walk with front railing and back parapet',
      'twin towers: bands, arched lit windows, banners, 10 crenellations each',
      'two facade wall lanterns, cornice, pilasters, stepped plinth',
    ],
    optional: ['blue flower vines', 'stone benches', 'barrels and crates', 'iron handrail on the stair'],
  },
  readiness: {
    pivots: [],
    sockets: [],
    anchors: [],
    colliderIntent: [{ partId: 'FairyGatehouse', type: 'mesh' }],
  },
};

// ---------------------------------------------------------------------------
// Dimensions (metres). Entry finished floor is local Y = 0, front is +Z.
// ---------------------------------------------------------------------------
const DIM = {
  blockHalfX: 2.8,
  blockHalfZ: 3.2,
  wallTop: 3.8,
  deckThick: 0.3,
  deckBottom: 3.5,
  archHalf: 1.2,
  spring: 2.2,
  crown: 3.4,
  innerHalfZ: 2.82,
  facadeThick: 0.38,
  tunnelHalf: 1.2,
  partitionOuter: 1.42,
  chamberOuter: 2.62,
  plinthH: 0.44,
  plinthOut: 0.12,
  towerX: 4.12,
  towerR: 1.45,
  towerBodyTop: 5.4,
  towerMerlonTop: 6.45,
  railTop: 4.62,
  stair: { riser: 0.14074, tread: 0.16, steps: 26, startZ: 1.88 },
  stairwell: { x0: -2.62, x1: -1.42, z0: -2.28, z1: -0.6 },
  stairDoor: { z0: 1.88, z1: 2.78, height: 2.1 },
  guardDoor: { z0: 1.0, z1: 1.9, height: 2.1 },
};

const STONE_TILE = 2.0;
const FLOOR_TILE = 2.0;
const WOOD_TILE = 1.0;

// ---------------------------------------------------------------------------
// Deterministic canvas helpers
// ---------------------------------------------------------------------------
function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is required for procedural textures');
  return { canvas, ctx };
}

function createAshlarCanvas(size) {
  const { canvas, ctx } = createCanvas(size, size);
  const random = makeRandom(9137);
  ctx.fillStyle = '#cbc2b2';
  ctx.fillRect(0, 0, size, size);

  const rows = 5;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;

  for (let row = 0; row < rows; row += 1) {
    const shift = (row % 2) * colW * 0.5;
    for (let col = -1; col <= cols; col += 1) {
      const x = col * colW + shift;
      const y = row * rowH;
      const pad = 2.5;
      const tone = 228 + Math.floor(random() * 20);
      ctx.fillStyle = `rgb(${tone}, ${tone - 4}, ${tone - 14})`;
      roundRectPath(ctx, x + pad, y + pad, colW - pad * 2, rowH - pad * 2, 4);
      ctx.fill();

      const gradient = ctx.createLinearGradient(x, y, x, y + rowH);
      gradient.addColorStop(0, 'rgba(255, 253, 246, 0.34)');
      gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.0)');
      gradient.addColorStop(0.82, 'rgba(148, 132, 110, 0.0)');
      gradient.addColorStop(1, 'rgba(132, 116, 94, 0.2)');
      ctx.fillStyle = gradient;
      roundRectPath(ctx, x + pad, y + pad, colW - pad * 2, rowH - pad * 2, 4);
      ctx.fill();

      if (random() > 0.55) {
        ctx.fillStyle = `rgba(198, 183, 160, ${0.1 + random() * 0.12})`;
        ctx.beginPath();
        ctx.arc(
          x + pad + random() * (colW - pad * 2),
          y + pad + random() * (rowH - pad * 2),
          2 + random() * 7,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }

  for (let i = 0; i < 520; i += 1) {
    const alpha = 0.03 + random() * 0.05;
    ctx.fillStyle = random() > 0.5 ? `rgba(255, 252, 244, ${alpha})` : `rgba(158, 143, 122, ${alpha})`;
    ctx.beginPath();
    ctx.arc(random() * size, random() * size, 1 + random() * 12, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

function createStoneRoughnessCanvas(size) {
  const { canvas, ctx } = createCanvas(size, size);
  const random = makeRandom(4211);
  ctx.fillStyle = '#d9d9d9';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i += 1) {
    const tone = 186 + Math.floor(random() * 62);
    ctx.fillStyle = `rgba(${tone}, ${tone}, ${tone}, ${0.25 + random() * 0.45})`;
    ctx.beginPath();
    ctx.arc(random() * size, random() * size, 2 + random() * 20, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

function createPavingCanvas(size) {
  const { canvas, ctx } = createCanvas(size, size);
  const random = makeRandom(6421);
  ctx.fillStyle = '#b8ac97';
  ctx.fillRect(0, 0, size, size);

  const rows = 4;
  const rowH = size / rows;
  for (let row = 0; row < rows; row += 1) {
    let x = -random() * rowH;
    while (x < size) {
      const w = rowH * (0.75 + random() * 0.85);
      const y = row * rowH;
      const pad = 2;
      const tone = 214 + Math.floor(random() * 26);
      ctx.fillStyle = `rgb(${tone}, ${tone - 8}, ${tone - 22})`;
      roundRectPath(ctx, x + pad, y + pad, w - pad * 2, rowH - pad * 2, 3);
      ctx.fill();
      const gradient = ctx.createLinearGradient(x, y, x, y + rowH);
      gradient.addColorStop(0, 'rgba(255, 250, 238, 0.2)');
      gradient.addColorStop(1, 'rgba(120, 104, 84, 0.18)');
      ctx.fillStyle = gradient;
      roundRectPath(ctx, x + pad, y + pad, w - pad * 2, rowH - pad * 2, 3);
      ctx.fill();
      x += w;
    }
  }

  for (let i = 0; i < 460; i += 1) {
    ctx.fillStyle = `rgba(${random() > 0.5 ? '255, 250, 240' : '150, 134, 112'}, ${0.03 + random() * 0.05})`;
    ctx.beginPath();
    ctx.arc(random() * size, random() * size, 1 + random() * 10, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

function createWoodCanvas(size) {
  const { canvas, ctx } = createCanvas(size, size);
  const random = makeRandom(3391);
  ctx.fillStyle = '#dcdcdc';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 150; i += 1) {
    const x = random() * size;
    ctx.strokeStyle = `rgba(${random() > 0.5 ? '255, 255, 255' : '140, 140, 140'}, ${0.05 + random() * 0.12})`;
    ctx.lineWidth = 0.6 + random() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 6, size * 0.33, x - 6, size * 0.66, x + 3, size);
    ctx.stroke();
  }
  return canvas;
}

function createBannerCanvas() {
  const width = 288;
  const height = 448;
  const { canvas, ctx } = createCanvas(width, height);

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#95a4c6');
  gradient.addColorStop(0.55, '#8291b4');
  gradient.addColorStop(1, '#6d7c9e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let y = 0; y < height; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  for (let x = 0; x < width; x += 3) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  ctx.strokeStyle = '#d8b46a';
  ctx.lineWidth = 9;
  ctx.strokeRect(11, 11, width - 22, height - 22);
  ctx.strokeStyle = 'rgba(255, 239, 198, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(21, 21, width - 42, height - 42);

  const cx = width / 2;
  const cy = 178;
  const s = 142;
  const half = [
    [0.0, 0.3],
    [0.05, 0.22],
    [0.062, 0.1],
    [0.05, 0.02],
    [0.12, 0.075],
    [0.19, 0.02],
    [0.196, -0.06],
    [0.15, -0.105],
    [0.085, -0.09],
    [0.062, -0.035],
    [0.075, -0.16],
    [0.152, -0.185],
    [0.152, -0.235],
    [0.05, -0.225],
    [0.032, -0.29],
    [0.0, -0.35],
  ];
  ctx.beginPath();
  ctx.moveTo(cx + half[0][0] * s, cy - half[0][1] * s);
  for (let i = 1; i < half.length; i += 1) {
    ctx.lineTo(cx + half[i][0] * s, cy - half[i][1] * s);
  }
  for (let i = half.length - 2; i >= 0; i -= 1) {
    ctx.lineTo(cx - half[i][0] * s, cy - half[i][1] * s);
  }
  ctx.closePath();
  ctx.fillStyle = '#e4c485';
  ctx.fill();
  ctx.strokeStyle = '#b8934c';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = 'rgba(228, 196, 133, 0.9)';
  for (let i = 0; i < 3; i += 1) {
    const dy = 336 + i * 26;
    ctx.beginPath();
    ctx.moveTo(cx, dy - 9);
    ctx.lineTo(cx + 9, dy);
    ctx.lineTo(cx, dy + 9);
    ctx.lineTo(cx - 9, dy);
    ctx.closePath();
    ctx.fill();
  }

  return canvas;
}

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------
function createMaterials() {
  const ashlar = new THREE.CanvasTexture(createAshlarCanvas(512));
  ashlar.colorSpace = THREE.SRGBColorSpace;
  ashlar.wrapS = THREE.RepeatWrapping;
  ashlar.wrapT = THREE.RepeatWrapping;
  ashlar.anisotropy = 8;
  ashlar.needsUpdate = true;

  const stoneRough = new THREE.CanvasTexture(createStoneRoughnessCanvas(256));
  stoneRough.colorSpace = THREE.NoColorSpace;
  stoneRough.wrapS = THREE.RepeatWrapping;
  stoneRough.wrapT = THREE.RepeatWrapping;
  stoneRough.needsUpdate = true;

  const paving = new THREE.CanvasTexture(createPavingCanvas(512));
  paving.colorSpace = THREE.SRGBColorSpace;
  paving.wrapS = THREE.RepeatWrapping;
  paving.wrapT = THREE.RepeatWrapping;
  paving.anisotropy = 8;
  paving.needsUpdate = true;

  const wood = new THREE.CanvasTexture(createWoodCanvas(256));
  wood.colorSpace = THREE.SRGBColorSpace;
  wood.wrapS = THREE.RepeatWrapping;
  wood.wrapT = THREE.RepeatWrapping;
  wood.needsUpdate = true;

  const banner = new THREE.CanvasTexture(createBannerCanvas());
  banner.colorSpace = THREE.SRGBColorSpace;
  banner.wrapS = THREE.ClampToEdgeWrapping;
  banner.wrapT = THREE.ClampToEdgeWrapping;
  banner.anisotropy = 8;
  banner.needsUpdate = true;

  const mats = {};
  const roles = ASSET_BRIEF.materialRoles;

  const stoneLike = (id) => {
    const role = roles[id];
    const material = new THREE.MeshStandardMaterial({
      color: role.baseColor,
      roughness: role.roughness,
      metalness: role.metalness,
      map: ashlar,
      roughnessMap: stoneRough,
      emissive: 0x1b1611,
      emissiveIntensity: 1.0,
      side: THREE.FrontSide,
    });
    material.name = id;
    return material;
  };

  mats.stoneLight = stoneLike('stoneLight');
  mats.stoneWarm = stoneLike('stoneWarm');
  mats.stoneShadow = stoneLike('stoneShadow');

  mats.vaultStone = mats.stoneLight.clone();
  mats.vaultStone.name = 'vaultStone';
  mats.vaultStone.emissive = new THREE.Color(0x3a2f24);

  mats.floorStone = new THREE.MeshStandardMaterial({
    color: roles.floorStone.baseColor,
    roughness: roles.floorStone.roughness,
    metalness: 0,
    map: paving,
    emissive: 0x1b1611,
    side: THREE.FrontSide,
  });
  mats.floorStone.name = 'floorStone';

  mats.wood = new THREE.MeshStandardMaterial({
    color: roles.woodBlue.baseColor,
    roughness: roles.woodBlue.roughness,
    metalness: 0,
    map: wood,
    side: THREE.FrontSide,
  });
  mats.wood.name = 'woodBlue';

  mats.cloth = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0,
    map: banner,
    side: THREE.FrontSide,
  });
  mats.cloth.name = 'bannerCloth';

  ['goldTrim', 'ironDark', 'glassWarm', 'flowerBlue', 'flowerPale', 'leafGreen'].forEach((id) => {
    const role = roles[id];
    const material = new THREE.MeshStandardMaterial({
      color: role.baseColor,
      roughness: role.roughness,
      metalness: role.metalness,
      emissive: role.emissive === undefined ? 0x000000 : role.emissive,
      emissiveIntensity: role.emissiveIntensity === undefined ? 0 : role.emissiveIntensity,
      side: THREE.FrontSide,
    });
    material.name = id;
    mats[id] = material;
  });

  return mats;
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------
function applyBoxUVs(geometry, w, h, d, tile) {
  const uv = geometry.getAttribute('uv');
  const faceU = [d, d, w, w, w, w];
  const faceV = [h, h, d, d, h, h];
  for (let face = 0; face < 6; face += 1) {
    const su = faceU[face] / tile;
    const sv = faceV[face] / tile;
    for (let i = 0; i < 4; i += 1) {
      const index = face * 4 + i;
      uv.setXY(index, uv.getX(index) * su, uv.getY(index) * sv);
    }
  }
  uv.needsUpdate = true;
}

function applyCylinderUVs(geometry, radius, height, tile) {
  const uv = geometry.getAttribute('uv');
  const su = (2 * Math.PI * radius) / tile;
  const sv = height / tile;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
}

function scaleUVs(geometry, factor) {
  const uv = geometry.getAttribute('uv');
  if (!uv) return;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, uv.getX(i) * factor, uv.getY(i) * factor);
  }
  uv.needsUpdate = true;
}

function addBox(parent, name, x0, x1, y0, y1, z0, z1, material, tile) {
  const w = x1 - x0;
  const h = y1 - y0;
  const d = z1 - z0;
  if (!(w > 0 && h > 0 && d > 0)) {
    throw new Error(`Invalid box bounds for ${name}`);
  }
  const geometry = new THREE.BoxGeometry(w, h, d);
  applyBoxUVs(geometry, w, h, d, tile || STONE_TILE);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, name, radius, height, x, y0, z, material, options) {
  const opts = options || {};
  const segments = opts.segments || 40;
  const geometry = new THREE.CylinderGeometry(
    opts.rTop === undefined ? radius : opts.rTop,
    opts.rBottom === undefined ? radius : opts.rBottom,
    height,
    segments,
    1,
    false,
  );
  applyCylinderUVs(geometry, radius, height, opts.tile || STONE_TILE);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x, y0 + height / 2, z);
  parent.add(mesh);
  return mesh;
}

function addCylinderX(parent, name, radius, length, x, y, z, material) {
  const geometry = new THREE.CylinderGeometry(radius, radius, length, 10, 1, false);
  applyCylinderUVs(geometry, radius, length, WOOD_TILE);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.rotation.z = Math.PI / 2;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// Annular sector prism, axis = Y, centred on the origin.
function createArcPrismGeometry(r0, r1, a0, a1, y0, y1, segments, full) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const segs = Math.max(2, segments);
  const closed = !!full;

  const pushVertex = (x, y, z, u, v) => {
    positions.push(x, y, z);
    uvs.push(u, v);
    return positions.length / 3 - 1;
  };

  const ring = [];
  for (let i = 0; i <= segs; i += 1) {
    const a = a0 + (a1 - a0) * (i / segs);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const u = (a * r1) / STONE_TILE;
    ring.push({
      innerBottom: pushVertex(cos * r0, y0, sin * r0, u, y0 / STONE_TILE),
      outerBottom: pushVertex(cos * r1, y0, sin * r1, u, y0 / STONE_TILE),
      innerTop: pushVertex(cos * r0, y1, sin * r0, u, y1 / STONE_TILE),
      outerTop: pushVertex(cos * r1, y1, sin * r1, u, y1 / STONE_TILE),
    });
  }

  const quad = (a, b, c, d) => {
    indices.push(a, b, c, a, c, d);
  };

  for (let i = 0; i < segs; i += 1) {
    const cur = ring[i];
    const next = ring[i + 1];
    quad(cur.outerBottom, cur.outerTop, next.outerTop, next.outerBottom);
    quad(cur.innerBottom, next.innerBottom, next.innerTop, cur.innerTop);
    quad(cur.innerTop, next.innerTop, next.outerTop, cur.outerTop);
    quad(cur.innerBottom, cur.outerBottom, next.outerBottom, next.innerBottom);
  }

  if (!closed) {
    const first = ring[0];
    const last = ring[segs];
    quad(first.innerBottom, first.innerTop, first.outerTop, first.outerBottom);
    quad(last.innerBottom, last.outerBottom, last.outerTop, last.innerTop);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function addArcPrism(parent, name, r0, r1, a0, a1, y0, y1, material, segments, full, x, z) {
  const geometry = createArcPrismGeometry(r0, r1, a0, a1, y0, y1, segments, full);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x || 0, 0, z || 0);
  parent.add(mesh);
  return mesh;
}

// Barrel vault shell (half cylinder, axis Z), inner surface facing the tunnel.
function createVaultGeometry(rInner, rOuter, length, segments) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const halfL = length / 2;
  const segs = Math.max(6, segments);

  for (let i = 0; i <= segs; i += 1) {
    const a = (Math.PI * i) / segs;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const u = (a * rInner) / STONE_TILE;
    positions.push(cos * rInner, sin * rInner, -halfL);
    uvs.push(u, -halfL / STONE_TILE);
    positions.push(cos * rInner, sin * rInner, halfL);
    uvs.push(u, halfL / STONE_TILE);
  }
  const outerOffset = (segs + 1) * 2;
  for (let i = 0; i <= segs; i += 1) {
    const a = (Math.PI * i) / segs;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const u = (a * rOuter) / STONE_TILE;
    positions.push(cos * rOuter, sin * rOuter, -halfL);
    uvs.push(u, -halfL / STONE_TILE);
    positions.push(cos * rOuter, sin * rOuter, halfL);
    uvs.push(u, halfL / STONE_TILE);
  }

  for (let i = 0; i < segs; i += 1) {
    const a0 = i * 2;
    const b0 = i * 2 + 1;
    const a1 = (i + 1) * 2;
    const b1 = (i + 1) * 2 + 1;
    indices.push(a0, b0, b1, a0, b1, a1);
    const o = outerOffset;
    indices.push(o + a0, o + a1, o + b1, o + a0, o + b1, o + b0);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createArchShape(halfWidth, totalHeight) {
  const spring = totalHeight - halfWidth;
  const shape = new THREE.Shape();
  shape.moveTo(-halfWidth, 0);
  shape.lineTo(-halfWidth, spring);
  shape.absarc(0, spring, halfWidth, Math.PI, 0, true);
  shape.lineTo(halfWidth, 0);
  shape.closePath();
  return shape;
}

// Annulus sector in the XY plane (angles measured from +X).
function createAnnularSectorShape(rInner, rOuter, a0, a1, segments) {
  const n = Math.max(4, segments || 16);
  const pts = [];
  for (let i = 0; i <= n; i += 1) {
    const a = a0 + (a1 - a0) * (i / n);
    pts.push(new THREE.Vector2(Math.cos(a) * rOuter, Math.sin(a) * rOuter));
  }
  for (let i = n; i >= 0; i -= 1) {
    const a = a0 + (a1 - a0) * (i / n);
    pts.push(new THREE.Vector2(Math.cos(a) * rInner, Math.sin(a) * rInner));
  }
  const shape = new THREE.Shape();
  shape.setFromPoints(pts);
  shape.closePath();
  return shape;
}

function extrudeShapeXY(shape, depth, curveSegments) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: curveSegments || 24,
  });
  scaleUVs(geometry, 1 / STONE_TILE);
  return geometry;
}

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------
function buildPlinth(root, mats) {
  const g = new THREE.Group();
  g.name = 'Plinth';
  root.add(g);

  const H = DIM.plinthH;
  const out = DIM.blockHalfX + DIM.plinthOut;
  const outZ = DIM.blockHalfZ + DIM.plinthOut;
  const bx = DIM.blockHalfX;
  const bz = DIM.blockHalfZ;
  const arch = DIM.archHalf;
  const lower = 0.36;
  const capIn = 0.04;

  addBox(g, 'PlinthFrontLeft', -out, -arch, 0, lower, bz, outZ, mats.stoneWarm);
  addBox(g, 'PlinthFrontRight', arch, out, 0, lower, bz, outZ, mats.stoneWarm);
  addBox(g, 'PlinthFrontLeftCap', -out + capIn, -arch + capIn, lower, H, bz, outZ - capIn, mats.stoneLight);
  addBox(g, 'PlinthFrontRightCap', arch - capIn, out - capIn, lower, H, bz, outZ - capIn, mats.stoneLight);

  addBox(g, 'PlinthBackLeft', -out, -arch, 0, lower, -outZ, -bz, mats.stoneWarm);
  addBox(g, 'PlinthBackRight', arch, out, 0, lower, -outZ, -bz, mats.stoneWarm);
  addBox(g, 'PlinthBackLeftCap', -out + capIn, -arch + capIn, lower, H, -outZ + capIn, -bz, mats.stoneLight);
  addBox(g, 'PlinthBackRightCap', arch - capIn, out - capIn, lower, H, -outZ + capIn, -bz, mats.stoneLight);

  addBox(g, 'PlinthSideLeft', -out, -bx, 0, lower, -outZ, outZ, mats.stoneWarm);
  addBox(g, 'PlinthSideRight', bx, out, 0, lower, -outZ, outZ, mats.stoneWarm);
  addBox(g, 'PlinthSideLeftCap', -out + capIn, -bx, lower, H, -outZ + capIn, outZ - capIn, mats.stoneLight);
  addBox(g, 'PlinthSideRightCap', bx, out - capIn, lower, H, -outZ + capIn, outZ - capIn, mats.stoneLight);

  return g;
}

function buildFloorAndDeck(root, mats) {
  const g = new THREE.Group();
  g.name = 'Floors';
  root.add(g);

  addBox(
    g,
    'FloorSlab',
    -DIM.blockHalfX,
    DIM.blockHalfX,
    -0.25,
    0,
    -DIM.blockHalfZ,
    DIM.blockHalfZ,
    mats.floorStone,
    FLOOR_TILE,
  );

  const dTop = DIM.wallTop;
  const dBottom = DIM.deckBottom;
  const sx0 = DIM.stairwell.x0;
  const sx1 = DIM.stairwell.x1;
  const sz0 = DIM.stairwell.z0;
  const sz1 = DIM.stairwell.z1;

  // deck slabs, tucked 0.03 into the facades to avoid hairline gaps
  addBox(g, 'DeckFront', -DIM.blockHalfX, DIM.blockHalfX, dBottom, dTop, sz1, DIM.blockHalfZ - DIM.facadeThick + 0.03, mats.stoneLight);
  addBox(g, 'DeckBack', -DIM.blockHalfX, DIM.blockHalfX, dBottom, dTop, -DIM.blockHalfZ + DIM.facadeThick - 0.03, sz0, mats.stoneLight);
  addBox(g, 'DeckSideRight', sx1, DIM.blockHalfX, dBottom, dTop, sz0, sz1, mats.stoneLight);

  // paved walking surface on the wall-walk (15 mm skin, kept clear of the stairwell)
  const skinTop = dTop + 0.015;
  addBox(g, 'WalkSkinFront', -DIM.blockHalfX + 0.02, DIM.blockHalfX - 0.02, dTop, skinTop, sz1, DIM.blockHalfZ - 0.02, mats.floorStone, FLOOR_TILE);
  addBox(g, 'WalkSkinBack', -DIM.blockHalfX + 0.02, DIM.blockHalfX - 0.02, dTop, skinTop, -DIM.blockHalfZ + 0.02, sz0, mats.floorStone, FLOOR_TILE);
  addBox(g, 'WalkSkinRight', sx1, DIM.blockHalfX - 0.02, dTop, skinTop, sz0, sz1, mats.floorStone, FLOOR_TILE);

  addBox(g, 'StairwellCurbSide', sx1, sx1 + 0.14, dTop, dTop + 0.38, sz0, sz1, mats.stoneLight);
  addBox(g, 'StairwellCurbFront', sx0, sx1 + 0.14, dTop, dTop + 0.38, sz1, sz1 + 0.14, mats.stoneLight);

  return g;
}

function buildFacades(root, mats) {
  const g = new THREE.Group();
  g.name = 'Facades';
  root.add(g);

  const t = DIM.facadeThick;
  const top = DIM.wallTop;
  const arch = DIM.archHalf;

  const buildOne = (name, front) => {
    const zMin = front ? DIM.blockHalfZ - t : -DIM.blockHalfZ;
    const zMax = zMin + t;

    addBox(g, `${name}PierLeft`, -DIM.blockHalfX, -arch, 0, top, zMin, zMax, mats.stoneLight);
    addBox(g, `${name}PierRight`, arch, DIM.blockHalfX, 0, top, zMin, zMax, mats.stoneLight);

    const shape = new THREE.Shape();
    shape.moveTo(-arch, top);
    shape.lineTo(-arch, DIM.spring);
    shape.absarc(0, DIM.spring, arch, Math.PI, 0, true);
    shape.lineTo(arch, top);
    shape.closePath();
    const mesh = new THREE.Mesh(extrudeShapeXY(shape, t, 30), mats.stoneLight);
    mesh.name = `${name}Spandrel`;
    mesh.position.z = zMin;
    g.add(mesh);
  };

  buildOne('Front', true);
  buildOne('Back', false);

  const outerIn = DIM.chamberOuter;
  const outerOut = DIM.blockHalfX;
  const sideTop = DIM.deckBottom;

  // left outer wall with the stair slit window (Z 1.40..1.82, Y 1.35..2.30)
  addBox(g, 'LeftWallBack', -outerOut, -outerIn, 0, sideTop, -DIM.blockHalfZ, 1.4, mats.stoneLight);
  addBox(g, 'LeftWallFront', -outerOut, -outerIn, 0, sideTop, 1.82, DIM.blockHalfZ, mats.stoneLight);
  addBox(g, 'LeftWallSill', -outerOut, -outerIn, 0, 1.35, 1.4, 1.82, mats.stoneLight);
  addBox(g, 'LeftWallHead', -outerOut, -outerIn, 2.3, sideTop, 1.4, 1.82, mats.stoneLight);
  addBox(g, 'LeftSlitGlass', -outerOut + 0.06, -outerOut + 0.09, 1.35, 2.3, 1.4, 1.82, mats.glassWarm);
  addBox(g, 'LeftSlitSill', -outerOut - 0.06, -outerOut + 0.02, 1.29, 1.37, 1.34, 1.88, mats.stoneWarm);

  // right outer wall with the guard-room window (Z -1.92..-1.5, Y 1.75..2.62)
  addBox(g, 'RightWallFront', outerIn, outerOut, 0, sideTop, -1.5, DIM.blockHalfZ, mats.stoneLight);
  addBox(g, 'RightWallBack', outerIn, outerOut, 0, sideTop, -DIM.blockHalfZ, -1.92, mats.stoneLight);
  addBox(g, 'RightWallSill', outerIn, outerOut, 0, 1.75, -1.92, -1.5, mats.stoneLight);
  addBox(g, 'RightWallHead', outerIn, outerOut, 2.62, sideTop, -1.92, -1.5, mats.stoneLight);
  addBox(g, 'RightWindowGlass', outerOut - 0.09, outerOut - 0.06, 1.75, 2.62, -1.92, -1.5, mats.glassWarm);
  addBox(g, 'RightWindowSill', outerOut - 0.02, outerOut + 0.08, 1.69, 1.77, -2.0, -1.42, mats.stoneWarm);

  for (let i = 0; i < 3; i += 1) {
    const z = -1.86 + i * 0.16;
    addBox(g, `GuardWindowBar${i + 1}`, outerOut - 0.13, outerOut - 0.1, 1.75, 2.62, z - 0.016, z + 0.016, mats.ironDark, WOOD_TILE);
  }

  return g;
}

function buildPartitions(root, mats) {
  const g = new THREE.Group();
  g.name = 'Partitions';
  root.add(g);

  const z0 = -DIM.innerHalfZ;
  const z1 = DIM.innerHalfZ;
  const top = DIM.deckBottom;
  const inX = DIM.tunnelHalf;
  const outX = DIM.partitionOuter;

  const ld = DIM.stairDoor;
  addBox(g, 'PartitionLeftFront', -outX, -inX, 0, top, ld.z1, z1, mats.stoneLight);
  addBox(g, 'PartitionLeftBack', -outX, -inX, 0, top, z0, ld.z0, mats.stoneLight);
  addBox(g, 'PartitionLeftHeader', -outX, -inX, ld.height, top, ld.z0, ld.z1, mats.stoneLight);

  const gd = DIM.guardDoor;
  addBox(g, 'PartitionRightFront', inX, outX, 0, top, gd.z1, z1, mats.stoneLight);
  addBox(g, 'PartitionRightBack', inX, outX, 0, top, z0, gd.z0, mats.stoneLight);
  addBox(g, 'PartitionRightHeader', inX, outX, gd.height, top, gd.z0, gd.z1, mats.stoneLight);

  const surround = (name, x0, x1, zDoor0, zDoor1, height) => {
    addBox(g, `${name}JambA`, x0, x1, 0, height, zDoor0 - 0.09, zDoor0, mats.stoneWarm);
    addBox(g, `${name}JambB`, x0, x1, 0, height, zDoor1, zDoor1 + 0.09, mats.stoneWarm);
    addBox(g, `${name}Lintel`, x0, x1, height, height + 0.16, zDoor0 - 0.12, zDoor1 + 0.12, mats.stoneWarm);
  };
  surround('StairDoor', -outX - 0.02, -inX + 0.02, ld.z0, ld.z1, ld.height);
  surround('GuardDoor', inX - 0.02, outX + 0.02, gd.z0, gd.z1, gd.height);

  return g;
}

function buildVault(root, mats) {
  const g = new THREE.Group();
  g.name = 'Vault';
  root.add(g);

  const vault = new THREE.Mesh(
    createVaultGeometry(DIM.archHalf, 1.4, DIM.innerHalfZ * 2, 26),
    mats.vaultStone,
  );
  vault.name = 'BarrelVault';
  vault.position.y = DIM.spring;
  g.add(vault);

  [-1.5, 0, 1.5].forEach((z, index) => {
    const shape = createAnnularSectorShape(DIM.archHalf - 0.18, DIM.archHalf + 0.02, 0.1, Math.PI - 0.1, 22);
    const rib = new THREE.Mesh(extrudeShapeXY(shape, 0.18), mats.stoneWarm);
    rib.name = `VaultRib${index + 1}`;
    rib.position.set(0, DIM.spring, z - 0.09);
    g.add(rib);
  });

  return g;
}

function buildStairs(root, mats) {
  const g = new THREE.Group();
  g.name = 'Stairwell';
  root.add(g);

  const { riser, tread, steps, startZ } = DIM.stair;
  const x0 = DIM.stairwell.x0 + 0.02;
  const x1 = DIM.stairwell.x1 - 0.02;

  for (let k = 0; k < steps; k += 1) {
    const zBack = startZ - tread * (k + 1);
    const zFront = startZ - tread * k;
    const top = riser * (k + 1);
    addBox(g, `StairStep${String(k + 1).padStart(2, '0')}`, x0, x1, 0, top, zBack, zFront, mats.stoneWarm);
  }

  addBox(g, 'StairLanding', x0, x1, 0, 0.03, startZ, DIM.innerHalfZ - 0.02, mats.stoneWarm, FLOOR_TILE);

  // wall-mounted iron handrail following the flight
  const railX = x0 + 0.08;
  const railStartZ = startZ - 0.36;
  const railEndZ = startZ - tread * (steps - 1);
  const railStartY = riser + 0.92;
  const railEndY = riser * steps + 0.92;
  const dz = railEndZ - railStartZ;
  const dy = railEndY - railStartY;
  const length = Math.sqrt(dz * dz + dy * dy);
  const railGeo = new THREE.CylinderGeometry(0.028, 0.028, length, 10, 1, false);
  applyCylinderUVs(railGeo, 0.028, length, WOOD_TILE);
  const rail = new THREE.Mesh(railGeo, mats.ironDark);
  rail.name = 'StairHandrail';
  rail.position.set(railX, (railStartY + railEndY) / 2, (railStartZ + railEndZ) / 2);
  rail.rotation.x = Math.atan2(dz, dy);
  g.add(rail);

  for (let i = 0; i < 4; i += 1) {
    const t = (i + 0.5) / 4;
    const z = railStartZ + dz * t;
    const y = railStartY + dy * t;
    addBox(g, `StairRailBracket${i + 1}`, railX - 0.02, railX + 0.02, y - 0.5, y - 0.04, z - 0.02, z + 0.02, mats.ironDark, WOOD_TILE);
  }

  return g;
}

function buildGuardRoom(root, mats) {
  const g = new THREE.Group();
  g.name = 'GuardRoom';
  root.add(g);

  const x0 = DIM.partitionOuter + 0.04;
  const x1 = DIM.chamberOuter - 0.04;

  addBox(g, 'GuardBenchSeat', x0 + 0.06, x1 - 0.06, 0.4, 0.48, -2.55, -2.1, mats.stoneWarm);
  addBox(g, 'GuardBenchBase', x0 + 0.2, x1 - 0.2, 0, 0.4, -2.45, -2.2, mats.stoneShadow);

  addBox(g, 'GuardShelf', x1 - 0.42, x1 - 0.06, 1.5, 1.56, -0.9, 0.5, mats.wood, WOOD_TILE);
  addBox(g, 'GuardShelfBracketA', x1 - 0.4, x1 - 0.36, 1.34, 1.5, -0.74, -0.66, mats.ironDark, WOOD_TILE);
  addBox(g, 'GuardShelfBracketB', x1 - 0.4, x1 - 0.36, 1.34, 1.5, 0.26, 0.34, mats.ironDark, WOOD_TILE);

  const jarGeometry = new THREE.CylinderGeometry(0.055, 0.045, 0.16, 12, 1, false);
  applyCylinderUVs(jarGeometry, 0.055, 0.16, STONE_TILE);
  ['GuardJarA', 'GuardJarB', 'GuardJarC'].forEach((name, index) => {
    const jar = new THREE.Mesh(jarGeometry, index === 1 ? mats.stoneShadow : mats.stoneWarm);
    jar.name = name;
    jar.position.set(x1 - 0.22, 1.64, -0.6 + index * 0.34);
    g.add(jar);
  });

  return g;
}

let hoopsMaterial = null;

function makeBarrel(parent, name, x, z, radius, height, material) {
  const points = [];
  const profile = 10;
  for (let i = 0; i <= profile; i += 1) {
    const t = i / profile;
    const bulge = 1 - Math.pow((t - 0.5) * 2, 2) * 0.16;
    points.push(new THREE.Vector2(radius * bulge, t * height));
  }
  const geometry = new THREE.LatheGeometry(points, 18);
  scaleUVs(geometry, 1 / WOOD_TILE);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x, 0, z);
  parent.add(mesh);

  [0.22, 0.78].forEach((t, index) => {
    const hoopGeo = new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, height * 0.07, 18, 1, true);
    applyCylinderUVs(hoopGeo, radius, height * 0.07, WOOD_TILE);
    const hoop = new THREE.Mesh(hoopGeo, hoopsMaterial);
    hoop.name = `${name}Hoop${index + 1}`;
    hoop.position.set(x, height * t, z);
    parent.add(hoop);
  });

  return mesh;
}

function buildProps(root, mats) {
  const g = new THREE.Group();
  g.name = 'Props';
  root.add(g);
  hoopsMaterial = mats.ironDark;

  makeBarrel(g, 'TunnelBarrelA', 0.84, 2.32, 0.23, 0.62, mats.wood);
  makeBarrel(g, 'TunnelBarrelB', 0.86, 1.76, 0.2, 0.54, mats.wood);
  makeBarrel(g, 'TunnelBarrelC', -0.58, -2.48, 0.21, 0.56, mats.wood);

  makeBarrel(g, 'GuardBarrelA', 2.2, 2.35, 0.24, 0.64, mats.wood);
  makeBarrel(g, 'GuardBarrelB', 1.72, 2.42, 0.19, 0.52, mats.wood);
  addBox(g, 'GuardCrateA', 1.62, 2.02, 0, 0.4, -1.0, -0.6, mats.wood, WOOD_TILE);
  addBox(g, 'GuardCrateB', 1.7, 2.02, 0.4, 0.72, -0.98, -0.66, mats.wood, WOOD_TILE);

  addBox(g, 'PassageBenchLeft', -1.2, -0.94, 0, 0.44, -2.55, -1.25, mats.stoneWarm);
  addBox(g, 'PassageBenchLeftBase', -1.16, -0.98, 0, 0.44, -2.49, -1.31, mats.stoneShadow);
  addBox(g, 'PassageBenchRight', 0.94, 1.2, 0, 0.44, -2.55, -1.25, mats.stoneWarm);
  addBox(g, 'PassageBenchRightBase', 0.98, 1.16, 0, 0.44, -2.49, -1.31, mats.stoneShadow);

  return g;
}

let bannerMaterial = null;

// Pointed cloth banner. Local origin is the top-centre; local +Z is outward.
function makeBanner(parent, name, width, height, vDeep) {
  const halfW = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, -height + vDeep);
  shape.lineTo(0, -height);
  shape.lineTo(-halfW, -height + vDeep);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false, curveSegments: 8 });
  const uv = geometry.getAttribute('uv');
  const position = geometry.getAttribute('position');
  for (let i = 0; i < uv.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    uv.setXY(i, (x + halfW) / width, (y + height) / height);
  }
  uv.needsUpdate = true;

  const mesh = new THREE.Mesh(geometry, bannerMaterial);
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function buildFixtures(root, mats) {
  const g = new THREE.Group();
  g.name = 'Fixtures';
  root.add(g);
  bannerMaterial = mats.cloth;

  const makeLantern = (name, x, y, z, scale, parent) => {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(x, y, z);
    group.scale.setScalar(scale);
    parent.add(group);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), mats.glassWarm);
    body.name = `${name}Glass`;
    group.add(body);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.12, 4), mats.ironDark);
    cap.name = `${name}Cap`;
    cap.position.y = 0.19;
    cap.rotation.y = Math.PI / 4;
    group.add(cap);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.24), mats.ironDark);
    base.name = `${name}Base`;
    base.position.y = -0.15;
    group.add(base);

    [
      [-0.105, -0.105],
      [0.105, -0.105],
      [-0.105, 0.105],
      [0.105, 0.105],
    ].forEach((corner, index) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.28, 0.022), mats.ironDark);
      post.name = `${name}Post${index + 1}`;
      post.position.set(corner[0], 0, corner[1]);
      group.add(post);
    });

    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), mats.ironDark);
    hook.name = `${name}Hook`;
    hook.position.y = 0.28;
    hook.rotation.x = Math.PI / 2;
    group.add(hook);

    return group;
  };

  // facade wall lanterns flanking the arch
  [-1.72, 1.72].forEach((x, index) => {
    addBox(g, `FacadeLanternArm${index + 1}`, x - 0.03, x + 0.03, 2.6, 2.66, DIM.blockHalfZ, DIM.blockHalfZ + 0.28, mats.ironDark, WOOD_TILE);
    addBox(g, `FacadeLanternStay${index + 1}`, x - 0.025, x + 0.025, 2.66, 2.9, DIM.blockHalfZ + 0.01, DIM.blockHalfZ + 0.05, mats.ironDark, WOOD_TILE);
    makeLantern(`FacadeLantern${index + 1}`, x, 2.42, DIM.blockHalfZ + 0.26, 1.0, g);
  });

  // hanging lanterns in the passage
  [-1.5, 1.5].forEach((z, index) => {
    const chainTop = DIM.crown - 0.02;
    const chainBottom = 2.96;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, chainTop - chainBottom, 6, 1, false), mats.ironDark);
    chain.name = `PassageChain${index + 1}`;
    chain.position.set(0, (chainTop + chainBottom) / 2, z);
    g.add(chain);
    makeLantern(`PassageLantern${index + 1}`, 0, 2.78, z, 0.95, g);
  });

  // guard room lantern hung from the deck soffit
  const guardChainTop = DIM.deckBottom - 0.01;
  const guardChainBottom = 2.98;
  const guardChain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, guardChainTop - guardChainBottom, 6, 1, false),
    mats.ironDark,
  );
  guardChain.name = 'GuardChain';
  guardChain.position.set(2.0, (guardChainTop + guardChainBottom) / 2, 0.4);
  g.add(guardChain);
  makeLantern('GuardLantern', 2.0, 2.8, 0.4, 0.9, g);

  // tower banners
  [-1, 1].forEach((side) => {
    const r = DIM.towerR + 0.05;
    const group = new THREE.Group();
    group.name = side < 0 ? 'BannerTowerLeft' : 'BannerTowerRight';
    group.position.set(side * DIM.towerX, 3.42, r);
    g.add(group);

    const cloth = makeBanner(group, `${group.name}Cloth`, 0.72, 1.2, 0.2);
    cloth.position.set(0, 0, 0.03);

    addCylinderX(group, `${group.name}Rod`, 0.022, 0.88, 0, 0.02, -0.01, mats.wood);
    [-0.44, 0.44].forEach((x, index) => {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), mats.goldTrim);
      finial.name = `${group.name}Finial${index + 1}`;
      finial.position.set(x, 0.02, -0.01);
      group.add(finial);
    });
  });

  // banners inside the passage, on both walls
  const wallBanner = (name, x, z, flip) => {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(x, 2.16, z);
    group.rotation.y = flip ? -Math.PI / 2 : Math.PI / 2;
    g.add(group);
    const cloth = makeBanner(group, `${name}Cloth`, 0.56, 0.98, 0.16);
    cloth.position.set(0, 0, 0.025);
    addCylinderX(group, `${name}Rod`, 0.018, 0.7, 0, 0.01, 0.0, mats.wood);
  };
  wallBanner('PassageBannerLeftA', -DIM.tunnelHalf + 0.03, 0.95, false);
  wallBanner('PassageBannerLeftB', -DIM.tunnelHalf + 0.03, -0.75, false);
  wallBanner('PassageBannerRightA', DIM.tunnelHalf - 0.03, -0.85, true);
  wallBanner('PassageBannerRightB', DIM.tunnelHalf - 0.03, 0.85, true);

  return g;
}

function buildArchDetails(root, mats) {
  const g = new THREE.Group();
  g.name = 'ArchDetails';
  root.add(g);

  const voussoirs = 15;
  for (let i = 0; i < voussoirs; i += 1) {
    const a0 = (Math.PI * i) / voussoirs + 0.006;
    const a1 = (Math.PI * (i + 1)) / voussoirs - 0.006;
    const outerR = DIM.archHalf + 0.24;
    const shape = createAnnularSectorShape(DIM.archHalf, outerR, a0, a1, 5);
    const mesh = new THREE.Mesh(extrudeShapeXY(shape, 0.1, 2), mats.stoneWarm);
    mesh.name = `Voussoir${i + 1}`;
    mesh.position.set(0, DIM.spring, DIM.blockHalfZ - 0.02);
    g.add(mesh);
  }

  addBox(g, 'Keystone', -0.13, 0.13, DIM.crown - 0.03, DIM.crown + 0.24, DIM.blockHalfZ - 0.04, DIM.blockHalfZ + 0.1, mats.stoneLight);

  const backRing = new THREE.Mesh(
    extrudeShapeXY(createAnnularSectorShape(DIM.archHalf, DIM.archHalf + 0.2, 0, Math.PI, 24), 0.08),
    mats.stoneWarm,
  );
  backRing.name = 'BackArchRing';
  backRing.position.set(0, DIM.spring, -DIM.blockHalfZ - 0.08);
  g.add(backRing);

  [-1, 1].forEach((side) => {
    const a = Math.min(side * 2.42, side * 2.76);
    const b = Math.max(side * 2.42, side * 2.76);
    const label = side < 0 ? 'Left' : 'Right';
    addBox(g, `Pilaster${label}`, a, b, DIM.plinthH, 3.34, DIM.blockHalfZ, DIM.blockHalfZ + 0.1, mats.stoneLight);
    addBox(g, `PilasterBase${label}`, a - 0.05, b + 0.05, DIM.plinthH, DIM.plinthH + 0.18, DIM.blockHalfZ, DIM.blockHalfZ + 0.16, mats.stoneWarm);
    addBox(g, `PilasterCap${label}`, a - 0.04, b + 0.04, 3.2, 3.34, DIM.blockHalfZ, DIM.blockHalfZ + 0.15, mats.stoneWarm);
  });

  addBox(g, 'CorniceFront', -DIM.blockHalfX - 0.1, DIM.blockHalfX + 0.1, 3.28, 3.44, DIM.blockHalfZ - 0.02, DIM.blockHalfZ + 0.12, mats.stoneWarm);
  addBox(g, 'CorniceFrontLower', -DIM.blockHalfX, DIM.blockHalfX, 3.2, 3.28, DIM.blockHalfZ, DIM.blockHalfZ + 0.06, mats.stoneShadow);
  [-1, 1].forEach((side) => {
    const x0 = Math.min(side * DIM.blockHalfX, side * (DIM.blockHalfX + 0.12));
    const x1 = Math.max(side * DIM.blockHalfX, side * (DIM.blockHalfX + 0.12));
    addBox(g, `CorniceSide${side < 0 ? 'Left' : 'Right'}`, x0, x1, 3.28, 3.44, -DIM.blockHalfZ, DIM.blockHalfZ, mats.stoneWarm);
  });

  return g;
}

function buildWallWalk(root, mats) {
  const g = new THREE.Group();
  g.name = 'WallWalk';
  root.add(g);

  const deckTop = DIM.wallTop;
  const railZ = DIM.blockHalfZ - 0.18;
  const postXs = [-2.6, -1.3, 0, 1.3, 2.6];

  postXs.forEach((x, index) => {
    addBox(g, `WalkPost${index + 1}`, x - 0.09, x + 0.09, deckTop, DIM.railTop, railZ - 0.09, railZ + 0.09, mats.stoneLight);
    addBox(g, `WalkPostCap${index + 1}`, x - 0.11, x + 0.11, DIM.railTop, DIM.railTop + 0.06, railZ - 0.11, railZ + 0.11, mats.stoneWarm);
  });

  for (let i = 0; i < postXs.length - 1; i += 1) {
    const a = postXs[i] + 0.09;
    const b = postXs[i + 1] - 0.09;
    addBox(g, `WalkTopRail${i + 1}`, a, b, 4.46, 4.56, railZ - 0.07, railZ + 0.07, mats.wood, WOOD_TILE);
    addBox(g, `WalkMidRail${i + 1}`, a, b, 4.06, 4.13, railZ - 0.05, railZ + 0.05, mats.wood, WOOD_TILE);
    const count = Math.max(2, Math.round((b - a) / 0.3));
    for (let k = 0; k < count; k += 1) {
      const t = (k + 0.5) / count;
      const x = a + (b - a) * t;
      addBox(g, `WalkBaluster${i + 1}_${k + 1}`, x - 0.022, x + 0.022, 4.13, 4.46, railZ - 0.022, railZ + 0.022, mats.wood, WOOD_TILE);
    }
  }

  // lantern posts at both outer ends
  [-2.6, 2.6].forEach((x, index) => {
    const lantern = new THREE.Group();
    lantern.name = `WalkLantern${index + 1}`;
    lantern.position.set(x, DIM.railTop + 0.3, railZ);
    g.add(lantern);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), mats.glassWarm);
    glass.name = `${lantern.name}Glass`;
    lantern.add(glass);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 4), mats.ironDark);
    cap.name = `${lantern.name}Cap`;
    cap.position.y = 0.16;
    cap.rotation.y = Math.PI / 4;
    lantern.add(cap);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.2), mats.ironDark);
    base.name = `${lantern.name}Base`;
    base.position.y = -0.13;
    lantern.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8, 1, false), mats.ironDark);
    stem.name = `${lantern.name}Stem`;
    stem.position.y = -0.22;
    lantern.add(stem);
  });

  addBox(g, 'BackParapet', -DIM.blockHalfX, DIM.blockHalfX, deckTop, 4.45, -DIM.blockHalfZ, -DIM.blockHalfZ + 0.3, mats.stoneLight);
  addBox(g, 'BackParapetCoping', -DIM.blockHalfX - 0.04, DIM.blockHalfX + 0.04, 4.45, 4.56, -DIM.blockHalfZ - 0.04, -DIM.blockHalfZ + 0.36, mats.stoneWarm);

  // stairwell rail standing on the curb
  const railX0 = DIM.stairwell.x1;
  const railX1 = DIM.stairwell.x1 + 0.14;
  const zA = DIM.stairwell.z0 + 0.2;
  const zB = DIM.stairwell.z1 - 0.25;
  const top = 4.56;
  addBox(g, 'StairwellRailBar', railX0 + 0.02, railX1 - 0.02, top - 0.1, top, zA, zB, mats.wood, WOOD_TILE);
  for (let i = 0; i < 3; i += 1) {
    const z = zA + ((zB - zA) * i) / 2;
    addBox(g, `StairwellRailPost${i + 1}`, railX0 + 0.045, railX1 - 0.045, 4.18, top, z - 0.03, z + 0.03, mats.ironDark, WOOD_TILE);
  }

  return g;
}

function buildTowers(root, mats) {
  const g = new THREE.Group();
  g.name = 'Towers';
  root.add(g);

  const R = DIM.towerR;
  const bodyTop = DIM.towerBodyTop;

  [-1, 1].forEach((side) => {
    const cx = side * DIM.towerX;
    const label = side < 0 ? 'Left' : 'Right';

    const tower = new THREE.Group();
    tower.name = `Tower${label}`;
    g.add(tower);

    addCylinder(tower, `Tower${label}Plinth`, 1.62, 0.36, cx, 0, 0, mats.stoneWarm, { segments: 48 });
    addCylinder(tower, `Tower${label}PlinthCap`, 1.58, 0.08, cx, 0.36, 0, mats.stoneLight, { segments: 48 });
    addCylinder(tower, `Tower${label}Shaft`, R, bodyTop - 0.44, cx, 0.44, 0, mats.stoneLight, { segments: 52 });

    [1.9, 3.55, 5.15].forEach((y, index) => {
      addArcPrism(
        tower,
        `Tower${label}Band${index + 1}`,
        R,
        R + 0.06,
        0,
        Math.PI * 2,
        y,
        y + 0.12,
        mats.stoneWarm,
        52,
        true,
        cx,
        0,
      );
    });

    addArcPrism(
      tower,
      `Tower${label}Corbel`,
      R,
      R + 0.14,
      0,
      Math.PI * 2,
      bodyTop - 0.16,
      bodyTop,
      mats.stoneWarm,
      52,
      true,
      cx,
      0,
    );

    const merlons = 10;
    for (let i = 0; i < merlons; i += 1) {
      const center = (i + 0.5) * ((Math.PI * 2) / merlons);
      addArcPrism(
        tower,
        `Tower${label}Merlon${i + 1}`,
        R - 0.24,
        R + 0.1,
        center - 0.19,
        center + 0.19,
        bodyTop,
        DIM.towerMerlonTop,
        mats.stoneLight,
        6,
        false,
        cx,
        0,
      );
    }

    [0, 1.02, -1.02].forEach((angle, index) => {
      const unit = new THREE.Group();
      unit.name = `Tower${label}Window${index + 1}`;
      const rr = R - 0.01;
      unit.position.set(cx + Math.sin(angle) * rr, 3.85, Math.cos(angle) * rr);
      unit.rotation.y = angle;
      tower.add(unit);

      // jambs
      addBox(unit, `${unit.name}JambLeft`, -0.33, -0.245, 0, 0.92, 0, 0.12, mats.stoneWarm);
      addBox(unit, `${unit.name}JambRight`, 0.245, 0.33, 0, 0.92, 0, 0.12, mats.stoneWarm);
      // arch band
      const archBand = new THREE.Mesh(
        extrudeShapeXY(createAnnularSectorShape(0.245, 0.33, 0, Math.PI, 16), 0.12),
        mats.stoneWarm,
      );
      archBand.name = `${unit.name}Arch`;
      archBand.position.set(0, 0.92, 0);
      unit.add(archBand);

      const glass = new THREE.Mesh(extrudeShapeXY(createArchShape(0.25, 1.16, 16), 0.02, 16), mats.glassWarm);
      glass.name = `${unit.name}Glass`;
      glass.position.set(0, 0, 0.02);
      unit.add(glass);

      addBox(unit, `${unit.name}Sill`, -0.4, 0.4, -0.07, 0.03, 0, 0.21, mats.stoneWarm);
      addBox(unit, `${unit.name}MullionA`, -0.012, 0.012, 0.03, 0.92, 0.045, 0.075, mats.ironDark, WOOD_TILE);
      addBox(unit, `${unit.name}MullionB`, -0.16, 0.16, 0.62, 0.66, 0.045, 0.075, mats.ironDark, WOOD_TILE);
    });
  });

  return g;
}

function buildPlants(root, mats) {
  const g = new THREE.Group();
  g.name = 'Plants';
  root.add(g);

  const random = makeRandom(77123);
  const bloomGeo = new THREE.IcosahedronGeometry(0.055, 0);
  const budGeo = new THREE.IcosahedronGeometry(0.035, 0);
  const leafGeo = new THREE.SphereGeometry(0.06, 6, 4);

  const addBloom = (x, y, z, material, scale) => {
    const mesh = new THREE.Mesh(bloomGeo, material);
    mesh.name = `Bloom_${g.children.length + 1}`;
    mesh.position.set(x, y, z);
    const s = scale || 1;
    mesh.scale.set(s, s * 0.9, s);
    g.add(mesh);
  };

  const addBud = (x, y, z) => {
    const mesh = new THREE.Mesh(budGeo, mats.flowerPale);
    mesh.name = `Bud_${g.children.length + 1}`;
    mesh.position.set(x, y, z);
    mesh.scale.set(1, 0.85, 1);
    g.add(mesh);
  };

  const addLeaf = (x, y, z, angle) => {
    const mesh = new THREE.Mesh(leafGeo, mats.leafGreen);
    mesh.name = `Leaf_${g.children.length + 1}`;
    mesh.position.set(x, y, z);
    mesh.scale.set(1, 0.34, 0.72);
    mesh.rotation.set(random() * 0.6 - 0.3, angle, random() * 0.6 - 0.3);
    g.add(mesh);
  };

  [-1, 1].forEach((side) => {
    const cx = side * DIM.towerX;
    const angles = side < 0 ? [-0.62, 0.16, 0.94] : [-0.94, -0.16, 0.62];

    angles.forEach((baseAngle, column) => {
      const heightMax = 2.0 + random() * 1.0;
      const count = 15 + Math.floor(random() * 7);
      for (let i = 0; i < count; i += 1) {
        const t = i / count;
        const y = 0.44 + t * heightMax;
        const wobble = Math.sin(t * 7 + column) * 0.13;
        const angle = baseAngle + wobble + (random() - 0.5) * 0.1;
        const radius = DIM.towerR + 0.035;
        const x = cx + Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;
        addLeaf(x, y, z, angle);
        if (random() > 0.4) {
          addBloom(x, y + 0.05, z, random() > 0.5 ? mats.flowerBlue : mats.flowerPale, 0.8 + random() * 0.55);
        }
        if (random() > 0.85) addBud(x, y - 0.05, z);
      }

      // bedding on the ground at the tower foot
      for (let i = 0; i < 12; i += 1) {
        const angle = baseAngle + (random() - 0.5) * 1.0;
        const radius = 1.72 + random() * 0.36;
        const x = cx + Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;
        addLeaf(x, 0.05 + random() * 0.08, z, angle);
        addBloom(x, 0.1 + random() * 0.16, z, random() > 0.4 ? mats.flowerBlue : mats.flowerPale, 0.85 + random() * 0.55);
      }
    });
  });

  // flower beds hugging the facade plinth
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 14; i += 1) {
      const x = side * (1.45 + random() * 1.05);
      const z = DIM.blockHalfZ + 0.14 + random() * 0.24;
      addLeaf(x, 0.04 + random() * 0.08, z, random() * Math.PI);
      addBloom(x, 0.1 + random() * 0.18, z, random() > 0.45 ? mats.flowerBlue : mats.flowerPale, 0.85 + random() * 0.5);
    }
  });

  return g;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------
module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'FairyGatehouse';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const mats = createMaterials();

  buildPlinth(root, mats);
  buildFloorAndDeck(root, mats);
  buildFacades(root, mats);
  buildPartitions(root, mats);
  buildVault(root, mats);
  buildStairs(root, mats);
  buildGuardRoom(root, mats);
  buildTowers(root, mats);
  buildWallWalk(root, mats);
  buildArchDetails(root, mats);
  buildFixtures(root, mats);
  buildProps(root, mats);
  buildPlants(root, mats);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('Fairy gatehouse built: passable arch, barrel vault, stair flight, guard room, wall-walk, twin towers.');
};

