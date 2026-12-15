const THREE = require('three');

// ---------------------------------------------------------------------------
// ASSET BRIEF
// object: ground crystal cluster growing on a pale stone base
// orientation: +Y up, +Z semantic front, origin at the base bottom centre
// silhouette: 1.4 x 1.0 m irregular stone plinth (max 0.33 m high) carrying five
//             six-rib blue crystals of different heights; tallest apex ~1.60 m
// parts: RockBase (main mesa + ledge slab + scattered pebbles), CrystalGroup
//        (5 faceted crystals with bright cores and ridge glow), Flora (small
//        blue-purple and white flowers on the base rim)
// ---------------------------------------------------------------------------

const ASSET_BRIEF = {
  identity: {
    objectClass: 'crystal cluster on a stone base',
    confidence: 1,
    assumptions: [
      'crystal heights are measured from each crystal bottom tip, embedded about 0.2 m into the rock',
      'the tallest crystal apex lands near 1.6 m total height',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['ClusterRock', 'ClusterCrystals'],
    proportions: 'base 1.4 x 1.0 x 0.33 m; five crystals from 0.40 m to 1.50 m long; total height ~1.60 m',
    identityCues: ['irregular stone plinth', 'five staggered hex crystals', 'blue-purple flowers at the rim'],
  },
  parts: [
    {
      id: 'ClusterRock',
      level: 'macro',
      role: 'grounding stone base with stepped rim and rubble',
      parent: 'CrystalClusterRoot',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'twelve-sided station stack with jittered outline, ledge slab, merged pebbles',
      materialRole: 'paleStone',
      attachment: null,
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'ClusterCrystals',
      level: 'macro',
      role: 'main identity mass of blue crystal spires',
      parent: 'CrystalClusterRoot',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'five station-built hex bipyramids with cores and ridge bars',
      materialRole: 'crystalBody',
      attachment: { parentId: 'ClusterRock', contactType: 'embedded', embedDepth: 0.2, gapTolerance: 0.005 },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'ClusterFlora',
      level: 'meso',
      role: 'scale cue and colour accent at the base rim',
      parent: 'CrystalClusterRoot',
      topologyClass: 'surface-relief',
      geometryStrategy: 'six small five-petal flowers resting on the base plateau',
      materialRole: 'flowerPurple',
      attachment: { parentId: 'ClusterRock', contactType: 'surface-contact', overlap: 0.004, gapTolerance: 0.002 },
      moving: false,
      pivotStrategy: null,
    },
  ],
  materialRoles: {
    paleStone: 'pale limestone #D8CCB5 with mottled canvas texture, roughness 0.88',
    stoneShadow: 'slightly darker rubble stone',
    crystalBody: 'blue crystal #8FD3FF, emissive #2F7BFF 1.1, opacity 0.88',
    crystalCore: 'bright inner core',
    crystalEdge: 'pale emissive ridge lines',
    flowerPurple: 'violet petals #8E6BD6 / #A98BE8',
    flowerWhite: 'white petals #FFFDF6',
    flowerCentre: 'small golden flower centre',
  },
  readiness: {
    pivots: [],
    sockets: [],
    anchors: [],
    colliderIntent: [{ partId: 'ClusterRock', type: 'box', size: [1.4, 0.33, 1.0] }],
  },
  detailBudget: {
    must: ['irregular stone base 1.4 x 1.0', 'three to five staggered hex crystals', 'pebbles and a few flowers'],
    optional: ['ledge slab', 'fine crack lines on the stone'],
  },
};

const CRYSTAL_PROFILE = [
  [0.000, 0.000],
  [0.120, 0.400],
  [0.300, 0.860],
  [0.420, 1.000],
  [0.550, 0.940],
  [0.680, 0.720],
  [0.850, 0.400],
  [1.000, 0.000],
];

const CRYSTALS = [
  { name: 'CrystalMain', height: 1.50, width: 0.34, x: -0.18, y: 0.10, z: 0.06, phase: 0.35, tiltZ: 0.05, tiltX: -0.02 },
  { name: 'CrystalTall', height: 1.05, width: 0.27, x: 0.22, y: 0.10, z: -0.08, phase: 0.15, tiltZ: -0.10, tiltX: 0.03 },
  { name: 'CrystalMid', height: 0.72, width: 0.20, x: 0.30, y: 0.12, z: 0.20, phase: 0.55, tiltZ: 0.04, tiltX: 0.12 },
  { name: 'CrystalLow', height: 0.58, width: 0.17, x: -0.30, y: 0.10, z: -0.20, phase: 0.05, tiltZ: 0.18, tiltX: -0.04 },
  { name: 'CrystalSmall', height: 0.40, width: 0.13, x: 0.00, y: 0.14, z: -0.28, phase: 0.42, tiltZ: -0.20, tiltX: 0.06 },
];

const ROCK_RADIUS_X = 0.63;
const ROCK_RADIUS_Z = 0.45;
const ROCK_TOP = 0.33;

const ROCK_RINGS = [
  { y: 0.000, s: 0.86 },
  { y: 0.080, s: 1.00 },
  { y: 0.150, s: 0.97 },
  { y: 0.240, s: 1.00 },
  { y: 0.292, s: 0.87 },
  { y: 0.330, s: 0.80 },
];

const ROCK_SIDE_FACTORS = [1.00, 1.05, 0.95, 1.03, 0.93, 1.04, 1.00, 0.96, 1.05, 0.97, 1.03, 0.96];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pushTriOriented(out, a, b, c, preferred) {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const acx = c[0] - a[0];
  const acy = c[1] - a[1];
  const acz = c[2] - a[2];
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  const dot = nx * preferred[0] + ny * preferred[1] + nz * preferred[2];
  if (dot >= 0) {
    out.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  } else {
    out.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
  }
}

function pushQuadOriented(out, a, b, c, d, preferred) {
  pushTriOriented(out, a, b, c, preferred);
  pushTriOriented(out, a, c, d, preferred);
}

function finishGeometry(THREE, positions, uvs) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (uvs) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function stationPoint(profile, index, segment, segments, phase, height, radius) {
  const r = profile[index][1] * radius;
  if (r <= 1e-6) return [0, profile[index][0] * height, 0];
  const angle = phase + (Math.PI * 2 * segment) / segments;
  return [Math.sin(angle) * r, profile[index][0] * height, Math.cos(angle) * r];
}

function buildCrystalShellGeometry(THREE, profile, segments, phase, height, radius) {
  const out = [];
  const lastIndex = profile.length - 1;

  for (let i = 0; i < segments; i += 1) {
    const next = (i + 1) % segments;
    const b = stationPoint(profile, 1, i, segments, phase, height, radius);
    const c = stationPoint(profile, 1, next, segments, phase, height, radius);
    pushTriOriented(
      out,
      [0, 0, 0],
      b,
      c,
      [(b[0] + c[0]) / 2, -1, (b[2] + c[2]) / 2],
    );
  }

  for (let s = 1; s < lastIndex - 1; s += 1) {
    for (let i = 0; i < segments; i += 1) {
      const next = (i + 1) % segments;
      const a = stationPoint(profile, s, i, segments, phase, height, radius);
      const b = stationPoint(profile, s, next, segments, phase, height, radius);
      const c = stationPoint(profile, s + 1, next, segments, phase, height, radius);
      const d = stationPoint(profile, s + 1, i, segments, phase, height, radius);
      const midAngle = phase + (Math.PI * 2 * (i + 0.5)) / segments;
      pushQuadOriented(out, a, b, c, d, [Math.sin(midAngle), 0.12, Math.cos(midAngle)]);
    }
  }

  for (let i = 0; i < segments; i += 1) {
    const next = (i + 1) % segments;
    const b = stationPoint(profile, lastIndex - 1, i, segments, phase, height, radius);
    const c = stationPoint(profile, lastIndex - 1, next, segments, phase, height, radius);
    pushTriOriented(
      out,
      [0, height, 0],
      b,
      c,
      [(b[0] + c[0]) / 2, 1, (b[2] + c[2]) / 2],
    );
  }

  return finishGeometry(THREE, out);
}

function buildRidgeBarsGeometry(THREE, profile, segments, phase, height, radius, halfWidth, halfDepth, radialOffset) {
  const out = [];

  for (let corner = 0; corner < segments; corner += 1) {
    const angle = phase + (Math.PI * 2 * corner) / segments;
    const rx = Math.sin(angle);
    const rz = Math.cos(angle);

    const sections = [];
    for (let s = 1; s < profile.length - 1; s += 1) {
      const r = profile[s][1] * radius;
      if (r <= 1e-5) continue;
      sections.push([rx * (r + radialOffset), profile[s][0] * height, rz * (r + radialOffset)]);
    }
    if (sections.length < 2) continue;

    const bars = [];
    for (let s = 0; s < sections.length - 1; s += 1) {
      const p0 = sections[s];
      const p1 = sections[s + 1];
      const fx = p1[0] - p0[0];
      const fy = p1[1] - p0[1];
      const fz = p1[2] - p0[2];
      const flen = Math.hypot(fx, fy, fz);
      if (flen <= 1e-6) continue;
      const f = [fx / flen, fy / flen, fz / flen];
      let sx = f[1] * rz;
      let sy = f[2] * rx - f[0] * rz;
      let sz = -f[1] * rx;
      const slen = Math.hypot(sx, sy, sz);
      if (slen <= 1e-6) continue;
      sx /= slen;
      sy /= slen;
      sz /= slen;
      let nx = sy * f[2] - sz * f[1];
      let ny = sz * f[0] - sx * f[2];
      let nz = sx * f[1] - sy * f[0];
      const nlen = Math.hypot(nx, ny, nz);
      if (nlen <= 1e-6) continue;
      nx /= nlen;
      ny /= nlen;
      nz /= nlen;

      const cornerSet = (point) => {
        const plusS = [point[0] + sx * halfWidth, point[1] + sy * halfWidth, point[2] + sz * halfWidth];
        const minusS = [point[0] - sx * halfWidth, point[1] - sy * halfWidth, point[2] - sz * halfWidth];
        return {
          c0: [plusS[0] + nx * halfDepth, plusS[1] + ny * halfDepth, plusS[2] + nz * halfDepth],
          c1: [minusS[0] + nx * halfDepth, minusS[1] + ny * halfDepth, minusS[2] + nz * halfDepth],
          c2: [minusS[0] - nx * halfDepth, minusS[1] - ny * halfDepth, minusS[2] - nz * halfDepth],
          c3: [plusS[0] - nx * halfDepth, plusS[1] - ny * halfDepth, plusS[2] - nz * halfDepth],
        };
      };

      bars.push({ lo: cornerSet(p0), hi: cornerSet(p1), forward: f, midY: (p0[1] + p1[1]) / 2 });
    }

    for (let s = 0; s < bars.length; s += 1) {
      const { lo, hi, forward, midY } = bars[s];
      const keys = ['c0', 'c1', 'c2', 'c3'];
      for (let k = 0; k < 4; k += 1) {
        const k2 = (k + 1) % 4;
        const a = lo[keys[k]];
        const b = lo[keys[k2]];
        const c = hi[keys[k2]];
        const d = hi[keys[k]];
        const centroid = [
          (a[0] + b[0] + c[0] + d[0]) / 4,
          (a[1] + b[1] + c[1] + d[1]) / 4,
          (a[2] + b[2] + c[2] + d[2]) / 4,
        ];
        pushQuadOriented(out, a, b, c, d, [centroid[0], centroid[1] - midY, centroid[2]]);
      }
      if (s === 0) {
        pushQuadOriented(out, lo.c0, lo.c3, lo.c2, lo.c1, [-forward[0], -forward[1], -forward[2]]);
      }
      if (s === bars.length - 1) {
        pushQuadOriented(out, hi.c0, hi.c1, hi.c2, hi.c3, [forward[0], forward[1], forward[2]]);
      }
    }
  }

  return finishGeometry(THREE, out);
}

function transformGeometry(THREE, geometry, matrix) {
  const base = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  base.applyMatrix4(matrix);
  return base;
}

function mergeNonIndexed(THREE, geometries) {
  let total = 0;
  geometries.forEach((geometry) => {
    total += geometry.getAttribute('position').count;
  });

  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const uvs = new Float32Array(total * 2);
  let offset = 0;

  geometries.forEach((geometry) => {
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const uv = geometry.getAttribute('uv');
    positions.set(position.array, offset * 3);
    if (normal) normals.set(normal.array, offset * 3);
    if (uv) uvs.set(uv.array, offset * 2);
    offset += position.count;
  });

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

function rockUv(x, y, z) {
  const u = (Math.atan2(x, z) / (Math.PI * 2) + 0.5) * 3;
  const v = y * 2.4;
  return [u, v];
}

function pushRockTri(positions, uvs, a, b, c, preferred) {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const acx = c[0] - a[0];
  const acy = c[1] - a[1];
  const acz = c[2] - a[2];
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  const dot = nx * preferred[0] + ny * preferred[1] + nz * preferred[2];
  const tri = dot >= 0 ? [a, b, c] : [a, c, b];
  tri.forEach((p) => {
    positions.push(p[0], p[1], p[2]);
    const uv = rockUv(p[0], p[1], p[2]);
    uvs.push(uv[0], uv[1]);
  });
}

function buildRockGeometry(THREE, radiusX, radiusZ, sides, rings, seed) {
  const random = mulberry32(seed);
  const jitter = rings.map((ring, ringIndex) => {
    const row = [];
    for (let i = 0; i < sides; i += 1) {
      const amount = ringIndex === 0 ? 0.012 : 0.03;
      row.push(1 + (random() - 0.5) * amount);
    }
    return row;
  });

  const ringPoints = rings.map((ring, ringIndex) => {
    const points = [];
    for (let i = 0; i < sides; i += 1) {
      const angle = (Math.PI * 2 * i) / sides;
      const wobble = 1 + 0.015 * Math.sin(ringIndex * 1.7 + i * 2.1);
      const factor = ROCK_SIDE_FACTORS[i % ROCK_SIDE_FACTORS.length] * ring.s * wobble * jitter[ringIndex][i];
      const yWobble = ringIndex === 0 ? 0 : 0.01 * Math.sin(i * 2.3 + ringIndex * 1.1) + 0.006 * Math.sin(i * 1.3 + ringIndex * 2.7);
      points.push([
        Math.sin(angle) * radiusX * factor,
        ring.y + yWobble,
        Math.cos(angle) * radiusZ * factor,
      ]);
    }
    return points;
  });

  const positions = [];
  const uvs = [];

  for (let r = 0; r < ringPoints.length - 1; r += 1) {
    for (let i = 0; i < sides; i += 1) {
      const next = (i + 1) % sides;
      const a = ringPoints[r][i];
      const b = ringPoints[r][next];
      const c = ringPoints[r + 1][next];
      const d = ringPoints[r + 1][i];
      const midY = (rings[r].y + rings[r + 1].y) / 2;
      const midX = (a[0] + b[0] + c[0] + d[0]) / 4;
      const midZ = (a[2] + b[2] + c[2] + d[2]) / 4;
      pushRockTri(positions, uvs, a, b, c, [midX, 0.1, midZ]);
      pushRockTri(positions, uvs, a, c, d, [midX, 0.1, midZ]);
    }
  }

  const bottomCenter = [0, rings[0].y, 0];
  for (let i = 0; i < sides; i += 1) {
    const next = (i + 1) % sides;
    pushRockTri(positions, uvs, ringPoints[0][i], ringPoints[0][next], bottomCenter, [0, -1, 0]);
  }

  const topCenter = [0, rings[rings.length - 1].y + 0.008, 0];
  const topRing = ringPoints[ringPoints.length - 1];
  for (let i = 0; i < sides; i += 1) {
    const next = (i + 1) % sides;
    pushRockTri(positions, uvs, topCenter, topRing[i], topRing[next], [0, 1, 0]);
  }

  return finishGeometry(THREE, positions, uvs);
}

function buildPebbles(THREE) {
  const random = mulberry32(77123);
  const base = new THREE.IcosahedronGeometry(1, 0);
  const geometries = [];

  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12 + 0.13;
    const dist = 0.64 + random() * 0.07;
    const size = 0.028 + random() * 0.026;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(random() * 3, random() * 3, random() * 3),
    );
    matrix.compose(
      new THREE.Vector3(Math.sin(angle) * dist, size * 0.9 + 0.008, Math.cos(angle) * dist * 0.72),
      quaternion,
      new THREE.Vector3(size * (0.9 + random() * 0.4), size * 0.62, size * (0.8 + random() * 0.3)),
    );
    geometries.push(transformGeometry(THREE, base, matrix));
  }

  return mergeNonIndexed(THREE, geometries);
}

function buildBoulders(THREE) {
  const base = new THREE.IcosahedronGeometry(1, 0);
  const spots = [
    { position: [-0.48, 0.258, -0.16], size: 0.105, seed: 0.4 },
    { position: [0.46, 0.262, -0.28], size: 0.09, seed: 1.9 },
    { position: [-0.30, 0.285, 0.33], size: 0.075, seed: 3.1 },
  ];
  const geometries = [];

  spots.forEach((spot) => {
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(spot.seed, spot.seed * 1.7, spot.seed * 0.6),
    );
    matrix.compose(
      new THREE.Vector3(spot.position[0], spot.position[1], spot.position[2]),
      quaternion,
      new THREE.Vector3(spot.size * 1.15, spot.size * 0.72, spot.size),
    );
    geometries.push(transformGeometry(THREE, base, matrix));
  });

  return mergeNonIndexed(THREE, geometries);
}

function buildFlowerGeometries(THREE, flowers, petalGeometry, centreGeometry) {
  const petals = [];
  const centres = [];

  flowers.forEach((flower, index) => {
    const angleOffset = index * 0.9;
    for (let p = 0; p < 5; p += 1) {
      const angle = angleOffset + (Math.PI * 2 * p) / 5;
      const matrix = new THREE.Matrix4();
      const quaternion = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(flower.tiltX, angle, flower.tiltZ),
      );
      matrix.compose(
        new THREE.Vector3(
          flower.x + Math.sin(angle) * 0.034,
          flower.y + 0.008,
          flower.z + Math.cos(angle) * 0.034,
        ),
        quaternion,
        new THREE.Vector3(0.042, 0.014, 0.028),
      );
      petals.push(transformGeometry(THREE, petalGeometry, matrix));
    }

    const centreMatrix = new THREE.Matrix4();
    centreMatrix.compose(
      new THREE.Vector3(flower.x, flower.y + 0.012, flower.z),
      new THREE.Quaternion(),
      new THREE.Vector3(0.015, 0.011, 0.015),
    );
    centres.push(transformGeometry(THREE, centreGeometry, centreMatrix));
  });

  return { petals, centres };
}

function createStoneTexture(THREE) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is required');

  const random = mulberry32(20261127);

  context.fillStyle = '#C9C1B1';
  context.fillRect(0, 0, size, size);

  for (let i = 0; i < 150; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const r = 5 + random() * 26;
    const tone = 128 + Math.floor(random() * 86);
    context.fillStyle = `rgba(${tone},${tone - 9},${tone - 24},${0.14 + random() * 0.2})`;
    context.beginPath();
    context.ellipse(x, y, r, r * (0.55 + random() * 0.6), random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }

  for (let i = 0; i < 1200; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const dark = random() > 0.4;
    context.fillStyle = dark
      ? `rgba(104,95,80,${0.08 + random() * 0.16})`
      : `rgba(250,244,232,${0.10 + random() * 0.18})`;
    context.fillRect(x, y, 1 + random() * 1.8, 1 + random() * 1.8);
  }

  for (let i = 0; i < 9; i += 1) {
    context.strokeStyle = `rgba(96,86,70,${0.16 + random() * 0.16})`;
    context.lineWidth = 0.8 + random() * 1.3;
    context.beginPath();
    let x = random() * size;
    let y = random() * size;
    context.moveTo(x, y);
    const steps = 3 + Math.floor(random() * 4);
    for (let s = 0; s < steps; s += 1) {
      x += (random() - 0.5) * 46;
      y += (random() - 0.5) * 46;
      context.lineTo(x, y);
    }
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function createMaterials(THREE) {
  const materials = {};

  materials.paleStone = new THREE.MeshStandardMaterial({
    color: 0xe9e1d3,
    map: createStoneTexture(THREE),
    roughness: 0.88,
    metalness: 0.03,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.paleStone.name = 'paleStone';

  materials.stoneShadow = new THREE.MeshStandardMaterial({
    color: 0xb5a992,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.stoneShadow.name = 'stoneShadow';

  materials.crystalBody = new THREE.MeshPhysicalMaterial({
    color: 0x8fd3ff,
    emissive: 0x2f7bff,
    emissiveIntensity: 1.1,
    roughness: 0.12,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.crystalBody.name = 'crystalBody';

  materials.crystalCore = new THREE.MeshStandardMaterial({
    color: 0xd2ecff,
    emissive: 0x74bdff,
    emissiveIntensity: 1.6,
    roughness: 0.24,
    metalness: 0.0,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.crystalCore.name = 'crystalCore';

  materials.crystalEdge = new THREE.MeshStandardMaterial({
    color: 0xd6ecff,
    emissive: 0x6fb6ff,
    emissiveIntensity: 0.9,
    roughness: 0.26,
    metalness: 0.0,
    transparent: true,
    opacity: 0.9,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.crystalEdge.name = 'crystalEdge';

  materials.flowerPurple = new THREE.MeshStandardMaterial({
    color: 0x8e6bd6,
    roughness: 0.62,
    metalness: 0.0,
    emissive: 0x2a1a52,
    emissiveIntensity: 0.25,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.flowerPurple.name = 'flowerPurple';

  materials.flowerWhite = new THREE.MeshStandardMaterial({
    color: 0xfffdf6,
    roughness: 0.6,
    metalness: 0.0,
    emissive: 0x474034,
    emissiveIntensity: 0.12,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.flowerWhite.name = 'flowerWhite';

  materials.flowerCentre = new THREE.MeshStandardMaterial({
    color: 0xe6c470,
    roughness: 0.4,
    metalness: 0.55,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.flowerCentre.name = 'flowerCentre';

  return materials;
}

const FLOWERS = [
  { x: -0.44, y: 0.335, z: 0.25, tiltX: 0.1, tiltZ: 0.05, white: false },
  { x: -0.42, y: 0.335, z: -0.10, tiltX: -0.05, tiltZ: 0.12, white: false },
  { x: 0.02, y: 0.338, z: 0.32, tiltX: 0.12, tiltZ: -0.06, white: false },
  { x: -0.16, y: 0.334, z: -0.34, tiltX: -0.1, tiltZ: 0.04, white: true },
  { x: 0.44, y: 0.335, z: -0.16, tiltX: 0.06, tiltZ: -0.1, white: false },
  { x: 0.46, y: 0.336, z: 0.05, tiltX: 0.02, tiltZ: -0.12, white: true },
];

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const materials = createMaterials(THREE);

  const root = new THREE.Group();
  root.name = 'CrystalClusterRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  // ---- Rock base ----------------------------------------------------------
  const rockGroup = new THREE.Group();
  rockGroup.name = 'ClusterRock';
  root.add(rockGroup);

  const mesa = new THREE.Mesh(
    buildRockGeometry(THREE, ROCK_RADIUS_X, ROCK_RADIUS_Z, 12, ROCK_RINGS, 4242),
    materials.paleStone,
  );
  mesa.name = 'Rock_Mesa';
  rockGroup.add(mesa);

  const ledge = new THREE.Mesh(
    buildRockGeometry(
      THREE,
      0.50,
      0.34,
      12,
      [
        { y: 0.145, s: 0.9 },
        { y: 0.185, s: 1.0 },
        { y: 0.235, s: 0.9 },
      ],
      9191,
    ),
    materials.paleStone,
  );
  ledge.name = 'Rock_Ledge';
  ledge.rotation.y = 0.35;
  ledge.position.set(0.08, 0, 0.04);
  rockGroup.add(ledge);

  const pebbles = new THREE.Mesh(buildPebbles(THREE), materials.stoneShadow);
  pebbles.name = 'Rock_Pebbles';
  rockGroup.add(pebbles);

  const boulders = new THREE.Mesh(buildBoulders(THREE), materials.paleStone);
  boulders.name = 'Rock_Boulders';
  rockGroup.add(boulders);

  // ---- Crystals ----------------------------------------------------------
  const crystalGroup = new THREE.Group();
  crystalGroup.name = 'ClusterCrystals';
  root.add(crystalGroup);

  CRYSTALS.forEach((def) => {
    const holder = new THREE.Group();
    holder.name = def.name;
    holder.position.set(def.x, def.y, def.z);
    holder.rotation.set(def.tiltX, 0, def.tiltZ);
    crystalGroup.add(holder);

    const radius = def.width / 2;
    const shellGeometry = buildCrystalShellGeometry(THREE, CRYSTAL_PROFILE, 6, def.phase, def.height, radius);
    const shell = new THREE.Mesh(shellGeometry, materials.crystalBody);
    shell.name = `${def.name}_Shell`;
    holder.add(shell);

    const coreGeometry = shellGeometry.clone();
    coreGeometry.scale(0.45, 0.72, 0.45);
    coreGeometry.translate(0, def.height * 0.10, 0);
    coreGeometry.computeVertexNormals();
    coreGeometry.computeBoundingBox();
    coreGeometry.computeBoundingSphere();
    const core = new THREE.Mesh(coreGeometry, materials.crystalCore);
    core.name = `${def.name}_Core`;
    holder.add(core);

    const ridge = new THREE.Mesh(
      buildRidgeBarsGeometry(
        THREE,
        CRYSTAL_PROFILE,
        6,
        def.phase,
        def.height,
        radius,
        0.005,
        0.004,
        0.002,
      ),
      materials.crystalEdge,
    );
    ridge.name = `${def.name}_EdgeGlow`;
    holder.add(ridge);
  });

  // ---- Flora -------------------------------------------------------------
  const floraGroup = new THREE.Group();
  floraGroup.name = 'ClusterFlora';
  root.add(floraGroup);

  const petalGeometry = new THREE.SphereGeometry(1, 6, 4);
  const centreGeometry = new THREE.SphereGeometry(1, 6, 4);

  const purpleFlowers = FLOWERS.filter((flower) => !flower.white);
  const whiteFlowers = FLOWERS.filter((flower) => flower.white);

  const purple = buildFlowerGeometries(THREE, purpleFlowers, petalGeometry, centreGeometry);
  const white = buildFlowerGeometries(THREE, whiteFlowers, petalGeometry, centreGeometry);

  const purplePetals = new THREE.Mesh(mergeNonIndexed(THREE, purple.petals), materials.flowerPurple);
  purplePetals.name = 'Flora_PurplePetals';
  floraGroup.add(purplePetals);

  const whitePetals = new THREE.Mesh(mergeNonIndexed(THREE, white.petals), materials.flowerWhite);
  whitePetals.name = 'Flora_WhitePetals';
  floraGroup.add(whitePetals);

  const centres = new THREE.Mesh(
    mergeNonIndexed(THREE, purple.centres.concat(white.centres)),
    materials.flowerCentre,
  );
  centres.name = 'Flora_Centres';
  floraGroup.add(centres);

  moduleRoot.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('crystal cluster built: rock base, five crystals, pebbles and flowers');
};
