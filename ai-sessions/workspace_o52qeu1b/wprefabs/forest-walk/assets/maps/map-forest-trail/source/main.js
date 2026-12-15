import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Forest trail map: continuous gentle terrain, a winding dirt trail, a flat
// central clearing at the prefab origin, mixed forest, understory and rocks.
// Collision contract:
//   * ground, tree trunks and boulders keep collision
//   * canopy, branches, root flares, ferns, grass, bushes, pebbles and the
//     trail surface set userData.collision = false (no invisible blockers)
// ---------------------------------------------------------------------------

const world = {
  size: 84,
  segments: 168,
  trailHalfWidth: 1.3,
  clearingRadius: 4.5,
};

const random = mulberry32(20261122);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function valueNoise(x, y, period) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const wrap = (value) => ((value % period) + period) % period;
  const n00 = hash2(wrap(xi), wrap(yi));
  const n10 = hash2(wrap(xi + 1), wrap(yi));
  const n01 = hash2(wrap(xi), wrap(yi + 1));
  const n11 = hash2(wrap(xi + 1), wrap(yi + 1));
  return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
}

function fbm(x, y) {
  return (
    valueNoise(x, y, 8) * 0.55 +
    valueNoise(x * 2, y * 2, 16) * 0.3 +
    valueNoise(x * 4, y * 4, 32) * 0.15
  );
}

// --- trail -----------------------------------------------------------------

const trailControlPoints = [
  [-13, -30],
  [-9, -23],
  [-14, -17],
  [-10, -10],
  [-4, -4],
  [0, 0],
  [4, 4],
  [10, 8],
  [12, 15],
  [10, 22],
  [14, 27],
];

const trailCurve = new THREE.CatmullRomCurve3(
  trailControlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  false,
  'catmullrom',
  0.35
);

const trailSamples = [];
const TRAIL_SAMPLE_COUNT = 220;
for (let i = 0; i <= TRAIL_SAMPLE_COUNT; i += 1) {
  const t = i / TRAIL_SAMPLE_COUNT;
  const point = trailCurve.getPoint(t);
  trailSamples.push({ x: point.x, z: point.z, y: 0 });
}

function nearestTrail(x, z) {
  let bestDistance = Infinity;
  let bestIndex = 0;
  for (let i = 0; i < trailSamples.length; i += 1) {
    const sample = trailSamples[i];
    const dx = x - sample.x;
    const dz = z - sample.z;
    const distance = dx * dx + dz * dz;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
  }
  return { distance: Math.sqrt(bestDistance), index: bestIndex };
}

function trailDistance(x, z) {
  return nearestTrail(x, z).distance;
}

// --- terrain ---------------------------------------------------------------

function baseHeight(x, z) {
  const radius = Math.hypot(x, z);
  let height =
    0.5 * Math.sin(x * 0.07 + 0.4) * Math.cos(z * 0.062 - 0.2) +
    0.3 * Math.sin(x * 0.045 + z * 0.05 + 1.1) +
    0.15 * Math.sin(x * 0.17 + z * 0.11 + 2.3);
  const clearing = 1 - smoothstep(world.clearingRadius, 8.0, radius);
  height *= 1 - clearing * 0.85;
  const rim = smoothstep(34, 39, radius);
  height = height * (1 - rim) + rim * (6.0 + 0.35 * Math.sin(x * 0.3));
  return height;
}

for (let i = 0; i < trailSamples.length; i += 1) {
  trailSamples[i].y = baseHeight(trailSamples[i].x, trailSamples[i].z);
}

// Smooth the trail profile so the walking surface never steps.
const smoothedTrail = trailSamples.map((sample, index) => {
  let sum = 0;
  let count = 0;
  for (let offset = -8; offset <= 8; offset += 1) {
    const neighbor = trailSamples[index + offset];
    if (neighbor === undefined) continue;
    sum += neighbor.y;
    count += 1;
  }
  return { x: sample.x, z: sample.z, y: sum / count };
});
trailSamples.length = 0;
smoothedTrail.forEach((sample) => trailSamples.push(sample));

function terrainHeight(x, z) {
  const base = baseHeight(x, z);
  const nearest = nearestTrail(x, z);
  const blend = 1 - smoothstep(world.trailHalfWidth, world.trailHalfWidth + 1.8, nearest.distance);
  return lerp(base, trailSamples[nearest.index].y, blend);
}

function terrainNormalY(x, z) {
  const step = 0.7;
  const hx = terrainHeight(x + step, z) - terrainHeight(x - step, z);
  const hz = terrainHeight(x, z + step) - terrainHeight(x, z - step);
  return (2 * step) / Math.hypot(hx, hz, 2 * step);
}

// --- textures --------------------------------------------------------------

function createTexture(size, painter, repeat) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const color = painter(x / size, y / size, x, y);
      const index = (y * size + x) * 4;
      data[index] = color[0];
      data[index + 1] = color[1];
      data[index + 2] = color[2];
      data[index + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  if (THREE.SRGBColorSpace !== undefined) {
    texture.colorSpace = THREE.SRGBColorSpace;
  } else if (THREE.sRGBEncoding !== undefined) {
    texture.encoding = THREE.sRGBEncoding;
  }
  texture.needsUpdate = true;
  return texture;
}

function mixColor(from, to, t) {
  return [
    Math.round(lerp(from[0], to[0], t)),
    Math.round(lerp(from[1], to[1], t)),
    Math.round(lerp(from[2], to[2], t)),
  ];
}

const groundTexture = createTexture(
  128,
  (u, v) => {
    const coarse = fbm(u * 6, v * 6);
    const fine = fbm(u * 24 + 3.7, v * 24 - 1.3);
    const moss = [78, 96, 52];
    const mossLight = [108, 124, 66];
    const soil = [104, 88, 63];
    const leaf = [122, 102, 58];
    let color = mixColor(moss, mossLight, clamp((coarse - 0.4) * 1.35, 0, 1));
    color = mixColor(color, soil, clamp((fine - 0.6) * 1.7, 0, 1));
    color = mixColor(color, leaf, clamp((coarse * fine - 0.45) * 1.6, 0, 1));
    const shade = 0.92 + fine * 0.16;
    return [
      clamp(Math.round(color[0] * shade), 0, 255),
      clamp(Math.round(color[1] * shade), 0, 255),
      clamp(Math.round(color[2] * shade), 0, 255),
    ];
  },
  14
);

const trailTexture = createTexture(
  128,
  (u, v) => {
    const coarse = fbm(u * 8 + 5.1, v * 8 - 2.4);
    const fine = fbm(u * 30 - 1.9, v * 30 + 4.2);
    const dirt = [138, 114, 84];
    const dirtDark = [108, 88, 64];
    const stone = [150, 143, 130];
    let color = mixColor(dirt, dirtDark, clamp((coarse - 0.4) * 1.8, 0, 1));
    color = mixColor(color, stone, clamp((fine - 0.72) * 2.6, 0, 1));
    return color;
  },
  1
);

const barkTexture = createTexture(
  64,
  (u, v) => {
    const streaks = fbm(u * 10, v * 1.4);
    const grain = fbm(u * 26, v * 4);
    let color = mixColor([92, 66, 46], [58, 42, 30], clamp((streaks - 0.42) * 1.8, 0, 1));
    color = mixColor(color, [110, 84, 60], clamp((grain - 0.72) * 3.0, 0, 1));
    return color;
  },
  2
);

const birchTexture = createTexture(
  64,
  (u, v) => {
    const band = Math.abs(Math.sin(v * Math.PI * 9));
    const grain = fbm(u * 18, v * 12);
    let color = mixColor([226, 222, 208], [198, 194, 180], clamp((grain - 0.5) * 1.6, 0, 1));
    const dark = clamp((band - 0.82) * 5.0, 0, 1) * clamp((grain - 0.45) * 2.0, 0, 1);
    color = mixColor(color, [58, 54, 48], dark);
    return color;
  },
  2
);

const leafTexture = createTexture(
  64,
  (u, v) => {
    const clumps = fbm(u * 12, v * 12);
    const detail = fbm(u * 30, v * 30);
    let color = mixColor([70, 108, 54], [46, 78, 40], clamp((clumps - 0.4) * 1.7, 0, 1));
    color = mixColor(color, [104, 132, 62], clamp((detail - 0.7) * 3.0, 0, 1));
    return color;
  },
  3
);

const rockTexture = createTexture(
  64,
  (u, v) => {
    const coarse = fbm(u * 7 + 2.2, v * 7 - 3.1);
    const fine = fbm(u * 22, v * 22);
    let color = mixColor([138, 138, 132], [96, 98, 94], clamp((coarse - 0.4) * 1.9, 0, 1));
    color = mixColor(color, [170, 168, 158], clamp((fine - 0.74) * 3.2, 0, 1));
    return color;
  },
  2
);

// --- materials -------------------------------------------------------------

function makeMaterial(options) {
  const material = new THREE.MeshStandardMaterial(options);
  material.name = options.name;
  material.side = THREE.FrontSide;
  return material;
}

const materials = {
  ground: makeMaterial({ name: 'GroundSurface', map: groundTexture, color: 0xe8efd8, roughness: 0.96, metalness: 0 }),
  trail: makeMaterial({
    name: 'TrailSurface',
    map: trailTexture,
    color: 0xf0e6d4,
    roughness: 0.98,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }),
  barkPine: makeMaterial({ name: 'BarkPine', map: barkTexture, color: 0xd9c3a6, roughness: 0.92 }),
  barkBroad: makeMaterial({ name: 'BarkBroad', map: barkTexture, color: 0xe0c9a8, roughness: 0.9 }),
  barkBirch: makeMaterial({ name: 'BarkBirch', map: birchTexture, color: 0xffffff, roughness: 0.86 }),
  branch: makeMaterial({ name: 'Branch', map: barkTexture, color: 0xd6bd9c, roughness: 0.9 }),
  roots: makeMaterial({ name: 'RootFlare', color: 0x8d7256, roughness: 0.95 }),
  leafPine: makeMaterial({ name: 'LeafPine', map: leafTexture, color: 0xd4e8c4, roughness: 0.86 }),
  leafBroad: makeMaterial({ name: 'LeafBroad', map: leafTexture, color: 0xdcefc8, roughness: 0.84 }),
  leafBirch: makeMaterial({ name: 'LeafBirch', map: leafTexture, color: 0xe6f5cc, roughness: 0.84 }),
  fern: makeMaterial({ name: 'Fern', map: leafTexture, color: 0xd2e6bc, roughness: 0.9 }),
  grass: makeMaterial({ name: 'Grass', map: leafTexture, color: 0xdeeec4, roughness: 0.92 }),
  bush: makeMaterial({ name: 'Bush', map: leafTexture, color: 0xcfe4bd, roughness: 0.9 }),
  rock: makeMaterial({ name: 'Rock', map: rockTexture, color: 0xf2f0e8, roughness: 0.95 }),
  pebble: makeMaterial({ name: 'Pebble', map: rockTexture, color: 0xe8e5db, roughness: 0.96 }),
};

// --- helpers ---------------------------------------------------------------

function createSceneGroup(name, collides) {
  const group = new THREE.Group();
  group.name = name;
  if (collides === false) {
    group.userData.collision = false;
  }
  return group;
}

function addMesh(parent, geometry, material, name, position, noCollision) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  if (position !== undefined) {
    mesh.position.set(position[0], position[1], position[2]);
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (noCollision) {
    mesh.userData.collision = false;
  }
  parent.add(mesh);
  return mesh;
}

function displacedIcosahedron(radius, detail, amount, seed) {
  const geometry = new THREE.IcosahedronGeometry(radius, detail);
  const position = geometry.attributes.position;
  const localRandom = mulberry32(seed);
  const offsets = [];
  for (let i = 0; i < position.count; i += 1) {
    offsets.push(1 + (localRandom() - 0.5) * amount);
  }
  for (let i = 0; i < position.count; i += 1) {
    const scale = offsets[i];
    position.setXYZ(
      i,
      position.getX(i) * scale,
      position.getY(i) * scale,
      position.getZ(i) * scale
    );
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

// --- terrain ---------------------------------------------------------------

const environment = createSceneGroup('ForestEnvironment', false);

const terrainGroup = createSceneGroup('TerrainGroup');
environment.add(terrainGroup);

const terrainGeometry = new THREE.PlaneGeometry(
  world.size,
  world.size,
  world.segments,
  world.segments
);
terrainGeometry.rotateX(-Math.PI / 2);

const terrainPositions = terrainGeometry.attributes.position;
for (let i = 0; i < terrainPositions.count; i += 1) {
  const x = terrainPositions.getX(i);
  const z = terrainPositions.getZ(i);
  const detail = (fbm(x * 0.4 + 11.3, z * 0.4 - 7.1) - 0.5) * 0.06;
  terrainPositions.setY(i, terrainHeight(x, z) + detail);
}
terrainPositions.needsUpdate = true;
terrainGeometry.computeVertexNormals();

const terrain = addMesh(
  terrainGroup,
  terrainGeometry,
  materials.ground,
  'Terrain',
  [0, 0, 0],
  false
);
terrain.userData.collision = true;

// --- trail -----------------------------------------------------------------

const trailGroup = createSceneGroup('TrailGroup', false);
environment.add(trailGroup);

const trailPositions = [];
const trailUvs = [];
const trailIndices = [];
let trailLength = 0;
for (let i = 0; i < trailSamples.length; i += 1) {
  const sample = trailSamples[i];
  const next = trailSamples[Math.min(i + 1, trailSamples.length - 1)];
  const prev = trailSamples[Math.max(i - 1, 0)];
  let tx = next.x - prev.x;
  let tz = next.z - prev.z;
  const length = Math.hypot(tx, tz) || 1;
  tx /= length;
  tz /= length;
  const nx = -tz;
  const nz = tx;
  if (i > 0) {
    trailLength += Math.hypot(sample.x - prev.x, sample.z - prev.z);
  }
  const halfWidth = world.trailHalfWidth;
  const leftX = sample.x + nx * halfWidth;
  const leftZ = sample.z + nz * halfWidth;
  const rightX = sample.x - nx * halfWidth;
  const rightZ = sample.z - nz * halfWidth;
  trailPositions.push(leftX, terrainHeight(leftX, leftZ) + 0.035, leftZ);
  trailPositions.push(rightX, terrainHeight(rightX, rightZ) + 0.035, rightZ);
  const v = trailLength / 2.6;
  trailUvs.push(0, v, 1, v);
}
for (let i = 0; i < trailSamples.length - 1; i += 1) {
  const a = i * 2;
  const b = i * 2 + 1;
  const c = (i + 1) * 2;
  const d = (i + 1) * 2 + 1;
  trailIndices.push(a, c, b, b, c, d);
}

const trailGeometry = new THREE.BufferGeometry();
trailGeometry.setAttribute('position', new THREE.Float32BufferAttribute(trailPositions, 3));
trailGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(trailUvs, 2));
trailGeometry.setIndex(trailIndices);
trailGeometry.computeVertexNormals();

const trailMesh = addMesh(trailGroup, trailGeometry, materials.trail, 'TrailSurface', undefined, true);

// --- vegetation building blocks --------------------------------------------

function createBladeGeometry(options) {
  const blades = options.blades;
  const positions = [];
  const indices = [];

  function pushVertex(x, y, z) {
    positions.push(x, y, z);
    return positions.length / 3 - 1;
  }

  function pushQuad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }

  for (let i = 0; i < blades; i += 1) {
    const yaw = (i / blades) * Math.PI * 2 + options.yawOffset + (random() - 0.5) * 0.5;
    const tilt = options.tilt + (random() - 0.5) * options.tiltJitter;
    const length = options.length * (0.75 + random() * 0.5);
    const width = options.width * (0.8 + random() * 0.4);
    const arc = options.arc * (0.7 + random() * 0.6);
    const thickness = options.thickness;

    const rows = [];
    const rowCount = 3;
    for (let r = 0; r < rowCount; r += 1) {
      const t = r / (rowCount - 1);
      const taper = 1 - t * 0.85;
      const localWidth = (width * taper) / 2;
      const localThickness = (thickness * (1 - t * 0.5)) / 2;
      const bendX = arc * t * t;
      const bendY = length * t;
      const corners = [
        [bendX, bendY, localThickness],
        [bendX + localWidth, bendY, 0],
        [bendX, bendY, -localThickness],
        [bendX - localWidth, bendY, 0],
      ];
      const rotated = corners.map(([cx, cy, cz]) => {
        // tilt outward around Z, then yaw around Y
        const tx = cx * Math.cos(tilt) - cy * Math.sin(tilt);
        const ty = cx * Math.sin(tilt) + cy * Math.cos(tilt);
        return [
          tx * Math.cos(yaw) + cz * Math.sin(yaw),
          ty,
          -tx * Math.sin(yaw) + cz * Math.cos(yaw),
        ];
      });
      rows.push(rotated.map(([x, y, z]) => pushVertex(x, y, z)));
    }

    for (let r = 0; r < rowCount - 1; r += 1) {
      for (let side = 0; side < 4; side += 1) {
        const nextSide = (side + 1) % 4;
        pushQuad(rows[r][side], rows[r][nextSide], rows[r + 1][nextSide], rows[r + 1][side]);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const tuftGeometryCache = {
  grass: createBladeGeometry({
    blades: 7,
    length: 0.42,
    width: 0.06,
    thickness: 0.012,
    tilt: 0.28,
    tiltJitter: 0.28,
    arc: 0.14,
    yawOffset: 0.3,
  }),
  fern: createBladeGeometry({
    blades: 8,
    length: 1.02,
    width: 0.22,
    thickness: 0.015,
    tilt: 0.85,
    tiltJitter: 0.35,
    arc: 0.42,
    yawOffset: 0.7,
  }),
};

const bushGeometry = displacedIcosahedron(1, 1, 0.28, 9173);

// --- trees -----------------------------------------------------------------

const treeGroup = createSceneGroup('TreeGroup');
environment.add(treeGroup);

const treeSpecs = [
  { type: 'pine', count: 14 },
  { type: 'broad', count: 12 },
  { type: 'birch', count: 8 },
];

const trees = [];

function canPlaceTree(x, z, radius, minSpacing) {
  if (Math.hypot(x, z) < radius) return false;
  if (trailDistance(x, z) < 3.2) return false;
  for (const tree of trees) {
    if (Math.hypot(tree.x - x, tree.z - z) < minSpacing) return false;
  }
  return true;
}

for (const spec of treeSpecs) {
  let placed = 0;
  let attempts = 0;
  while (placed < spec.count && attempts < 6000) {
    attempts += 1;
    const angle = random() * Math.PI * 2;
    const distance = 8 + random() * 24;
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;
    if (!canPlaceTree(x, z, 7.5, 3.4)) continue;
    trees.push({ x, z, type: spec.type, scale: 0.9 + random() * 0.25 });
    placed += 1;
  }
}

// boundary forest ring: denser trees hide the terrain edge
let boundaryPlaced = 0;
let boundaryAttempts = 0;
while (boundaryPlaced < 26 && boundaryAttempts < 6000) {
  boundaryAttempts += 1;
  const angle = (boundaryPlaced / 26) * Math.PI * 2 + random() * 0.18;
  const distance = 30.5 + random() * 4.5;
  const x = Math.cos(angle) * distance;
  const z = Math.sin(angle) * distance;
  if (trailDistance(x, z) < 4.5) continue;
  let close = false;
  for (const tree of trees) {
    if (Math.hypot(tree.x - x, tree.z - z) < 3.0) {
      close = true;
      break;
    }
  }
  if (close) continue;
  trees.push({ x, z, type: random() > 0.55 ? 'pine' : 'broad', scale: 1.0 + random() * 0.2, boundary: true });
  boundaryPlaced += 1;
}

function buildRootFlare(treeRoot, radius, height) {
  const flareGroup = new THREE.Group();
  flareGroup.name = 'RootFlare';
  flareGroup.userData.collision = false;
  treeRoot.add(flareGroup);
  const count = 5;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + 0.4;
    const geometry = new THREE.SphereGeometry(radius * 1.15, 7, 5);
    const mesh = addMesh(
      flareGroup,
      geometry,
      materials.roots,
      `RootFlare_${i + 1}`,
      [Math.cos(angle) * radius * 0.55, height * 0.02, Math.sin(angle) * radius * 0.55],
      true
    );
    mesh.scale.set(1.0, 0.32, 0.62);
    mesh.rotation.y = -angle;
  }
  return flareGroup;
}

function buildPineTree(parent, x, z, scale, index) {
  const root = new THREE.Group();
  root.name = `Pine_${index}`;
  root.position.set(x, terrainHeight(x, z) - 0.04, z);
  root.scale.setScalar(scale);
  parent.add(root);

  const trunkHeight = 3.0;
  const trunk = addMesh(
    root,
    new THREE.CylinderGeometry(0.15, 0.26, trunkHeight, 9),
    materials.barkPine,
    'Trunk',
    [0, trunkHeight / 2, 0],
    false
  );
  trunk.userData.collision = true;

  buildRootFlare(root, 0.26, 0.3);

  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'Canopy';
  canopyGroup.userData.collision = false;
  root.add(canopyGroup);

  const layers = [
    { radius: 1.95, height: 2.4, y: 2.15 },
    { radius: 1.6, height: 2.1, y: 3.5 },
    { radius: 1.25, height: 1.8, y: 4.75 },
    { radius: 0.85, height: 1.5, y: 5.85 },
  ];
  layers.forEach((layer, layerIndex) => {
    const cone = addMesh(
      canopyGroup,
      new THREE.ConeGeometry(layer.radius, layer.height, 9),
      materials.leafPine,
      `CanopyLayer_${layerIndex + 1}`,
      [0, layer.y, 0],
      true
    );
    cone.rotation.y = layerIndex * 0.6;
  });
}

function buildBroadleafTree(parent, x, z, scale, index) {
  const root = new THREE.Group();
  root.name = `Broadleaf_${index}`;
  root.position.set(x, terrainHeight(x, z) - 0.04, z);
  root.scale.setScalar(scale);
  parent.add(root);

  const trunkHeight = 3.6;
  const trunk = addMesh(
    root,
    new THREE.CylinderGeometry(0.2, 0.31, trunkHeight, 9),
    materials.barkBroad,
    'Trunk',
    [0, trunkHeight / 2, 0],
    false
  );
  trunk.userData.collision = true;

  const branchGroup = new THREE.Group();
  branchGroup.name = 'Branches';
  branchGroup.userData.collision = false;
  root.add(branchGroup);

  const branchCount = 3;
  for (let i = 0; i < branchCount; i += 1) {
    const angle = (i / branchCount) * Math.PI * 2 + 0.5;
    const branch = addMesh(
      branchGroup,
      new THREE.CylinderGeometry(0.07, 0.13, 2.0, 6),
      materials.branch,
      `Branch_${i + 1}`,
      [Math.cos(angle) * 0.55, 3.15, Math.sin(angle) * 0.55],
      true
    );
    branch.rotation.z = Math.cos(angle) * 0.75;
    branch.rotation.x = -Math.sin(angle) * 0.75;
  }

  buildRootFlare(root, 0.3, 0.32);

  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'Canopy';
  canopyGroup.userData.collision = false;
  root.add(canopyGroup);

  const blobs = [
    { radius: 1.95, position: [0, 5.35, 0] },
    { radius: 1.45, position: [-1.25, 4.6, 0.7] },
    { radius: 1.5, position: [1.3, 4.8, -0.55] },
    { radius: 1.2, position: [0.2, 6.15, 0.6] },
  ];
  blobs.forEach((blob, blobIndex) => {
    addMesh(
      canopyGroup,
      displacedIcosahedron(blob.radius, 1, 0.22, 5100 + index * 13 + blobIndex),
      materials.leafBroad,
      `CanopyBlob_${blobIndex + 1}`,
      blob.position,
      true
    );
  });
}

function buildBirchTree(parent, x, z, scale, index) {
  const root = new THREE.Group();
  root.name = `Birch_${index}`;
  root.position.set(x, terrainHeight(x, z) - 0.04, z);
  root.scale.setScalar(scale);
  parent.add(root);

  const trunkHeight = 5.2;
  const trunk = addMesh(
    root,
    new THREE.CylinderGeometry(0.11, 0.18, trunkHeight, 8),
    materials.barkBirch,
    'Trunk',
    [0, trunkHeight / 2, 0],
    false
  );
  trunk.userData.collision = true;

  buildRootFlare(root, 0.18, 0.22);

  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'Canopy';
  canopyGroup.userData.collision = false;
  root.add(canopyGroup);

  const blobs = [
    { radius: 1.35, position: [0, 5.6, 0] },
    { radius: 1.05, position: [-0.85, 5.05, 0.5] },
    { radius: 0.95, position: [0.9, 5.15, -0.45] },
  ];
  blobs.forEach((blob, blobIndex) => {
    addMesh(
      canopyGroup,
      displacedIcosahedron(blob.radius, 1, 0.26, 7300 + index * 9 + blobIndex),
      materials.leafBirch,
      `CanopyBlob_${blobIndex + 1}`,
      blob.position,
      true
    );
  });
}

let pineIndex = 0;
let broadIndex = 0;
let birchIndex = 0;
for (const tree of trees) {
  if (tree.type === 'pine') {
    pineIndex += 1;
    buildPineTree(treeGroup, tree.x, tree.z, tree.scale, pineIndex);
  } else if (tree.type === 'broad') {
    broadIndex += 1;
    buildBroadleafTree(treeGroup, tree.x, tree.z, tree.scale, broadIndex);
  } else {
    birchIndex += 1;
    buildBirchTree(treeGroup, tree.x, tree.z, tree.scale, birchIndex);
  }
}

// --- rocks -----------------------------------------------------------------

const rockGroup = createSceneGroup('RockGroup');
environment.add(rockGroup);

const rocks = [];

function canPlaceRock(x, z) {
  if (Math.hypot(x, z) < 7.5) return false;
  if (trailDistance(x, z) < 2.6) return false;
  for (const tree of trees) {
    if (Math.hypot(tree.x - x, tree.z - z) < 1.8) return false;
  }
  for (const rock of rocks) {
    if (Math.hypot(rock.x - x, rock.z - z) < 2.8) return false;
  }
  return true;
}

let rockAttempts = 0;
while (rocks.length < 8 && rockAttempts < 4000) {
  rockAttempts += 1;
  const angle = random() * Math.PI * 2;
  const distance = 9 + random() * 18;
  const x = Math.cos(angle) * distance;
  const z = Math.sin(angle) * distance;
  if (!canPlaceRock(x, z)) continue;
  rocks.push({ x, z, size: 0.45 + random() * 0.6 });
}

// boundary boulder ring closes the natural edge on the steep bank
for (let i = 0; i < 14; i += 1) {
  const angle = (i / 14) * Math.PI * 2 + 0.15;
  const distance = 37.5 + random() * 1.2;
  rocks.push({
    x: Math.cos(angle) * distance,
    z: Math.sin(angle) * distance,
    size: 1.5 + random() * 0.6,
    boundary: true,
  });
}

rocks.forEach((rock, index) => {
  const height = terrainHeight(rock.x, rock.z);
  const geometry = displacedIcosahedron(1, 1, 0.34, 3300 + index * 17);
  const mesh = addMesh(
    rockGroup,
    geometry,
    materials.rock,
    `Rock_${index + 1}`,
    [rock.x, height + rock.size * 0.34, rock.z],
    false
  );
  mesh.scale.set(rock.size * 1.15, rock.size * 0.82, rock.size);
  mesh.rotation.y = random() * Math.PI * 2;
  mesh.userData.collision = true;
});

// --- understory ------------------------------------------------------------

const understoryGroup = createSceneGroup('UnderstoryGroup', false);
environment.add(understoryGroup);

const understory = [];

function canPlaceUnderstory(x, z, minTrail) {
  if (trailDistance(x, z) < minTrail) return false;
  if (Math.hypot(x, z) < 6.2) return false;
  for (const rock of rocks) {
    if (Math.hypot(rock.x - x, rock.z - z) < rock.size + 0.5) return false;
  }
  for (const item of understory) {
    if (Math.hypot(item.x - x, item.z - z) < 0.7) return false;
  }
  return true;
}

function placeUnderstory(kind, count, minTrail, scaleRange) {
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < 8000) {
    attempts += 1;
    const angle = random() * Math.PI * 2;
    const distance = 6.5 + random() * 27;
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;
    if (!canPlaceUnderstory(x, z, minTrail)) continue;
    const y = terrainHeight(x, z);
    const scale = scaleRange[0] + random() * (scaleRange[1] - scaleRange[0]);
    let mesh;
    if (kind === 'bush') {
      mesh = addMesh(understoryGroup, bushGeometry, materials.bush, `Bush_${placed + 1}`, [x, y + 0.3 * scale, z], true);
      mesh.scale.set(scale * 1.15, scale * 0.75, scale * 1.15);
    } else {
      mesh = addMesh(
        understoryGroup,
        tuftGeometryCache[kind],
        kind === 'fern' ? materials.fern : materials.grass,
        `${kind === 'fern' ? 'Fern' : 'Grass'}_${placed + 1}`,
        [x, y - 0.02, z],
        true
      );
      mesh.scale.setScalar(scale);
    }
    mesh.rotation.y = random() * Math.PI * 2;
    understory.push({ x, z, kind });
    placed += 1;
  }
}

placeUnderstory('fern', 40, 2.0, [0.85, 1.35]);
placeUnderstory('grass', 40, 1.7, [0.8, 1.3]);
placeUnderstory('bush', 20, 2.4, [0.5, 1.0]);

// small pebbles beside the trail (decor only, never blocking)
const pebbleGroup = createSceneGroup('PebbleGroup', false);
environment.add(pebbleGroup);

for (let i = 0; i < 16; i += 1) {
  const sample = trailSamples[Math.floor(random() * (trailSamples.length - 1))];
  const next = trailSamples[Math.min(trailSamples.indexOf(sample) + 1, trailSamples.length - 1)];
  let tx = next.x - sample.x;
  let tz = next.z - sample.z;
  const length = Math.hypot(tx, tz) || 1;
  tx /= length;
  tz /= length;
  const side = i % 2 === 0 ? 1 : -1;
  const offset = world.trailHalfWidth + 0.25 + random() * 0.9;
  const x = sample.x - tz * offset * side;
  const z = sample.z + tx * offset * side;
  const size = 0.1 + random() * 0.16;
  const mesh = addMesh(
    pebbleGroup,
    displacedIcosahedron(1, 0, 0.3, 8800 + i),
    materials.pebble,
    `Pebble_${i + 1}`,
    [x, terrainHeight(x, z) + size * 0.35, z],
    true
  );
  mesh.scale.set(size * 1.3, size * 0.7, size);
  mesh.rotation.y = random() * Math.PI * 2;
}

// --- lighting / camera -----------------------------------------------------

const hemisphere = new THREE.HemisphereLight(0xcfe4ff, 0x4a5a38, 0.75);
hemisphere.name = 'ForestHemisphereLight';
const ambient = new THREE.AmbientLight(0xc2d6e4, 0.32);
ambient.name = 'ForestAmbient';
const sun = new THREE.DirectionalLight(0xfff1d2, 1.85);
sun.name = 'ForestSun';
sun.position.set(28, 42, -18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -46;
sun.shadow.camera.right = 46;
sun.shadow.camera.top = 46;
sun.shadow.camera.bottom = -46;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 140;
sun.shadow.bias = -0.0006;
sun.target.position.set(0, 0, 0);

const scene = new THREE.Scene();
scene.name = 'ForestTrailScene';
scene.background = new THREE.Color(0xb8d2e4);
scene.fog = new THREE.Fog(0xb8d2e4, 52, 150);
scene.add(environment);
scene.add(ambient);
scene.add(hemisphere);
scene.add(sun);
scene.add(sun.target);

const camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 320);
camera.name = 'ForestOverviewCamera';
camera.position.set(26, 17, 30);
camera.lookAt(0, 1.6, 0);

window.__gddExport = {
  scene,
  camera,
  modules: [],
};


