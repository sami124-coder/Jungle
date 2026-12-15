const THREE = require('three');

const ASSET_BRIEF = {
  identity: {
    objectClass: 'fantasy stone flower archway',
    confidence: 1,
    assumptions: [
      'The arch is a free-standing garden gate unit, symmetric front to back.',
      'The wisteria strands are decorative and static; no animation is authored.',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['ColumnLeft', 'ColumnRight', 'ArchSpandrel', 'TopCornice', 'BannerPivot'],
    proportions: '3.2 m wide, 3.1 m tall, 1.0 m maximum depth; clear opening 2.16 m wide, 2.70 m high',
    identityCues: ['pointed arch opening', 'fluted square columns', 'gold spandrel vines', 'purple wisteria', 'blue moon banner'],
  },
  parts: [
    { id: 'Footings', level: 'macro', role: 'ground contact and load spreading', materialRole: 'stoneLight' },
    { id: 'ColumnLeft', level: 'macro', role: 'left structural pier', materialRole: 'stoneLight' },
    { id: 'ColumnRight', level: 'macro', role: 'right structural pier', materialRole: 'stoneLight' },
    { id: 'ArchSpandrel', level: 'macro', role: 'real pointed arch opening and spandrel wall', materialRole: 'stoneLight' },
    { id: 'ArchMoulding', level: 'meso', role: 'stepped stone arch ring with gold inner edge', materialRole: 'stoneLight+gold' },
    { id: 'TopCornice', level: 'macro', role: 'crown, flower trough and depth control', materialRole: 'stoneLight' },
    { id: 'GoldVines', level: 'meso', role: 'flat gold scroll ornament on both spandrel faces', materialRole: 'gold' },
    { id: 'Wisteria', level: 'meso', role: 'three hanging floral curtains under the arch', materialRole: 'purpleFlowers' },
    { id: 'BannerPivot', level: 'macro', role: 'blue moon banner hanging from the left pier', materialRole: 'blueFabric+gold' },
    { id: 'ArchFlora', level: 'meso', role: 'blue-purple flower clusters on spandrels and cornice', materialRole: 'purpleFlowers' },
  ],
  materialRoles: {
    stoneLight: { baseColor: '#EFE7D6', roughness: 0.82, metalness: 0.02 },
    stoneShadow: { baseColor: '#D8CCB5', roughness: 0.86, metalness: 0.02 },
    gold: { baseColor: '#C9A24A', roughness: 0.3, metalness: 0.85 },
    blueFabric: { baseColor: '#2B4278', roughness: 0.62, metalness: 0.08 },
    purpleFlowers: { baseColor: '#8E6BD6', roughness: 0.55, metalness: 0 },
    paleFlowers: { baseColor: '#A98BE8', roughness: 0.52, metalness: 0 },
    leaves: { baseColor: '#5E7C4C', roughness: 0.72, metalness: 0 },
  },
  detailBudget: {
    must: ['real pointed opening', 'fluted columns', 'gold capitals', 'three wisteria strands', 'curved blue banner with moon', 'cornice flower trough'],
    optional: ['small gold leaves', 'banner tassels', 'flower variation'],
  },
};

function seeded(index) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function makeStoneTexture(THREE, baseColor, seamColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is required');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2600; i += 1) {
    const x = seeded(i * 3 + 1) * 256;
    const y = seeded(i * 3 + 2) * 256;
    const radius = 0.4 + seeded(i * 3 + 3) * 1.5;
    const dark = seeded(i * 7 + 5) > 0.45;
    ctx.fillStyle = dark ? 'rgba(120,106,86,0.10)' : 'rgba(255,252,242,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = seamColor;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.28;
  for (let y = 32; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(256, y + 0.5);
    ctx.stroke();
  }
  for (let row = 0; row < 4; row += 1) {
    const offset = row % 2 === 0 ? 0 : 64;
    for (let x = offset; x <= 256; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, row * 64 + 0.5);
      ctx.lineTo(x + 0.5, row * 64 + 64.5);
      ctx.stroke();
    }
  }

  ctx.globalAlpha = 0.20;
  for (let i = 0; i < 14; i += 1) {
    const x = seeded(i * 11 + 4) * 256;
    const y = seeded(i * 11 + 7) * 256;
    ctx.strokeStyle = 'rgba(116,101,80,0.5)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (seeded(i + 30) - 0.5) * 22, y + (seeded(i + 40) - 0.5) * 30);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.35, 1.35);
  texture.anisotropy = 4;
  return texture;
}

function makeMetalRoughness(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is required');
  ctx.fillStyle = '#b9b9b9';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i += 1) {
    const x = seeded(i * 5 + 9) * 128;
    const y = seeded(i * 5 + 11) * 128;
    const value = 100 + Math.floor(seeded(i * 5 + 13) * 70);
    ctx.fillStyle = `rgba(${value},${value},${value},0.20)`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

function createMaterials(THREE) {
  const stoneMap = makeStoneTexture(THREE, '#EFE7D6', 'rgba(150,133,108,0.55)');
  const stoneShadowMap = makeStoneTexture(THREE, '#D8CCB5', 'rgba(120,104,82,0.55)');
  const metalRoughness = makeMetalRoughness(THREE);

  const stoneLight = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stoneMap,
    roughness: 0.82,
    metalness: 0.02,
  });
  stoneLight.name = 'stone-light';

  const stoneShadow = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stoneShadowMap,
    roughness: 0.86,
    metalness: 0.02,
  });
  stoneShadow.name = 'stone-shadow';

  const gold = new THREE.MeshStandardMaterial({
    color: '#C9A24A',
    roughness: 0.3,
    metalness: 0.85,
    roughnessMap: metalRoughness,
  });
  gold.name = 'antique-gold';

  const goldDeep = new THREE.MeshStandardMaterial({
    color: '#9C7733',
    roughness: 0.42,
    metalness: 0.8,
    roughnessMap: metalRoughness,
  });
  goldDeep.name = 'deep-gold';

  const blueFabric = new THREE.MeshPhysicalMaterial({
    color: '#2B4278',
    roughness: 0.62,
    metalness: 0.08,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
  });
  blueFabric.name = 'blue-banner-fabric';

  const blueBack = new THREE.MeshStandardMaterial({
    color: '#22345E',
    roughness: 0.74,
    metalness: 0.03,
  });
  blueBack.name = 'blue-banner-back';

  const purple = new THREE.MeshStandardMaterial({
    color: '#8E6BD6',
    roughness: 0.55,
    metalness: 0,
    flatShading: true,
  });
  purple.name = 'wisteria-purple';

  const palePurple = new THREE.MeshStandardMaterial({
    color: '#A98BE8',
    roughness: 0.52,
    metalness: 0,
    flatShading: true,
  });
  palePurple.name = 'wisteria-pale-purple';

  const leaves = new THREE.MeshStandardMaterial({
    color: '#5E7C4C',
    roughness: 0.72,
    metalness: 0,
    flatShading: true,
  });
  leaves.name = 'violet-leaf-green';

  return { stoneLight, stoneShadow, gold, goldDeep, blueFabric, blueBack, purple, palePurple, leaves };
}

function addMesh(parent, geometry, material, name) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function roundedRectShape(THREE, width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function bevelBoxGeometry(THREE, width, height, depth, radius = 0.014, bevel = 0.006) {
  const geometry = new THREE.ExtrudeGeometry(roundedRectShape(THREE, width, height, radius), {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 4,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function archPoints(THREE, divisions = 16) {
  const left = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(-1.08, 2.12),
    new THREE.Vector2(-0.88, 2.47),
    new THREE.Vector2(0, 2.70),
  );
  const right = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(0, 2.70),
    new THREE.Vector2(0.88, 2.47),
    new THREE.Vector2(1.08, 2.12),
  );
  const points = left.getPoints(divisions);
  points.push(...right.getPoints(divisions).slice(1));
  return points;
}

function archNormal(points, index) {
  const previous = points[Math.max(0, index - 1)];
  const next = points[Math.min(points.length - 1, index + 1)];
  const tangent = new THREE.Vector2(next.x - previous.x, next.y - previous.y);
  if (tangent.lengthSq() < 1e-8) return new THREE.Vector2(0, 1);
  tangent.normalize();
  return new THREE.Vector2(-tangent.y, tangent.x);
}

function buildArchSpandrel(THREE, parent, materials, points) {
  const shape = new THREE.Shape();
  shape.moveTo(-1.594, 2.12);
  shape.lineTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) shape.lineTo(points[i].x, points[i].y);
  shape.lineTo(1.594, 2.12);
  shape.lineTo(1.594, 2.88);
  shape.lineTo(-1.594, 2.88);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    curveSegments: 4,
  });
  geometry.translate(0, 0, -0.13);
  addMesh(parent, geometry, materials.stoneLight, 'ArchSpandrel_PointedWall');
}

function buildArchMoulding(THREE, parent, materials, points) {
  const width = 0.12;
  const inner = points;
  const outer = points.map((point, index) => {
    const normal = archNormal(points, index);
    return point.clone().addScaledVector(normal, width);
  });

  const shape = new THREE.Shape();
  shape.moveTo(inner[0].x, inner[0].y);
  for (let i = 1; i < inner.length; i += 1) shape.lineTo(inner[i].x, inner[i].y);
  for (let i = outer.length - 1; i >= 0; i -= 1) shape.lineTo(outer[i].x, outer[i].y);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.33,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.005,
    bevelThickness: 0.005,
    curveSegments: 4,
  });
  geometry.translate(0, 0, -0.165);
  addMesh(parent, geometry, materials.stoneShadow, 'ArchMoulding_StoneBand');

  [0.174, -0.174].forEach((z, index) => {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(point.x, point.y, z)));
    const trim = new THREE.TubeGeometry(curve, 42, 0.014, 5, false);
    addMesh(parent, trim, materials.gold, `ArchMoulding_GoldEdge_${index}`);
  });
}

function buildColumn(THREE, parent, materials, x, label) {
  const column = new THREE.Group();
  column.name = `${label}_Column`;
  column.position.x = x;
  parent.add(column);

  addMesh(column, bevelBoxGeometry(THREE, 0.604, 0.12, 0.604, 0.03, 0.006), materials.stoneShadow, `${label}_LowerPlinth`)
    .position.y = 0.066;

  addMesh(column, bevelBoxGeometry(THREE, 0.54, 0.10, 0.54, 0.025, 0.005), materials.stoneLight, `${label}_UpperPlinth`)
    .position.y = 0.17;

  addMesh(column, bevelBoxGeometry(THREE, 0.48, 0.08, 0.48, 0.02, 0.004), materials.stoneShadow, `${label}_TorusBase`)
    .position.y = 0.27;

  const shaftBottom = 0.31;
  const shaftTop = 2.05;
  addMesh(
    column,
    new THREE.BoxGeometry(0.30, shaftTop - shaftBottom, 0.30),
    materials.stoneShadow,
    `${label}_FlutedShaftCore`,
  ).position.y = (shaftBottom + shaftTop) / 2;

  const ribHeight = shaftTop - shaftBottom - 0.02;
  [-0.10, 0, 0.10].forEach((offset, index) => {
    const front = addMesh(
      column,
      new THREE.BoxGeometry(0.076, ribHeight, 0.060),
      materials.stoneLight,
      `${label}_FrontRib_${index}`,
    );
    front.position.set(offset, (shaftBottom + shaftTop) / 2, 0.18);

    const back = addMesh(
      column,
      new THREE.BoxGeometry(0.076, ribHeight, 0.060),
      materials.stoneLight,
      `${label}_BackRib_${index}`,
    );
    back.position.set(offset, (shaftBottom + shaftTop) / 2, -0.18);

    const right = addMesh(
      column,
      new THREE.BoxGeometry(0.060, ribHeight, 0.076),
      materials.stoneLight,
      `${label}_RightRib_${index}`,
    );
    right.position.set(0.18, (shaftBottom + shaftTop) / 2, offset);

    const left = addMesh(
      column,
      new THREE.BoxGeometry(0.060, ribHeight, 0.076),
      materials.stoneLight,
      `${label}_LeftRib_${index}`,
    );
    left.position.set(-0.18, (shaftBottom + shaftTop) / 2, offset);
  });

  addMesh(column, bevelBoxGeometry(THREE, 0.44, 0.055, 0.44, 0.018, 0.004), materials.gold, `${label}_GoldCollar`)
    .position.y = 2.065;
  addMesh(column, bevelBoxGeometry(THREE, 0.50, 0.075, 0.50, 0.02, 0.004), materials.stoneLight, `${label}_CapitalEchinus`)
    .position.y = 2.115;
  addMesh(column, bevelBoxGeometry(THREE, 0.56, 0.075, 0.56, 0.018, 0.004), materials.stoneShadow, `${label}_CapitalAbacus`)
    .position.y = 2.19;
  addMesh(column, bevelBoxGeometry(THREE, 0.60, 0.022, 0.60, 0.012, 0.003), materials.gold, `${label}_CapitalGoldCap`)
    .position.y = 2.238;

  const leafGeometry = new THREE.SphereGeometry(0.024, 6, 4);
  [-0.22, 0.22].forEach((offset, index) => {
    const leaf = addMesh(column, leafGeometry, materials.gold, `${label}_CapitalLeaf_${index}`);
    leaf.scale.set(1.7, 0.45, 0.9);
    leaf.rotation.z = offset > 0 ? 0.5 : -0.5;
    leaf.position.set(offset, 2.16, 0.255);
  });
}

function buildCornice(THREE, parent, materials) {
  const cornice = new THREE.Group();
  cornice.name = 'TopCornice_Group';
  parent.add(cornice);

  addMesh(cornice, new THREE.BoxGeometry(3.2, 0.07, 1.0), materials.stoneLight, 'TopCornice_MainSlab').position.y = 2.92;
  addMesh(cornice, new THREE.BoxGeometry(3.16, 0.03, 1.0), materials.stoneShadow, 'TopCornice_ShadowBand').position.y = 2.97;
  addMesh(cornice, new THREE.BoxGeometry(3.2, 0.016, 1.0), materials.gold, 'TopCornice_GoldLip').position.y = 2.993;
  addMesh(cornice, new THREE.BoxGeometry(3.18, 0.032, 0.86), materials.stoneShadow, 'TopCornice_TroughBase').position.y = 3.017;
  [-0.41, 0.41].forEach((z, index) => {
    addMesh(cornice, new THREE.BoxGeometry(3.18, 0.055, 0.06), materials.stoneLight, `TopCornice_TroughLip_${index}`)
      .position.set(0, 3.0605, z);
  });
  [-0.43, 0.43].forEach((z, index) => {
    addMesh(cornice, new THREE.BoxGeometry(3.18, 0.012, 0.075), materials.gold, `TopCornice_GoldTroughTrim_${index}`)
      .position.set(0, 3.094, z);
  });
}

function addTube(parent, points, z, radius, material, name, segments = 24) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(point.x, point.y, z)));
  const geometry = new THREE.TubeGeometry(curve, segments, radius, 5, false);
  return addMesh(parent, geometry, material, name);
}

function buildGoldVines(THREE, parent, materials) {
  const group = new THREE.Group();
  group.name = 'GoldVines_SpandrelOrnament';
  parent.add(group);

  const branches = [
    [
      new THREE.Vector2(-1.50, 2.18), new THREE.Vector2(-1.46, 2.34), new THREE.Vector2(-1.30, 2.46),
      new THREE.Vector2(-1.22, 2.62), new THREE.Vector2(-1.08, 2.74),
    ],
    [
      new THREE.Vector2(-1.44, 2.22), new THREE.Vector2(-1.32, 2.28), new THREE.Vector2(-1.18, 2.25),
      new THREE.Vector2(-1.10, 2.34),
    ],
    [
      new THREE.Vector2(1.50, 2.18), new THREE.Vector2(1.46, 2.34), new THREE.Vector2(1.30, 2.46),
      new THREE.Vector2(1.22, 2.62), new THREE.Vector2(1.08, 2.74),
    ],
    [
      new THREE.Vector2(1.44, 2.22), new THREE.Vector2(1.32, 2.28), new THREE.Vector2(1.18, 2.25),
      new THREE.Vector2(1.10, 2.34),
    ],
  ];

  const leafGeometry = new THREE.SphereGeometry(0.019, 6, 4);
  [0.148, -0.148].forEach((z, faceIndex) => {
    branches.forEach((branch, branchIndex) => {
      addTube(group, branch, z, 0.010, materials.gold, `GoldVines_Branch_${faceIndex}_${branchIndex}`, 22);
      const curve = new THREE.CatmullRomCurve3(branch.map(point => new THREE.Vector3(point.x, point.y, z)));
      for (let i = 1; i <= 4; i += 1) {
        const point = curve.getPoint(i / 5);
        const leaf = addMesh(group, leafGeometry, materials.gold, `GoldVines_Leaf_${faceIndex}_${branchIndex}_${i}`);
        leaf.scale.set(1.8, 0.4, 0.8);
        leaf.position.set(point.x + (i % 2 === 0 ? 0.026 : -0.026), point.y + 0.018, z + 0.004 * Math.sign(z));
        leaf.rotation.z = faceIndex === 0 ? 0.55 : -0.55;
      }
      const end = curve.getPoint(1);
      const rosette = addMesh(group, new THREE.TorusGeometry(0.026, 0.007, 4, 9), materials.gold, `GoldVines_Rosette_${faceIndex}_${branchIndex}`);
      rosette.position.set(end.x, end.y, z + 0.008 * Math.sign(z));
    });
  });
}

function buildArchFlora(THREE, parent, materials) {
  const group = new THREE.Group();
  group.name = 'ArchFlora_BluePurpleClusters';
  parent.add(group);

  const flowerA = new THREE.IcosahedronGeometry(0.042, 1);
  const flowerB = new THREE.IcosahedronGeometry(0.033, 0);
  const clusterCenters = [
    new THREE.Vector3(-1.44, 2.76, 0.20), new THREE.Vector3(-0.92, 2.82, 0.20),
    new THREE.Vector3(0.88, 2.82, 0.20), new THREE.Vector3(1.43, 2.76, 0.20),
    new THREE.Vector3(-1.44, 2.76, -0.20), new THREE.Vector3(-0.92, 2.82, -0.20),
    new THREE.Vector3(0.88, 2.82, -0.20), new THREE.Vector3(1.43, 2.76, -0.20),
    new THREE.Vector3(-1.30, 3.015, 0.30), new THREE.Vector3(-0.55, 3.012, 0.38),
    new THREE.Vector3(0.20, 3.015, 0.36), new THREE.Vector3(0.92, 3.012, 0.30),
    new THREE.Vector3(1.34, 3.007, 0.22), new THREE.Vector3(-1.34, 3.007, -0.22),
    new THREE.Vector3(-0.45, 3.012, -0.36), new THREE.Vector3(0.48, 3.015, -0.36),
    new THREE.Vector3(1.24, 3.007, -0.26),
  ];

  clusterCenters.forEach((center, clusterIndex) => {
    for (let i = 0; i < 5; i += 1) {
      const geometry = i % 3 === 0 ? flowerB : flowerA;
      const material = i % 2 === 0 ? materials.purple : materials.palePurple;
      const flower = addMesh(group, geometry, material, `ArchFlora_Flower_${clusterIndex}_${i}`);
      const angle = (i / 5) * Math.PI * 2 + seeded(clusterIndex * 17 + i) * 0.8;
      const radius = 0.025 + seeded(clusterIndex * 11 + i + 4) * 0.045;
      flower.position.set(
        center.x + Math.cos(angle) * radius,
        center.y + (seeded(i + clusterIndex * 19) - 0.42) * 0.045,
        center.z + Math.sin(angle) * radius,
      );
      const scale = 0.72 + seeded(i + clusterIndex * 23) * 0.48;
      flower.scale.set(scale, scale * 0.9, scale);
    }
  });

  const leafGeometry = new THREE.OctahedronGeometry(0.03, 0);
  for (let i = 0; i < 16; i += 1) {
    const leaf = addMesh(group, leafGeometry, materials.leaves, `ArchFlora_Leaf_${i}`);
    const side = i % 2 === 0 ? 1 : -1;
    leaf.position.set(-1.48 + (i / 16) * 2.96, 3.025 + (seeded(i) - 0.5) * 0.04, side * (0.22 + seeded(i + 2) * 0.14));
    leaf.scale.set(1.6, 0.35, 0.85);
    leaf.rotation.z = 0.4 + seeded(i + 5) * 0.8;
  }
}

function archTopAtX(points, x) {
  let closest = points[0];
  let distance = Infinity;
  points.forEach(point => {
    const d = Math.abs(point.x - x);
    if (d < distance) {
      distance = d;
      closest = point;
    }
  });
  return closest.y;
}

function buildWisteria(THREE, parent, materials, archCurvePoints) {
  const group = new THREE.Group();
  group.name = 'Wisteria_HangingCurtains';
  parent.add(group);

  const flowerA = new THREE.IcosahedronGeometry(0.038, 1);
  const flowerB = new THREE.IcosahedronGeometry(0.028, 0);
  const leafGeometry = new THREE.OctahedronGeometry(0.032, 0);
  const strands = [
    { x: -0.30, length: 0.96, phase: 0.4, z: 0.02 },
    { x: 0.18, length: 0.82, phase: 2.1, z: -0.03 },
    { x: 0.69, length: 0.70, phase: 4.2, z: 0.02 },
  ];

  strands.forEach((strand, strandIndex) => {
    const topY = archTopAtX(archCurvePoints, strand.x) - 0.035;
    const points = [];
    const steps = 12;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      points.push(new THREE.Vector3(
        strand.x + Math.sin(t * 2.8 + strand.phase) * 0.045,
        topY - strand.length * t,
        strand.z + Math.sin(t * 3.6 + strand.phase * 0.7) * 0.035,
      ));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    addMesh(group, new THREE.TubeGeometry(curve, 28, 0.008, 5, false), materials.leaves, `Wisteria_Vine_${strandIndex}`);

    for (let i = 1; i <= 10; i += 1) {
      const t = i / 11;
      const point = curve.getPoint(t);
      const spread = 0.035 + seeded(strandIndex * 31 + i) * 0.025;
      const flowerCount = i < 3 ? 2 : 3;
      for (let f = 0; f < flowerCount; f += 1) {
        const angle = (f / flowerCount) * Math.PI * 2 + seeded(strandIndex * 13 + i * 5 + f) * 1.2;
        const flower = addMesh(
          group,
          f === 0 ? flowerA : flowerB,
          (i + f) % 2 === 0 ? materials.purple : materials.palePurple,
          `Wisteria_Flower_${strandIndex}_${i}_${f}`,
        );
        flower.position.set(
          point.x + Math.cos(angle) * spread,
          point.y + (seeded(i * 7 + f) - 0.5) * 0.045,
          point.z + Math.sin(angle) * spread,
        );
        const scale = 0.72 + seeded(strandIndex * 19 + i * 3 + f) * 0.5;
        flower.scale.set(scale, scale * 0.85, scale);
      }
      if (i % 3 === 0) {
        const leaf = addMesh(group, leafGeometry, materials.leaves, `Wisteria_Leaf_${strandIndex}_${i}`);
        leaf.position.set(point.x + 0.035, point.y + 0.005, point.z + 0.015);
        leaf.scale.set(1.5, 0.28, 0.7);
        leaf.rotation.z = 0.7 + seeded(i) * 0.7;
      }
    }
  });
}

function bannerSurfaceZ(u, v) {
  return 0.036 * Math.sin(Math.PI * u) + 0.015 * Math.sin(u * Math.PI * 5 + 0.4) * (0.35 + 0.65 * v);
}

function buildBannerShell(THREE, width, height, thickness, segmentsX, segmentsY) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const halfW = width / 2;
  const halfH = height / 2;

  const addLayer = (side) => {
    const base = positions.length / 3;
    for (let j = 0; j <= segmentsY; j += 1) {
      const v = j / segmentsY;
      for (let i = 0; i <= segmentsX; i += 1) {
        const u = i / segmentsX;
        const x = -halfW + width * u;
        const y = -halfH + height * v;
        const z = bannerSurfaceZ(u, v) + side * thickness / 2;
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }
    return base;
  };

  const frontBase = addLayer(1);
  const backBase = addLayer(-1);
  const stride = segmentsX + 1;

  for (let j = 0; j < segmentsY; j += 1) {
    for (let i = 0; i < segmentsX; i += 1) {
      const a = frontBase + j * stride + i;
      const b = a + 1;
      const c = a + stride + 1;
      const d = a + stride;
      indices.push(a, b, c, a, c, d);

      const ea = backBase + j * stride + i;
      const eb = ea + 1;
      const ec = ea + stride + 1;
      const ed = ea + stride;
      indices.push(ea, ec, eb, ea, ed, ec);
    }
  }

  const addSideQuad = (a, b, c, d) => {
    const base = positions.length / 3;
    [a, b, c, d].forEach(point => {
      positions.push(point.x, point.y, point.z);
      uvs.push(point.u, point.v);
    });
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  for (let i = 0; i < segmentsX; i += 1) {
    const u0 = i / segmentsX;
    const u1 = (i + 1) / segmentsX;
    const top0 = new THREE.Vector3(-halfW + width * u0, halfH, bannerSurfaceZ(u0, 1) + thickness / 2);
    const top1 = new THREE.Vector3(-halfW + width * u1, halfH, bannerSurfaceZ(u1, 1) + thickness / 2);
    const backTop1 = new THREE.Vector3(top1.x, top1.y, bannerSurfaceZ(u1, 1) - thickness / 2);
    const backTop0 = new THREE.Vector3(top0.x, top0.y, bannerSurfaceZ(u0, 1) - thickness / 2);
    addSideQuad(
      { ...top0, u: u0, v: 1 }, { ...top1, u: u1, v: 1 },
      { ...backTop1, u: u1, v: 1 }, { ...backTop0, u: u0, v: 1 },
    );

    const bottom0 = new THREE.Vector3(-halfW + width * u0, -halfH, bannerSurfaceZ(u0, 0) + thickness / 2);
    const bottom1 = new THREE.Vector3(-halfW + width * u1, -halfH, bannerSurfaceZ(u1, 0) + thickness / 2);
    const backBottom1 = new THREE.Vector3(bottom1.x, bottom1.y, bannerSurfaceZ(u1, 0) - thickness / 2);
    const backBottom0 = new THREE.Vector3(bottom0.x, bottom0.y, bannerSurfaceZ(u0, 0) - thickness / 2);
    addSideQuad(
      { ...bottom1, u: u1, v: 0 }, { ...bottom0, u: u0, v: 0 },
      { ...backBottom0, u: u0, v: 0 }, { ...backBottom1, u: u1, v: 0 },
    );
  }

  for (let j = 0; j < segmentsY; j += 1) {
    const v0 = j / segmentsY;
    const v1 = (j + 1) / segmentsY;
    const left0 = new THREE.Vector3(-halfW, -halfH + height * v0, bannerSurfaceZ(0, v0) + thickness / 2);
    const left1 = new THREE.Vector3(-halfW, -halfH + height * v1, bannerSurfaceZ(0, v1) + thickness / 2);
    const backLeft1 = new THREE.Vector3(left1.x, left1.y, bannerSurfaceZ(0, v1) - thickness / 2);
    const backLeft0 = new THREE.Vector3(left0.x, left0.y, bannerSurfaceZ(0, v0) - thickness / 2);
    addSideQuad(
      { ...left1, u: 0, v: v1 }, { ...left0, u: 0, v: v0 },
      { ...backLeft0, u: 0, v: v0 }, { ...backLeft1, u: 0, v: v1 },
    );

    const right0 = new THREE.Vector3(halfW, -halfH + height * v0, bannerSurfaceZ(1, v0) + thickness / 2);
    const right1 = new THREE.Vector3(halfW, -halfH + height * v1, bannerSurfaceZ(1, v1) + thickness / 2);
    const backRight1 = new THREE.Vector3(right1.x, right1.y, bannerSurfaceZ(1, v1) - thickness / 2);
    const backRight0 = new THREE.Vector3(right0.x, right0.y, bannerSurfaceZ(1, v0) - thickness / 2);
    addSideQuad(
      { ...right0, u: 1, v: v0 }, { ...right1, u: 1, v: v1 },
      { ...backRight1, u: 1, v: v1 }, { ...backRight0, u: 1, v: v0 },
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createCrescentGeometry(THREE) {
  const outerRadius = 0.118;
  const innerRadius = 0.096;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, Math.PI * 0.28, Math.PI * 1.72, false);
  shape.absarc(0.052, 0, innerRadius, Math.PI * 1.72, Math.PI * 0.28, true);
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    steps: 1,
    curveSegments: 18,
  });
}

function buildBanner(THREE, parent, materials) {
  const pivot = new THREE.Group();
  pivot.name = 'BannerPivot';
  pivot.position.set(-0.72, 1.65, 0.02);
  parent.add(pivot);

  const banner = new THREE.Mesh(buildBannerShell(THREE, 0.70, 1.40, 0.018, 18, 26), materials.blueFabric);
  banner.name = 'Banner_CurvedBluePanel';
  banner.castShadow = true;
  banner.receiveShadow = true;
  pivot.add(banner);

  const rod = addMesh(pivot, new THREE.CylinderGeometry(0.018, 0.018, 0.78, 10), materials.gold, 'Banner_GoldRod');
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0.02, 0.705, 0.015);
  [-0.38, 0.42].forEach((x, index) => {
    addMesh(pivot, new THREE.SphereGeometry(0.028, 8, 6), materials.gold, `Banner_RodFinial_${index}`)
      .position.set(x, 0.705, 0.015);
  });

  const crescent = createCrescentGeometry(THREE);
  [0.052, -0.040].forEach((z, index) => {
    const moon = addMesh(pivot, crescent, materials.gold, `Banner_GoldMoon_${index}`);
    moon.position.set(0, 0.13, z);
    moon.rotation.y = index === 0 ? 0 : Math.PI;
    moon.scale.set(1.0, 1.0, 1.0);
  });

  const starGeometry = new THREE.OctahedronGeometry(0.022, 0);
  [
    [0.12, 0.30, 0.055], [-0.12, 0.22, 0.055], [0.08, -0.03, 0.055],
  ].forEach((position, index) => {
    const star = addMesh(pivot, starGeometry, materials.gold, `Banner_GoldStar_${index}`);
    star.position.set(position[0], position[1], position[2]);
    star.scale.set(1, 1.6, 0.5);
  });

  const tassel = new THREE.CylinderGeometry(0.012, 0.022, 0.11, 6);
  [-0.24, 0, 0.24].forEach((x, index) => {
    const cord = addMesh(pivot, new THREE.CylinderGeometry(0.006, 0.006, 0.08, 5), materials.goldDeep, `Banner_TasselCord_${index}`);
    cord.position.set(x, -0.735, 0.02);
    const drop = addMesh(pivot, tassel, materials.goldDeep, `Banner_Tassel_${index}`);
    drop.position.set(x, -0.82, 0.02);
  });

  const diadem = addMesh(pivot, new THREE.TorusGeometry(0.055, 0.009, 5, 14), materials.gold, 'Banner_HangingRing');
  diadem.position.set(0, 0.69, 0.02);
}

function addTopGoldRailing(THREE, parent, materials) {
  const group = new THREE.Group();
  group.name = 'TopCornice_GoldDetails';
  parent.add(group);
  [-0.494, 0.494].forEach((z, index) => {
    addMesh(group, new THREE.BoxGeometry(3.2, 0.022, 0.012), materials.gold, `TopCornice_FrontGoldLine_${index}`)
      .position.set(0, 2.972, z);
  });
  [-0.465, 0.465].forEach((z, index) => {
    addMesh(group, new THREE.BoxGeometry(0.09, 0.055, 0.06), materials.gold, `TopCornice_CornerBlock_${index}`)
      .position.set(-1.52, 3.045, z);
    addMesh(group, new THREE.BoxGeometry(0.09, 0.055, 0.06), materials.gold, `TopCornice_CornerBlockRight_${index}`)
      .position.set(1.52, 3.045, z);
  });
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'ArchGateRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const materials = createMaterials(THREE);
  const archStructure = new THREE.Group();
  archStructure.name = 'ArchStructure';
  root.add(archStructure);

  const points = archPoints(THREE, 16);
  buildColumn(THREE, archStructure, materials, -1.29, 'Left');
  buildColumn(THREE, archStructure, materials, 1.29, 'Right');
  buildArchSpandrel(THREE, archStructure, materials, points);
  buildArchMoulding(THREE, archStructure, materials, points);
  buildCornice(THREE, archStructure, materials);

  const ornament = new THREE.Group();
  ornament.name = 'ArchOrnament';
  root.add(ornament);
  buildGoldVines(THREE, ornament, materials);
  addTopGoldRailing(THREE, ornament, materials);
  buildArchFlora(THREE, ornament, materials);
  buildWisteria(THREE, ornament, materials, points);
  buildBanner(THREE, ornament, materials);

  root.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('Arch gate built: 3.2 x 3.1 x 1.0 m, pointed opening, wisteria and moon banner');
};
