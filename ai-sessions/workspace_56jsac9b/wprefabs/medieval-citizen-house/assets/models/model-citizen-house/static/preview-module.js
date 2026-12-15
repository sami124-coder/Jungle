let THREE_LIB = null;
try {
  THREE_LIB = require('three');
} catch (error) {
  THREE_LIB = null;
}

let T = null;

const COLORS = {
  stoneLight: 0xe9dfc8,
  stone: 0xded2b7,
  stoneMid: 0xcfc0a0,
  stoneDark: 0xb9a884,
  mortar: 0x9f927a,
  plaster: 0xefe7d6,
  plasterWarm: 0xe7dcc6,
  woodDark: 0x3e2a1e,
  woodMid: 0x6b4429,
  woodWarm: 0x8a5a32,
  woodLight: 0xa97845,
  gold: 0xc9a227,
  goldBright: 0xe3c04b,
  iron: 0x26262b,
  copper: 0xa9623c,
  roofBlue: 0x1f2e63,
  roofBlueLight: 0x2b3f7e,
  roofBlueDark: 0x16224c,
  fabricBlue: 0x33518f,
  fabricNavy: 0x22345f,
  fabricCream: 0xd8cbb0,
  fabricGrey: 0x9e9c93,
  glass: 0xc7dcea,
  glassWarm: 0xf3c578,
  lanternGlow: 0xffd79a,
  fire: 0xff8b2e,
  ember: 0xff5a1f,
  leaf: 0x3f6b3a,
  leafDark: 0x2c4f2c,
  flowerBlue: 0x4c6fc8,
  flowerPurple: 0x7a5ba8,
  flowerWhite: 0xe8e1f2,
  ceramic: 0xd9d2c4,
  soil: 0x3a2b1e,
  rugBlue: 0x2c4478,
  rugCream: 0xc9b98f,
  paper: 0xe8dfc8,
  wax: 0xf0e4c2,
  water: 0x6e9db0,
  black: 0x1a1a1c
};

const MAT = {};

const DIM = {
  outHalfX: 5.2,
  outHalfZ: 4.0,
  inHalfX: 4.9,
  inHalfZ: 3.7,
  wallT: 0.3,
  innerT: 0.16,
  floor2: 3.25,
  slabT: 0.3,
  ceil1: 2.95,
  wallTop: 6.5,
  ceil2: 6.2,
  ridge: 9.3,
  eave: 6.5,
  roofAngle: Math.atan2(2.8, 5.65),
  roofRun: Math.hypot(2.8, 5.65),
  stair: {
    x0: 3.55,
    x1: 4.9,
    zStart: 1.65,
    zEnd: -2.55,
    steps: 18,
    rises: 18,
    rise: 3.25 / 18,
    tread: 4.2 / 18,
    width: 1.35
  }
};

const ASSET_BRIEF = {
  identity: {
    objectClass: 'two-storey medieval fantasy citizen house with fully walkable interior',
    confidence: 1,
    assumptions: [
      'Unit is metre, +Y up, semantic front +Z, entrance at world Y=0',
      'Instance will be scaled to 0.7 for the 0.84m player',
      'No religious symbols; gold decoration is leaf and scroll motifs'
    ]
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: [
      'ExteriorShell',
      'GableRoof',
      'Balcony',
      'Chimney',
      'EntranceSteps'
    ],
    proportions: '10.4m wide x 8.0m deep, eaves 6.5m, ridge 9.3m, two 2.95m storeys',
    identityCues: [
      'cream stone walls',
      'deep royal blue tiled roof',
      'arched windows and arched main door',
      'stone balcony with balustrade',
      'wisteria and blue purple flower boxes',
      'warm lanterns',
      'timber gable truss'
    ]
  },
  parts: [
    {
      id: 'ExteriorShell',
      level: 'macro',
      role: 'two-storey stone envelope with real door and window openings',
      geometryStrategy: 'extruded wall panels with arched holes, real reveals and sills',
      materialRole: 'stoneLight'
    },
    {
      id: 'InteriorPartitions',
      level: 'macro',
      role: 'room separation and three-dimensional circulation',
      geometryStrategy: 'panel walls with full-height door openings',
      materialRole: 'plaster'
    },
    {
      id: 'FloorsAndStairs',
      level: 'macro',
      role: 'walkable storeys, stairwell opening and 18-riser stair',
      geometryStrategy: 'slab segments, merged floor tiles/planks, tread and riser boxes',
      materialRole: 'woodWarm'
    },
    {
      id: 'GableRoof',
      level: 'macro',
      role: 'royal blue roof silhouette and weather envelope',
      geometryStrategy: 'two sloped slabs, merged tile rows and seams, ridge caps',
      materialRole: 'roofBlue'
    },
    {
      id: 'BalconyAndChimney',
      level: 'macro',
      role: 'front balcony, balustrade, stone chimney and entrance steps',
      geometryStrategy: 'slab, corbels, merged balusters, stone shaft, step boxes',
      materialRole: 'stone'
    },
    {
      id: 'WindowAndDoorJoinery',
      level: 'meso',
      role: 'arched frames, glass, mullions, open door leaves and thresholds',
      geometryStrategy: 'arch bands, arched glass panels, wood bars, hinged leaf groups',
      materialRole: 'woodDark'
    },
    {
      id: 'FacadeDetails',
      level: 'meso',
      role: 'quoins, string courses, gable truss, lanterns and flower boxes',
      geometryStrategy: 'merged stone blocks, timber beams, emissive lantern panes',
      materialRole: 'gold'
    },
    {
      id: 'InteriorFurnishings',
      level: 'meso',
      role: 'independent furniture objects for living, dining, kitchen, storage, bedrooms and landing',
      geometryStrategy: 'each major item is its own Pivot group built from shared dimension helpers',
      materialRole: 'woodMid'
    }
  ],
  materialRoles: {
    stoneLight: 'cream stone exterior',
    plaster: 'warm interior plaster',
    woodDark: 'structural timber and door joinery',
    woodMid: 'furniture frames',
    roofBlue: 'royal blue roof tiles',
    gold: 'small warm metal accents',
    glassWarm: 'lit window glass',
    lanternGlow: 'emissive lantern and fire glow'
  },
  detailBudget: {
    must: [
      'real central door opening',
      'real window openings with glass',
      'interior stair to second floor',
      'stone balcony',
      'blue tiled gable roof',
      'chimney',
      'flower boxes and wisteria',
      'all listed furniture'
    ],
    optional: ['small stone relief blocks', 'extra books and tabletop clutter']
  }
};

function createMaterials() {
  const standard = (name, color, roughness, metalness, extra) => {
    const material = new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      side: T.FrontSide,
      ...(extra || {})
    });
    material.name = name;
    return material;
  };

  MAT.stoneLight = standard('stoneLight', COLORS.stoneLight, 0.9, 0.02);
  MAT.stone = standard('stone', COLORS.stone, 0.92, 0.02);
  MAT.stoneMid = standard('stoneMid', COLORS.stoneMid, 0.94, 0.02);
  MAT.stoneDark = standard('stoneDark', COLORS.stoneDark, 0.95, 0.02);
  MAT.mortar = standard('mortar', COLORS.mortar, 0.98, 0);
  MAT.plaster = standard('plaster', COLORS.plaster, 0.96, 0);
  MAT.plasterWarm = standard('plasterWarm', COLORS.plasterWarm, 0.96, 0);
  MAT.woodDark = standard('woodDark', COLORS.woodDark, 0.82, 0.03);
  MAT.woodMid = standard('woodMid', COLORS.woodMid, 0.8, 0.03);
  MAT.woodWarm = standard('woodWarm', COLORS.woodWarm, 0.76, 0.03);
  MAT.woodLight = standard('woodLight', COLORS.woodLight, 0.74, 0.02);
  MAT.gold = standard('gold', COLORS.gold, 0.32, 0.85);
  MAT.goldBright = standard('goldBright', COLORS.goldBright, 0.28, 0.8);
  MAT.iron = standard('iron', COLORS.iron, 0.52, 0.65);
  MAT.copper = standard('copper', COLORS.copper, 0.4, 0.7);
  MAT.roofBlue = standard('roofBlue', COLORS.roofBlue, 0.58, 0.12);
  MAT.roofBlueLight = standard('roofBlueLight', COLORS.roofBlueLight, 0.55, 0.12);
  MAT.roofBlueDark = standard('roofBlueDark', COLORS.roofBlueDark, 0.62, 0.1);
  MAT.fabricBlue = standard('fabricBlue', COLORS.fabricBlue, 0.95, 0);
  MAT.fabricNavy = standard('fabricNavy', COLORS.fabricNavy, 0.95, 0);
  MAT.fabricCream = standard('fabricCream', COLORS.fabricCream, 0.96, 0);
  MAT.fabricGrey = standard('fabricGrey', COLORS.fabricGrey, 0.96, 0);
  MAT.lampShade = standard('lampShade', 0xf2dfb8, 0.9, 0, {
    emissive: new T.Color(0xffb45c),
    emissiveIntensity: 0.55
  });
  MAT.glass = standard('glass', COLORS.glass, 0.06, 0.08, {
    transparent: true,
    opacity: 0.24,
    depthWrite: false
  });
  MAT.glassWarm = standard('glassWarm', COLORS.glassWarm, 0.18, 0.02, {
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    emissive: new T.Color(0xf0a244),
    emissiveIntensity: 0.75
  });
  MAT.lanternGlow = standard('lanternGlow', COLORS.lanternGlow, 0.35, 0.05, {
    emissive: new T.Color(0xffb45c),
    emissiveIntensity: 2.2
  });
  MAT.fire = standard('fire', COLORS.fire, 0.5, 0, {
    emissive: new T.Color(0xff7c22),
    emissiveIntensity: 2.6
  });
  MAT.ember = standard('ember', COLORS.ember, 0.6, 0, {
    emissive: new T.Color(0xff4b13),
    emissiveIntensity: 1.6
  });
  MAT.leaf = standard('leaf', COLORS.leaf, 0.9, 0);
  MAT.leafDark = standard('leafDark', COLORS.leafDark, 0.92, 0);
  MAT.flowerBlue = standard('flowerBlue', COLORS.flowerBlue, 0.85, 0);
  MAT.flowerPurple = standard('flowerPurple', COLORS.flowerPurple, 0.85, 0);
  MAT.flowerWhite = standard('flowerWhite', COLORS.flowerWhite, 0.85, 0);
  MAT.ceramic = standard('ceramic', COLORS.ceramic, 0.4, 0.05);
  MAT.soil = standard('soil', COLORS.soil, 1, 0);
  MAT.rugBlue = standard('rugBlue', COLORS.rugBlue, 0.98, 0);
  MAT.rugCream = standard('rugCream', COLORS.rugCream, 0.98, 0);
  MAT.paper = standard('paper', COLORS.paper, 0.95, 0);
  MAT.wax = standard('wax', COLORS.wax, 0.8, 0);
  MAT.water = standard('water', COLORS.water, 0.2, 0.1);
  MAT.black = standard('black', COLORS.black, 0.7, 0.1);
}

function box(parent, name, w, h, d, material, x, y, z, ry, rx, rz) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  mesh.rotation.set(rx || 0, ry || 0, rz || 0);
  parent.add(mesh);
  return mesh;
}

function cyl(parent, name, rTop, rBottom, height, material, x, y, z, segments, rx, ry, rz) {
  const mesh = new T.Mesh(new T.CylinderGeometry(rTop, rBottom, height, segments || 14, 1, false), material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  mesh.rotation.set(rx || 0, ry || 0, rz || 0);
  parent.add(mesh);
  return mesh;
}

function sphere(parent, name, radius, material, x, y, z, widthSegments, heightSegments) {
  const mesh = new T.Mesh(new T.SphereGeometry(radius, widthSegments || 16, heightSegments || 10), material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  parent.add(mesh);
  return mesh;
}

function group(parent, name, x, y, z, ry) {
  const node = new T.Group();
  node.name = name;
  node.position.set(x || 0, y || 0, z || 0);
  node.rotation.y = ry || 0;
  parent.add(node);
  return node;
}

function mergeParts(parts) {
  const positions = [];
  const normals = [];
  const matrix = new T.Matrix4();
  const quaternion = new T.Quaternion();
  const euler = new T.Euler();
  const origin = new T.Vector3();
  const scale = new T.Vector3();

  parts.forEach((part) => {
    let geometry;
    if (part.geometry.index) {
      geometry = part.geometry.toNonIndexed();
    } else {
      geometry = part.geometry.clone();
    }
    if (part.matrix) {
      matrix.copy(part.matrix);
    } else {
      euler.set(
        (part.rotation && part.rotation[0]) || 0,
        (part.rotation && part.rotation[1]) || 0,
        (part.rotation && part.rotation[2]) || 0
      );
      quaternion.setFromEuler(euler);
      origin.set(
        (part.position && part.position[0]) || 0,
        (part.position && part.position[1]) || 0,
        (part.position && part.position[2]) || 0
      );
      scale.set(
        (part.scale && part.scale[0]) || 1,
        (part.scale && part.scale[1]) || 1,
        (part.scale && part.scale[2]) || 1
      );
      matrix.compose(origin, quaternion, scale);
    }
    geometry.applyMatrix4(matrix);

    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    for (let i = 0; i < position.count; i += 1) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      if (normal) {
        normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      } else {
        normals.push(0, 1, 0);
      }
    }
    geometry.dispose();
  });

  const merged = new T.BufferGeometry();
  merged.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  merged.computeBoundingSphere();
  return merged;
}

function mergedBoxes(parent, name, material, boxes) {
  const parts = boxes.map((item) => ({
    geometry: new T.BoxGeometry(item.w, item.h, item.d),
    position: [item.x || 0, item.y || 0, item.z || 0],
    rotation: [item.rx || 0, item.ry || 0, item.rz || 0]
  }));
  const mesh = new T.Mesh(mergeParts(parts), material);
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function mergedSpheres(parent, name, material, spheres) {
  const parts = spheres.map((item) => ({
    geometry: new T.SphereGeometry(item.r, item.ws || 8, item.hs || 6),
    position: [item.x || 0, item.y || 0, item.z || 0],
    scale: item.scale || [1, 1, 1]
  }));
  const mesh = new T.Mesh(mergeParts(parts), material);
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function mergedCylinders(parent, name, material, cylinders) {
  const parts = cylinders.map((item) => ({
    geometry: new T.CylinderGeometry(item.rt, item.rb, item.h, item.seg || 8, 1, false),
    position: [item.x || 0, item.y || 0, item.z || 0],
    rotation: [item.rx || 0, item.ry || 0, item.rz || 0]
  }));
  const mesh = new T.Mesh(mergeParts(parts), material);
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function tubeBetween(parent, name, from, to, radius, material, segments) {
  const start = new T.Vector3(from[0], from[1], from[2]);
  const end = new T.Vector3(to[0], to[1], to[2]);
  const direction = new T.Vector3().subVectors(end, start);
  const length = direction.length();
  const mesh = new T.Mesh(
    new T.CylinderGeometry(radius, radius, length, segments || 8, 1, false),
    material
  );
  mesh.name = name;
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
  parent.add(mesh);
  return mesh;
}

function archShape(width, height) {
  const radius = width / 2;
  const spring = height - radius;
  const shape = new T.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(-width / 2, spring);
  shape.absarc(0, spring, radius, Math.PI, 0, true);
  shape.lineTo(width / 2, 0);
  shape.closePath();
  return shape;
}

function archPanelGeometry(width, height, thickness) {
  const geometry = new T.ExtrudeGeometry(archShape(width, height), {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 16
  });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

function archBandGeometry(width, height, band, depth) {
  const radius = width / 2;
  const spring = height - radius;
  const outer = radius + band;
  const shape = new T.Shape();
  shape.moveTo(-outer, spring);
  shape.absarc(0, spring, outer, Math.PI, 0, true);
  shape.lineTo(radius, spring);
  shape.absarc(0, spring, radius, 0, Math.PI, false);
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 18
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function makeHole(cx, bottom, width, height, arched) {
  const path = new T.Path();
  const left = cx - width / 2;
  const right = cx + width / 2;
  const top = bottom + height;
  if (arched) {
    const radius = width / 2;
    const spring = top - radius;
    path.moveTo(left, bottom);
    path.lineTo(left, spring);
    path.absarc(cx, spring, radius, Math.PI, 0, true);
    path.lineTo(right, bottom);
    path.closePath();
  } else {
    path.moveTo(left, bottom);
    path.lineTo(left, top);
    path.lineTo(right, top);
    path.lineTo(right, bottom);
    path.closePath();
  }
  return path;
}

function wallGeometry(width, height, thickness, holes) {
  const shape = new T.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  (holes || []).forEach((hole) => {
    shape.holes.push(makeHole(hole.cx, hole.bottom || 0, hole.w, hole.h, hole.arch !== false));
  });
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 20
  });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

function createFace(parent, name, options) {
  const face = group(parent, name, options.x || 0, options.y || 0, options.z || 0, options.ry || 0);
  const mesh = new T.Mesh(
    wallGeometry(options.width, options.height, options.thickness, options.holes),
    options.material
  );
  mesh.name = name + '_Panel';
  face.add(mesh);
  return face;
}

function addArchWindow(face, name, options) {
  const node = group(face, name, options.cx, options.bottom, options.z || 0);
  const width = options.w;
  const height = options.h;
  const band = options.band || 0.1;
  const wallT = options.wallT || DIM.wallT;

  const glass = new T.Mesh(archPanelGeometry(width - 0.06, height - 0.06, 0.02), options.warm ? MAT.glassWarm : MAT.glass);
  glass.name = name + '_Glass';
  glass.position.y = 0.03;
  node.add(glass);

  const archTrim = new T.Mesh(archBandGeometry(width, height, band, wallT + 0.06), options.stoneTrim || MAT.stoneLight);
  archTrim.name = name + '_ArchReveal';
  node.add(archTrim);

  const jambMaterial = options.jambMaterial || MAT.stoneLight;
  box(node, name + '_JambL', band, height - width / 2, wallT + 0.06, jambMaterial, -width / 2 - band / 2, (height - width / 2) / 2, 0);
  box(node, name + '_JambR', band, height - width / 2, wallT + 0.06, jambMaterial, width / 2 + band / 2, (height - width / 2) / 2, 0);

  const mullionMaterial = options.mullionMaterial || MAT.woodDark;
  const barDepth = 0.07;
  const spring = height - width / 2;
  box(node, name + '_MullionL', 0.045, spring, barDepth, mullionMaterial, -width / 4, spring / 2 + 0.03, 0.02);
  box(node, name + '_MullionR', 0.045, spring, barDepth, mullionMaterial, width / 4, spring / 2 + 0.03, 0.02);
  box(node, name + '_MullionH', width - 0.1, 0.055, barDepth, mullionMaterial, 0, spring, 0.02);

  box(node, name + '_Sill', width + 0.42, 0.1, wallT + 0.28, options.sillMaterial || MAT.stoneLight, 0, -0.05, 0.04);
  box(node, name + '_InnerBoard', width + 0.12, 0.05, 0.22, MAT.woodMid, 0, -0.02, -wallT / 2 - 0.09);

  if (options.keystone) {
    box(node, name + '_Keystone', 0.16, 0.3, wallT + 0.1, options.stoneTrim || MAT.stoneLight, 0, height - 0.02, 0.02);
  }

  return node;
}

function addArchSurround(face, name, options) {
  const node = group(face, name, options.cx, options.bottom, options.z || 0);
  const width = options.w;
  const height = options.h;
  const band = options.band || 0.12;
  const wallT = options.wallT || DIM.wallT;
  const material = options.stoneTrim || MAT.stoneLight;

  const archTrim = new T.Mesh(archBandGeometry(width, height, band, wallT + 0.06), material);
  archTrim.name = name + '_ArchReveal';
  node.add(archTrim);
  box(node, name + '_JambL', band, height - width / 2, wallT + 0.06, material, -width / 2 - band / 2, (height - width / 2) / 2, 0);
  box(node, name + '_JambR', band, height - width / 2, wallT + 0.06, material, width / 2 + band / 2, (height - width / 2) / 2, 0);
  if (options.keystone) {
    box(node, name + '_Keystone', 0.17, 0.3, wallT + 0.12, material, 0, height - 0.02, 0.02);
  }
  if (options.sill) {
    box(node, name + '_Sill', width + 0.4, 0.1, wallT + 0.28, material, 0, -0.05, 0.04);
  }
  return node;
}

function addDoorLeaf(parent, name, options) {
  const pivot = group(parent, name + '_Pivot', options.hingeX, options.bottom || 0, options.z || 0);
  pivot.rotation.y = options.openAngle || 0;
  const leafWidth = options.w;
  const leafHeight = options.h;
  const arched = options.arched !== false;
  let leafGeometry;
  if (arched) {
    leafGeometry = archPanelGeometry(leafWidth, leafHeight, options.t || 0.07);
  } else {
    leafGeometry = new T.BoxGeometry(leafWidth, leafHeight, options.t || 0.07);
    leafGeometry.translate(0, leafHeight / 2, 0);
  }
  const leaf = new T.Mesh(leafGeometry, options.material || MAT.woodMid);
  leaf.name = name + '_Leaf';
  leaf.position.x = options.direction * leafWidth / 2;
  pivot.add(leaf);

  const plankCount = Math.max(2, Math.round(leafWidth / 0.18));
  const plankHeight = arched
    ? Math.max(0.4, leafHeight - leafWidth / 2 - 0.12)
    : leafHeight - 0.18;
  const planks = [];
  for (let i = 0; i < plankCount; i += 1) {
    const x = -leafWidth / 2 + (i + 0.5) * (leafWidth / plankCount);
    planks.push({
      w: leafWidth / plankCount - 0.018,
      h: plankHeight,
      d: 0.015,
      x: x,
      y: plankHeight / 2 + 0.06,
      z: 0.045
    });
  }
  const panels = new T.Mesh(mergeParts(planks.map((p) => ({
    geometry: new T.BoxGeometry(p.w, p.h, p.d),
    position: [p.x, p.y, p.z]
  }))), options.plankMaterial || MAT.woodDark);
  panels.name = name + '_Planks';
  leaf.add(panels);

  const handleX = options.direction * (leafWidth - 0.18);
  sphere(pivot, name + '_Handle', 0.055, MAT.goldBright, handleX, leafHeight * 0.52, 0.07, 12, 8);
  sphere(pivot, name + '_HandleInner', 0.05, MAT.goldBright, handleX, leafHeight * 0.52, -0.07, 12, 8);
  box(pivot, name + '_HingeTop', 0.07, 0.12, 0.1, MAT.iron, options.direction * 0.04, leafHeight * 0.78, 0);
  box(pivot, name + '_HingeBottom', 0.07, 0.12, 0.1, MAT.iron, options.direction * 0.04, leafHeight * 0.2, 0);
  return pivot;
}

function addDoorway(face, name, options) {
  const node = group(face, name, options.cx, options.bottom || 0, options.z || 0);
  const width = options.w;
  const height = options.h;
  const arched = options.arch !== false;
  const wallT = options.wallT || DIM.innerT;

  if (arched) {
    const band = options.band || 0.11;
    const archTrim = new T.Mesh(archBandGeometry(width, height, band, wallT + 0.04), options.trimMaterial || MAT.woodDark);
    archTrim.name = name + '_ArchTrim';
    node.add(archTrim);
    box(node, name + '_JambL', band, height - width / 2, wallT + 0.04, options.trimMaterial || MAT.woodDark, -width / 2 - band / 2, (height - width / 2) / 2, 0);
    box(node, name + '_JambR', band, height - width / 2, wallT + 0.04, options.trimMaterial || MAT.woodDark, width / 2 + band / 2, (height - width / 2) / 2, 0);
  } else {
    box(node, name + '_JambL', 0.09, height, wallT + 0.04, options.trimMaterial || MAT.woodDark, -width / 2 - 0.045, height / 2, 0);
    box(node, name + '_JambR', 0.09, height, wallT + 0.04, options.trimMaterial || MAT.woodDark, width / 2 + 0.045, height / 2, 0);
    box(node, name + '_Lintel', width + 0.18, 0.1, wallT + 0.04, options.trimMaterial || MAT.woodDark, 0, height + 0.05, 0);
  }
  box(node, name + '_Threshold', width, 0.025, wallT + 0.12, MAT.stoneMid, 0, 0.0125, 0);

  if (options.leaf !== false) {
    addDoorLeaf(node, name + '_Door', {
      hingeX: -width / 2 + 0.02,
      direction: 1,
      bottom: 0.02,
      z: -wallT / 2 + 0.04,
      w: width - 0.08,
      h: height - 0.06,
      openAngle: options.openAngle === undefined ? 1.83 : options.openAngle,
      arched: arched,
      material: options.leafMaterial || MAT.woodMid
    });
  }
  return node;
}

function addBalusterRail(parent, name, options) {
  const node = group(parent, name, 0, 0, 0);
  const x0 = options.x0;
  const z0 = options.z0;
  const x1 = options.x1;
  const z1 = options.z1;
  const baseY = options.baseY;
  const height = options.height || 1.0;
  const railMaterial = options.railMaterial || MAT.woodDark;
  const balusterMaterial = options.balusterMaterial || MAT.stoneLight;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  const balusterCount = Math.max(2, Math.round(length / 0.16));
  const balusters = [];
  for (let i = 0; i <= balusterCount; i += 1) {
    const t = i / balusterCount;
    balusters.push({
      rt: 0.032,
      rb: 0.042,
      h: height - 0.1,
      x: x0 + dx * t,
      y: baseY + (height - 0.1) / 2,
      z: z0 + dz * t,
      seg: 8
    });
  }
  mergedCylinders(node, name + '_Balusters', balusterMaterial, balusters);
  box(node, name + '_BottomRail', 0.12, 0.09, length, railMaterial, (x0 + x1) / 2, baseY + 0.045, (z0 + z1) / 2, angle);
  box(node, name + '_TopRail', 0.16, 0.1, length, railMaterial, (x0 + x1) / 2, baseY + height - 0.05, (z0 + z1) / 2, angle);
  const postMaterial = options.postMaterial || MAT.stoneLight;
  box(node, name + '_PostA', 0.16, height, 0.16, postMaterial, x0, baseY + height / 2, z0);
  box(node, name + '_PostB', 0.16, height, 0.16, postMaterial, x1, baseY + height / 2, z1);
  return node;
}

function addLantern(parent, name, x, y, z, ry) {
  const node = group(parent, name, x, y, z, ry || 0);
  box(node, name + '_Bracket', 0.08, 0.08, 0.36, MAT.iron, 0, 0.18, -0.18);
  box(node, name + '_BracketTop', 0.06, 0.34, 0.06, MAT.iron, 0, 0.02, -0.34);
  torus(node, name + '_Scroll', 0.11, 0.018, MAT.iron, 0, 0.06, -0.3, Math.PI / 2);
  box(node, name + '_Cap', 0.32, 0.06, 0.32, MAT.iron, 0, 0.36, 0);
  const cone = new T.Mesh(new T.ConeGeometry(0.22, 0.18, 4), MAT.iron);
  cone.name = name + '_Roof';
  cone.position.set(0, 0.48, 0);
  cone.rotation.y = Math.PI / 4;
  node.add(cone);
  sphere(node, name + '_Finial', 0.035, MAT.goldBright, 0, 0.6, 0, 10, 8);
  box(node, name + '_Glow', 0.2, 0.28, 0.2, MAT.lanternGlow, 0, 0.17, 0);
  box(node, name + '_GlassFront', 0.24, 0.3, 0.015, MAT.glassWarm, 0, 0.18, 0.12);
  box(node, name + '_GlassBack', 0.24, 0.3, 0.015, MAT.glassWarm, 0, 0.18, -0.12);
  box(node, name + '_GlassLeft', 0.015, 0.3, 0.24, MAT.glassWarm, -0.12, 0.18, 0);
  box(node, name + '_GlassRight', 0.015, 0.3, 0.24, MAT.glassWarm, 0.12, 0.18, 0);
  box(node, name + '_Bar', 0.035, 0.32, 0.035, MAT.iron, 0, 0.18, 0.135);
  return node;
}

function torus(parent, name, radius, tube, material, x, y, z, rx, ry, rz) {
  const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 6, 18), material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  mesh.rotation.set(rx || 0, ry || 0, rz || 0);
  parent.add(mesh);
  return mesh;
}

function tiledFloor(parent, name, x0, x1, z0, z1, topY, options) {
  const settings = options || {};
  const tile = settings.tile || 0.62;
  const gap = settings.gap || 0.035;
  const base = box(parent, name + '_Base', x1 - x0, 0.01, z1 - z0, MAT.mortar, (x0 + x1) / 2, topY - 0.015, (z0 + z1) / 2);
  base.name = name + '_Base';
  const tilesA = [];
  const tilesB = [];
  let row = 0;
  for (let z = z0 + gap; z + tile <= z1 - gap + 0.001; z += tile + gap) {
    let col = 0;
    for (let x = x0 + gap; x + tile <= x1 - gap + 0.001; x += tile + gap) {
      const item = {
        w: tile,
        h: 0.012,
        d: tile,
        x: x + tile / 2,
        y: topY - 0.006,
        z: z + tile / 2
      };
      if ((row + col) % 2 === 0) {
        tilesA.push(item);
      } else {
        tilesB.push(item);
      }
      col += 1;
    }
    row += 1;
  }
  if (tilesA.length) mergedBoxes(parent, name + '_TilesA', settings.materialA || MAT.stone, tilesA);
  if (tilesB.length) mergedBoxes(parent, name + '_TilesB', settings.materialB || MAT.stoneMid, tilesB);
}

function plankFloor(parent, name, x0, x1, z0, z1, topY, options) {
  const settings = options || {};
  const board = settings.width || 0.15;
  const gap = 0.008;
  const base = box(parent, name + '_Base', x1 - x0, 0.01, z1 - z0, MAT.woodDark, (x0 + x1) / 2, topY - 0.016, (z0 + z1) / 2);
  base.name = name + '_Base';
  const planksA = [];
  const planksB = [];
  let index = 0;
  for (let x = x0 + gap; x + board <= x1 - gap + 0.001; x += board + gap) {
    const item = {
      w: board,
      h: 0.012,
      d: z1 - z0 - gap * 2,
      x: x + board / 2,
      y: topY - 0.006,
      z: (z0 + z1) / 2
    };
    if (index % 2 === 0) {
      planksA.push(item);
    } else {
      planksB.push(item);
    }
    index += 1;
  }
  if (planksA.length) mergedBoxes(parent, name + '_PlanksA', settings.materialA || MAT.woodWarm, planksA);
  if (planksB.length) mergedBoxes(parent, name + '_PlanksB', settings.materialB || MAT.woodLight, planksB);
}

function addCeilingBeams(parent, name, x0, x1, z0, z1, y, options) {
  const settings = options || {};
  const beams = [];
  const count = settings.count || 3;
  const axis = settings.axis || 'x';
  for (let i = 1; i <= count; i += 1) {
    const t = i / (count + 1);
    if (axis === 'x') {
      beams.push({
        w: x1 - x0,
        h: 0.18,
        d: 0.16,
        x: (x0 + x1) / 2,
        y: y,
        z: z0 + (z1 - z0) * t
      });
    } else {
      beams.push({
        w: 0.16,
        h: 0.18,
        d: z1 - z0,
        x: x0 + (x1 - x0) * t,
        y: y,
        z: (z0 + z1) / 2
      });
    }
  }
  mergedBoxes(parent, name + '_Beams', MAT.woodDark, beams);
}

function buildExteriorWalls(root) {
  const walls = group(root, 'ExteriorWalls');

  const front = createFace(walls, 'FrontWall', {
    x: 0, y: 0, z: 3.85, ry: 0,
    width: 10.4, height: DIM.wallTop, thickness: DIM.wallT,
    material: MAT.stoneLight,
    holes: [
      { cx: 0, bottom: 0, w: 1.45, h: 2.35, arch: true },
      { cx: -3.2, bottom: 0.9, w: 1.3, h: 1.7, arch: true },
      { cx: 2.6, bottom: 0.9, w: 1.3, h: 1.7, arch: true },
      { cx: -3.1, bottom: 4.2, w: 1.35, h: 1.75, arch: true },
      { cx: 0.5, bottom: 3.25, w: 1.25, h: 2.3, arch: true }
    ]
  });

  const back = createFace(walls, 'BackWall', {
    x: 0, y: 0, z: -3.85, ry: Math.PI,
    width: 10.4, height: DIM.wallTop, thickness: DIM.wallT,
    material: MAT.stoneLight,
    holes: [
      { cx: 3.0, bottom: 0.95, w: 1.15, h: 1.5, arch: true },
      { cx: -1.1, bottom: 1.15, w: 1.1, h: 1.3, arch: true },
      { cx: 3.1, bottom: 4.2, w: 1.05, h: 1.4, arch: true },
      { cx: -1.6, bottom: 4.25, w: 0.95, h: 1.35, arch: true }
    ]
  });

  const west = createFace(walls, 'WestWall', {
    x: -5.05, y: 0, z: 0, ry: -Math.PI / 2,
    width: 8.0, height: DIM.wallTop, thickness: DIM.wallT,
    material: MAT.stoneLight,
    holes: [
      { cx: 3.1, bottom: 0.9, w: 1.05, h: 1.55, arch: true },
      { cx: -2.4, bottom: 0.9, w: 1.05, h: 1.55, arch: true },
      { cx: 2.4, bottom: 4.15, w: 1.1, h: 1.55, arch: true }
    ]
  });

  const east = createFace(walls, 'EastWall', {
    x: 5.05, y: 0, z: 0, ry: Math.PI / 2,
    width: 8.0, height: DIM.wallTop, thickness: DIM.wallT,
    material: MAT.stoneLight,
    holes: [
      { cx: 0.8, bottom: 1.85, w: 0.8, h: 1.0, arch: true },
      { cx: 0.8, bottom: 4.2, w: 0.8, h: 1.05, arch: true }
    ]
  });

  addArchSurround(front, 'FrontDoorOpening', {
    cx: 0, bottom: 0, w: 1.45, h: 2.35, band: 0.14, wallT: DIM.wallT,
    stoneTrim: MAT.stoneMid, keystone: true
  });
  addArchWindow(front, 'FrontLivingWindow', {
    cx: -3.2, bottom: 0.9, w: 1.3, h: 1.7, band: 0.1, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true, keystone: true
  });
  addArchWindow(front, 'FrontKitchenWindow', {
    cx: 2.6, bottom: 0.9, w: 1.3, h: 1.7, band: 0.1, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true, keystone: true
  });
  addArchWindow(front, 'FrontUpperWindow', {
    cx: -3.1, bottom: 4.2, w: 1.35, h: 1.75, band: 0.1, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true, keystone: true
  });
  addArchSurround(front, 'BalconyDoorOpening', {
    cx: 0.5, bottom: 3.25, w: 1.25, h: 2.3, band: 0.11, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, keystone: true
  });

  addArchWindow(back, 'BackDiningWindow', {
    cx: 3.0, bottom: 0.95, w: 1.15, h: 1.5, band: 0.1, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true
  });
  addArchWindow(back, 'BackKitchenWindow', {
    cx: -1.1, bottom: 1.15, w: 1.1, h: 1.3, band: 0.1, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true
  });
  addArchWindow(back, 'BackBedroomWindow', {
    cx: 3.1, bottom: 4.2, w: 1.05, h: 1.4, band: 0.1, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true
  });
  addArchWindow(back, 'BackHallWindow', {
    cx: -1.6, bottom: 4.25, w: 0.95, h: 1.35, band: 0.1, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true
  });

  addArchWindow(west, 'WestLivingWindow', {
    cx: 3.1, bottom: 0.9, w: 1.05, h: 1.55, band: 0.1, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true
  });
  addArchWindow(west, 'WestDiningWindow', {
    cx: -2.4, bottom: 0.9, w: 1.05, h: 1.55, band: 0.1, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true
  });
  addArchWindow(west, 'WestMasterWindow', {
    cx: 2.4, bottom: 4.15, w: 1.1, h: 1.55, band: 0.1, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true
  });

  addArchWindow(east, 'EastStairWindowGround', {
    cx: 0.8, bottom: 1.85, w: 0.8, h: 1.0, band: 0.08, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true
  });
  addArchWindow(east, 'EastStairWindowUpper', {
    cx: 0.8, bottom: 4.2, w: 0.8, h: 1.05, band: 0.08, wallT: DIM.wallT,
    stoneTrim: MAT.stoneLight, warm: true
  });

  addDoorLeaf(front, 'MainDoorLeft', {
    hingeX: -0.7, direction: 1, bottom: 0.02, z: -0.1,
    w: 0.66, h: 2.18, openAngle: 1.9,
    material: MAT.woodMid, plankMaterial: MAT.woodDark
  });
  addDoorLeaf(front, 'MainDoorRight', {
    hingeX: 0.7, direction: -1, bottom: 0.02, z: -0.1,
    w: 0.66, h: 2.18, openAngle: -1.9,
    material: MAT.woodMid, plankMaterial: MAT.woodDark
  });
  addDoorLeaf(front, 'BalconyDoor', {
    hingeX: -0.55, direction: 1, bottom: 3.27, z: -0.08,
    w: 1.02, h: 2.1, openAngle: 1.75,
    material: MAT.woodMid, plankMaterial: MAT.woodDark
  });

  box(front, 'MainThreshold', 1.5, 0.04, 0.42, MAT.stoneMid, 0, 0.02, 0);
  box(front, 'BalconyThreshold', 1.26, 0.04, 0.3, MAT.stoneMid, 0.5, 3.27, 0);

  return { front, back, west, east };
}

function buildInteriorWalls(root) {
  const walls = group(root, 'InteriorWalls');

  const crossGround = createFace(walls, 'GroundCrossWall', {
    x: -0.675, y: 0, z: 0.35, ry: 0,
    width: 8.45, height: 3.25, thickness: DIM.innerT,
    material: MAT.plaster,
    holes: [
      { cx: -1.925, bottom: 0, w: 1.3, h: 2.2, arch: false },
      { cx: 1.575, bottom: 0, w: 1.4, h: 2.2, arch: false }
    ]
  });
  addDoorway(crossGround, 'DiningDoorway', {
    cx: -1.925, bottom: 0, w: 1.3, h: 2.2, arch: false, wallT: DIM.innerT,
    openAngle: 1.9
  });
  addDoorway(crossGround, 'KitchenDoorway', {
    cx: 1.575, bottom: 0, w: 1.4, h: 2.2, arch: false, wallT: DIM.innerT,
    openAngle: 1.9
  });

  const kitchenDining = createFace(walls, 'KitchenDiningWall', {
    x: -1.12, y: 0, z: -1.675, ry: -Math.PI / 2,
    width: 4.05, height: 3.25, thickness: DIM.innerT,
    material: MAT.plaster,
    holes: [
      { cx: -1.025, bottom: 0, w: 1.2, h: 2.2, arch: false }
    ]
  });
  addDoorway(kitchenDining, 'KitchenDiningDoorway', {
    cx: -1.025, bottom: 0, w: 1.2, h: 2.2, arch: false, wallT: DIM.innerT,
    openAngle: 1.85
  });

  const stairWall = createFace(walls, 'StairWallGround', {
    x: 3.55, y: 0, z: -1.025, ry: -Math.PI / 2,
    width: 5.35, height: 3.25, thickness: DIM.innerT,
    material: MAT.plaster,
    holes: [
      { cx: -0.975, bottom: 0, w: 0.8, h: 1.9, arch: false }
    ]
  });
  addDoorway(stairWall, 'StorageDoorway', {
    cx: -0.975, bottom: 0, w: 0.8, h: 1.9, arch: false, wallT: DIM.innerT,
    openAngle: 1.95
  });

  const crossUpper = createFace(walls, 'UpperCrossWallPivot', {
    x: -0.675, y: 3.25, z: 0.5, ry: 0,
    width: 8.45, height: 2.95, thickness: DIM.innerT,
    material: MAT.plaster,
    holes: [
      { cx: 1.775, bottom: 0, w: 1.0, h: 2.15, arch: false }
    ]
  });
  addDoorway(crossUpper, 'MasterDoorway', {
    cx: 1.775, bottom: 0, w: 1.0, h: 2.15, arch: false, wallT: DIM.innerT,
    openAngle: 1.9
  });

  const bedroomWall = createFace(walls, 'SecondBedroomWallPivot', {
    x: -1.12, y: 3.25, z: -1.6, ry: -Math.PI / 2,
    width: 4.2, height: 2.95, thickness: DIM.innerT,
    material: MAT.plaster,
    holes: [
      { cx: -0.6, bottom: 0, w: 1.0, h: 2.15, arch: false }
    ]
  });
  addDoorway(bedroomWall, 'SecondBedroomDoorway', {
    cx: -0.6, bottom: 0, w: 1.0, h: 2.15, arch: false, wallT: DIM.innerT,
    openAngle: 1.9
  });

  const masterEast = createFace(walls, 'MasterEastWallPivot', {
    x: 3.55, y: 3.25, z: 2.1, ry: -Math.PI / 2,
    width: 3.2, height: 2.95, thickness: DIM.innerT,
    material: MAT.plaster,
    holes: [
      { cx: 0.6, bottom: 0, w: 0.9, h: 2.05, arch: false }
    ]
  });
  addDoorway(masterEast, 'ClosetDoorway', {
    cx: 0.6, bottom: 0, w: 0.9, h: 2.05, arch: false, wallT: DIM.innerT,
    openAngle: 1.9
  });

  createFace(walls, 'ClosetSouthWallPivot', {
    x: 4.225, y: 3.25, z: 1.65, ry: 0,
    width: 1.35, height: 2.95, thickness: DIM.innerT,
    material: MAT.plaster,
    holes: []
  });

  return { crossGround, crossUpper, stairWall };
}

function buildFloors(root) {
  const floors = group(root, 'Floors');
  const upperFloor = group(floors, 'UpperFloorPivot', 0, 0, 0, 0);
  const upperCeil = group(floors, 'UpperCeilingPivot', 0, 0, 0, 0);

  box(floors, 'GroundSlab', 10.4, 0.3, 8.0, MAT.stoneDark, 0, -0.15, 0);
  box(floors, 'Plinth', 10.7, 0.43, 8.3, MAT.stoneMid, 0, -0.235, 0);

  box(upperFloor, 'UpperSlabMain', 8.45, 0.3, 7.4, MAT.woodDark, -0.675, 3.1, 0);
  box(upperFloor, 'UpperSlabLanding', 1.35, 0.3, 1.15, MAT.woodDark, 4.225, 3.1, -3.125);
  box(upperFloor, 'UpperSlabCloset', 1.35, 0.3, 2.05, MAT.woodDark, 4.225, 3.1, 2.675);

  box(upperCeil, 'TopCeiling', 10.4, 0.1, 8.0, MAT.plasterWarm, 0, DIM.ceil2 + 0.05, 0);

  tiledFloor(floors, 'GroundFloorTiles', -4.88, 4.88, -3.68, 3.68, 0.02, {
    tile: 0.62, gap: 0.035, materialA: MAT.stone, materialB: MAT.stoneMid
  });

  plankFloor(upperFloor, 'UpperFloorPlanks', -4.88, 3.53, -3.68, 3.68, 3.27, {
    width: 0.15, materialA: MAT.woodWarm, materialB: MAT.woodLight
  });
  plankFloor(upperFloor, 'UpperLandingPlanks', 3.57, 4.88, -3.68, -2.57, 3.27, {
    width: 0.15, materialA: MAT.woodWarm, materialB: MAT.woodLight
  });
  plankFloor(upperFloor, 'UpperClosetPlanks', 3.57, 4.88, 1.67, 3.68, 3.27, {
    width: 0.15, materialA: MAT.woodWarm, materialB: MAT.woodLight
  });

  addCeilingBeams(floors, 'GroundLivingBeams', -4.8, 3.45, 0.45, 3.6, 2.79, { count: 3, axis: 'x' });
  addCeilingBeams(floors, 'GroundDiningBeams', -4.8, -1.22, -3.6, 0.25, 2.79, { count: 2, axis: 'x' });
  addCeilingBeams(floors, 'GroundKitchenBeams', -1.02, 3.45, -3.6, 0.25, 2.79, { count: 2, axis: 'z' });

  addCeilingBeams(upperCeil, 'UpperMasterBeams', -4.8, 3.45, 0.6, 3.6, 6.04, { count: 3, axis: 'x' });
  addCeilingBeams(upperCeil, 'UpperBedroomBeams', -4.8, -1.22, -3.6, 0.4, 6.04, { count: 2, axis: 'x' });
  addCeilingBeams(upperCeil, 'UpperHallBeams', -1.02, 3.45, -3.6, 0.4, 6.04, { count: 2, axis: 'z' });

  // Ceiling plaster skins give the rooms a clean warm underside without hiding the slab structure.
  box(floors, 'GroundCeilingSkinLiving', 8.2, 0.025, 3.15, MAT.plasterWarm, -0.7, 2.935, 2.02);
  box(floors, 'GroundCeilingSkinDining', 3.5, 0.025, 3.7, MAT.plasterWarm, -3.05, 2.935, -1.7);
  box(floors, 'GroundCeilingSkinKitchen', 4.3, 0.025, 3.7, MAT.plasterWarm, 1.08, 2.935, -1.7);
  box(upperCeil, 'UpperCeilingSkinMaster', 8.2, 0.025, 3.0, MAT.plasterWarm, -0.7, 6.185, 2.1);
  box(upperCeil, 'UpperCeilingSkinBedroom', 3.5, 0.025, 3.9, MAT.plasterWarm, -3.05, 6.185, -1.6);
  box(upperCeil, 'UpperCeilingSkinHall', 4.4, 0.025, 3.9, MAT.plasterWarm, 1.08, 6.185, -1.6);

  return floors;
}

function buildStairs(root) {
  const stairs = group(root, 'StaircasePivot');
  const s = DIM.stair;
  const steps = group(stairs, 'StairFlight');
  const treadParts = [];
  const riserParts = [];
  for (let i = 1; i <= s.steps - 1; i += 1) {
    const top = i * s.rise;
    const zCenter = s.zStart - (i - 0.5) * s.tread;
    treadParts.push({
      w: s.width, h: 0.06, d: s.tread + 0.02,
      x: (s.x0 + s.x1) / 2, y: top - 0.03, z: zCenter
    });
    riserParts.push({
      w: s.width, h: s.rise, d: 0.035,
      x: (s.x0 + s.x1) / 2, y: top - s.rise / 2, z: zCenter + s.tread / 2 - 0.017
    });
  }
  mergedBoxes(steps, 'StairTreads', MAT.woodMid, treadParts);
  mergedBoxes(steps, 'StairRisers', MAT.woodWarm, riserParts);

  const slopeLength = Math.hypot(4.2, 3.25);
  const slopeAngle = Math.atan2(3.25, 4.2);
  box(steps, 'StairStringerWest', 0.09, 0.24, slopeLength + 0.2, MAT.woodDark, s.x0 + 0.06, 1.58, -0.45, 0, slopeAngle, 0);
  box(steps, 'StairStringerEast', 0.09, 0.24, slopeLength + 0.2, MAT.woodDark, s.x1 - 0.06, 1.58, -0.45, 0, slopeAngle, 0);

  const railStart = [s.x0 + 0.23, 1.05, s.zStart - 0.05];
  const railEnd = [s.x0 + 0.23, 3.25 + 0.95, s.zEnd + 0.12];
  box(steps, 'StairHandrail', 0.09, 0.12, 5.32, MAT.woodWarm, 3.78, 2.62, -0.45, 0, 0.658, 0);
  const bracketZ = [0.9, -0.3, -1.5];
  bracketZ.forEach((z, index) => {
    const y = 1.0 + ((s.zStart - z) / 4.2) * 3.25;
    box(steps, 'StairHandrailBracket' + index, 0.2, 0.06, 0.06, MAT.iron, s.x0 + 0.14, y, z);
  });

  addBalusterRail(stairs, 'UpperStairRail', {
    x0: 3.55, z0: -2.55, x1: 3.55, z1: 0.48,
    baseY: 3.27, height: 1.02
  });
  box(stairs, 'UpperStairNewel', 0.18, 1.25, 0.18, MAT.woodDark, 3.55, 3.27 + 0.62, -2.55);
  sphere(stairs, 'UpperStairNewelCap', 0.12, MAT.gold, 3.55, 3.27 + 1.3, -2.55, 12, 8);

  return stairs;
}

function buildRoof(root) {
  const roof = group(root, 'RoofPivot');
  const angle = DIM.roofAngle;
  const run = DIM.roofRun;
  const length = 8.9;

  const left = group(roof, 'RoofSlopeWest', -5.65, 6.5, 0, 0);
  left.rotation.z = angle;
  const leftSlab = box(left, 'RoofSlabWest', run, 0.14, length, MAT.roofBlueDark, run / 2, -0.07, 0);
  leftSlab.name = 'RoofSlabWest';
  const leftRows = [];
  const leftRowsLight = [];
  const leftSeams = [];
  for (let i = 0; i < 15; i += 1) {
    const x = 0.28 + i * 0.4;
    const target = i % 3 === 0 ? leftRowsLight : leftRows;
    target.push({ w: 0.34, h: 0.045, d: length, x, y: 0.015, z: 0 });
  }
  for (let i = 0; i <= 22; i += 1) {
    const z = -length / 2 + 0.1 + i * 0.395;
    leftSeams.push({ w: run, h: 0.055, d: 0.016, x: run / 2, y: 0.028, z });
  }
  mergedBoxes(left, 'RoofTileRowsWest', MAT.roofBlue, leftRows);
  mergedBoxes(left, 'RoofTileRowsLightWest', MAT.roofBlueLight, leftRowsLight);
  mergedBoxes(left, 'RoofTileSeamsWest', MAT.roofBlueDark, leftSeams);

  const right = group(roof, 'RoofSlopeEast', 0, 9.3, 0, 0);
  right.rotation.z = -angle;
  box(right, 'RoofSlabEast', run, 0.14, length, MAT.roofBlueDark, run / 2, -0.07, 0);
  const rightRows = [];
  const rightRowsLight = [];
  const rightSeams = [];
  for (let i = 0; i < 15; i += 1) {
    const x = 0.28 + i * 0.4;
    const target = i % 3 === 0 ? rightRowsLight : rightRows;
    target.push({ w: 0.34, h: 0.045, d: length, x, y: 0.015, z: 0 });
  }
  for (let i = 0; i <= 22; i += 1) {
    const z = -length / 2 + 0.1 + i * 0.395;
    rightSeams.push({ w: run, h: 0.055, d: 0.016, x: run / 2, y: 0.028, z });
  }
  mergedBoxes(right, 'RoofTileRowsEast', MAT.roofBlue, rightRows);
  mergedBoxes(right, 'RoofTileRowsLightEast', MAT.roofBlueLight, rightRowsLight);
  mergedBoxes(right, 'RoofTileSeamsEast', MAT.roofBlueDark, rightSeams);

  cyl(roof, 'RoofRidge', 0.19, 0.19, length + 0.18, MAT.roofBlueDark, 0, 9.3, 0, 14, Math.PI / 2, 0, 0);
  box(roof, 'RidgeFinialWestLeaf', 0.06, 0.3, 0.34, MAT.gold, 0, 9.5, -4.45, 0, 0.4, 0);
  box(roof, 'RidgeFinialEastLeaf', 0.06, 0.3, 0.34, MAT.gold, 0, 9.5, 4.45, 0, -0.4, 0);
  sphere(roof, 'RidgeFinialWestBall', 0.11, MAT.goldBright, 0, 9.7, -4.45, 12, 8);
  sphere(roof, 'RidgeFinialEastBall', 0.11, MAT.goldBright, 0, 9.7, 4.45, 12, 8);

  box(roof, 'FasciaWest', 0.12, 0.3, length, MAT.woodDark, -5.65, 6.42, 0);
  box(roof, 'FasciaEast', 0.12, 0.3, length, MAT.woodDark, 5.65, 6.42, 0);

  // Bargeboards follow the gable slopes on both the front and rear faces.
  const bargeZ = [4.03, -4.03];
  bargeZ.forEach((z, index) => {
    const suffix = index === 0 ? 'Front' : 'Back';
    box(roof, 'BargeboardWest' + suffix, run + 0.3, 0.24, 0.14, MAT.woodDark, -2.825, 7.9, z, 0, 0, angle);
    box(roof, 'BargeboardEast' + suffix, run + 0.3, 0.24, 0.14, MAT.woodDark, 2.825, 7.9, z, 0, 0, -angle);
  });

  return roof;
}

function buildGables(root) {
  const gables = group(root, 'GablesPivot');
  const height = 2.8;
  const width = 10.4;

  const makeGable = (name, z, flip) => {
    const shape = new T.Shape();
    shape.moveTo(-width / 2, 0);
    shape.lineTo(width / 2, 0);
    shape.lineTo(0, height);
    shape.closePath();
    const hole = new T.Path();
    hole.absarc(0, 1.45, 0.4, 0, Math.PI * 2, false);
    shape.holes.push(hole);
    const geometry = new T.ExtrudeGeometry(shape, { depth: DIM.wallT, bevelEnabled: false, curveSegments: 18 });
    geometry.translate(0, 0, -DIM.wallT / 2);
    const mesh = new T.Mesh(geometry, MAT.stoneLight);
    mesh.name = name;
    mesh.position.set(0, DIM.wallTop, z);
    mesh.rotation.y = flip ? Math.PI : 0;
    gables.add(mesh);

    const faceZ = z + (flip ? -0.16 : 0.16);
    const wheel = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 0.03, 20), MAT.lanternGlow);
    wheel.name = name + '_RoundGlass';
    wheel.position.set(0, DIM.wallTop + 1.45, z + (flip ? 0.02 : -0.02));
    wheel.rotation.x = Math.PI / 2;
    gables.add(wheel);
    torus(gables, name + '_RoundTrim', 0.35, 0.05, MAT.stoneLight, 0, DIM.wallTop + 1.45, faceZ);
    const truss = group(gables, name + '_Truss', 0, DIM.wallTop, faceZ, flip ? Math.PI : 0);
    box(truss, name + '_BraceWest', 0.16, 2.95, 0.13, MAT.woodDark, -3.1, 0.73, 0.02, 0, 0, -1.09);
    box(truss, name + '_BraceEast', 0.16, 2.95, 0.13, MAT.woodDark, 3.1, 0.73, 0.02, 0, 0, 1.09);
    box(truss, name + '_GoldenTip', 0.06, 0.42, 0.06, MAT.gold, 0, 2.75, 0.03);
    sphere(truss, name + '_GoldenBall', 0.1, MAT.goldBright, 0, 2.98, 0.03, 12, 8);
  };

  makeGable('FrontGable', 3.85, false);
  makeGable('BackGable', -3.85, true);

  return gables;
}

function buildBalcony(root) {
  const balcony = group(root, 'BalconyPivot');
  box(balcony, 'BalconySlab', 3.2, 0.18, 1.2, MAT.stoneLight, 0, 3.16, 4.3);
  box(balcony, 'BalconyFascia', 3.3, 0.26, 0.12, MAT.stoneMid, 0, 3.13, 4.9);
  box(balcony, 'BalconyCorbelWest', 0.28, 0.5, 0.8, MAT.stoneMid, -1.22, 2.83, 4.12, 0, 0, 0.12);
  box(balcony, 'BalconyCorbelEast', 0.28, 0.5, 0.8, MAT.stoneMid, 1.22, 2.83, 4.12, 0, 0, -0.12);

  addBalusterRail(balcony, 'BalconyFrontRail', {
    x0: -1.58, z0: 4.86, x1: 1.58, z1: 4.86,
    baseY: 3.25, height: 1.0
  });
  addBalusterRail(balcony, 'BalconyWestRail', {
    x0: -1.58, z0: 3.72, x1: -1.58, z1: 4.86,
    baseY: 3.25, height: 1.0
  });
  addBalusterRail(balcony, 'BalconyEastRail', {
    x0: 1.58, z0: 3.72, x1: 1.58, z1: 4.86,
    baseY: 3.25, height: 1.0
  });

  box(balcony, 'BalconyPlanterWest', 1.2, 0.28, 0.3, MAT.woodMid, -0.95, 3.36, 4.82);
  box(balcony, 'BalconyPlanterEast', 1.2, 0.28, 0.3, MAT.woodMid, 0.95, 3.36, 4.82);
  box(balcony, 'BalconyPlanterMid', 0.8, 0.24, 0.26, MAT.woodMid, 0, 3.34, 4.84);

  return balcony;
}

function buildEntrance(root) {
  const entrance = group(root, 'Entrance');
  box(entrance, 'PorchPlatform', 3.2, 0.06, 0.55, MAT.stone, 0, 0.0, 4.24);
  box(entrance, 'StepTop', 2.9, 0.15, 0.36, MAT.stoneMid, 0, -0.075, 4.54);
  box(entrance, 'StepMid', 3.1, 0.15, 0.36, MAT.stone, 0, -0.225, 4.9);
  box(entrance, 'StepBottom', 3.3, 0.15, 0.36, MAT.stoneMid, 0, -0.375, 5.26);
  box(entrance, 'StepApron', 3.6, 0.08, 0.5, MAT.stoneDark, 0, -0.41, 5.62);

  box(entrance, 'PorchColumnWest', 0.26, 3.285, 0.26, MAT.woodDark, -1.48, 1.4175, 4.75);
  box(entrance, 'PorchColumnEast', 0.26, 3.285, 0.26, MAT.woodDark, 1.48, 1.4175, 4.75);
  box(entrance, 'PorchColumnBaseWest', 0.36, 0.16, 0.36, MAT.stoneMid, -1.48, -0.145, 4.75);
  box(entrance, 'PorchColumnBaseEast', 0.36, 0.16, 0.36, MAT.stoneMid, 1.48, -0.145, 4.75);
  box(entrance, 'PorchCapWest', 0.34, 0.12, 0.34, MAT.gold, -1.48, 3.05, 4.75);
  box(entrance, 'PorchCapEast', 0.34, 0.12, 0.34, MAT.gold, 1.48, 3.05, 4.75);
  box(entrance, 'PorchHeader', 3.2, 0.24, 0.3, MAT.woodDark, 0, 3.06, 4.75);

  return entrance;
}

function buildChimney(root) {
  const chimney = group(root, 'Chimney');
  box(chimney, 'ChimneyShaft', 1.1, 10.05, 0.9, MAT.stoneMid, -5.78, 4.58, 1.5);
  box(chimney, 'ChimneyBandLow', 1.2, 0.14, 1.0, MAT.stoneDark, -5.78, 3.1, 1.5);
  box(chimney, 'ChimneyBandMid', 1.2, 0.14, 1.0, MAT.stoneDark, -5.78, 6.5, 1.5);
  box(chimney, 'ChimneyCap', 1.36, 0.24, 1.16, MAT.stoneLight, -5.78, 9.66, 1.5);
  cyl(chimney, 'ChimneyPotA', 0.17, 0.2, 0.5, MAT.ceramic, -6.0, 10.0, 1.3, 12);
  cyl(chimney, 'ChimneyPotB', 0.17, 0.2, 0.5, MAT.ceramic, -5.56, 10.0, 1.7, 12);
  box(chimney, 'ChimneyApron', 1.4, 0.5, 1.2, MAT.stoneDark, -5.78, 0.05, 1.5);
  return chimney;
}

function buildFacadeDetails(root) {
  const details = group(root, 'FacadeDetails');

  // String courses at floor and eaves level, set slightly proud of the stone.
  const bands = [];
  bands.push({ w: 10.5, h: 0.16, d: 0.1, x: 0, y: 3.02, z: 4.06 });
  bands.push({ w: 10.5, h: 0.16, d: 0.1, x: 0, y: 3.02, z: -4.06 });
  bands.push({ w: 0.1, h: 0.16, d: 8.1, x: -5.26, y: 3.02, z: 0 });
  bands.push({ w: 0.1, h: 0.16, d: 8.1, x: 5.26, y: 3.02, z: 0 });
  bands.push({ w: 10.5, h: 0.16, d: 0.1, x: 0, y: 6.28, z: 4.06 });
  bands.push({ w: 10.5, h: 0.16, d: 0.1, x: 0, y: 6.28, z: -4.06 });
  bands.push({ w: 0.1, h: 0.16, d: 8.1, x: -5.26, y: 6.28, z: 0 });
  bands.push({ w: 0.1, h: 0.16, d: 8.1, x: 5.26, y: 6.28, z: 0 });
  mergedBoxes(details, 'StoneStringCourses', MAT.stoneMid, bands);

  // Alternating corner quoins on all four corners.
  const quoinsA = [];
  const quoinsB = [];
  const corners = [
    { x: -5.1, z: 3.9, sx: -1, sz: 1 },
    { x: 5.1, z: 3.9, sx: 1, sz: 1 },
    { x: -5.1, z: -3.9, sx: -1, sz: -1 },
    { x: 5.1, z: -3.9, sx: 1, sz: -1 }
  ];
  corners.forEach((corner) => {
    for (let i = 0; i < 20; i += 1) {
      const y = 0.28 + i * 0.31;
      const long = i % 2 === 0;
      const item = {
        w: long ? 0.52 : 0.28,
        h: 0.24,
        d: long ? 0.28 : 0.52,
        x: corner.x - corner.sx * (long ? 0.12 : 0),
        y,
        z: corner.z + corner.sz * (long ? 0 : 0.12)
      };
      if (i % 3 === 0) {
        quoinsB.push(item);
      } else {
        quoinsA.push(item);
      }
    }
  });
  mergedBoxes(details, 'QuoinsA', MAT.stone, quoinsA);
  mergedBoxes(details, 'QuoinsB', MAT.stoneLight, quoinsB);

  // Eave brackets.
  const brackets = [];
  for (let i = 0; i < 7; i += 1) {
    const x = -4.8 + i * 1.6;
    brackets.push({ w: 0.14, h: 0.32, d: 0.62, x, y: 6.36, z: 4.16, rx: -0.35 });
    brackets.push({ w: 0.14, h: 0.32, d: 0.62, x, y: 6.36, z: -4.16, rx: 0.35 });
  }
  mergedBoxes(details, 'EaveBrackets', MAT.woodDark, brackets);

  // Flower boxes under the main front windows and the balcony planters.
  box(details, 'FlowerBoxFrontWest', 1.4, 0.32, 0.38, MAT.woodMid, -3.2, 0.82, 4.08);
  box(details, 'FlowerBoxFrontEast', 1.4, 0.32, 0.38, MAT.woodMid, 2.6, 0.82, 4.08);
  box(details, 'FlowerBoxBackDining', 1.3, 0.3, 0.34, MAT.woodMid, 3.0, 0.82, -4.08);
  box(details, 'FlowerBoxBackKitchen', 1.25, 0.3, 0.34, MAT.woodMid, -1.1, 1.02, -4.06);
  box(details, 'FlowerBoxUpperWest', 1.3, 0.28, 0.32, MAT.woodMid, -3.1, 4.06, 4.08);
  box(details, 'StoneUrnWest', 0.36, 0.62, 0.36, MAT.stoneLight, -1.95, 0.31, 4.5);
  box(details, 'StoneUrnEast', 0.36, 0.62, 0.36, MAT.stoneLight, 1.95, 0.31, 4.5);

  // Lanterns flank the main door, the balcony and the rear service side.
  addLantern(details, 'LanternFrontWest', -1.02, 2.55, 4.06, 0);
  addLantern(details, 'LanternFrontEast', 1.02, 2.55, 4.06, 0);
  addLantern(details, 'LanternBalcony', 1.42, 4.45, 4.06, 0);
  addLantern(details, 'LanternRear', -2.55, 2.9, -4.06, Math.PI);

  return details;
}

function buildShell(root) {
  const architecture = group(root, 'Architecture');
  buildExteriorWalls(architecture);
  buildInteriorWalls(architecture);
  buildFloors(architecture);
  buildStairs(architecture);
  buildRoof(architecture);
  buildGables(architecture);
  buildBalcony(architecture);
  buildEntrance(architecture);
  buildChimney(architecture);
  buildFacadeDetails(architecture);
  return architecture;
}

function furniture(parent, name, x, baseY, z, ry) {
  return group(parent, name, x, baseY, z, ry || 0);
}

function makeChair(parent, name, x, z, baseY, ry, cushionMaterial) {
  const g = furniture(parent, name, x, baseY, z, ry);
  const cushion = cushionMaterial || MAT.fabricBlue;
  box(g, name + '_Seat', 0.46, 0.06, 0.46, MAT.woodMid, 0, 0.45, 0);
  box(g, name + '_Cushion', 0.4, 0.055, 0.4, cushion, 0, 0.505, 0.02);
  [-0.18, 0.18].forEach((sx, i) => {
    [-0.18, 0.18].forEach((sz, j) => {
      box(g, name + '_Leg' + i + j, 0.055, 0.44, 0.055, MAT.woodDark, sx, 0.22, sz);
    });
  });
  [-0.18, 0.18].forEach((sx, i) => {
    box(g, name + '_BackPost' + i, 0.055, 0.58, 0.055, MAT.woodMid, sx, 0.71, -0.2);
  });
  box(g, name + '_BackTop', 0.4, 0.07, 0.035, MAT.woodMid, 0, 0.96, -0.2);
  [0.58, 0.71, 0.84].forEach((y, i) => {
    box(g, name + '_BackSlat' + i, 0.34, 0.055, 0.028, MAT.woodMid, 0, y, -0.2);
  });
  return g;
}

function makeArmchair(parent, name, x, z, baseY, ry, fabricMaterial) {
  const g = furniture(parent, name, x, baseY, z, ry);
  const fabric = fabricMaterial || MAT.fabricBlue;
  box(g, name + '_Base', 0.92, 0.26, 0.86, MAT.woodDark, 0, 0.24, 0);
  box(g, name + '_SeatCushion', 0.72, 0.16, 0.68, fabric, 0, 0.45, 0.04);
  box(g, name + '_Back', 0.92, 0.82, 0.18, fabric, 0, 0.7, -0.36, 0, -0.12, 0);
  box(g, name + '_BackCushion', 0.74, 0.55, 0.15, fabric, 0, 0.74, -0.24, 0, -0.08, 0);
  [-0.47, 0.47].forEach((sx, i) => {
    box(g, name + '_Arm' + i, 0.15, 0.34, 0.8, fabric, sx, 0.53, 0.01);
    box(g, name + '_ArmPiping' + i, 0.17, 0.05, 0.82, MAT.fabricCream, sx, 0.71, 0.01);
    [-0.32, 0.34].forEach((sz, j) => {
      cyl(g, name + '_Leg' + i + j, 0.045, 0.055, 0.18, MAT.woodDark, sx, 0.09, sz, 10);
    });
  });
  box(g, name + '_FrontPiping', 0.74, 0.04, 0.04, MAT.fabricCream, 0, 0.37, 0.39);
  return g;
}

function makeSofa(parent, name, x, z, baseY, ry) {
  const g = furniture(parent, name, x, baseY, z, ry);
  box(g, name + '_Frame', 2.3, 0.26, 0.92, MAT.woodDark, 0, 0.22, 0);
  box(g, name + '_Back', 2.3, 0.82, 0.2, MAT.fabricBlue, 0, 0.68, -0.36, 0, -0.1, 0);
  [-0.75, 0, 0.75].forEach((sx, i) => {
    box(g, name + '_SeatCushion' + i, 0.7, 0.16, 0.72, MAT.fabricBlue, sx, 0.44, 0.05);
    box(g, name + '_BackCushion' + i, 0.66, 0.5, 0.16, MAT.fabricBlue, sx, 0.71, -0.23, 0, -0.06, 0);
  });
  [-1.06, 1.06].forEach((sx, i) => {
    box(g, name + '_Arm' + i, 0.2, 0.36, 0.9, MAT.fabricBlue, sx, 0.52, 0.01);
    box(g, name + '_ArmPiping' + i, 0.22, 0.05, 0.92, MAT.fabricCream, sx, 0.71, 0.01);
    [-0.34, 0.36].forEach((sz, j) => {
      cyl(g, name + '_Leg' + i + j, 0.05, 0.06, 0.16, MAT.woodDark, sx * 0.92, 0.08, sz, 10);
    });
  });
  box(g, name + '_SeatPiping', 2.18, 0.035, 0.04, MAT.fabricCream, 0, 0.37, 0.41);
  box(g, name + '_ThrowBlanket', 0.55, 0.06, 0.5, MAT.fabricCream, -0.72, 0.74, 0.18);
  box(g, name + '_Pillow', 0.34, 0.32, 0.12, MAT.fabricNavy, 0.95, 0.62, -0.18, 0, 0.15, 0.1);
  return g;
}

function makeTable(parent, name, x, z, baseY, width, depth, height, options) {
  const g = furniture(parent, name, x, baseY, z, (options && options.ry) || 0);
  const topY = height || 0.76;
  box(g, name + '_Top', width, 0.065, depth, (options && options.topMaterial) || MAT.woodMid, 0, topY, 0);
  box(g, name + '_ApronX', width - 0.16, 0.11, 0.06, MAT.woodDark, 0, topY - 0.12, depth / 2 - 0.12);
  box(g, name + '_ApronX2', width - 0.16, 0.11, 0.06, MAT.woodDark, 0, topY - 0.12, -depth / 2 + 0.12);
  box(g, name + '_ApronZ', 0.06, 0.11, depth - 0.16, MAT.woodDark, width / 2 - 0.12, topY - 0.12, 0);
  box(g, name + '_ApronZ2', 0.06, 0.11, depth - 0.16, MAT.woodDark, -width / 2 + 0.12, topY - 0.12, 0);
  const inset = 0.13;
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach((pair, i) => {
    const sx = pair[0] * (width / 2 - inset);
    const sz = pair[1] * (depth / 2 - inset);
    cyl(g, name + '_Leg' + i, 0.05, 0.065, topY - 0.06, MAT.woodDark, sx, (topY - 0.06) / 2, sz, 10);
    cyl(g, name + '_LegRing' + i, 0.072, 0.072, 0.035, MAT.woodMid, sx, topY * 0.55, sz, 10);
  });
  if (options && options.shelf) {
    box(g, name + '_LowerShelf', width - 0.22, 0.04, depth - 0.22, MAT.woodMid, 0, 0.22, 0);
  }
  return g;
}

function makeRug(parent, name, x, z, baseY, width, depth, fieldMaterial, borderMaterial) {
  const g = furniture(parent, name, x, baseY, z, 0);
  box(g, name + '_Field', width, 0.018, depth, fieldMaterial || MAT.rugBlue, 0, 0.009, 0);
  const border = borderMaterial || MAT.rugCream;
  box(g, name + '_BorderN', width, 0.022, 0.09, border, 0, 0.012, -depth / 2 + 0.045);
  box(g, name + '_BorderS', width, 0.022, 0.09, border, 0, 0.012, depth / 2 - 0.045);
  box(g, name + '_BorderW', 0.09, 0.022, depth - 0.18, border, -width / 2 + 0.045, 0.012, 0);
  box(g, name + '_BorderE', 0.09, 0.022, depth - 0.18, border, width / 2 - 0.045, 0.012, 0);
  return g;
}

function makeCurtains(parent, name, x, y, z, width, height, ry) {
  const g = furniture(parent, name, x, y, z, ry);
  box(g, name + '_Rod', width + 0.45, 0.04, 0.04, MAT.gold, 0, height + 0.06, 0.03);
  sphere(g, name + '_RodFinialL', 0.06, MAT.goldBright, -(width + 0.45) / 2, height + 0.06, 0.03, 10, 8);
  sphere(g, name + '_RodFinialR', 0.06, MAT.goldBright, (width + 0.45) / 2, height + 0.06, 0.03, 10, 8);
  [-1, 1].forEach((side, s) => {
    for (let i = 0; i < 3; i += 1) {
      box(
        g,
        name + '_Fold' + s + i,
        0.13,
        height,
        0.035,
        MAT.fabricBlue,
        side * (width / 2 + 0.1) + side * i * 0.018,
        height / 2,
        0.035 + (i % 2 === 0 ? 0.022 : 0)
      );
    }
  });
  box(g, name + '_Valance', width + 0.36, 0.16, 0.12, MAT.fabricNavy, 0, height - 0.06, 0.07);
  return g;
}

function makePainting(parent, name, x, y, z, width, height, ry, style) {
  const g = furniture(parent, name, x, y, z, ry);
  box(g, name + '_Frame', width, height, 0.06, MAT.gold, 0, 0, 0);
  box(g, name + '_Canvas', width - 0.12, height - 0.12, 0.025, MAT.paper, 0, 0, 0.035);
  if (style === 'mirror') {
    box(g, name + '_Mirror', width - 0.16, height - 0.16, 0.015, MAT.water, 0, 0, 0.05);
    box(g, name + '_MirrorSheen', width - 0.3, 0.04, 0.012, MAT.fabricCream, -0.1, height * 0.22, 0.06, 0, 0, -0.55);
  } else {
    box(g, name + '_Sky', width - 0.16, height * 0.36, 0.012, MAT.fabricBlue, 0, height * 0.25, 0.052);
    box(g, name + '_Hill', width - 0.16, height * 0.24, 0.012, MAT.leafDark, 0, -height * 0.02, 0.052);
    box(g, name + '_Field', width - 0.16, height * 0.22, 0.012, MAT.leaf, 0, -height * 0.27, 0.052);
    sphere(g, name + '_Sun', Math.min(width, height) * 0.08, MAT.goldBright, width * 0.28, height * 0.3, 0.06, 10, 8);
  }
  return g;
}

function makeBed(parent, name, x, z, baseY, ry, width, length, doubleBed) {
  const g = furniture(parent, name, x, baseY, z, ry);
  const halfW = width / 2;
  const halfL = length / 2;
  box(g, name + '_MattressBase', width - 0.08, 0.28, length - 0.08, MAT.fabricCream, 0, 0.42, 0);
  box(g, name + '_Duvet', width - 0.02, 0.1, length * 0.66, MAT.fabricBlue, 0, 0.58, length * 0.14);
  box(g, name + '_DuvetFold', width - 0.03, 0.045, 0.32, MAT.fabricCream, 0, 0.62, length * 0.34);
  box(g, name + '_BedSkirt', width - 0.02, 0.18, length - 0.04, MAT.fabricCream, 0, 0.27, 0);
  box(g, name + '_Headboard', width + 0.1, 1.15, 0.1, MAT.woodMid, 0, 0.85, -halfL - 0.02);
  box(g, name + '_HeadboardInset', width - 0.16, 0.72, 0.04, MAT.fabricNavy, 0, 0.82, -halfL + 0.035);
  box(g, name + '_HeadboardCrown', width + 0.18, 0.09, 0.14, MAT.woodDark, 0, 1.45, -halfL - 0.02);
  box(g, name + '_HeadboardRail', width - 0.2, 0.05, 0.05, MAT.gold, 0, 1.32, -halfL + 0.02);
  box(g, name + '_Footboard', width + 0.06, 0.52, 0.1, MAT.woodMid, 0, 0.32, halfL + 0.02);
  box(g, name + '_FootboardRail', width + 0.12, 0.08, 0.14, MAT.woodDark, 0, 0.58, halfL + 0.02);
  [-1, 1].forEach((side) => {
    box(g, name + '_SideRail' + side, 0.09, 0.2, length - 0.04, MAT.woodDark, side * (halfW - 0.03), 0.34, 0);
    [-1, 1].forEach((end) => {
      box(g, name + '_Post' + side + end, 0.11, 1.32, 0.11, MAT.woodMid, side * (halfW - 0.05), 0.66, end * (halfL - 0.05));
      sphere(g, name + '_PostFinial' + side + end, 0.07, MAT.gold, side * (halfW - 0.05), 1.36, end * (halfL - 0.05), 10, 8);
    });
  });
  const pillowCount = doubleBed ? 2 : 1;
  for (let i = 0; i < pillowCount; i += 1) {
    const px = pillowCount === 1 ? 0 : (i === 0 ? -width * 0.22 : width * 0.22);
    const pillow = new T.Mesh(new T.CapsuleGeometry(0.2, 0.38, 6, 12), MAT.fabricCream);
    pillow.name = name + '_Pillow' + i;
    pillow.position.set(px, 0.68, -halfL + 0.32);
    pillow.rotation.z = Math.PI / 2;
    pillow.scale.set(1, 1, 0.6);
    g.add(pillow);
  }
  box(g, name + '_FoldBlanket', width - 0.02, 0.08, 0.42, MAT.fabricNavy, 0, 0.64, halfL - 0.3);
  return g;
}

function makeWardrobe(parent, name, x, z, baseY, ry, width, height, depth) {
  const g = furniture(parent, name, x, baseY, z, ry);
  const w = width || 2.0;
  const h = height || 2.2;
  const d = depth || 0.6;
  box(g, name + '_Body', w, h, d, MAT.woodMid, 0, h / 2, 0);
  box(g, name + '_Crown', w + 0.12, 0.1, d + 0.1, MAT.woodDark, 0, h + 0.05, 0);
  box(g, name + '_Base', w + 0.06, 0.12, d + 0.04, MAT.woodDark, 0, 0.06, 0);
  [-1, 1].forEach((side) => {
    const door = box(g, name + '_Door' + side, w / 2 - 0.045, h - 0.24, 0.05, MAT.woodWarm, side * (w / 4), h / 2, d / 2 + 0.028);
    box(g, name + '_DoorPanel' + side, w / 2 - 0.18, h - 0.42, 0.025, MAT.woodMid, side * (w / 4), h / 2, d / 2 + 0.06);
    sphere(g, name + '_Handle' + side, 0.045, MAT.goldBright, side * 0.08, h * 0.52, d / 2 + 0.09, 10, 8);
    box(g, name + '_Hinge' + side + 'T', 0.06, 0.1, 0.05, MAT.iron, side * (w / 2 - 0.06), h - 0.3, d / 2 + 0.07);
    box(g, name + '_Hinge' + side + 'B', 0.06, 0.1, 0.05, MAT.iron, side * (w / 2 - 0.06), 0.32, d / 2 + 0.07);
  });
  return g;
}

function makeNightstand(parent, name, x, z, baseY, ry) {
  const g = furniture(parent, name, x, baseY, z, ry);
  box(g, name + '_Body', 0.5, 0.5, 0.45, MAT.woodMid, 0, 0.3, 0);
  box(g, name + '_Top', 0.56, 0.05, 0.5, MAT.woodDark, 0, 0.575, 0);
  box(g, name + '_Drawer', 0.4, 0.14, 0.03, MAT.woodWarm, 0, 0.4, 0.235);
  sphere(g, name + '_Knob', 0.035, MAT.goldBright, 0, 0.4, 0.26, 10, 8);
  [-0.18, 0.18].forEach((sx, i) => {
    [-0.16, 0.16].forEach((sz, j) => {
      box(g, name + '_Leg' + i + j, 0.05, 0.16, 0.05, MAT.woodDark, sx, 0.08, sz);
    });
  });
  return g;
}

function makeLamp(parent, name, x, y, z, scale, shadeMaterial) {
  const g = furniture(parent, name, x, y, z, 0);
  const s = scale || 1;
  cyl(g, name + '_Base', 0.11 * s, 0.14 * s, 0.06 * s, MAT.gold, 0, 0.03 * s, 0, 14);
  cyl(g, name + '_Stem', 0.025 * s, 0.035 * s, 0.24 * s, MAT.gold, 0, 0.16 * s, 0, 10);
  const shade = new T.Mesh(new T.CylinderGeometry(0.12 * s, 0.19 * s, 0.2 * s, 16, 1, true), shadeMaterial || MAT.lampShade);
  shade.name = name + '_Shade';
  shade.position.set(0, 0.34 * s, 0);
  g.add(shade);
  box(g, name + '_Bulb', 0.09 * s, 0.12 * s, 0.09 * s, MAT.lanternGlow, 0, 0.33 * s, 0);
  return g;
}

function makeCandle(parent, name, x, y, z, height) {
  const g = furniture(parent, name, x, y, z, 0);
  const h = height || 0.22;
  cyl(g, name + '_Wax', 0.028, 0.033, h, MAT.wax, 0, h / 2, 0, 10);
  const flame = new T.Mesh(new T.ConeGeometry(0.022, 0.075, 8), MAT.fire);
  flame.name = name + '_Flame';
  flame.position.set(0, h + 0.04, 0);
  g.add(flame);
  return g;
}

function makeChandelier(parent, name, x, y, z, radius, candleCount) {
  const g = furniture(parent, name, x, y, z, 0);
  const r = radius || 0.45;
  const count = candleCount || 6;
  cyl(g, name + '_Chain', 0.018, 0.018, 0.5, MAT.iron, 0, 0.25, 0, 8);
  torus(g, name + '_Ring', r, 0.032, MAT.iron, 0, 0, 0, Math.PI / 2, 0, 0);
  torus(g, name + '_InnerRing', r * 0.55, 0.022, MAT.gold, 0, -0.05, 0, Math.PI / 2, 0, 0);
  sphere(g, name + '_Hub', 0.09, MAT.gold, 0, 0.02, 0, 12, 8);
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count;
    const px = Math.cos(angle) * r;
    const pz = Math.sin(angle) * r;
    tubeBetween(g, name + '_ChainArm' + i, [0, 0.02, 0], [px, 0.05, pz], 0.012, MAT.iron, 6);
    cyl(g, name + '_CandleCup' + i, 0.06, 0.05, 0.05, MAT.gold, px, 0.08, pz, 10);
    cyl(g, name + '_Candle' + i, 0.03, 0.03, 0.2, MAT.wax, px, 0.2, pz, 10);
    const flame = new T.Mesh(new T.ConeGeometry(0.024, 0.075, 8), MAT.fire);
    flame.name = name + '_Flame' + i;
    flame.position.set(px, 0.34, pz);
    g.add(flame);
  }
  return g;
}

function makePlant(parent, name, x, z, baseY, scale, flowerMaterial) {
  const g = furniture(parent, name, x, baseY, z, 0);
  const s = scale || 1;
  cyl(g, name + '_Pot', 0.15 * s, 0.19 * s, 0.3 * s, MAT.ceramic, 0, 0.15 * s, 0, 16);
  cyl(g, name + '_PotRim', 0.2 * s, 0.2 * s, 0.05 * s, MAT.stoneMid, 0, 0.3 * s, 0, 16);
  cyl(g, name + '_Soil', 0.16 * s, 0.16 * s, 0.03 * s, MAT.soil, 0, 0.32 * s, 0, 12);
  const stemParts = [];
  const leafParts = [];
  const flowerParts = [];
  for (let i = 0; i < 5; i += 1) {
    const angle = (Math.PI * 2 * i) / 5 + 0.3;
    const lean = 0.16 * s;
    stemParts.push({
      rt: 0.012 * s,
      rb: 0.018 * s,
      h: (0.55 + (i % 2) * 0.18) * s,
      x: Math.cos(angle) * lean,
      y: 0.6 * s,
      z: Math.sin(angle) * lean,
      rx: Math.cos(angle) * 0.22,
      rz: -Math.sin(angle) * 0.22,
      seg: 6
    });
    for (let j = 0; j < 3; j += 1) {
      leafParts.push({
        r: (0.1 - j * 0.018) * s,
        x: Math.cos(angle) * (lean + j * 0.06 * s),
        y: (0.55 + j * 0.13) * s,
        z: Math.sin(angle) * (lean + j * 0.06 * s),
        scale: [1, 0.55, 1],
        ws: 8,
        hs: 6
      });
    }
    flowerParts.push({
      r: 0.035 * s,
      x: Math.cos(angle) * (lean + 0.04),
      y: (0.88 + (i % 2) * 0.08) * s,
      z: Math.sin(angle) * (lean + 0.04),
      ws: 8,
      hs: 6
    });
  }
  mergedCylinders(g, name + '_Stems', MAT.leafDark, stemParts);
  mergedSpheres(g, name + '_Leaves', MAT.leaf, leafParts);
  mergedSpheres(g, name + '_Flowers', flowerMaterial || MAT.flowerPurple, flowerParts);
  return g;
}

function makeBooks(parent, name, x, y, z, width, ry) {
  const g = furniture(parent, name, x, y, z, ry || 0);
  const palettes = [MAT.fabricNavy, MAT.copper, MAT.leafDark, MAT.fabricCream, MAT.rugBlue];
  const groups = new Map();
  let cursor = -width / 2;
  let index = 0;
  while (cursor < width / 2 - 0.04) {
    const w = 0.035 + (index % 3) * 0.012;
    const h = 0.18 + (index % 4) * 0.035;
    const mat = palettes[index % palettes.length];
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat).push({ w, h, d: 0.13, x: cursor + w / 2, y: h / 2, z: 0 });
    cursor += w + 0.008;
    index += 1;
  }
  let gIndex = 0;
  groups.forEach((items, material) => {
    mergedBoxes(g, name + '_Books' + gIndex, material, items);
    gIndex += 1;
  });
  box(g, name + '_Page', width, 0.015, 0.1, MAT.paper, 0, 0.12, 0);
  return g;
}

function makeCrate(parent, name, x, z, baseY, size, ry) {
  const g = furniture(parent, name, x, baseY, z, ry || 0);
  const s = size || 0.55;
  box(g, name + '_Body', s, s * 0.7, s * 0.8, MAT.woodWarm, 0, s * 0.35, 0);
  const slats = [];
  for (let i = 0; i < 3; i += 1) {
    slats.push({ w: s + 0.02, h: 0.05, d: 0.02, x: 0, y: 0.12 + i * 0.18, z: s * 0.4 });
    slats.push({ w: 0.02, h: s * 0.7, d: 0.02, x: -s / 2, y: s * 0.35, z: s * 0.4 });
    slats.push({ w: 0.02, h: s * 0.7, d: 0.02, x: s / 2, y: s * 0.35, z: s * 0.4 });
  }
  mergedBoxes(g, name + '_Slats', MAT.woodDark, slats);
  return g;
}

function makeBarrel(parent, name, x, z, baseY, scale) {
  const g = furniture(parent, name, x, baseY, z, 0);
  const s = scale || 1;
  cyl(g, name + '_Body', 0.26 * s, 0.3 * s, 0.8 * s, MAT.woodWarm, 0, 0.4 * s, 0, 16);
  cyl(g, name + '_Belly', 0.3 * s, 0.3 * s, 0.34 * s, MAT.woodMid, 0, 0.4 * s, 0, 16);
  [0.12, 0.68].forEach((y, i) => {
    torus(g, name + '_Hoop' + i, 0.285 * s, 0.018 * s, MAT.iron, 0, y * s, 0, Math.PI / 2, 0, 0);
  });
  cyl(g, name + '_Lid', 0.25 * s, 0.25 * s, 0.04 * s, MAT.woodDark, 0, 0.82 * s, 0, 16);
  return g;
}

function makeSack(parent, name, x, z, baseY, scale) {
  const g = furniture(parent, name, x, baseY, z, 0);
  const s = scale || 1;
  const body = new T.Mesh(new T.CapsuleGeometry(0.2 * s, 0.32 * s, 6, 12), MAT.fabricCream);
  body.name = name + '_Body';
  body.position.y = 0.34 * s;
  g.add(body);
  cyl(g, name + '_Tie', 0.09 * s, 0.11 * s, 0.1 * s, MAT.fabricGrey, 0, 0.68 * s, 0, 10);
  box(g, name + '_Tag', 0.12 * s, 0.16 * s, 0.01, MAT.paper, 0.12 * s, 0.42 * s, 0.19 * s, 0, 0, 0.2);
  return g;
}

function makePlate(parent, name, x, y, z, r) {
  const g = furniture(parent, name, x, y, z, 0);
  cyl(g, name + '_Plate', r, r * 0.86, 0.025, MAT.ceramic, 0, 0.0125, 0, 18);
  cyl(g, name + '_Rim', r * 0.68, r * 0.68, 0.012, MAT.paper, 0, 0.03, 0, 18);
  return g;
}

function makePot(parent, name, x, y, z, r, h, material) {
  const g = furniture(parent, name, x, y, z, 0);
  cyl(g, name + '_Body', r, r * 0.82, h, material || MAT.copper, 0, h / 2, 0, 14);
  torus(g, name + '_Rim', r * 0.95, 0.012, material || MAT.copper, 0, h, 0, Math.PI / 2, 0, 0);
  return g;
}

function makeFireplace(parent) {
  const g = furniture(parent, 'FireplacePivot', -4.9, 0.02, 1.45, Math.PI / 2);
  box(g, 'Fireplace_BackPanel', 2.3, 2.95, 0.1, MAT.stone, 0, 1.475, 0.06);
  [-0.9, 0.9].forEach((sx, i) => {
    box(g, 'Fireplace_Pilaster' + i, 0.32, 1.5, 0.55, MAT.stoneLight, sx, 0.75, 0.3);
    box(g, 'Fireplace_PilasterCap' + i, 0.4, 0.1, 0.62, MAT.stoneMid, sx, 1.55, 0.32);
  });
  box(g, 'Fireplace_Lintel', 2.15, 0.28, 0.55, MAT.stoneLight, 0, 1.45, 0.3);
  box(g, 'Fireplace_Mantel', 2.35, 0.13, 0.68, MAT.stoneMid, 0, 1.66, 0.33);
  box(g, 'Fireplace_Hearth', 2.45, 0.09, 0.85, MAT.stoneDark, 0, 0.045, 0.48);
  box(g, 'Fireplace_FireboxBack', 1.18, 1.05, 0.06, MAT.black, 0, 0.53, 0.1);
  box(g, 'Fireplace_FireboxSideL', 0.06, 1.05, 0.5, MAT.black, -0.59, 0.53, 0.34);
  box(g, 'Fireplace_FireboxSideR', 0.06, 1.05, 0.5, MAT.black, 0.59, 0.53, 0.34);
  box(g, 'Fireplace_FireboxTop', 1.18, 0.08, 0.5, MAT.black, 0, 1.05, 0.34);
  box(g, 'Fireplace_FireboxFloor', 1.08, 0.06, 0.44, MAT.stoneDark, 0, 0.05, 0.36);
  box(g, 'Fireplace_SmokeShelf', 1.2, 0.12, 0.28, MAT.black, 0, 1.02, 0.38);
  const logParts = [];
  for (let i = 0; i < 3; i += 1) {
    logParts.push({
      rt: 0.08, rb: 0.09, h: 0.85,
      x: 0, y: 0.2 + i * 0.02, z: 0.34 + (i - 1) * 0.13,
      rx: 0, ry: 0, rz: Math.PI / 2,
      seg: 10
    });
  }
  mergedCylinders(g, 'Fireplace_Logs', MAT.woodDark, logParts);
  for (let i = 0; i < 5; i += 1) {
    const ember = new T.Mesh(new T.SphereGeometry(0.05 + (i % 2) * 0.02, 8, 6), MAT.ember);
    ember.name = 'Fireplace_Ember' + i;
    ember.position.set(-0.32 + i * 0.16, 0.16, 0.38 + (i % 2) * 0.1);
    g.add(ember);
  }
  for (let i = 0; i < 4; i += 1) {
    const flame = new T.Mesh(new T.ConeGeometry(0.08 - i * 0.012, 0.34 + i * 0.1, 8), MAT.fire);
    flame.name = 'Fireplace_Flame' + i;
    flame.position.set(-0.24 + i * 0.16, 0.3 + i * 0.02, 0.4);
    g.add(flame);
  }
  box(g, 'Fireplace_ChimneyBreast', 2.05, 1.3, 0.45, MAT.stone, 0, 2.3, 0.24);
  box(g, 'Fireplace_ChimneyCap', 2.15, 0.12, 0.55, MAT.stoneMid, 0, 2.97, 0.26);
  box(g, 'Fireplace_AndironBar', 1.0, 0.05, 0.06, MAT.iron, 0, 0.18, 0.56);
  makeCandle(g, 'Fireplace_CandleL', -0.82, 1.74, 0.5, 0.22);
  makeCandle(g, 'Fireplace_CandleR', 0.82, 1.74, 0.5, 0.22);
  cyl(g, 'Fireplace_Vase', 0.09, 0.07, 0.24, MAT.ceramic, 0.32, 1.82, 0.52, 12);
  mergedSpheres(g, 'Fireplace_VaseFlowers', MAT.flowerPurple, [
    { r: 0.05, x: 0.28, y: 1.99, z: 0.52 },
    { r: 0.045, x: 0.36, y: 2.0, z: 0.5 },
    { r: 0.04, x: 0.32, y: 2.05, z: 0.56 }
  ]);
  return g;
}

function makeBookshelf(parent, name, x, z, baseY, ry, width, height) {
  const g = furniture(parent, name, x, baseY, z, ry);
  const w = width || 1.6;
  const h = height || 2.2;
  const d = 0.36;
  box(g, name + '_Back', w, h, 0.04, MAT.woodDark, 0, h / 2, -d / 2 + 0.02);
  box(g, name + '_SideL', 0.06, h, d, MAT.woodMid, -w / 2 + 0.03, h / 2, 0);
  box(g, name + '_SideR', 0.06, h, d, MAT.woodMid, w / 2 - 0.03, h / 2, 0);
  box(g, name + '_Top', w + 0.08, 0.08, d + 0.06, MAT.woodDark, 0, h - 0.04, 0);
  box(g, name + '_Plinth', w + 0.04, 0.14, d + 0.03, MAT.woodDark, 0, 0.07, 0);
  const shelfYs = [0.5, 0.95, 1.4, 1.85];
  shelfYs.forEach((y, i) => {
    box(g, name + '_Shelf' + i, w - 0.1, 0.045, d - 0.04, MAT.woodMid, 0, y, 0.01);
    makeBooks(g, name + '_ShelfBooks' + i, 0, y + 0.03, 0.03, w - 0.28, 0);
  });
  return g;
}


function makeSconce(parent, name, x, y, z, ry) {
  const g = furniture(parent, name, x, y, z, ry);
  box(g, name + '_Plate', 0.24, 0.34, 0.04, MAT.iron, 0, 0, 0.02);
  box(g, name + '_Arm', 0.06, 0.06, 0.26, MAT.iron, 0, 0.02, 0.16);
  cyl(g, name + '_Cup', 0.08, 0.06, 0.05, MAT.gold, 0, 0.08, 0.28, 10);
  cyl(g, name + '_Candle', 0.03, 0.03, 0.22, MAT.wax, 0, 0.21, 0.28, 10);
  const flame = new T.Mesh(new T.ConeGeometry(0.024, 0.075, 8), MAT.fire);
  flame.name = name + '_Flame';
  flame.position.set(0, 0.36, 0.28);
  g.add(flame);
  return g;
}

function buildLivingRoom(room) {
  makeFireplace(room);
  makeSofa(room, 'SofaPivot', -1.2, 1.45, 0.02, -Math.PI / 2);
  makeArmchair(room, 'ArmchairNorthPivot', -3.3, 0.85, 0.02, Math.PI / 2, MAT.fabricNavy);
  makeArmchair(room, 'ArmchairSouthPivot', -3.3, 2.35, 0.02, Math.PI / 2, MAT.fabricBlue);
  makeTable(room, 'CoffeeTablePivot', -2.55, 1.45, 0.02, 1.1, 0.55, 0.45, { shelf: true });
  makeRug(room, 'LivingRugPivot', -2.1, 1.45, 0.02, 3.2, 2.2, MAT.rugBlue, MAT.rugCream);
  makeBookshelf(room, 'BookshelfPivot', 2.5, 0.62, 0.02, 0, 1.6, 2.2);
  makePlant(room, 'LivingPlantPivot', -4.35, 3.35, 0.02, 1.0, MAT.flowerPurple);
  makeTable(room, 'SideTablePivot', -0.62, 2.78, 0.02, 0.5, 0.5, 0.55, { shelf: false });
  makeLamp(room, 'SideTableLampPivot', -0.62, 0.62, 2.78, 0.9);
  makeChandelier(room, 'LivingChandelierPivot', -1.4, 2.45, 2.0, 0.38, 6);

  const console = furniture(room, 'EntryConsolePivot', 4.72, 0.02, 2.3, -Math.PI / 2);
  box(console, 'EntryConsole_Top', 0.9, 0.05, 0.3, MAT.woodMid, 0, 0.8, 0);
  box(console, 'EntryConsole_Apron', 0.84, 0.12, 0.24, MAT.woodDark, 0, 0.72, 0);
  [-0.36, 0.36].forEach((sx, i) => {
    [-0.1, 0.1].forEach((sz, j) => {
      box(console, 'EntryConsole_Leg' + i + j, 0.05, 0.72, 0.05, MAT.woodDark, sx, 0.36, sz);
    });
  });
  cyl(console, 'EntryConsole_Bowl', 0.13, 0.09, 0.08, MAT.ceramic, 0, 0.87, 0.02, 14);
  makeCandle(console, 'EntryConsole_Candle', 0.28, 0.83, 0.0, 0.2);
  makePainting(room, 'EntryMirrorPivot', 4.88, 2.05, 2.3, 0.72, 0.96, -Math.PI / 2, 'mirror');

  makeCurtains(room, 'LivingFrontCurtain', -3.2, 0.02, 3.56, 1.5, 2.5, Math.PI);
  makeCurtains(room, 'KitchenFrontCurtain', 2.6, 0.02, 3.56, 1.5, 2.5, Math.PI);
  makeCurtains(room, 'LivingWestCurtain', -4.67, 0.02, 3.1, 1.2, 2.5, Math.PI / 2);

  const coffeeBooks = makeBooks(room, 'CoffeeBooksPivot', -2.65, 0.49, 1.36, 0.34, 0.25);
  cyl(room, 'CoffeeCup', 0.055, 0.045, 0.07, MAT.ceramic, -2.95, 0.53, 1.55, 12);
  torus(room, 'CoffeeCupHandle', 0.045, 0.012, MAT.ceramic, -3.0, 0.54, 1.55, 0, 0, 0);
}

function buildDiningRoom(room) {
  makeRug(room, 'DiningRugPivot', -3.0, -1.7, 0.02, 3.1, 2.5, MAT.rugBlue, MAT.rugCream);
  makeTable(room, 'DiningTablePivot', -3.0, -1.7, 0.02, 2.2, 1.0, 0.76, { topMaterial: MAT.woodWarm });
  makeChair(room, 'DiningChairN1Pivot', -3.55, -2.5, 0.02, 0, MAT.fabricBlue);
  makeChair(room, 'DiningChairN2Pivot', -2.45, -2.5, 0.02, 0, MAT.fabricBlue);
  makeChair(room, 'DiningChairS1Pivot', -3.55, -0.9, 0.02, Math.PI, MAT.fabricBlue);
  makeChair(room, 'DiningChairS2Pivot', -2.45, -0.9, 0.02, Math.PI, MAT.fabricBlue);
  makeChair(room, 'DiningChairW1Pivot', -4.38, -1.7, 0.02, Math.PI / 2, MAT.fabricNavy);
  makeChair(room, 'DiningChairE1Pivot', -1.62, -1.7, 0.02, -Math.PI / 2, MAT.fabricNavy);

  box(room, 'DiningRunner', 2.3, 0.018, 0.3, MAT.fabricNavy, -3.0, 0.795, -1.7);
  makeCandle(room, 'DiningCandleW', -3.75, 0.79, -1.7, 0.24);
  makeCandle(room, 'DiningCandleE', -2.25, 0.79, -1.7, 0.24);
  cyl(room, 'DiningVase', 0.09, 0.07, 0.24, MAT.ceramic, -3.0, 0.9, -1.7, 12);
  mergedSpheres(room, 'DiningVaseFlowers', MAT.flowerBlue, [
    { r: 0.055, x: -3.06, y: 1.12, z: -1.7 },
    { r: 0.05, x: -2.96, y: 1.16, z: -1.66 },
    { r: 0.045, x: -3.02, y: 1.19, z: -1.74 },
    { r: 0.04, x: -2.92, y: 1.09, z: -1.73 }
  ]);
  [[-3.55, -2.15], [-2.45, -2.15], [-3.55, -1.25], [-2.45, -1.25], [-4.0, -1.7], [-2.0, -1.7]].forEach((pos, i) => {
    makePlate(room, 'DiningPlate' + i, pos[0], 0.795, pos[1], 0.14);
  });

  const sideboard = furniture(room, 'SideboardPivot', -4.62, 0.02, -0.6, Math.PI / 2);
  box(sideboard, 'Sideboard_Body', 1.6, 0.78, 0.44, MAT.woodMid, 0, 0.42, 0);
  box(sideboard, 'Sideboard_Top', 1.7, 0.06, 0.5, MAT.woodDark, 0, 0.84, 0);
  box(sideboard, 'Sideboard_Base', 1.64, 0.12, 0.46, MAT.woodDark, 0, 0.06, 0);
  [-0.38, 0.38].forEach((sx, i) => {
    box(sideboard, 'Sideboard_Door' + i, 0.68, 0.56, 0.03, MAT.woodWarm, sx, 0.48, 0.225);
    box(sideboard, 'Sideboard_DoorPanel' + i, 0.5, 0.38, 0.02, MAT.woodMid, sx, 0.5, 0.245);
    sphere(sideboard, 'Sideboard_Knob' + i, 0.038, MAT.goldBright, sx + (i === 0 ? 0.25 : -0.25), 0.48, 0.27, 10, 8);
    box(sideboard, 'Sideboard_Leg' + i, 0.07, 0.12, 0.07, MAT.woodDark, sx * 0.9, 0.06, 0.14);
  });
  makePot(sideboard, 'Sideboard_Jug', 0.42, 0.87, 0, 0.09, 0.26, MAT.ceramic);
  makePlate(sideboard, 'Sideboard_PlateStack', -0.35, 0.87, 0.02, 0.15);
  makeCandle(sideboard, 'Sideboard_Candle', -0.62, 0.87, 0, 0.22);
  makePainting(room, 'DiningPaintingPivot', -4.86, 1.9, -0.6, 0.95, 0.72, Math.PI / 2);
  makeChandelier(room, 'DiningChandelierPivot', -3.0, 2.38, -1.7, 0.5, 8);
  makeCurtains(room, 'DiningBackCurtain', -3.0, 0.02, -3.56, 1.5, 2.5, 0);
  makeCurtains(room, 'DiningWestCurtain', -4.67, 0.02, -2.4, 1.2, 2.5, Math.PI / 2);
}

function buildKitchen(room) {
  const counter = furniture(room, 'KitchenCounterPivot', 1.1, 0.02, -3.37, 0);
  box(counter, 'KitchenCounter_Body', 4.2, 0.82, 0.62, MAT.woodMid, 0, 0.41, 0);
  box(counter, 'KitchenCounter_Top', 4.3, 0.065, 0.7, MAT.stoneLight, 0, 0.87, 0);
  box(counter, 'KitchenCounter_Backsplash', 4.2, 0.55, 0.035, MAT.stone, 0, 1.18, -0.3);
  for (let i = 0; i < 6; i += 1) {
    const x = -1.75 + i * 0.7;
    box(counter, 'KitchenCabinetDoor' + i, 0.62, 0.62, 0.03, MAT.woodWarm, x, 0.44, 0.32);
    box(counter, 'KitchenCabinetInset' + i, 0.46, 0.44, 0.02, MAT.woodMid, x, 0.44, 0.345);
    sphere(counter, 'KitchenCabinetKnob' + i, 0.032, MAT.goldBright, x + 0.24, 0.5, 0.36, 10, 8);
  }
  box(counter, 'KitchenSinkRim', 0.62, 0.02, 0.46, MAT.stoneDark, -0.5, 0.905, 0.03);
  box(counter, 'KitchenSinkBasin', 0.54, 0.14, 0.38, MAT.black, -0.5, 0.84, 0.03);
  cyl(counter, 'KitchenFaucetBase', 0.035, 0.045, 0.16, MAT.iron, -0.5, 0.96, -0.2, 10);
  tubeBetween(counter, 'KitchenFaucetSpout', [-0.5, 1.03, -0.2], [-0.5, 1.03, 0.08], 0.022, MAT.iron, 8);
  tubeBetween(counter, 'KitchenFaucetDown', [-0.5, 1.03, 0.08], [-0.5, 0.96, 0.08], 0.02, MAT.iron, 8);

  const stove = furniture(room, 'KitchenStovePivot', 2.7, 0.02, -3.33, 0);
  box(stove, 'Stove_Body', 0.8, 0.84, 0.64, MAT.iron, 0, 0.42, 0);
  box(stove, 'Stove_Top', 0.86, 0.05, 0.7, MAT.black, 0, 0.87, 0);
  box(stove, 'Stove_OvenDoor', 0.58, 0.34, 0.03, MAT.black, 0, 0.36, 0.33);
  box(stove, 'Stove_OvenWindow', 0.4, 0.18, 0.02, MAT.glassWarm, 0, 0.36, 0.35);
  box(stove, 'Stove_Handle', 0.5, 0.04, 0.04, MAT.gold, 0, 0.58, 0.35);
  [[-0.22, -0.16], [0.22, -0.16], [-0.22, 0.16], [0.22, 0.16]].forEach((pos, i) => {
    torus(stove, 'Stove_Burner' + i, 0.1, 0.018, MAT.iron, pos[0], 0.9, pos[1], Math.PI / 2, 0, 0);
  });
  makePot(stove, 'Stove_Pot', 0.22, 0.91, 0.16, 0.12, 0.2, MAT.iron);
  tubeBetween(stove, 'Stove_PotHandle', [0.1, 1.13, 0.16], [0.34, 1.13, 0.16], 0.02, MAT.iron, 8);

  const hood = furniture(room, 'KitchenHoodPivot', 2.7, 0.02, -3.5, 0);
  box(hood, 'KitchenHood_Body', 1.05, 1.55, 0.55, MAT.stoneMid, 0, 1.95, 0.05);
  box(hood, 'KitchenHood_TrimBottom', 1.16, 0.1, 0.62, MAT.woodDark, 0, 1.22, 0.08);
  box(hood, 'KitchenHood_Glow', 0.8, 0.05, 0.12, MAT.lanternGlow, 0, 1.17, 0.1);
  box(hood, 'KitchenHood_Shelf', 1.2, 0.08, 0.65, MAT.woodDark, 0, 1.22, 0.08);
  box(hood, 'KitchenHood_Trim', 1.15, 0.1, 0.6, MAT.stoneMid, 0, 2.74, 0.06);

  const shelfLeft = furniture(room, 'KitchenShelfLeftPivot', -0.35, 0.02, -3.58, 0);
  [1.55, 1.9, 2.25].forEach((y, i) => {
    box(shelfLeft, 'KitchenShelfLeft_Board' + i, 1.15, 0.05, 0.3, MAT.woodMid, 0, y, 0);
  });
  makePlate(shelfLeft, 'KitchenShelfPlate1', -0.35, 1.58, 0, 0.13);
  makePlate(shelfLeft, 'KitchenShelfPlate2', 0.05, 1.58, 0, 0.13);
  makePot(shelfLeft, 'KitchenShelfJar1', -0.38, 1.93, 0, 0.07, 0.18, MAT.ceramic);
  makePot(shelfLeft, 'KitchenShelfJar2', 0.02, 1.93, 0, 0.07, 0.14, MAT.ceramic);
  makePot(shelfLeft, 'KitchenShelfJar3', 0.36, 1.93, 0, 0.06, 0.22, MAT.copper);

  const shelfRight = furniture(room, 'KitchenShelfRightPivot', 3.42, 0.02, -3.58, 0);
  [1.55, 1.9, 2.25].forEach((y, i) => {
    box(shelfRight, 'KitchenShelfRight_Board' + i, 0.4, 0.05, 0.3, MAT.woodMid, 0, y, 0);
  });
  makePot(shelfRight, 'KitchenShelfRightPot', 0, 1.58, 0, 0.09, 0.18, MAT.copper);

  const pantry = furniture(room, 'KitchenPantryPivot', -1.02, 0.02, -0.35, Math.PI / 2);
  box(pantry, 'KitchenPantry_Body', 1.0, 2.2, 0.5, MAT.woodMid, 0, 1.1, 0);
  box(pantry, 'KitchenPantry_Crown', 1.1, 0.1, 0.56, MAT.woodDark, 0, 2.25, 0);
  [-0.24, 0.24].forEach((sx, i) => {
    box(pantry, 'KitchenPantry_Door' + i, 0.44, 1.98, 0.03, MAT.woodWarm, sx, 1.1, 0.26);
    sphere(pantry, 'KitchenPantry_Knob' + i, 0.032, MAT.goldBright, sx + (i === 0 ? 0.16 : -0.16), 1.15, 0.29, 10, 8);
  });
  makePot(pantry, 'KitchenPantryJar', -0.26, 2.3, 0, 0.07, 0.16, MAT.ceramic);

  makeTable(room, 'KitchenPrepTablePivot', 1.2, -1.45, 0.02, 1.4, 0.75, 0.82, { shelf: true, topMaterial: MAT.woodLight });
  const prep = group(room, 'KitchenPrepProps', 1.2, 0.84, -1.45, 0);
  cyl(prep, 'PrepBowl', 0.18, 0.13, 0.1, MAT.ceramic, -0.25, 0.06, 0.05, 16);
  mergedSpheres(prep, 'PrepVegetables', MAT.leaf, [
    { r: 0.055, x: -0.3, y: 0.13, z: 0.05 },
    { r: 0.05, x: -0.2, y: 0.14, z: 0.02 },
    { r: 0.045, x: -0.25, y: 0.2, z: 0.08 }
  ]);
  box(prep, 'PrepBoard', 0.4, 0.03, 0.26, MAT.woodWarm, 0.3, 0.015, 0.0, 0.2);
  box(prep, 'PrepKnife', 0.24, 0.012, 0.04, MAT.iron, 0.3, 0.035, 0.0, 0.2);
  makeCandle(prep, 'PrepCandle', -0.5, 0.0, -0.18, 0.18);

  const rack = furniture(room, 'KitchenPotRackPivot', 1.2, 2.36, -1.45, 0);
  box(rack, 'PotRack_Bar', 1.5, 0.05, 0.05, MAT.iron, 0, 0, 0);
  [-0.55, 0, 0.55].forEach((x, i) => {
    box(rack, 'PotRack_Hook' + i, 0.025, 0.2, 0.025, MAT.iron, x, -0.1, 0);
    makePot(rack, 'PotRack_Pot' + i, x, -0.42, 0, 0.12, 0.2, i === 1 ? MAT.copper : MAT.iron);
  });

  makePlant(room, 'KitchenHerb1Pivot', 0.8, -3.6, 1.17, 0.38, MAT.flowerWhite);
  makePlant(room, 'KitchenHerb2Pivot', 1.1, -3.6, 1.17, 0.32, MAT.flowerPurple);
  makePlant(room, 'KitchenHerb3Pivot', 1.4, -3.6, 1.17, 0.35, MAT.flowerBlue);
  makeBarrel(room, 'KitchenBarrelPivot', 3.18, -2.65, 0.02, 0.9);
  makeCrate(room, 'KitchenCratePivot', 2.6, -2.3, 0.02, 0.5, 0.25);
  makeCrate(room, 'KitchenCrate2Pivot', 2.6, -2.3, 0.39, 0.34, -0.2);
  makeCurtains(room, 'KitchenBackCurtain', 1.1, 0.02, -3.56, 1.4, 2.3, 0);
}

function buildStorage(room) {
  const shelf = furniture(room, 'StorageShelfPivot', 4.74, 0.02, -2.9, -Math.PI / 2);
  [1.15, 1.6, 2.05].forEach((y, i) => {
    box(shelf, 'StorageShelfBoard' + i, 1.25, 0.05, 0.3, MAT.woodMid, 0, y, 0);
  });
  box(shelf, 'StorageShelfFrameL', 0.05, 2.2, 0.3, MAT.woodDark, -0.62, 1.1, 0);
  box(shelf, 'StorageShelfFrameR', 0.05, 2.2, 0.3, MAT.woodDark, 0.62, 1.1, 0);
  makePot(shelf, 'StorageJar1', -0.32, 1.18, 0, 0.09, 0.22, MAT.ceramic);
  makePot(shelf, 'StorageJar2', 0.12, 1.18, 0, 0.1, 0.16, MAT.ceramic);
  makePot(shelf, 'StorageJar3', -0.2, 1.63, 0, 0.08, 0.2, MAT.copper);
  makeSack(shelf, 'StorageSackShelf', 0.3, 0, 1.6, 0.6);
  makeCrate(room, 'StorageCratePivot', 4.2, -2.55, 0.02, 0.48, 0.2);
  makeCrate(room, 'StorageCrate2Pivot', 3.95, -3.2, 0.02, 0.42, -0.15);
  makeSack(room, 'StorageSackPivot', 4.55, -3.3, 0.02, 0.85);
  makeBarrel(room, 'StorageBarrelPivot', 4.5, -2.15, 0.02, 0.8);
  const broom = furniture(room, 'StorageBroomPivot', 3.75, 0.02, -3.35, 0.12);
  tubeBetween(broom, 'StorageBroomHandle', [0, 0, 0], [0, 1.6, 0.1], 0.025, MAT.woodMid, 8);
  const bristles = new T.Mesh(new T.ConeGeometry(0.16, 0.34, 8), MAT.wax);
  bristles.name = 'StorageBroomBristles';
  bristles.position.set(0, 0.18, 0.02);
  bristles.rotation.x = Math.PI;
  broom.add(bristles);
  box(room, 'StorageHerbBundle', 0.18, 0.34, 0.12, MAT.leafDark, 4.7, 2.35, -2.4, 0.3);
  makeSconce(room, 'StorageSconcePivot', 4.86, 2.2, -2.2, -Math.PI / 2);
}

function buildMasterBedroom(room) {
  makeRug(room, 'MasterRugPivot', 1.6, 2.2, 3.27, 3.4, 2.6, MAT.rugBlue, MAT.rugCream);
  makeBed(room, 'MasterBedPivot', 2.2, 2.35, 3.27, Math.PI, 1.75, 2.1, true);
  makeWardrobe(room, 'MasterWardrobePivot', -1.0, 0.95, 3.27, 0, 2.0, 2.2, 0.6);
  makeNightstand(room, 'MasterNightstandLPivot', 1.1, 3.35, 3.27, 0);
  makeNightstand(room, 'MasterNightstandRPivot', 3.32, 3.35, 3.27, 0);
  makeLamp(room, 'MasterLampLPivot', 1.1, 3.87, 3.35, 0.85);
  makeLamp(room, 'MasterLampRPivot', 3.32, 3.87, 3.35, 0.85);
  makeTable(room, 'MasterDeskPivot', -3.1, 3.35, 3.27, 1.3, 0.6, 0.78, { ry: 0, topMaterial: MAT.woodWarm });
  makeChair(room, 'MasterDeskChairPivot', -3.1, 2.65, 3.27, 0, MAT.fabricBlue);
  makeBooks(room, 'MasterDeskBooks', -3.45, 0.78, 3.32, 0.34, 0.1);
  makeCandle(room, 'MasterDeskCandle', -2.65, 0.78, 3.32, 0.2);
  cyl(room, 'MasterDeskInk', 0.05, 0.045, 0.07, MAT.iron, -2.82, 0.82, 3.42, 10);
  makePlant(room, 'MasterPlantPivot', -4.3, 3.3, 3.27, 0.95, MAT.flowerPurple);

  const dresser = furniture(room, 'MasterDresserPivot', -4.58, 3.27, 1.1, Math.PI / 2);
  box(dresser, 'MasterDresser_Body', 1.2, 0.86, 0.48, MAT.woodMid, 0, 0.46, 0);
  box(dresser, 'MasterDresser_Top', 1.28, 0.05, 0.54, MAT.woodDark, 0, 0.9, 0);
  [-0.28, 0.28].forEach((sx, i) => {
    box(dresser, 'MasterDresser_Drawer' + i, 0.5, 0.18, 0.03, MAT.woodWarm, sx, 0.55, 0.25);
    sphere(dresser, 'MasterDresser_Knob' + i, 0.032, MAT.goldBright, sx, 0.55, 0.28, 10, 8);
  });
  makePainting(room, 'MasterMirrorPivot', -4.86, 1.95, 1.1, 0.8, 1.0, Math.PI / 2, 'mirror');
  makePainting(room, 'MasterPaintingPivot', 2.2, 5.15, 3.62, 1.05, 0.78, Math.PI);

  makeCurtains(room, 'MasterFrontCurtain', -3.1, 3.27, 3.56, 1.55, 2.5, Math.PI);
  makeCurtains(room, 'MasterBalconyCurtain', 0.5, 3.27, 3.56, 1.4, 2.55, Math.PI);
  makeCurtains(room, 'MasterWestCurtain', -4.67, 3.27, 2.4, 1.3, 2.5, Math.PI / 2);

  const closetShelf = furniture(room, 'ClosetShelfPivot', 4.82, 3.27, 2.7, -Math.PI / 2);
  [1.15, 1.62, 2.09].forEach((y, i) => {
    box(closetShelf, 'ClosetShelfBoard' + i, 1.8, 0.05, 0.32, MAT.woodMid, 0, y, 0);
  });
  box(closetShelf, 'ClosetShelfFrame', 0.06, 2.2, 0.32, MAT.woodDark, 0, 1.1, 0);
  box(room, 'ClosetHangingRail', 0.04, 0.04, 1.55, MAT.iron, 4.55, 5.05, 2.65);
  const clothes = [MAT.fabricBlue, MAT.fabricCream, MAT.fabricNavy, MAT.flowerPurple];
  clothes.forEach((material, i) => {
    const z = 2.05 + i * 0.36;
    box(room, 'ClosetHanger' + i, 0.36, 0.03, 0.03, MAT.woodDark, 4.55, 5.02, z);
    box(room, 'ClosetGarment' + i, 0.12, 0.72, 0.34, material, 4.55, 4.66, z);
  });
  makeCrate(room, 'ClosetBox1', 3.85, 1.9, 3.27, 0.38, 0.1);
  makeCrate(room, 'ClosetBox2', 3.85, 1.9, 3.536, 0.3, -0.15);
  makePainting(room, 'ClosetMirrorPivot', 3.62, 4.35, 3.35, 0.55, 0.9, Math.PI / 2, 'mirror');
  makeSconce(room, 'ClosetSconcePivot', 4.86, 4.7, 2.6, -Math.PI / 2);
}

function buildSecondBedroom(room) {
  makeRug(room, 'SecondRugPivot', -3.5, -1.8, 3.27, 2.4, 1.8, MAT.rugCream, MAT.rugBlue);
  makeBed(room, 'SecondBedPivot', -3.75, -1.5, 3.27, Math.PI / 2, 1.35, 2.0, false);
  makeWardrobe(room, 'SecondWardrobePivot', -3.6, 0.85, 3.27, 0, 1.6, 2.2, 0.6);
  makeNightstand(room, 'SecondNightstandPivot', -4.55, -0.45, 3.27, 0);
  makeLamp(room, 'SecondLampPivot', -4.55, 3.87, -0.45, 0.8);
  makeTable(room, 'SecondDeskPivot', -3.1, -3.33, 3.27, 1.2, 0.55, 0.78, { topMaterial: MAT.woodWarm });
  makeChair(room, 'SecondDeskChairPivot', -3.1, -2.9, 3.27, Math.PI, MAT.fabricBlue);
  makeBookshelf(room, 'SecondBookshelfPivot', -1.35, -0.4, 3.27, -Math.PI / 2, 0.9, 1.2);
  makeBooks(room, 'SecondDeskBooks', -3.4, 0.78, -3.35, 0.3, 0.12);
  makePlant(room, 'SecondPlantPivot', -1.6, 0.3, 3.27, 0.8, MAT.flowerBlue);
  makePainting(room, 'SecondPaintingPivot', -4.86, 4.75, -1.5, 0.9, 0.7, Math.PI / 2);
  makeCurtains(room, 'SecondBackCurtain', -3.1, 3.27, -3.56, 1.35, 2.5, 0);

  const toyColors = [MAT.fabricBlue, MAT.flowerPurple, MAT.leaf];
  toyColors.forEach((material, i) => {
    box(room, 'SecondToy' + i, 0.16, 0.16, 0.16, material, -2.5 + i * 0.22, 3.35, -2.3 + (i % 2) * 0.25, i * 0.5);
  });
}

function buildUpperLanding(room) {
  makeRug(room, 'HallRunnerPivot', 1.15, -1.5, 3.27, 1.8, 3.1, MAT.rugBlue, MAT.rugCream);
  makeTable(room, 'HallConsolePivot', -0.55, 0.24, 3.27, 0.9, 0.32, 0.8, { ry: Math.PI, topMaterial: MAT.woodWarm });
  cyl(room, 'HallConsoleVase', 0.09, 0.07, 0.24, MAT.ceramic, -0.55, 0.88, 0.22, 12);
  mergedSpheres(room, 'HallConsoleFlowers', MAT.flowerPurple, [
    { r: 0.045, x: -0.6, y: 1.07, z: 0.22 },
    { r: 0.04, x: -0.5, y: 1.1, z: 0.2 },
    { r: 0.035, x: -0.55, y: 1.12, z: 0.26 }
  ]);
  makeCandle(room, 'HallConsoleCandle', -0.2, 0.83, 0.2, 0.2);
  makePainting(room, 'HallMirrorPivot', -0.55, 4.6, 0.42, 0.8, 1.0, Math.PI, 'mirror');
  makeWardrobe(room, 'HallCabinetPivot', -0.82, -0.5, 3.27, Math.PI / 2, 0.55, 1.85, 0.4);
  makeSconce(room, 'HallSconce1', -1.08, 4.8, -1.2, Math.PI / 2);
  makeSconce(room, 'HallSconce2', -1.08, 4.8, -3.0, Math.PI / 2);
  makePainting(room, 'HallPaintingPivot', 2.7, 4.75, 0.42, 0.9, 0.7, Math.PI);
  makePlant(room, 'HallPlantPivot', 0.2, -3.3, 3.27, 0.9, MAT.flowerBlue);
}

function makeFlowerBed(parent, name, x, y, z, width, depth, palette) {
  const g = furniture(parent, name, x, y, z, 0);
  box(g, name + '_Soil', width, 0.05, depth, MAT.soil, 0, 0.025, 0);
  const leaves = [];
  const flowers = [];
  const colors = palette || [MAT.flowerPurple, MAT.flowerBlue, MAT.flowerWhite];
  for (let i = 0; i < 10; i += 1) {
    const px = -width / 2 + 0.12 + (i / 9) * (width - 0.24);
    const pz = (i % 3 - 1) * depth * 0.24;
    leaves.push({ r: 0.09, x: px, y: 0.13, z: pz, scale: [1.2, 0.7, 1], ws: 8, hs: 6 });
    flowers.push({ r: 0.05 + (i % 2) * 0.012, x: px, y: 0.2 + (i % 3) * 0.035, z: pz, ws: 8, hs: 6 });
  }
  mergedSpheres(g, name + '_Leaves', MAT.leaf, leaves);
  colors.forEach((material, ci) => {
    const subset = flowers.filter((_, index) => index % colors.length === ci);
    mergedSpheres(g, name + '_Flowers' + ci, material, subset);
  });
  for (let i = 0; i < 4; i += 1) {
    const px = -width / 2 + 0.2 + i * (width - 0.4) / 3;
    mergedCylinders(g, name + '_Stem' + i, MAT.leafDark, [
      { rt: 0.012, rb: 0.015, h: 0.2, x: px, y: 0.12, z: 0.03, seg: 5 }
    ]);
  }
  return g;
}

function makeWisteriaVine(parent, name, points, flowerMaterial) {
  const g = furniture(parent, name, 0, 0, 0, 0);
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(p[0], p[1], p[2])));
  const tube = new T.Mesh(new T.TubeGeometry(curve, 18, 0.018, 6, false), MAT.woodDark);
  tube.name = name + '_Stem';
  g.add(tube);
  const leaves = [];
  const flowers = [];
  for (let i = 1; i < 20; i += 1) {
    const t = i / 20;
    const point = curve.getPoint(t);
    const side = i % 2 === 0 ? 1 : -1;
    leaves.push({
      r: 0.055 + (i % 3) * 0.01,
      x: point.x + side * 0.09,
      y: point.y + 0.02,
      z: point.z + side * 0.03,
      scale: [1.2, 0.65, 1],
      ws: 8,
      hs: 6
    });
  }
  for (let i = 0; i < 10; i += 1) {
    const t = 0.32 + (i / 9) * 0.64;
    const point = curve.getPoint(t);
    flowers.push({
      r: 0.065 - i * 0.004,
      x: point.x + (i % 2 === 0 ? 0.12 : -0.1),
      y: point.y - 0.03,
      z: point.z + (i % 3 - 1) * 0.04,
      ws: 8,
      hs: 6
    });
    flowers.push({
      r: 0.045,
      x: point.x + (i % 2 === 0 ? 0.16 : -0.14),
      y: point.y - 0.1,
      z: point.z
    });
  }
  mergedSpheres(g, name + '_Leaves', MAT.leaf, leaves);
  mergedSpheres(g, name + '_Flowers', flowerMaterial || MAT.flowerPurple, flowers);
  return g;
}

function buildExteriorDecor(root) {
  const decor = group(root, 'ExteriorDecor');
  makeFlowerBed(decor, 'FrontWestFlowerBed', -3.2, 0.97, 4.05, 1.3, 0.28, [MAT.flowerPurple, MAT.flowerBlue]);
  makeFlowerBed(decor, 'FrontEastFlowerBed', 2.6, 0.97, 4.05, 1.3, 0.28, [MAT.flowerBlue, MAT.flowerWhite]);
  makeFlowerBed(decor, 'BackDiningFlowerBed', 3.0, 0.97, -4.05, 1.2, 0.26, [MAT.flowerPurple, MAT.flowerBlue]);
  makeFlowerBed(decor, 'BackKitchenFlowerBed', -1.1, 1.17, -4.03, 1.15, 0.26, [MAT.flowerBlue, MAT.flowerWhite]);
  makeFlowerBed(decor, 'UpperWestFlowerBed', -3.1, 4.21, 4.05, 1.2, 0.26, [MAT.flowerPurple, MAT.flowerBlue]);
  makeFlowerBed(decor, 'BalconyPlanterWestFlowers', -0.95, 3.5, 4.82, 1.1, 0.26, [MAT.flowerPurple, MAT.flowerBlue]);
  makeFlowerBed(decor, 'BalconyPlanterEastFlowers', 0.95, 3.5, 4.82, 1.1, 0.26, [MAT.flowerBlue, MAT.flowerWhite]);
  makeFlowerBed(decor, 'BalconyPlanterMidFlowers', 0, 3.46, 4.84, 0.7, 0.22, [MAT.flowerPurple, MAT.flowerWhite]);
  makeFlowerBed(decor, 'UrnWestFlowers', -1.95, 0.62, 4.5, 0.3, 0.28, [MAT.flowerBlue, MAT.flowerWhite]);
  makeFlowerBed(decor, 'UrnEastFlowers', 1.95, 0.62, 4.5, 0.3, 0.28, [MAT.flowerPurple, MAT.flowerBlue]);

  makeWisteriaVine(decor, 'WisteriaBalcony1', [
    [-1.45, 3.55, 4.9], [-1.5, 3.1, 4.96], [-1.55, 2.65, 4.98], [-1.5, 2.2, 4.94]
  ], MAT.flowerPurple);
  makeWisteriaVine(decor, 'WisteriaBalcony2', [
    [-0.55, 3.55, 4.9], [-0.48, 3.05, 4.96], [-0.55, 2.55, 4.98], [-0.5, 2.05, 4.93]
  ], MAT.flowerBlue);
  makeWisteriaVine(decor, 'WisteriaBalcony3', [
    [0.45, 3.55, 4.9], [0.52, 3.0, 4.96], [0.45, 2.45, 4.99], [0.5, 1.95, 4.94]
  ], MAT.flowerPurple);
  makeWisteriaVine(decor, 'WisteriaBalcony4', [
    [1.45, 3.55, 4.9], [1.4, 3.15, 4.96], [1.46, 2.7, 4.98], [1.4, 2.3, 4.94]
  ], MAT.flowerPurple);
  makeWisteriaVine(decor, 'WisteriaFrontWest', [
    [-4.6, 0.35, 4.02], [-4.55, 1.3, 4.04], [-4.65, 2.3, 4.04], [-4.55, 3.2, 4.05], [-4.6, 4.1, 4.05]
  ], MAT.flowerPurple);
  makeWisteriaVine(decor, 'WisteriaFrontWest2', [
    [-4.25, 0.35, 4.02], [-4.2, 1.35, 4.03], [-4.3, 2.45, 4.03], [-4.2, 3.45, 4.04]
  ], MAT.flowerPurple);
  makeWisteriaVine(decor, 'WisteriaFrontEast', [
    [4.4, 0.35, 4.02], [4.5, 1.3, 4.03], [4.35, 2.5, 4.03], [4.45, 3.5, 4.04]
  ], MAT.flowerBlue);
  makeWisteriaVine(decor, 'WisteriaWestCorner', [
    [-5.21, 0.4, 2.2], [-5.2, 1.5, 2.0], [-5.22, 2.6, 2.3], [-5.2, 3.7, 2.1]
  ], MAT.flowerBlue);
  makeWisteriaVine(decor, 'IvyEastFront', [
    [5.21, 0.4, 2.9], [5.2, 1.4, 2.8], [5.22, 2.6, 3.0], [5.2, 3.7, 2.8]
  ], MAT.flowerBlue);
  makeWisteriaVine(decor, 'IvyEastBack', [
    [5.21, 0.4, -2.9], [5.2, 1.4, -2.8], [5.22, 2.6, -3.0], [5.2, 3.7, -2.8]
  ], MAT.flowerWhite);
  makeWisteriaVine(decor, 'IvyBackCorner', [
    [4.6, 0.4, -4.02], [4.7, 1.5, -4.03], [4.55, 2.8, -4.04], [4.7, 4.0, -4.04]
  ], MAT.flowerWhite);
  return decor;
}

function buildInterior(root) {
  const interior = group(root, 'Interior');
  const living = group(interior, 'LivingRoomPivot', 0, 0, 0, 0);
  const dining = group(interior, 'DiningRoomPivot', 0, 0, 0, 0);
  const kitchen = group(interior, 'KitchenPivot', 0, 0, 0, 0);
  const storage = group(interior, 'StoragePivot', 0, 0, 0, 0);
  const hall = group(interior, 'EntryHallPivot', 0, 0, 0, 0);
  const master = group(interior, 'MasterBedroomPivot', 0, 0, 0, 0);
  const second = group(interior, 'SecondBedroomPivot', 0, 0, 0, 0);
  const landing = group(interior, 'UpperLandingPivot', 0, 0, 0, 0);
  const closet = group(interior, 'ClosetPivot', 0, 0, 0, 0);

  buildLivingRoom(living);
  buildDiningRoom(dining);
  buildKitchen(kitchen);
  buildStorage(storage);
  buildMasterBedroom(master);
  buildSecondBedroom(second);
  buildUpperLanding(landing);
  buildClosetShelves(closet);
  buildExteriorDecor(root);

  // EntryHall stays part of the open living room; it is kept as an empty group for naming clarity.
  hall.position.set(0, 0, 0);

  return interior;
}

function buildClosetShelves(room) {
  // The walk-in closet shelves and garments are built with the master bedroom; keep the group named.
  return room;
}



const ROOM_PIVOT_NAMES = new Set([
  'LivingRoomPivot',
  'DiningRoomPivot',
  'KitchenPivot',
  'StoragePivot',
  'EntryHallPivot',
  'MasterBedroomPivot',
  'SecondBedroomPivot',
  'UpperLandingPivot',
  'ClosetPivot'
]);

function pruneEmptyGroups(node) {
  for (const child of [...node.children]) {
    if (!child.isGroup) continue;
    pruneEmptyGroups(child);
    if (child.children.length === 0) node.remove(child);
  }
}

function mergePivotContents(pivot) {
  pivot.updateWorldMatrix(true, true);
  const inverse = new T.Matrix4().copy(pivot.matrixWorld).invert();
  const meshes = [];
  const visit = (node) => {
    for (const child of [...node.children]) {
      if (child.isMesh) {
        meshes.push(child);
        continue;
      }
      if (child.isGroup && child.name.includes('Pivot')) continue;
      if (child.isGroup) visit(child);
    }
  };
  visit(pivot);
  if (meshes.length < 2) return;

  const buckets = new Map();
  meshes.forEach((mesh) => {
    mesh.updateWorldMatrix(true, false);
    const matrix = new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
    const key = mesh.material.uuid;
    if (!buckets.has(key)) buckets.set(key, { material: mesh.material, parts: [] });
    buckets.get(key).parts.push({ geometry: mesh.geometry, matrix });
  });

  meshes.forEach((mesh) => {
    if (mesh.parent) mesh.parent.remove(mesh);
  });
  pruneEmptyGroups(pivot);

  buckets.forEach((bucket) => {
    const merged = new T.Mesh(mergeParts(bucket.parts), bucket.material);
    merged.name = pivot.name + '_Merged_' + (bucket.material.name || 'mat');
    merged.castShadow = true;
    merged.receiveShadow = true;
    pivot.add(merged);
  });
}

function mergeFurnitureAndStaticPivots(root) {
  root.updateMatrixWorld(true);
  const pivots = [];
  root.traverse((node) => {
    if (!node.isGroup) return;
    if (!node.name.includes('Pivot')) return;
    if (ROOM_PIVOT_NAMES.has(node.name)) return;
    pivots.push(node);
  });
  pivots.forEach(mergePivotContents);
  root.updateMatrixWorld(true);
}

module.exports = function previewModule(moduleRoot, runtime) {
  T = THREE_LIB || runtime.THREE;
  runtime.helpers.clearGroup(moduleRoot);
  createMaterials();

  const root = new T.Group();
  root.name = 'CitizenHouse';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  buildShell(root);
  buildInterior(root);
  mergeFurnitureAndStaticPivots(root);

  root.traverse((object) => {
    if (!object.isMesh) return;
    if (object.geometry) {
      object.geometry.deleteAttribute('uv');
      object.geometry.deleteAttribute('uv2');
    }
    object.castShadow = true;
    object.receiveShadow = true;
  });

  runtime.logger.info('Citizen house architecture built');
};
