const THREE = require('three');

// ---------------------------------------------------------------------------
// ASSET BRIEF
// object: small floating crystal shard used around the moonwell pool
// orientation: +Y up, +Z semantic front, origin at the bottom tip
// silhouette: single six-rib pointed crystal, 0.75 m tall, 0.26 m max width
// parts: shard body (faceted shell + bright core + ridge glow), thin gold glow
//        ring around the lower body at y = 0.12
// ---------------------------------------------------------------------------

const ASSET_BRIEF = {
  identity: {
    objectClass: 'small floating crystal shard with a glowing base ring',
    confidence: 1,
    assumptions: ['ring is centred at y = 0.12 and stays slightly wider than the shard there'],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['ShardVisualPivot', 'ShardRingPivot'],
    proportions: 'crystal 0.75 m tall, 0.26 m wide; ring diameter 0.24 m at y 0.12',
    identityCues: ['six-rib pointed crystal', 'thin gold ring near the base'],
  },
  parts: [
    {
      id: 'ShardVisualPivot',
      level: 'macro',
      role: 'crystal body, floating controlled as one node',
      parent: 'CrystalShardRoot',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'six-rib bipyramid from station rings with a segment lip',
      materialRole: 'crystalBody',
      attachment: null,
      moving: true,
      pivotStrategy: 'group pivot at the bottom tip',
    },
    {
      id: 'ShardRingPivot',
      level: 'meso',
      role: 'thin gold ring and halo near the bottom of the shard',
      parent: 'CrystalShardRoot',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'rectangular-section ring with emissive rune dots',
      materialRole: 'goldRing',
      attachment: { parentId: 'ShardVisualPivot', contactType: 'detached-orbit', gapTolerance: 0.01 },
      moving: true,
      pivotStrategy: 'own pivot at y 0.12',
    },
  ],
  materialRoles: {
    crystalBody: 'blue crystal #8FD3FF, emissive #2F7BFF 1.1, opacity 0.88',
    crystalCore: 'bright inner core',
    crystalEdge: 'pale emissive ridge lines',
    goldRing: 'gold #C9A24A metal ring',
    goldRune: 'emissive gold rune dots',
    goldHalo: 'faint warm halo band',
  },
  readiness: {
    pivots: ['ShardVisualPivot', 'ShardRingPivot'],
    sockets: [],
    anchors: [],
    colliderIntent: [{ partId: 'ShardVisualPivot', type: 'capsule', size: [0.26, 0.75, 0.26] }],
  },
  detailBudget: {
    must: ['six-rib pointed silhouette', 'gold ring at lower body', 'visible inner core'],
    optional: ['rune dots', 'halo band'],
  },
};

const CRYSTAL_HEIGHT = 0.75;
const CRYSTAL_RADIUS = 0.13;

const PROFILE = [
  [0.000, 0.000],
  [0.150, 0.430],
  [0.330, 0.900],
  [0.430, 1.000],
  [0.470, 0.930],
  [0.560, 0.960],
  [0.700, 0.780],
  [0.840, 0.520],
  [0.930, 0.250],
  [1.000, 0.000],
];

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

function finishGeometry(THREE, positions) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function stationPoint(profile, index, segment, segments, phase) {
  const radius = profile[index][1] * CRYSTAL_RADIUS;
  if (radius <= 1e-6) return [0, profile[index][0] * CRYSTAL_HEIGHT, 0];
  const angle = phase + (Math.PI * 2 * segment) / segments;
  return [
    Math.sin(angle) * radius,
    profile[index][0] * CRYSTAL_HEIGHT,
    Math.cos(angle) * radius,
  ];
}

function buildCrystalShellGeometry(THREE, profile, segments, phase) {
  const out = [];
  const lastIndex = profile.length - 1;

  for (let i = 0; i < segments; i += 1) {
    const next = (i + 1) % segments;
    const b = stationPoint(profile, 1, i, segments, phase);
    const c = stationPoint(profile, 1, next, segments, phase);
    const tip = [0, profile[0][0] * CRYSTAL_HEIGHT, 0];
    pushTriOriented(out, tip, b, c, [(b[0] + c[0]) / 2, -1, (b[2] + c[2]) / 2]);
  }

  for (let s = 1; s < lastIndex - 1; s += 1) {
    for (let i = 0; i < segments; i += 1) {
      const next = (i + 1) % segments;
      const a = stationPoint(profile, s, i, segments, phase);
      const b = stationPoint(profile, s, next, segments, phase);
      const c = stationPoint(profile, s + 1, next, segments, phase);
      const d = stationPoint(profile, s + 1, i, segments, phase);
      const midAngle = phase + (Math.PI * 2 * (i + 0.5)) / segments;
      pushQuadOriented(out, a, b, c, d, [Math.sin(midAngle), 0.12, Math.cos(midAngle)]);
    }
  }

  for (let i = 0; i < segments; i += 1) {
    const next = (i + 1) % segments;
    const b = stationPoint(profile, lastIndex - 1, i, segments, phase);
    const c = stationPoint(profile, lastIndex - 1, next, segments, phase);
    const tip = [0, profile[lastIndex][0] * CRYSTAL_HEIGHT, 0];
    pushTriOriented(out, tip, b, c, [(b[0] + c[0]) / 2, 1, (b[2] + c[2]) / 2]);
  }

  return finishGeometry(THREE, out);
}

function buildRidgeBarsGeometry(THREE, profile, segments, phase, halfWidth, halfDepth, radialOffset) {
  const out = [];

  for (let corner = 0; corner < segments; corner += 1) {
    const angle = phase + (Math.PI * 2 * corner) / segments;
    const rx = Math.sin(angle);
    const rz = Math.cos(angle);

    const sections = [];
    for (let s = 1; s < profile.length - 1; s += 1) {
      const radius = profile[s][1] * CRYSTAL_RADIUS;
      if (radius <= 1e-5) continue;
      sections.push([
        rx * (radius + radialOffset),
        profile[s][0] * CRYSTAL_HEIGHT,
        rz * (radius + radialOffset),
      ]);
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
      let sx = f[1] * rz - f[2] * 0;
      let sy = f[2] * rx - f[0] * rz;
      let sz = f[0] * 0 - f[1] * rx;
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

function buildRectRingGeometry(THREE, radius, thickness, height, segments, phase) {
  const out = [];
  const h2 = height / 2;
  const rout = radius + thickness / 2;
  const rin = radius - thickness / 2;
  const pt = (r, y, a) => [Math.sin(a) * r, y, Math.cos(a) * r];

  for (let i = 0; i < segments; i += 1) {
    const a0 = phase + (Math.PI * 2 * i) / segments;
    const a1 = phase + (Math.PI * 2 * (i + 1)) / segments;
    const am = phase + (Math.PI * 2 * (i + 0.5)) / segments;
    const rOut = [Math.sin(am), 0, Math.cos(am)];
    const rIn = [-Math.sin(am), 0, -Math.cos(am)];

    pushQuadOriented(out, pt(rout, -h2, a0), pt(rout, -h2, a1), pt(rout, h2, a1), pt(rout, h2, a0), rOut);
    pushQuadOriented(out, pt(rin, -h2, a1), pt(rin, -h2, a0), pt(rin, h2, a0), pt(rin, h2, a1), rIn);
    pushQuadOriented(out, pt(rin, h2, a0), pt(rout, h2, a0), pt(rout, h2, a1), pt(rin, h2, a1), [0, 1, 0]);
    pushQuadOriented(out, pt(rin, -h2, a0), pt(rin, -h2, a1), pt(rout, -h2, a1), pt(rout, -h2, a0), [0, -1, 0]);
  }

  return finishGeometry(THREE, out);
}

function transformGeometry(THREE, geometry, position, rotationY, scale) {
  const base = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotationY || 0, 0));
  matrix.compose(
    new THREE.Vector3(position[0], position[1], position[2]),
    quaternion,
    new THREE.Vector3(scale ? scale[0] : 1, scale ? scale[1] : 1, scale ? scale[2] : 1),
  );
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

function createMaterials(THREE) {
  const materials = {};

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
    color: 0xd8f1ff,
    emissive: 0x7fc4ff,
    emissiveIntensity: 2.0,
    roughness: 0.24,
    metalness: 0.0,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.crystalCore.name = 'crystalCore';

  materials.crystalEdge = new THREE.MeshStandardMaterial({
    color: 0xe9f7ff,
    emissive: 0x86c8ff,
    emissiveIntensity: 1.2,
    roughness: 0.26,
    metalness: 0.0,
    transparent: true,
    opacity: 0.95,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.crystalEdge.name = 'crystalEdge';

  materials.goldRing = new THREE.MeshStandardMaterial({
    color: 0xc9a24a,
    metalness: 0.85,
    roughness: 0.3,
    emissive: 0x6a4a12,
    emissiveIntensity: 0.18,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.goldRing.name = 'goldRing';

  materials.goldRune = new THREE.MeshStandardMaterial({
    color: 0xffe1a6,
    emissive: 0xffc46a,
    emissiveIntensity: 1.3,
    roughness: 0.28,
    metalness: 0.5,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.goldRune.name = 'goldRune';

  materials.goldHalo = new THREE.MeshBasicMaterial({
    color: 0xffd9a0,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  materials.goldHalo.name = 'goldHalo';

  return materials;
}

function buildRuneDots(THREE, radius, count, phase) {
  const dotGeometry = new THREE.BoxGeometry(0.026, 0.014, 0.008);
  const geometries = [];
  for (let i = 0; i < count; i += 1) {
    const angle = phase + (Math.PI * 2 * i) / count;
    geometries.push(
      transformGeometry(
        THREE,
        dotGeometry,
        [Math.sin(angle) * radius, 0, Math.cos(angle) * radius],
        angle,
        [i % 2 === 0 ? 1.2 : 0.9, 1, 1],
      ),
    );
  }
  return mergeNonIndexed(THREE, geometries);
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const materials = createMaterials(THREE);

  const root = new THREE.Group();
  root.name = 'CrystalShardRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const visualPivot = new THREE.Group();
  visualPivot.name = 'ShardVisualPivot';
  root.add(visualPivot);

  const shellGeometry = buildCrystalShellGeometry(THREE, PROFILE, 6, Math.PI / 6);
  const shell = new THREE.Mesh(shellGeometry, materials.crystalBody);
  shell.name = 'ShardShell';
  visualPivot.add(shell);

  const coreGeometry = shellGeometry.clone();
  coreGeometry.scale(0.46, 0.72, 0.46);
  coreGeometry.translate(0, 0.09, 0);
  coreGeometry.computeVertexNormals();
  coreGeometry.computeBoundingBox();
  coreGeometry.computeBoundingSphere();
  const core = new THREE.Mesh(coreGeometry, materials.crystalCore);
  core.name = 'ShardCore';
  visualPivot.add(core);

  const ridge = new THREE.Mesh(
    buildRidgeBarsGeometry(THREE, PROFILE, 6, Math.PI / 6, 0.0035, 0.0025, 0.0015),
    materials.crystalEdge,
  );
  ridge.name = 'ShardEdgeGlow';
  visualPivot.add(ridge);

  const ringPivot = new THREE.Group();
  ringPivot.name = 'ShardRingPivot';
  ringPivot.position.set(0, 0.12, 0);
  root.add(ringPivot);

  const ringBody = new THREE.Mesh(
    buildRectRingGeometry(THREE, 0.118, 0.014, 0.014, 48, 0),
    materials.goldRing,
  );
  ringBody.name = 'ShardRing_Body';
  ringPivot.add(ringBody);

  const runes = new THREE.Mesh(buildRuneDots(THREE, 0.127, 8, Math.PI / 8), materials.goldRune);
  runes.name = 'ShardRing_Runes';
  ringPivot.add(runes);

  const halo = new THREE.Mesh(
    buildRectRingGeometry(THREE, 0.126, 0.026, 0.008, 40, 0),
    materials.goldHalo,
  );
  halo.name = 'ShardRing_Halo';
  ringPivot.add(halo);

  moduleRoot.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('crystal shard built: faceted body, core, gold base ring');
};
