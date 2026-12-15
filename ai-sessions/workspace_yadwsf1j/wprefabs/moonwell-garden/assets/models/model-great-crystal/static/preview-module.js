const THREE = require('three');

// ---------------------------------------------------------------------------
// ASSET BRIEF
// object: floating great crystal of the moonwell garden
// orientation: +Y up, +Z semantic front, origin at the crystal's bottom tip
// silhouette: six-rib bipyramid column, 2.8 m tall, 0.9 m max width, three
//             tapered bands separated by sharp ridge lips, no base or stand
// parts:
//   CrystalVisualPivot -> CrystalShell (faceted body), CrystalCore (bright inner
//                         core), CrystalEdgeGlow (ridge highlight bars),
//                         CrystalFissures (inner crack slivers)
//   RingsPivot (0, 1.4, 0) -> three tilted gold rings (r 1.75 / 1.55 / 1.35,
//                         section 0.05 x 0.05, tilt 0 / 24 / 52 deg) with rune
//                         dots and a faint halo band
// 两个 Pivot 通过 meta.json 的 nodeMergeBlacklist 完整保留，供 Lua 分别控制
// 悬浮(CrystalVisualPivot) 与 旋转(RingsPivot)。
// ---------------------------------------------------------------------------

const ASSET_BRIEF = {
  identity: {
    objectClass: 'fantasy floating great crystal with orbiting gold rings',
    confidence: 1,
    assumptions: [
      'rings are centred at the vertical middle of the crystal body',
      'ring tilt is measured from the horizontal plane, rotating about local X',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['CrystalVisualPivot', 'RingsPivot'],
    proportions: 'crystal 2.8 m tall / 0.9 m wide; rings 3.5 / 3.1 / 2.7 m diameter',
    identityCues: ['six-rib bipyramid body', 'three tilted gold rings', 'bright inner core'],
  },
  parts: [
    {
      id: 'CrystalVisualPivot',
      level: 'macro',
      role: 'whole crystal body, floating controlled as one node',
      parent: 'SceneRoot',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'six-rib bipyramid built from station rings',
      materialRole: 'crystalBody',
      attachment: null,
      moving: true,
      pivotStrategy: 'group pivot at the bottom tip so bobbing keeps ground reference',
    },
    {
      id: 'RingsPivot',
      level: 'macro',
      role: 'ring assembly, slow spin about its local Y axis',
      parent: 'SceneRoot',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'three rectangular-section rings with rune dots and halo bands',
      materialRole: 'goldRing',
      attachment: null,
      moving: true,
      pivotStrategy: 'group pivot at crystal mid height, local Y = spin axis',
    },
  ],
  materialRoles: {
    crystalBody: 'blue crystal #8FD3FF with blue emissive and 0.88 opacity',
    crystalCore: 'bright inner core, strong emissive',
    crystalEdge: 'pale blue emissive ridge highlighting',
    crystalFissure: 'thin bright inner cracks',
    goldRing: 'metal gold #C9A24A, metalness 0.85, roughness 0.3',
    goldRune: 'emissive gold rune dots',
    goldHalo: 'translucent warm glow band around each ring',
  },
  readiness: {
    pivots: ['CrystalVisualPivot', 'RingsPivot'],
    sockets: [],
    anchors: [],
    colliderIntent: [{ partId: 'CrystalVisualPivot', type: 'capsule', size: [0.9, 2.8, 0.9] }],
  },
  detailBudget: {
    must: [
      'six-rib bipyramid silhouette',
      'three tapered bands with ridge lips',
      'three tilted gold rings with rune dots',
      'independent CrystalVisualPivot and RingsPivot',
    ],
    optional: ['inner fissures', 'halo bands'],
  },
};

const CRYSTAL_HEIGHT = 2.8;
const CRYSTAL_RADIUS = 0.45;

// [height fraction, radius fraction] of the crystal profile.
const PROFILE = [
  [0.000, 0.000], // bottom tip
  [0.100, 0.478],
  [0.196, 0.767],
  [0.221, 0.900], // lower band lip
  [0.240, 0.790], // recess into middle band
  [0.375, 0.929],
  [0.500, 1.000], // max width
  [0.516, 0.968], // middle band lip
  [0.581, 0.880], // recess into upper band
  [0.721, 0.871],
  [0.779, 0.782],
  [0.864, 0.567],
  [0.936, 0.300],
  [1.000, 0.000], // top tip
];

const RING_DEFS = [
  { name: 'Ring01', radius: 1.75, tilt: 0, runeCount: 28 },
  { name: 'Ring02', radius: 1.55, tilt: 24, runeCount: 24 },
  { name: 'Ring03', radius: 1.35, tilt: 52, runeCount: 20 },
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
    const preferred = [(b[0] + c[0]) / 2, -1, (b[2] + c[2]) / 2];
    pushTriOriented(out, tip, b, c, preferred);
  }

  for (let s = 1; s < lastIndex - 1; s += 1) {
    for (let i = 0; i < segments; i += 1) {
      const next = (i + 1) % segments;
      const a = stationPoint(profile, s, i, segments, phase);
      const b = stationPoint(profile, s, next, segments, phase);
      const c = stationPoint(profile, s + 1, next, segments, phase);
      const d = stationPoint(profile, s + 1, i, segments, phase);
      const midAngle = phase + (Math.PI * 2 * (i + 0.5)) / segments;
      const preferred = [Math.sin(midAngle) * 1.0, 0.15, Math.cos(midAngle) * 1.0];
      pushQuadOriented(out, a, b, c, d, preferred);
    }
  }

  for (let i = 0; i < segments; i += 1) {
    const next = (i + 1) % segments;
    const b = stationPoint(profile, lastIndex - 1, i, segments, phase);
    const c = stationPoint(profile, lastIndex - 1, next, segments, phase);
    const tip = [0, profile[lastIndex][0] * CRYSTAL_HEIGHT, 0];
    const preferred = [(b[0] + c[0]) / 2, 1, (b[2] + c[2]) / 2];
    pushTriOriented(out, tip, b, c, preferred);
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
      const y = profile[s][0] * CRYSTAL_HEIGHT;
      sections.push([
        rx * (radius + radialOffset),
        y,
        rz * (radius + radialOffset),
      ]);
    }
    if (sections.length < 2) continue;

    const corners = [];
    for (let s = 0; s < sections.length - 1; s += 1) {
      const p0 = sections[s];
      const p1 = sections[s + 1];
      const fx = p1[0] - p0[0];
      const fy = p1[1] - p0[1];
      const fz = p1[2] - p0[2];
      const flen = Math.hypot(fx, fy, fz);
      if (flen <= 1e-6) continue;
      const f = [fx / flen, fy / flen, fz / flen];
      // side = normalize(cross(forward, radial))
      let sx = f[1] * rz - f[2] * 0;
      let sy = f[2] * rx - f[0] * rz;
      let sz = f[0] * 0 - f[1] * rx;
      const slen = Math.hypot(sx, sy, sz);
      if (slen <= 1e-6) continue;
      sx /= slen;
      sy /= slen;
      sz /= slen;
      // normal = normalize(cross(side, forward))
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

      corners.push({ lo: cornerSet(p0), hi: cornerSet(p1), forward: f });
    }

    for (let s = 0; s < corners.length; s += 1) {
      const { lo, hi, forward } = corners[s];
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
        const midY = (sections[s][1] + sections[s + 1][1]) / 2;
        pushQuadOriented(out, a, b, c, d, [centroid[0], centroid[1] - midY, centroid[2]]);
      }

      if (s === 0) {
        pushQuadOriented(out, lo.c0, lo.c3, lo.c2, lo.c1, [-forward[0], -forward[1], -forward[2]]);
      }
      if (s === corners.length - 1) {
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

    pushQuadOriented(
      out,
      pt(rout, -h2, a0),
      pt(rout, -h2, a1),
      pt(rout, h2, a1),
      pt(rout, h2, a0),
      rOut,
    );
    pushQuadOriented(
      out,
      pt(rin, -h2, a1),
      pt(rin, -h2, a0),
      pt(rin, h2, a0),
      pt(rin, h2, a1),
      rIn,
    );
    pushQuadOriented(
      out,
      pt(rin, h2, a0),
      pt(rout, h2, a0),
      pt(rout, h2, a1),
      pt(rin, h2, a1),
      [0, 1, 0],
    );
    pushQuadOriented(
      out,
      pt(rin, -h2, a0),
      pt(rin, -h2, a1),
      pt(rout, -h2, a1),
      pt(rout, -h2, a0),
      [0, -1, 0],
    );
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
    emissiveIntensity: 2.4,
    roughness: 0.24,
    metalness: 0.0,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.crystalCore.name = 'crystalCore';

  materials.crystalEdge = new THREE.MeshStandardMaterial({
    color: 0xe9f7ff,
    emissive: 0x86c8ff,
    emissiveIntensity: 1.5,
    roughness: 0.26,
    metalness: 0.0,
    transparent: true,
    opacity: 0.95,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.crystalEdge.name = 'crystalEdge';

  materials.crystalFissure = new THREE.MeshStandardMaterial({
    color: 0xcfeaff,
    emissive: 0xa9dcff,
    emissiveIntensity: 1.7,
    roughness: 0.3,
    metalness: 0.0,
    flatShading: true,
    side: THREE.FrontSide,
  });
  materials.crystalFissure.name = 'crystalFissure';

  materials.goldRing = new THREE.MeshStandardMaterial({
    color: 0xc9a24a,
    metalness: 0.75,
    roughness: 0.32,
    emissive: 0x8a6520,
    emissiveIntensity: 0.55,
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
    color: 0xffe3b8,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  materials.goldHalo.name = 'goldHalo';

  return materials;
}

function buildRuneDots(THREE, radius, count, phase) {
  const dotGeometry = new THREE.BoxGeometry(0.05, 0.026, 0.012);
  const geometries = [];
  for (let i = 0; i < count; i += 1) {
    const angle = phase + (Math.PI * 2 * i) / count;
    const wide = i % 3 === 0;
    const geo = transformGeometry(
      THREE,
      dotGeometry,
      [Math.sin(angle) * radius, 0, Math.cos(angle) * radius],
      angle,
      [wide ? 1.25 : 0.85, i % 4 === 0 ? 1.3 : 0.9, 1],
    );
    geometries.push(geo);
  }
  return mergeNonIndexed(THREE, geometries);
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const materials = createMaterials(THREE);

  // ---- CrystalVisualPivot -------------------------------------------------
  const crystalPivot = new THREE.Group();
  crystalPivot.name = 'CrystalVisualPivot';
  crystalPivot.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(crystalPivot);

  const shellGeometry = buildCrystalShellGeometry(THREE, PROFILE, 6, Math.PI / 6);
  const shell = new THREE.Mesh(shellGeometry, materials.crystalBody);
  shell.name = 'CrystalShell';
  crystalPivot.add(shell);

  const coreGeometry = shellGeometry.clone();
  coreGeometry.scale(0.34, 0.62, 0.34);
  coreGeometry.translate(0, 0.48, 0);
  coreGeometry.computeVertexNormals();
  coreGeometry.computeBoundingBox();
  coreGeometry.computeBoundingSphere();
  const core = new THREE.Mesh(coreGeometry, materials.crystalCore);
  core.name = 'CrystalCore';
  crystalPivot.add(core);

  const ridgeGeometry = buildRidgeBarsGeometry(
    THREE,
    PROFILE,
    6,
    Math.PI / 6,
    0.011,
    0.008,
    0.004,
  );
  const ridge = new THREE.Mesh(ridgeGeometry, materials.crystalEdge);
  ridge.name = 'CrystalEdgeGlow';
  crystalPivot.add(ridge);

  const fissureGeometries = [
    transformGeometry(THREE, new THREE.BoxGeometry(0.012, 0.44, 0.034), [0.035, 1.02, 0.02], 0.55, [1, 1, 1]),
    transformGeometry(THREE, new THREE.BoxGeometry(0.012, 0.36, 0.03), [-0.05, 1.52, 0.03], -0.4, [1, 1, 1]),
    transformGeometry(THREE, new THREE.BoxGeometry(0.014, 0.3, 0.028), [0.02, 1.94, -0.03], 0.9, [1, 1, 1]),
  ];
  const fissures = new THREE.Mesh(mergeNonIndexed(THREE, fissureGeometries), materials.crystalFissure);
  fissures.name = 'CrystalFissures';
  crystalPivot.add(fissures);

  // ---- RingsPivot ---------------------------------------------------------
  const ringsPivot = new THREE.Group();
  ringsPivot.name = 'RingsPivot';
  ringsPivot.position.set(0, 1.4, 0);
  ringsPivot.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(ringsPivot);

  RING_DEFS.forEach((def) => {
    const tiltPivot = new THREE.Group();
    tiltPivot.name = `${def.name}_Tilt`;
    tiltPivot.rotation.x = THREE.MathUtils.degToRad(def.tilt);
    ringsPivot.add(tiltPivot);

    const body = new THREE.Mesh(
      buildRectRingGeometry(THREE, def.radius, 0.05, 0.05, 96, 0),
      materials.goldRing,
    );
    body.name = `${def.name}_Body`;
    tiltPivot.add(body);

    const runes = new THREE.Mesh(
      buildRuneDots(THREE, def.radius + 0.026, def.runeCount, Math.PI / def.runeCount),
      materials.goldRune,
    );
    runes.name = `${def.name}_Runes`;
    tiltPivot.add(runes);

    const halo = new THREE.Mesh(
      buildRectRingGeometry(THREE, def.radius + 0.055, 0.06, 0.02, 72, 0),
      materials.goldHalo,
    );
    halo.name = `${def.name}_Halo`;
    tiltPivot.add(halo);
  });

  moduleRoot.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('great crystal built: shell, core, ridge glow, three gold rings');
};
