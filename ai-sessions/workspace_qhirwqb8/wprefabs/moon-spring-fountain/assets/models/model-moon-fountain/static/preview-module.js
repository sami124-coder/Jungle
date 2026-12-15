const THREE = require('three');

// ---------------------------------------------------------------------------
// Design brief (kept serializable and attached to root.userData.assetBrief)
// ---------------------------------------------------------------------------
const ASSET_BRIEF = {
  identity: {
    objectClass: 'fairy-tale gothic magic fountain (Moon Spring)',
    confidence: 0.95,
    assumptions: [
      'Static landmark with no runtime interaction or animation',
      'Ivory stone matches the existing castle; blue-grey slate accents carry the magic theme',
    ],
  },
  orientation: {
    up: '+Y',
    front: '+Z',
  },
  silhouette: {
    primaryMasses: ['BasePlatform', 'BasinWall', 'CanopyFrame', 'CrystalCore'],
    proportions: 'base diameter about 3.04 m, total height about 3.15 m, canopy apex near 2.7 m',
    identityCues: [
      'wide two-step circular stone base',
      'gothic pointed arch canopy with slate roof',
      'floating faceted blue crystal under the arch',
      'crescent moon finial and crescent wall emblems',
      'lantern pillars with warm glow',
      'glowing blue water and magic motes',
    ],
  },
  parts: [
    {
      id: 'BasePlatform',
      level: 'macro',
      role: 'ground contact, two-step stone plinth, paved ring and front pier',
      parent: 'MoonSpringFountain',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'faceted cylinders plus radial stone paving blocks and a stepped front buttress',
      materialRole: 'ivoryStone',
      attachment: null,
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'BasinWall',
      level: 'macro',
      role: 'circular water basin wall, rim, gothic arch alcoves and crescent emblems',
      parent: 'MoonSpringFountain',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'two courses of radial wedge stone blocks with projecting coping ring',
      materialRole: 'ivoryStone',
      attachment: {
        parentId: 'BasePlatform',
        contactType: 'overlap',
        overlap: 0.03,
        gapTolerance: 0.002,
      },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'WaterFeature',
      level: 'meso',
      role: 'glowing magic pool, ripple rings, swirls and two arched water streams',
      parent: 'MoonSpringFountain',
      topologyClass: 'surface-relief',
      geometryStrategy: 'thin closed water discs, thin torus ripples and tube streams',
      materialRole: 'magicWater',
      attachment: {
        parentId: 'BasinWall',
        contactType: 'embedded',
        embedDepth: 0.02,
        gapTolerance: 0.001,
      },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'CanopyFrame',
      level: 'macro',
      role: 'two clustered stone columns, pointed arch band and slate roof with moon finial',
      parent: 'MoonSpringFountain',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'clustered octagonal piers, extruded pointed arch band, four-sided slate roof tiers',
      materialRole: 'ivoryStone',
      attachment: {
        parentId: 'BasinWall',
        contactType: 'overlap',
        overlap: 0.04,
        gapTolerance: 0.002,
      },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'CrystalCore',
      level: 'meso',
      role: 'floating faceted blue crystal, inner core, halo rings and glow shell',
      parent: 'MoonSpringFountain',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'stacked six-sided frustums with bright inner octahedron and thin torus rings',
      materialRole: 'glowCrystal',
      attachment: {
        parentId: 'CanopyFrame',
        contactType: 'floating',
        gapTolerance: 0.05,
      },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'LanternPillars',
      level: 'meso',
      role: 'two rim-mounted lantern pillars with warm glass and slate pyramid caps',
      parent: 'MoonSpringFountain',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'stepped square stone pier, dark mullions, glowing panes, four-sided slate roof',
      materialRole: 'ivoryStone',
      attachment: {
        parentId: 'BasinWall',
        contactType: 'overlap',
        overlap: 0.02,
        gapTolerance: 0.002,
      },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'FlowerBed',
      level: 'micro',
      role: 'violet-blue flower clusters around the base',
      parent: 'MoonSpringFountain',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'instanced low-poly petals, centers, stems and leaves',
      materialRole: 'violetPetals',
      attachment: {
        parentId: 'BasePlatform',
        contactType: 'surface-contact',
        overlap: 0.005,
        gapTolerance: 0.002,
      },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'MagicMotes',
      level: 'micro',
      role: 'soft blue magic particles around the crystal and above the pool',
      parent: 'MoonSpringFountain',
      topologyClass: 'assembled-solid',
      geometryStrategy: 'instanced small octahedrons with fixed seeded distribution',
      materialRole: 'glowMote',
      attachment: {
        parentId: 'CrystalCore',
        contactType: 'floating',
        gapTolerance: 0.05,
      },
      moving: false,
      pivotStrategy: null,
    },
  ],
  details: [
    {
      id: 'FrontPierDiamond',
      region: 'BasePlatform/front',
      kind: 'material',
      affects: 'geometry',
      mapsTo: 'BasePlatform_FrontPier_Diamond',
      implementation: 'gold framed blue diamond plaque on the stepped front buttress',
      scale: '0.17 m',
      confidence: 1,
    },
    {
      id: 'ArchAlcoveCrescent',
      region: 'BasinWall/outer-face',
      kind: 'ridge',
      affects: 'geometry',
      mapsTo: 'BasinWall_ArchAlcove',
      implementation: 'four pointed-arch blue panels with gold crescent and star, framed by stone arch bands',
      scale: '0.43 m tall',
      confidence: 1,
    },
    {
      id: 'MoonFinial',
      region: 'CanopyFrame/top',
      kind: 'material',
      affects: 'geometry',
      mapsTo: 'CanopyFrame_MoonFinial',
      implementation: 'gold crescent extruded plate on a slim gold spire above the slate roof',
      scale: '0.21 m tall',
      confidence: 1,
    },
    {
      id: 'CrystalHalo',
      region: 'CrystalCore/center',
      kind: 'emissive',
      affects: 'material',
      mapsTo: 'CrystalCore_HaloRing',
      implementation: 'two thin emissive torus rings and a low-opacity glow shell',
      scale: '0.5 m span',
      confidence: 1,
    },
    {
      id: 'WaterStreams',
      region: 'WaterFeature/columns',
      kind: 'emissive',
      affects: 'geometry',
      mapsTo: 'WaterFeature_Stream',
      implementation: 'two tube streams per column feeding impact ripple rings',
      scale: '0.42 m drop',
      confidence: 1,
    },
  ],
  materialRoles: {
    ivoryStone: { baseColor: 0xf3eee4, roughness: 0.86, metalness: 0.02 },
    warmStone: { baseColor: 0xe7dfd0, roughness: 0.88, metalness: 0.02 },
    deepStone: { baseColor: 0xd8cfbe, roughness: 0.9, metalness: 0.02 },
    blueGreyTrim: { baseColor: 0x8b9abb, roughness: 0.6, metalness: 0.06 },
    slateBlue: { baseColor: 0x5e77ad, roughness: 0.66, metalness: 0.04 },
    goldTrim: { baseColor: 0xd9b673, roughness: 0.3, metalness: 0.7 },
    glowCrystal: { baseColor: 0xa8dfff, roughness: 0.12, metalness: 0.0 },
    magicWater: { baseColor: 0x6cc4ff, roughness: 0.16, metalness: 0.0 },
    lanternGlow: { baseColor: 0xfff1cc, roughness: 0.3, metalness: 0.0 },
    violetPetals: { baseColor: 0x9aa6ee, roughness: 0.62, metalness: 0.0 },
    leafGreen: { baseColor: 0x7fa58f, roughness: 0.82, metalness: 0.0 },
    glowMote: { baseColor: 0xd8f2ff, roughness: 0.4, metalness: 0.0 },
  },
  readiness: {
    pivots: [],
    sockets: [],
    anchors: [],
    colliderIntent: [
      {
        partId: 'BasePlatform',
        type: 'box',
        size: [3.1, 1.0, 3.1],
        center: [0, 0.5, 0],
      },
    ],
  },
  detailBudget: {
    must: [
      'circular stone basin and two-step base',
      'gothic pointed arch canopy with slate roof',
      'floating glowing crystal',
      'crescent moon finial',
      'blue glowing water',
      'violet flower clusters',
    ],
    optional: ['lantern pillars', 'wall arch alcoves', 'paving joints', 'magic motes'],
  },
};

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------
function createMaterials() {
  const standard = (name, color, options = {}) => {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: options.roughness !== undefined ? options.roughness : 0.8,
      metalness: options.metalness !== undefined ? options.metalness : 0.03,
      flatShading: options.flatShading !== undefined ? options.flatShading : true,
      emissive: options.emissive !== undefined ? options.emissive : 0x000000,
      emissiveIntensity: options.emissiveIntensity !== undefined ? options.emissiveIntensity : 0,
      transparent: options.transparent === true,
      opacity: options.opacity !== undefined ? options.opacity : 1,
      depthWrite: options.depthWrite !== undefined ? options.depthWrite : true,
      side: THREE.FrontSide,
    });
    materialName(material, name);
    return material;
  };

  const crystal = new THREE.MeshPhysicalMaterial({
    color: 0xa8dfff,
    roughness: 0.12,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    flatShading: true,
    transparent: true,
    opacity: 0.86,
    emissive: 0x4fb8ff,
    emissiveIntensity: 0.85,
    depthWrite: true,
    side: THREE.FrontSide,
  });
  materialName(crystal, 'magic crystal');

  return {
    ivory: standard('ivory stone', 0xf3eee4, { roughness: 0.86 }),
    ivoryWarm: standard('warm ivory stone', 0xe7dfd0, { roughness: 0.88 }),
    ivoryDeep: standard('deep ivory stone', 0xd8cfbe, { roughness: 0.9 }),
    blueGrey: standard('blue grey trim', 0x8b9abb, { roughness: 0.6, metalness: 0.06 }),
    alcoveBlue: standard('alcove magic blue', 0x7d90bb, {
      roughness: 0.58,
      metalness: 0.04,
      emissive: 0x24365f,
      emissiveIntensity: 0.35,
    }),
    slate: standard('slate blue roof', 0x5e77ad, { roughness: 0.66 }),
    slateDark: standard('dark slate ridge', 0x4a5f90, { roughness: 0.68 }),
    gold: standard('gold trim', 0xd9b673, { roughness: 0.3, metalness: 0.7 }),
    crystal,
    crystalCore: standard('crystal inner core', 0xe8f8ff, {
      roughness: 0.2,
      emissive: 0x8fe6ff,
      emissiveIntensity: 1.6,
      flatShading: false,
    }),
    crystalGlow: standard('crystal glow shell', 0x8fd8ff, {
      roughness: 0.4,
      emissive: 0x6fcaff,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      flatShading: false,
    }),
    water: standard('magic water', 0x4aa8ea, {
      roughness: 0.18,
      emissive: 0x1f7fd0,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.96,
      flatShading: false,
    }),
    waterBright: standard('bright magic water', 0xe8f8ff, {
      roughness: 0.16,
      emissive: 0x9fe6ff,
      emissiveIntensity: 1.2,
      transparent: true,
      opacity: 0.95,
      flatShading: false,
    }),
    waterStream: standard('falling magic water', 0x9fe4ff, {
      roughness: 0.12,
      emissive: 0x5cc8ff,
      emissiveIntensity: 0.75,
      flatShading: false,
    }),
    waterLine: standard('magic water line', 0xd6f4ff, {
      roughness: 0.2,
      emissive: 0x7fd8ff,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      flatShading: false,
    }),
    waterHaze: standard('magic water haze', 0xbfeaff, {
      roughness: 0.25,
      emissive: 0x5cc8ff,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      flatShading: false,
    }),
    lanternGlass: standard('lantern warm glass', 0xfff1cc, {
      roughness: 0.3,
      emissive: 0xffc46a,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.95,
      flatShading: false,
    }),
    petal: standard('violet petals', 0xffffff, { roughness: 0.62 }),
    petalCenter: standard('petal center', 0xffe6a8, {
      roughness: 0.4,
      emissive: 0xffcf7a,
      emissiveIntensity: 0.35,
    }),
    leaf: standard('leaf green', 0x7fa58f, { roughness: 0.82 }),
    stem: standard('stem green', 0x6d937f, { roughness: 0.85 }),
    mote: standard('magic mote', 0xd8f2ff, {
      roughness: 0.4,
      emissive: 0x7fd8ff,
      emissiveIntensity: 1.2,
      transparent: true,
      opacity: 0.95,
      flatShading: false,
    }),
  };
}

function materialName(material, name) {
  material.name = name;
  return material;
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------
function addMesh(parent, geometry, material, name, position) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  if (position) {
    mesh.position.set(position[0], position[1], position[2]);
  }
  parent.add(mesh);
  return mesh;
}

function createWedgeBlockGeometry({ rInner, rOuter, y0, y1, angle0, angle1 }) {
  const c0 = Math.cos(angle0);
  const s0 = Math.sin(angle0);
  const c1 = Math.cos(angle1);
  const s1 = Math.sin(angle1);

  const o0b = [rOuter * c0, y0, rOuter * s0];
  const o1b = [rOuter * c1, y0, rOuter * s1];
  const o0t = [rOuter * c0, y1, rOuter * s0];
  const o1t = [rOuter * c1, y1, rOuter * s1];
  const i0b = [rInner * c0, y0, rInner * s0];
  const i1b = [rInner * c1, y0, rInner * s1];
  const i0t = [rInner * c0, y1, rInner * s0];
  const i1t = [rInner * c1, y1, rInner * s1];

  const positions = [];
  const tri = (a, b, c) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const quad = (a, b, c, d) => {
    tri(a, b, c);
    tri(a, c, d);
  };

  quad(o1b, o0b, o0t, o1t);
  quad(i0b, i1b, i1t, i0t);
  quad(o0t, i0t, i1t, o1t);
  quad(o0b, o1b, i1b, i0b);
  quad(o0b, i0b, i0t, o0t);
  quad(o1b, o1t, i1t, i1b);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createArchBandGeometry({ halfSpan, innerRadius, thickness, depth, bevel }) {
  const centerOffset = innerRadius - halfSpan;
  const innerRise = Math.sqrt(Math.max(innerRadius * innerRadius - centerOffset * centerOffset, 0));
  const outerRadius = innerRadius + thickness;
  const outerRise = Math.sqrt(Math.max(outerRadius * outerRadius - centerOffset * centerOffset, 0));
  const innerApexAngle = Math.atan2(innerRise, -centerOffset);
  const outerApexAngle = Math.atan2(outerRise, -centerOffset);

  const shape = new THREE.Shape();
  shape.moveTo(-halfSpan, 0);
  shape.absarc(centerOffset, 0, innerRadius, Math.PI, innerApexAngle, true);
  shape.absarc(-centerOffset, 0, innerRadius, Math.PI - innerApexAngle, 0, true);
  shape.lineTo(halfSpan + thickness, 0);
  shape.absarc(-centerOffset, 0, outerRadius, 0, Math.PI - outerApexAngle, false);
  shape.absarc(centerOffset, 0, outerRadius, outerApexAngle, Math.PI, false);
  shape.lineTo(-halfSpan, 0);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel === true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 20,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function createPointedArchPlateGeometry({ halfSpan, rise, depth }) {
  const radius = (rise * rise + halfSpan * halfSpan) / (2 * halfSpan);
  const centerOffset = radius - halfSpan;
  const apexAngle = Math.atan2(rise, -centerOffset);

  const shape = new THREE.Shape();
  shape.moveTo(-halfSpan, 0);
  shape.absarc(centerOffset, 0, radius, Math.PI, apexAngle, true);
  shape.absarc(-centerOffset, 0, radius, Math.PI - apexAngle, 0, true);
  shape.lineTo(-halfSpan, 0);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function createCrescentGeometry({ radius, thickness }) {
  const innerOffset = radius * 0.46;
  const innerRadius = radius * 0.94;
  const intersectionX = (innerOffset * innerOffset + radius * radius - innerRadius * innerRadius) / (2 * innerOffset);
  const intersectionY = Math.sqrt(Math.max(radius * radius - intersectionX * intersectionX, 0));
  const outerAngle = Math.atan2(intersectionY, intersectionX);
  const innerAngle = Math.atan2(intersectionY, intersectionX - innerOffset);

  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, outerAngle, TAU - outerAngle, false);
  shape.absarc(innerOffset, 0, innerRadius, TAU - innerAngle, innerAngle, true);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 20,
  });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

function createStarGeometry({ outerRadius, innerRadius, thickness }) {
  const shape = new THREE.Shape();
  for (let index = 0; index < 8; index += 1) {
    const radiusValue = index % 2 === 0 ? outerRadius : innerRadius;
    const angle = Math.PI / 2 + (index * Math.PI) / 4;
    const x = Math.cos(angle) * radiusValue;
    const y = Math.sin(angle) * radiusValue;
    if (index === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 4,
  });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

function createDiamondGeometry({ width, height, thickness }) {
  const shape = new THREE.Shape();
  shape.moveTo(0, height / 2);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, -height / 2);
  shape.lineTo(-width / 2, 0);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    bevelSegments: 1,
    curveSegments: 4,
  });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

// ---------------------------------------------------------------------------
// Base platform
// ---------------------------------------------------------------------------
function buildBase(groups, materials) {
  const group = groups.base;
  const lowerStep = addMesh(
    group,
    new THREE.CylinderGeometry(1.52, 1.53, 0.12, 24),
    materials.ivory,
    'BasePlatform_LowerStep',
    [0, 0.06, 0],
  );
  lowerStep.receiveShadow = true;

  addMesh(
    group,
    new THREE.CylinderGeometry(1.4, 1.415, 0.1, 24),
    materials.ivoryWarm,
    'BasePlatform_UpperStep',
    [0, 0.17, 0],
  );

  const pavingCount = 24;
  for (let index = 0; index < pavingCount; index += 1) {
    const gap = 0.006;
    const angle0 = (index / pavingCount) * TAU + gap;
    const angle1 = ((index + 1) / pavingCount) * TAU - gap;
    const material = index % 3 === 0 ? materials.ivoryDeep : materials.ivory;

    addMesh(
      group,
      createWedgeBlockGeometry({
        rInner: 1.405,
        rOuter: 1.515,
        y0: 0.121,
        y1: 0.133,
        angle0,
        angle1,
      }),
      material,
      `BasePlatform_LowerPaving_${index + 1}`,
    );

    addMesh(
      group,
      createWedgeBlockGeometry({
        rInner: 1.262,
        rOuter: 1.388,
        y0: 0.221,
        y1: 0.233,
        angle0,
        angle1,
      }),
      index % 4 === 0 ? materials.ivoryDeep : materials.ivoryWarm,
      `BasePlatform_UpperPaving_${index + 1}`,
    );
  }

  buildFrontPier(group, materials);
}

function buildFrontPier(group, materials) {
  const pier = new THREE.Group();
  pier.name = 'BasePlatform_FrontPier';
  pier.position.set(0, 0, 1.175);
  group.add(pier);

  addMesh(pier, new THREE.BoxGeometry(0.42, 0.1, 0.34), materials.ivoryWarm, 'FrontPier_PlinthLow', [0, 0.27, 0]);
  addMesh(pier, new THREE.BoxGeometry(0.36, 0.12, 0.3), materials.ivory, 'FrontPier_PlinthHigh', [0, 0.38, 0]);
  addMesh(pier, new THREE.BoxGeometry(0.3, 0.34, 0.26), materials.ivory, 'FrontPier_Shaft', [0, 0.61, 0]);
  addMesh(pier, new THREE.BoxGeometry(0.26, 0.18, 0.24), materials.ivoryWarm, 'FrontPier_UpperShaft', [0, 0.87, 0]);
  addMesh(pier, new THREE.BoxGeometry(0.38, 0.09, 0.32), materials.ivory, 'FrontPier_Cap', [0, 1.005, 0]);
  addMesh(pier, new THREE.BoxGeometry(0.315, 0.04, 0.275), materials.blueGrey, 'FrontPier_BlueBand', [0, 0.795, 0]);

  addMesh(
    pier,
    createDiamondGeometry({ width: 0.17, height: 0.23, thickness: 0.024 }),
    materials.gold,
    'BasePlatform_FrontPier_GoldDiamond',
    [0, 0.615, 0.135],
  );

  addMesh(
    pier,
    createDiamondGeometry({ width: 0.115, height: 0.16, thickness: 0.02 }),
    materials.blueGrey,
    'BasePlatform_FrontPier_BlueDiamond',
    [0, 0.615, 0.148],
  );

  addMesh(
    pier,
    new THREE.BoxGeometry(0.12, 0.05, 0.12),
    materials.gold,
    'FrontPier_GoldCollar',
    [0, 1.06, 0],
  );
}

// ---------------------------------------------------------------------------
// Basin wall, rim and wall decoration
// ---------------------------------------------------------------------------
function buildBasinWall(groups, materials) {
  const group = groups.basin;
  const segments = 20;

  for (let index = 0; index < segments; index += 1) {
    const gap = 0.006;
    const angle0 = (index / segments) * TAU + gap;
    const angle1 = ((index + 1) / segments) * TAU - gap;

    addMesh(
      group,
      createWedgeBlockGeometry({
        rInner: 1.045,
        rOuter: 1.25,
        y0: 0.22,
        y1: 0.545,
        angle0,
        angle1,
      }),
      index % 3 === 1 ? materials.ivoryWarm : materials.ivory,
      `BasinWall_LowerBlock_${index + 1}`,
    );

    addMesh(
      group,
      createWedgeBlockGeometry({
        rInner: 1.05,
        rOuter: 1.24,
        y0: 0.555,
        y1: 0.87,
        angle0: angle0 + 0.003,
        angle1: angle1 - 0.003,
      }),
      index % 4 === 2 ? materials.ivoryWarm : materials.ivory,
      `BasinWall_UpperBlock_${index + 1}`,
    );

    addMesh(
      group,
      createWedgeBlockGeometry({
        rInner: 1.238,
        rOuter: 1.272,
        y0: 0.522,
        y1: 0.578,
        angle0,
        angle1,
      }),
      index % 2 === 0 ? materials.ivoryDeep : materials.ivoryWarm,
      `BasinWall_CordonBlock_${index + 1}`,
    );

    addMesh(
      group,
      createWedgeBlockGeometry({
        rInner: 1.245,
        rOuter: 1.288,
        y0: 0.22,
        y1: 0.275,
        angle0,
        angle1,
      }),
      materials.ivoryWarm,
      `BasinWall_SkirtBlock_${index + 1}`,
    );

    addMesh(
      group,
      createWedgeBlockGeometry({
        rInner: 1.005,
        rOuter: 1.316,
        y0: 0.87,
        y1: 0.98,
        angle0: angle0 + 0.004,
        angle1: angle1 - 0.004,
      }),
      index % 3 === 0 ? materials.ivoryWarm : materials.ivory,
      `BasinWall_RimBlock_${index + 1}`,
    );
  }

  buildWallDecor(group, materials);
}

function buildWallDecor(group, materials) {
  const alcoveAngles = [0.66, -0.66, Math.PI - 0.66, -(Math.PI - 0.66)];
  alcoveAngles.forEach((angle, index) => {
    const alcove = new THREE.Group();
    alcove.name = `BasinWall_ArchAlcove_${index + 1}`;
    alcove.position.set(Math.sin(angle) * 1.248, 0, Math.cos(angle) * 1.248);
    alcove.rotation.y = angle;
    group.add(alcove);

    addMesh(alcove, new THREE.BoxGeometry(0.235, 0.15, 0.03), materials.alcoveBlue, 'Alcove_PanelLower', [0, 0.415, 0.012]);
    addMesh(
      alcove,
      createPointedArchPlateGeometry({ halfSpan: 0.115, rise: 0.255, depth: 0.03 }),
      materials.alcoveBlue,
      'Alcove_PanelArch',
      [0, 0.49, 0.012],
    );

    const panelRadius = (0.255 * 0.255 + 0.115 * 0.115) / (2 * 0.115);
    addMesh(
      alcove,
      createArchBandGeometry({
        halfSpan: 0.115,
        innerRadius: panelRadius,
        thickness: 0.03,
        depth: 0.05,
        bevel: false,
      }),
      materials.ivory,
      'Alcove_StoneFrame',
      [0, 0.49, 0.03],
    );

    addMesh(alcove, new THREE.BoxGeometry(0.032, 0.16, 0.06), materials.ivory, 'Alcove_JambLeft', [-0.132, 0.415, 0.028]);
    addMesh(alcove, new THREE.BoxGeometry(0.032, 0.16, 0.06), materials.ivory, 'Alcove_JambRight', [0.132, 0.415, 0.028]);
    addMesh(alcove, new THREE.BoxGeometry(0.3, 0.035, 0.07), materials.ivoryWarm, 'Alcove_Sill', [0, 0.335, 0.03]);

    addMesh(
      alcove,
      createCrescentGeometry({ radius: 0.062, thickness: 0.018 }),
      materials.gold,
      'Alcove_GoldCrescent',
      [0, 0.635, 0.033],
    );
    addMesh(
      alcove,
      createStarGeometry({ outerRadius: 0.03, innerRadius: 0.011, thickness: 0.016 }),
      materials.gold,
      'Alcove_GoldStar',
      [0, 0.468, 0.033],
    );
  });

  const studAngles = [Math.PI / 2, -Math.PI / 2, Math.PI];
  studAngles.forEach((angle, index) => {
    const stud = new THREE.Group();
    stud.name = `BasinWall_DiamondStud_${index + 1}`;
    stud.position.set(Math.sin(angle) * 1.252, 0.73, Math.cos(angle) * 1.252);
    stud.rotation.y = angle;
    group.add(stud);

    addMesh(
      stud,
      createDiamondGeometry({ width: 0.13, height: 0.175, thickness: 0.02 }),
      materials.gold,
      'WallStud_GoldFrame',
      [0, 0, 0.012],
    );
    addMesh(
      stud,
      createDiamondGeometry({ width: 0.085, height: 0.12, thickness: 0.018 }),
      materials.blueGrey,
      'WallStud_BlueInlay',
      [0, 0, 0.022],
    );
  });
}

// ---------------------------------------------------------------------------
// Water pool, ripples and streams
// ---------------------------------------------------------------------------
function buildWater(groups, materials) {
  const group = groups.water;

  addMesh(
    group,
    new THREE.CylinderGeometry(1.046, 1.046, 0.06, 40),
    materials.water,
    'WaterFeature_PoolSurface',
    [0, 0.615, 0],
  );

  addMesh(
    group,
    new THREE.CylinderGeometry(0.22, 0.26, 0.008, 28),
    materials.waterHaze,
    'WaterFeature_CenterGlow',
    [0, 0.65, 0],
  );

  const rippleRadii = [0.36, 0.62, 0.88];
  rippleRadii.forEach((radius, index) => {
    const ring = addMesh(
      group,
      new THREE.TorusGeometry(radius, 0.011, 4, 44),
      materials.waterBright,
      `WaterFeature_RippleRing_${index + 1}`,
      [0, 0.653, 0],
    );
    ring.rotation.x = -Math.PI / 2;
  });

  for (let index = 0; index < 6; index += 1) {
    const startAngle = (index / 6) * TAU + 0.3;
    const points = [];
    for (let step = 0; step < 5; step += 1) {
      const t = step / 4;
      const radius = 0.2 + t * 0.74;
      const angle = startAngle + t * 1.15;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, 0.655, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    addMesh(
      group,
      new THREE.TubeGeometry(curve, 18, 0.008, 5, false),
      materials.waterLine,
      `WaterFeature_Swirl_${index + 1}`,
    );
  }

  [-1, 1].forEach((xSign) => {
    const spout = addMesh(
      group,
      new THREE.CylinderGeometry(0.062, 0.078, 0.2, 6),
      materials.ivoryDeep,
      `WaterFeature_StoneSpout_${xSign > 0 ? 'R' : 'L'}`,
      [xSign * 0.62, 1.04, -0.03],
    );
    spout.rotation.z = xSign * 1.88;

    const collar = addMesh(
      group,
      new THREE.TorusGeometry(0.068, 0.014, 4, 14),
      materials.blueGrey,
      `WaterFeature_SpoutCollar_${xSign > 0 ? 'R' : 'L'}`,
      [xSign * 0.55, 1.075, -0.03],
    );
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = xSign * 1.1;

    const primaryPoints = [
      new THREE.Vector3(xSign * 0.535, 1.02, -0.02),
      new THREE.Vector3(xSign * 0.5, 0.92, 0.0),
      new THREE.Vector3(xSign * 0.485, 0.8, 0.02),
      new THREE.Vector3(xSign * 0.48, 0.655, 0.03),
    ];
    addMesh(
      group,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(primaryPoints), 16, 0.04, 6, false),
      materials.waterStream,
      `WaterFeature_Stream_${xSign > 0 ? 'R' : 'L'}`,
    );

    const sidePoints = [
      new THREE.Vector3(xSign * 0.575, 1.0, 0.05),
      new THREE.Vector3(xSign * 0.565, 0.88, 0.06),
      new THREE.Vector3(xSign * 0.56, 0.75, 0.07),
      new THREE.Vector3(xSign * 0.555, 0.655, 0.07),
    ];
    addMesh(
      group,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sidePoints), 14, 0.018, 5, false),
      materials.waterStream,
      `WaterFeature_StreamThin_${xSign > 0 ? 'R' : 'L'}`,
    );

    const splash = addMesh(
      group,
      new THREE.TorusGeometry(0.125, 0.016, 4, 22),
      materials.waterBright,
      `WaterFeature_SplashRing_${xSign > 0 ? 'R' : 'L'}`,
      [xSign * 0.48, 0.656, 0.03],
    );
    splash.rotation.x = -Math.PI / 2;

    const splashSmall = addMesh(
      group,
      new THREE.TorusGeometry(0.068, 0.013, 4, 18),
      materials.waterBright,
      `WaterFeature_SplashCore_${xSign > 0 ? 'R' : 'L'}`,
      [xSign * 0.48, 0.658, 0.03],
    );
    splashSmall.rotation.x = -Math.PI / 2;

    const foamOffsets = [
      [-0.05, 1.0, 0.02],
      [0.05, 0.86, -0.02],
      [0.0, 1.12, -0.05],
    ];
    foamOffsets.forEach((offset, foamIndex) => {
      const droplet = addMesh(
        group,
        new THREE.IcosahedronGeometry(0.024, 0),
        materials.waterBright,
        `WaterFeature_Foam_${xSign > 0 ? 'R' : 'L'}_${foamIndex + 1}`,
        [xSign * 0.48 + offset[0], 0.66 + offset[1] * 0.055, 0.03 + offset[2]],
      );
      droplet.scale.set(1, 0.8, 1);
    });
  });
}

// ---------------------------------------------------------------------------
// Canopy: columns, pointed arch, slate roof and moon finial
// ---------------------------------------------------------------------------
function buildCanopy(groups, materials) {
  const group = groups.canopy;

  [-1, 1].forEach((xSign) => {
    const column = new THREE.Group();
    column.name = `CanopyFrame_Column_${xSign > 0 ? 'R' : 'L'}`;
    column.position.set(xSign * 0.74, 0, -0.05);
    group.add(column);

    addMesh(column, new THREE.BoxGeometry(0.38, 0.2, 0.38), materials.ivoryWarm, 'Column_Plinth', [0, 0.72, 0]);
    addMesh(column, new THREE.CylinderGeometry(0.15, 0.165, 0.08, 8), materials.ivory, 'Column_BaseMolding', [0, 0.86, 0]);
    addMesh(column, new THREE.CylinderGeometry(0.105, 0.118, 0.35, 8), materials.ivory, 'Column_Shaft', [0, 1.075, 0]);

    const colonnetteOffsets = [
      [-0.092, -0.092],
      [0.092, -0.092],
      [-0.092, 0.092],
      [0.092, 0.092],
    ];
    colonnetteOffsets.forEach((offset, index) => {
      addMesh(
        column,
        new THREE.CylinderGeometry(0.03, 0.034, 0.33, 6),
        materials.ivoryWarm,
        `Column_Colonnette_${index + 1}`,
        [offset[0], 1.065, offset[1]],
      );
    });

    addMesh(column, new THREE.CylinderGeometry(0.132, 0.132, 0.05, 8), materials.blueGrey, 'Column_BandLow', [0, 0.98, 0]);
    addMesh(column, new THREE.CylinderGeometry(0.128, 0.128, 0.045, 8), materials.blueGrey, 'Column_BandHigh', [0, 1.18, 0]);
    addMesh(column, new THREE.BoxGeometry(0.3, 0.08, 0.3), materials.ivory, 'Column_Capital', [0, 1.29, 0]);
    addMesh(column, new THREE.BoxGeometry(0.37, 0.025, 0.37), materials.blueGrey, 'Column_ImpostBand', [0, 1.335, 0]);
    addMesh(column, new THREE.BoxGeometry(0.36, 0.12, 0.36), materials.ivoryWarm, 'Column_Abacus', [0, 1.39, 0]);
  });

  const archGroup = new THREE.Group();
  archGroup.name = 'CanopyFrame_ArchAssembly';
  archGroup.position.set(0, 1.45, -0.05);
  group.add(archGroup);

  addMesh(
    archGroup,
    createArchBandGeometry({ halfSpan: 0.66, innerRadius: 0.98, thickness: 0.13, depth: 0.22, bevel: true }),
    materials.ivory,
    'CanopyFrame_ArchBand',
  );

  addMesh(
    archGroup,
    createArchBandGeometry({ halfSpan: 0.682, innerRadius: 0.945, thickness: 0.048, depth: 0.045, bevel: false }),
    materials.blueGrey,
    'CanopyFrame_ArchTrim',
    [0, 0, 0.135],
  );

  const pendant = addMesh(
    archGroup,
    new THREE.ConeGeometry(0.075, 0.19, 4),
    materials.ivoryWarm,
    'CanopyFrame_ApexPendant',
    [0, 0.832, 0.02],
  );
  pendant.rotation.x = Math.PI;

  addMesh(archGroup, new THREE.SphereGeometry(0.028, 8, 6), materials.gold, 'CanopyFrame_ApexBead', [0, 0.726, 0.02]);

  const roof = new THREE.Group();
  roof.name = 'CanopyFrame_Roof';
  roof.position.set(0, 0, -0.15);
  group.add(roof);

  const lowerRoof = addMesh(
    roof,
    new THREE.CylinderGeometry(0.24, 0.38, 0.18, 4),
    materials.slate,
    'CanopyFrame_RoofLower',
    [0, 2.575, 0],
  );
  lowerRoof.rotation.y = Math.PI / 4;

  const upperRoof = addMesh(
    roof,
    new THREE.CylinderGeometry(0.02, 0.26, 0.18, 4),
    materials.slate,
    'CanopyFrame_RoofUpper',
    [0, 2.74, 0],
  );
  upperRoof.rotation.y = Math.PI / 4;

  const shingleLow = addMesh(
    roof,
    new THREE.CylinderGeometry(0.372, 0.382, 0.022, 4),
    materials.slateDark,
    'CanopyFrame_RoofEave',
    [0, 2.488, 0],
  );
  shingleLow.rotation.y = Math.PI / 4;

  const shingleHigh = addMesh(
    roof,
    new THREE.CylinderGeometry(0.255, 0.265, 0.022, 4),
    materials.slateDark,
    'CanopyFrame_RoofShingle',
    [0, 2.66, 0],
  );
  shingleHigh.rotation.y = Math.PI / 4;

  addMesh(roof, new THREE.SphereGeometry(0.05, 10, 8), materials.gold, 'CanopyFrame_FinialBall', [0, 2.855, 0]);
  addMesh(roof, new THREE.CylinderGeometry(0.012, 0.042, 0.14, 4), materials.gold, 'CanopyFrame_FinialSpire', [0, 2.935, 0]);
  addMesh(
    roof,
    createCrescentGeometry({ radius: 0.108, thickness: 0.05 }),
    materials.gold,
    'CanopyFrame_MoonFinial',
    [0, 3.07, 0],
  );
}

// ---------------------------------------------------------------------------
// Lantern pillars on the rim
// ---------------------------------------------------------------------------
function buildLanterns(groups, materials) {
  const group = groups.lanterns;

  [1.05, -1.05].forEach((angle, index) => {
    const pillar = new THREE.Group();
    pillar.name = `LanternPillar_${index + 1}`;
    pillar.position.set(Math.sin(angle) * 1.16, 0.98, Math.cos(angle) * 1.16);
    pillar.rotation.y = angle;
    group.add(pillar);

    addMesh(pillar, new THREE.BoxGeometry(0.32, 0.1, 0.32), materials.ivoryWarm, 'Lantern_BaseBlock', [0, 0.05, 0]);
    addMesh(pillar, new THREE.BoxGeometry(0.27, 0.05, 0.27), materials.ivory, 'Lantern_BaseMolding', [0, 0.125, 0]);
    addMesh(pillar, new THREE.BoxGeometry(0.22, 0.22, 0.22), materials.ivory, 'Lantern_Shaft', [0, 0.26, 0]);
    addMesh(pillar, new THREE.BoxGeometry(0.24, 0.035, 0.24), materials.blueGrey, 'Lantern_BlueBandLow', [0, 0.17, 0]);
    addMesh(pillar, new THREE.BoxGeometry(0.24, 0.035, 0.24), materials.blueGrey, 'Lantern_BlueBandHigh', [0, 0.35, 0]);
    addMesh(pillar, new THREE.BoxGeometry(0.3, 0.06, 0.3), materials.ivoryWarm, 'Lantern_Capital', [0, 0.4, 0]);
    addMesh(pillar, new THREE.BoxGeometry(0.26, 0.05, 0.26), materials.ivory, 'Lantern_CageBase', [0, 0.455, 0]);

    addMesh(
      pillar,
      createDiamondGeometry({ width: 0.07, height: 0.1, thickness: 0.016 }),
      materials.gold,
      'Lantern_GoldDiamond',
      [0, 0.26, 0.112],
    );
    addMesh(
      pillar,
      createDiamondGeometry({ width: 0.045, height: 0.065, thickness: 0.014 }),
      materials.blueGrey,
      'Lantern_BlueDiamond',
      [0, 0.26, 0.122],
    );

    addMesh(pillar, new THREE.BoxGeometry(0.19, 0.22, 0.012), materials.lanternGlass, 'Lantern_GlassFront', [0, 0.59, 0.112]);
    addMesh(pillar, new THREE.BoxGeometry(0.19, 0.22, 0.012), materials.lanternGlass, 'Lantern_GlassBack', [0, 0.59, -0.112]);
    const glassLeft = addMesh(pillar, new THREE.BoxGeometry(0.19, 0.22, 0.012), materials.lanternGlass, 'Lantern_GlassLeft', [-0.112, 0.59, 0]);
    glassLeft.rotation.y = Math.PI / 2;
    const glassRight = addMesh(pillar, new THREE.BoxGeometry(0.19, 0.22, 0.012), materials.lanternGlass, 'Lantern_GlassRight', [0.112, 0.59, 0]);
    glassRight.rotation.y = Math.PI / 2;

    const postOffsets = [
      [-0.105, -0.105],
      [0.105, -0.105],
      [-0.105, 0.105],
      [0.105, 0.105],
    ];
    postOffsets.forEach((offset, postIndex) => {
      addMesh(
        pillar,
        new THREE.BoxGeometry(0.03, 0.24, 0.03),
        materials.blueGrey,
        `Lantern_Mullion_${postIndex + 1}`,
        [offset[0], 0.59, offset[1]],
      );
    });

    addMesh(pillar, new THREE.BoxGeometry(0.3, 0.05, 0.3), materials.ivory, 'Lantern_CageCap', [0, 0.725, 0]);
    addMesh(pillar, new THREE.CylinderGeometry(0.235, 0.245, 0.028, 4), materials.gold, 'Lantern_RoofRing', [0, 0.755, 0]);

    const roof = addMesh(
      pillar,
      new THREE.CylinderGeometry(0.02, 0.235, 0.16, 4),
      materials.slate,
      'Lantern_Roof',
      [0, 0.835, 0],
    );
    roof.rotation.y = Math.PI / 4;

    addMesh(pillar, new THREE.SphereGeometry(0.03, 8, 6), materials.gold, 'Lantern_FinialBall', [0, 0.935, 0]);
    addMesh(pillar, new THREE.CylinderGeometry(0.008, 0.028, 0.06, 4), materials.gold, 'Lantern_FinialSpire', [0, 0.965, 0]);
  });
}

// ---------------------------------------------------------------------------
// Floating crystal
// ---------------------------------------------------------------------------
function buildCrystal(groups, materials) {
  const group = groups.crystal;
  const assembly = new THREE.Group();
  assembly.name = 'CrystalCore_Assembly';
  assembly.position.set(0, 1.92, 0.02);
  group.add(assembly);

  const upper = addMesh(
    assembly,
    new THREE.CylinderGeometry(0.015, 0.185, 0.21, 6),
    materials.crystal,
    'CrystalCore_UpperCone',
    [0, 0.205, 0],
  );
  upper.rotation.y = Math.PI / 6;

  const girdle = addMesh(
    assembly,
    new THREE.CylinderGeometry(0.185, 0.115, 0.24, 6),
    materials.crystal,
    'CrystalCore_Girdle',
    [0, -0.02, 0],
  );
  girdle.rotation.y = Math.PI / 6;

  const lower = addMesh(
    assembly,
    new THREE.CylinderGeometry(0.115, 0.015, 0.17, 6),
    materials.crystal,
    'CrystalCore_LowerCone',
    [0, -0.225, 0],
  );
  lower.rotation.y = Math.PI / 6;

  const core = addMesh(
    assembly,
    new THREE.OctahedronGeometry(0.085, 0),
    materials.crystalCore,
    'CrystalCore_InnerCore',
    [0, 0.01, 0],
  );
  core.rotation.y = Math.PI / 4;
  core.scale.set(1, 2.0, 1);

  const haloRing = addMesh(
    assembly,
    new THREE.TorusGeometry(0.245, 0.01, 4, 36),
    materials.waterBright,
    'CrystalCore_HaloRing',
    [0, 0.02, 0],
  );
  haloRing.rotation.x = -Math.PI / 2;

  const haloRingTilted = addMesh(
    assembly,
    new THREE.TorusGeometry(0.27, 0.008, 4, 36),
    materials.waterBright,
    'CrystalCore_HaloRingTilt',
    [0, -0.045, 0],
  );
  haloRingTilted.rotation.x = -Math.PI / 2 - 0.42;
  haloRingTilted.rotation.z = 0.25;
}

// ---------------------------------------------------------------------------
// Flowers around the base
// ---------------------------------------------------------------------------
function buildFlowers(groups, materials) {
  const group = groups.flowers;
  const clusters = [
    { angle: 0.18, radius: 1.47, y: 0.133, count: 2 },
    { angle: -0.18, radius: 1.47, y: 0.133, count: 2 },
    { angle: 0.42, radius: 1.44, y: 0.133, count: 3 },
    { angle: -0.42, radius: 1.44, y: 0.133, count: 3 },
    { angle: 1.62, radius: 1.345, y: 0.233, count: 2 },
    { angle: -1.62, radius: 1.345, y: 0.233, count: 2 },
    { angle: 2.75, radius: 1.6, y: 0.01, count: 2 },
    { angle: -2.75, radius: 1.6, y: 0.01, count: 2 },
  ];

  const petals = [];
  const centers = [];
  const stems = [];
  const leaves = [];

  clusters.forEach((cluster, clusterIndex) => {
    for (let flowerIndex = 0; flowerIndex < cluster.count; flowerIndex += 1) {
      const spread = flowerIndex - (cluster.count - 1) / 2;
      const angle = cluster.angle + spread * 0.11;
      const radius = cluster.radius + Math.abs(spread) * 0.045;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      const y = cluster.y + 0.045;
      const flowerAngle = angle + 1.1;

      stems.push({ position: [x, y - 0.025, z] });
      centers.push({ position: [x, y, z] });

      for (let petalIndex = 0; petalIndex < 5; petalIndex += 1) {
        const petalAngle = flowerAngle + (petalIndex / 5) * TAU;
        petals.push({
          position: [x + Math.sin(petalAngle) * 0.052, y + 0.006, z + Math.cos(petalAngle) * 0.052],
          rotation: [-0.34, petalAngle, 0],
          scale: 0.9 + ((clusterIndex + petalIndex) % 3) * 0.08,
          colorIndex: (clusterIndex + petalIndex) % 3,
        });
      }

      for (let leafIndex = 0; leafIndex < 2; leafIndex += 1) {
        const leafAngle = flowerAngle + Math.PI * 0.5 + leafIndex * Math.PI + 0.4;
        leaves.push({
          position: [x + Math.sin(leafAngle) * 0.075, y - 0.02, z + Math.cos(leafAngle) * 0.075],
          rotation: [0.1, leafAngle, -0.22],
          scale: 0.8 + leafIndex * 0.18,
        });
      }
    }
  });

  const petalGeometry = new THREE.SphereGeometry(0.05, 6, 4);
  petalGeometry.scale(1, 0.35, 1.6);
  const petalMesh = new THREE.InstancedMesh(petalGeometry, materials.petal, petals.length);
  petalMesh.name = 'FlowerBed_Petals';
  const petalColors = [new THREE.Color(0x8a90e6), new THREE.Color(0x6f77cf), new THREE.Color(0xa8b0f0)];
  const dummy = new THREE.Object3D();
  petals.forEach((petal, index) => {
    dummy.position.set(petal.position[0], petal.position[1], petal.position[2]);
    dummy.rotation.set(petal.rotation[0], petal.rotation[1], petal.rotation[2]);
    dummy.scale.setScalar(petal.scale);
    dummy.updateMatrix();
    petalMesh.setMatrixAt(index, dummy.matrix);
    petalMesh.setColorAt(index, petalColors[petal.colorIndex]);
  });
  petalMesh.instanceMatrix.needsUpdate = true;
  if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
  group.add(petalMesh);

  const centerMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.028, 0),
    materials.petalCenter,
    centers.length,
  );
  centerMesh.name = 'FlowerBed_Centers';
  centers.forEach((center, index) => {
    dummy.position.set(center.position[0], center.position[1], center.position[2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    centerMesh.setMatrixAt(index, dummy.matrix);
  });
  centerMesh.instanceMatrix.needsUpdate = true;
  group.add(centerMesh);

  const stemMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.008, 0.012, 0.06, 4),
    materials.stem,
    stems.length,
  );
  stemMesh.name = 'FlowerBed_Stems';
  stems.forEach((stem, index) => {
    dummy.position.set(stem.position[0], stem.position[1], stem.position[2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    stemMesh.setMatrixAt(index, dummy.matrix);
  });
  stemMesh.instanceMatrix.needsUpdate = true;
  group.add(stemMesh);

  const leafGeometry = new THREE.SphereGeometry(0.06, 5, 3);
  leafGeometry.scale(1, 0.16, 0.85);
  const leafMesh = new THREE.InstancedMesh(leafGeometry, materials.leaf, leaves.length);
  leafMesh.name = 'FlowerBed_Leaves';
  leaves.forEach((leaf, index) => {
    dummy.position.set(leaf.position[0], leaf.position[1], leaf.position[2]);
    dummy.rotation.set(leaf.rotation[0], leaf.rotation[1], leaf.rotation[2]);
    dummy.scale.setScalar(leaf.scale);
    dummy.updateMatrix();
    leafMesh.setMatrixAt(index, dummy.matrix);
  });
  leafMesh.instanceMatrix.needsUpdate = true;
  group.add(leafMesh);
}

// ---------------------------------------------------------------------------
// Magic motes
// ---------------------------------------------------------------------------
function buildMotes(groups, materials) {
  const group = groups.motes;
  const count = 46;
  const moteMesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.014, 0),
    materials.mote,
    count,
  );
  moteMesh.name = 'MagicMotes_Instances';

  let seed = 20260101;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const dummy = new THREE.Object3D();
  for (let index = 0; index < count; index += 1) {
    if (index < 30) {
      const angle = random() * TAU;
      const radius = 0.16 + random() * 0.32;
      const y = 1.6 + random() * 0.66;
      dummy.position.set(Math.cos(angle) * radius, y, 0.02 + Math.sin(angle) * radius);
    } else {
      const angle = random() * TAU;
      const radius = 0.24 + random() * 0.78;
      const y = 0.67 + random() * 0.3;
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    }
    dummy.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
    dummy.scale.setScalar(0.55 + random() * 0.85);
    dummy.updateMatrix();
    moteMesh.setMatrixAt(index, dummy.matrix);
  }
  moteMesh.instanceMatrix.needsUpdate = true;
  group.add(moteMesh);
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------
module.exports = function previewModule(moduleRoot, runtime) {
  const helpers = runtime.helpers;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'MoonSpringFountain';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const materials = createMaterials();
  const groups = {
    base: new THREE.Group(),
    basin: new THREE.Group(),
    water: new THREE.Group(),
    canopy: new THREE.Group(),
    crystal: new THREE.Group(),
    lanterns: new THREE.Group(),
    flowers: new THREE.Group(),
    motes: new THREE.Group(),
  };
  groups.base.name = 'BasePlatform';
  groups.basin.name = 'BasinWall';
  groups.water.name = 'WaterFeature';
  groups.canopy.name = 'CanopyFrame';
  groups.crystal.name = 'CrystalCore';
  groups.lanterns.name = 'LanternPillars';
  groups.flowers.name = 'FlowerBed';
  groups.motes.name = 'MagicMotes';

  Object.keys(groups).forEach((key) => {
    root.add(groups[key]);
  });

  buildBase(groups, materials);
  buildBasinWall(groups, materials);
  buildWater(groups, materials);
  buildCanopy(groups, materials);
  buildLanterns(groups, materials);
  buildCrystal(groups, materials);
  buildFlowers(groups, materials);
  buildMotes(groups, materials);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  runtime.logger.info('Moon Spring fountain built from ASSET_BRIEF');
};
