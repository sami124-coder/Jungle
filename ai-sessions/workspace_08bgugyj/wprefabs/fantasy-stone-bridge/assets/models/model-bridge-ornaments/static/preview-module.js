const THREE = require('three');

// Detail overlay for the fantasy stone bridge. Model space matches the bridge
// mesh space: +X along the bridge length, +Y up, +Z across the bridge width.
const ASSET_BRIEF = {
  identity: {
    objectClass: 'bridge-surface-detail-overlay',
    confidence: 1,
    assumptions: [
      'Overlay is placed under the bridge instance with identity local transform',
      'Deck profile is sampled from the host bridge mesh',
    ],
  },
  orientation: {
    up: '+Y',
    front: '+Z',
  },
  silhouette: {
    primaryMasses: ['DeckPaving', 'LanternRow'],
    proportions: 'deck paving 1.05 long x 0.37 wide, lanterns 0.11 tall',
    identityCues: ['Visible individual stone blocks', 'Warm glowing lantern cages'],
  },
  parts: [
    {
      id: 'DeckPaving',
      level: 'macro',
      role: 'individual stone paving blocks that read as real masonry',
      parent: 'BridgeOrnaments',
      topologyClass: 'assembled-blocks',
      geometryStrategy: 'box blocks following the sampled deck arch profile',
      materialRole: 'stonePale',
      attachment: null,
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'LanternRow',
      level: 'macro',
      role: 'extra lanterns along both parapets',
      parent: 'BridgeOrnaments',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'stacked metal boxes with an emissive glass core',
      materialRole: 'goldMetal',
      attachment: { parentId: 'DeckPaving', contactType: 'overlap', overlap: 0.01, gapTolerance: 0.002 },
      moving: false,
      pivotStrategy: null,
    },
  ],
  details: [
    {
      id: 'BlockSeams',
      region: 'DeckPaving',
      kind: 'groove',
      affects: 'geometry',
      mapsTo: 'DeckPaving_Stones',
      implementation: 'individual blocks with small gaps and varied tones',
      scale: '0.07 block',
      confidence: 1,
    },
    {
      id: 'LanternGlow',
      region: 'LanternRow',
      kind: 'emissive',
      affects: 'material',
      mapsTo: 'LanternGlass',
      implementation: 'emissive glass core inside a gold cage',
      scale: '0.04 core',
      confidence: 1,
    },
  ],
  materialRoles: {
    stonePale: { baseColor: 0xd9d2c2, roughness: 0.92, metalness: 0.0 },
    stoneMid: { baseColor: 0xcdc4b0, roughness: 0.94, metalness: 0.0 },
    stoneWarm: { baseColor: 0xc2b7a1, roughness: 0.95, metalness: 0.0 },
    goldMetal: { baseColor: 0xc9a24a, roughness: 0.3, metalness: 0.9 },
    lanternGlow: { baseColor: 0xffd9a0, roughness: 0.2, metalness: 0.0, emissive: 0xffb35c, emissiveIntensity: 2.2 },
  },
  readiness: {
    pivots: [],
    sockets: [],
    anchors: [],
    colliderIntent: [],
  },
  detailBudget: {
    must: ['individual deck blocks', 'lantern row with glow'],
    optional: ['small tone variation per block'],
  },
};

// Sampled from the host bridge mesh (deck top height along the walkway).
const DECK_PROFILE = [
  [-0.54, 0.258], [-0.51, 0.272], [-0.48, 0.285], [-0.45, 0.287], [-0.42, 0.304],
  [-0.39, 0.310], [-0.36, 0.317], [-0.33, 0.324], [-0.30, 0.331], [-0.27, 0.338],
  [-0.24, 0.344], [-0.21, 0.350], [-0.18, 0.354], [-0.15, 0.358], [-0.12, 0.361],
  [-0.09, 0.363], [-0.06, 0.365], [-0.03, 0.366], [0.0, 0.367], [0.03, 0.366],
  [0.06, 0.365], [0.09, 0.363], [0.12, 0.361], [0.15, 0.357], [0.18, 0.355],
  [0.21, 0.349], [0.24, 0.343], [0.27, 0.337], [0.30, 0.331], [0.33, 0.324],
  [0.36, 0.317], [0.39, 0.309], [0.42, 0.304], [0.45, 0.287], [0.48, 0.285],
  [0.51, 0.272], [0.54, 0.258],
];

function deckY(x) {
  const first = DECK_PROFILE[0];
  const last = DECK_PROFILE[DECK_PROFILE.length - 1];
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  for (let i = 1; i < DECK_PROFILE.length; i++) {
    const a = DECK_PROFILE[i - 1];
    const b = DECK_PROFILE[i];
    if (x <= b[0]) {
      const t = (x - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  return last[1];
}

// Lantern mounting heights (parapet top sampled from the bridge mesh).
const LANTERNS = [
  { x: -0.65, y: 0.343 },
  { x: 0.0, y: 0.468 },
  { x: 0.65, y: 0.341 },
];

const BOX_FACES = [
  [0, 3, 2, 1, [0, 0, -1]],
  [4, 5, 6, 7, [0, 0, 1]],
  [0, 4, 7, 3, [-1, 0, 0]],
  [1, 2, 6, 5, [1, 0, 0]],
  [3, 7, 6, 2, [0, 1, 0]],
  [0, 1, 5, 4, [0, -1, 0]],
];

function buildBoxGeometry(boxes) {
  const positions = [];
  const normals = [];
  const indices = [];

  for (const b of boxes) {
    const hx = b.sx * 0.5;
    const hy = b.sy * 0.5;
    const hz = b.sz * 0.5;
    const corners = [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
      [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz],
    ];
    for (const face of BOX_FACES) {
      const normal = face[4];
      const base = positions.length / 3;
      for (let k = 0; k < 4; k++) {
        const c = corners[face[k]];
        positions.push(b.x + c[0], b.y + c[1], b.z + c[2]);
        normals.push(normal[0], normal[1], normal[2]);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

function hash01(i) {
  const v = Math.sin(i * 12.9898) * 43758.5453;
  return v - Math.floor(v);
}

function buildPaving() {
  const xs = [];
  for (let x = -0.42; x <= 0.4201; x += 0.07) xs.push(+x.toFixed(4));
  const zs = [-0.18, -0.09, 0.0, 0.09, 0.18];

  const groups = [[], [], []];
  let index = 0;
  for (const x of xs) {
    for (const z of zs) {
      const h = hash01(index + 3.7);
      const baseY = deckY(x);
      const jitterY = (h - 0.5) * 0.0025;
      groups[Math.floor(h * 3) % 3].push({
        x: x + (hash01(index + 11.3) - 0.5) * 0.004,
        y: baseY + 0.004 + jitterY,
        z: z + (hash01(index + 21.9) - 0.5) * 0.004,
        sx: 0.064,
        sy: 0.013,
        sz: 0.085,
      });
      index++;
    }
  }
  return groups;
}

function buildLanterns() {
  const metal = [];
  const glass = [];
  const sides = [0.245, -0.245];

  for (const side of sides) {
    for (const l of LANTERNS) {
      const x = l.x;
      const y = l.y;
      const z = side;
      // base plate
      metal.push({ x, y: y + 0.006, z, sx: 0.062, sy: 0.012, sz: 0.062 });
      // four corner posts
      const px = 0.023;
      const pz = 0.023;
      for (const dx of [-px, px]) {
        for (const dz of [-pz, pz]) {
          metal.push({ x: x + dx, y: y + 0.042, z: z + dz, sx: 0.008, sy: 0.06, sz: 0.008 });
        }
      }
      // glowing glass core
      glass.push({ x, y: y + 0.042, z, sx: 0.04, sy: 0.05, sz: 0.04 });
      // roof layers
      metal.push({ x, y: y + 0.077, z, sx: 0.072, sy: 0.012, sz: 0.072 });
      metal.push({ x, y: y + 0.088, z, sx: 0.046, sy: 0.011, sz: 0.046 });
      // finial
      metal.push({ x, y: y + 0.104, z, sx: 0.013, sy: 0.022, sz: 0.013 });
    }
  }
  return { metal, glass };
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'BridgeOrnaments';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const materials = {};
  Object.entries(ASSET_BRIEF.materialRoles).forEach(([id, role]) => {
    const material = new THREE.MeshStandardMaterial({
      color: role.baseColor,
      roughness: role.roughness,
      metalness: role.metalness,
      side: THREE.FrontSide,
    });
    if (role.emissive !== undefined) {
      material.emissive = new THREE.Color(role.emissive);
      material.emissiveIntensity = role.emissiveIntensity;
    }
    material.name = id;
    materials[id] = material;
  });

  const pavingGroup = new THREE.Group();
  pavingGroup.name = 'DeckPaving';
  root.add(pavingGroup);

  const paving = buildPaving();
  const pavingNames = ['stonePale', 'stoneMid', 'stoneWarm'];
  paving.forEach((boxes, i) => {
    const mesh = new THREE.Mesh(buildBoxGeometry(boxes), materials[pavingNames[i]]);
    mesh.name = 'DeckPaving_' + pavingNames[i];
    pavingGroup.add(mesh);
  });

  const lanternGroup = new THREE.Group();
  lanternGroup.name = 'LanternRow';
  root.add(lanternGroup);

  const lanternParts = buildLanterns();
  const metalMesh = new THREE.Mesh(buildBoxGeometry(lanternParts.metal), materials.goldMetal);
  metalMesh.name = 'LanternMetalCages';
  lanternGroup.add(metalMesh);

  const glassMesh = new THREE.Mesh(buildBoxGeometry(lanternParts.glass), materials.lanternGlow);
  glassMesh.name = 'LanternGlowCores';
  lanternGroup.add(glassMesh);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info(
    'bridge ornaments: ' + paving.map((g) => g.length).join('/') + ' paving blocks, ' +
    lanternParts.metal.length + ' metal parts'
  );
};

