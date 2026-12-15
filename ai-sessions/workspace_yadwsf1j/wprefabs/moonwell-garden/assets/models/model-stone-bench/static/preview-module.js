const THREE = require('three');

const ASSET_BRIEF = {
  identity: {
    objectClass: 'ornamental pale stone garden bench',
    confidence: 1,
    assumptions: [
      'The bench is a static garden seat, viewed mainly from the front (+Z) and above.',
      'Gold decoration is concentrated at the two backrest ends, as requested.',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['SeatSlab', 'Backrest', 'FourLegs', 'GoldScrolls'],
    proportions: '1.4 m long, 0.45 m deep, seat 0.40 m high, back 0.72 m high',
    identityCues: ['pale limestone slab', 'low backrest', 'four turned legs', 'gold volute ends'],
  },
  parts: [
    { id: 'SeatSlab', level: 'macro', role: 'main horizontal seat mass', materialRole: 'stoneLight' },
    { id: 'Backrest', level: 'macro', role: 'low rear support with framed panels', materialRole: 'stoneLight' },
    { id: 'FourLegs', level: 'macro', role: 'ground contact and open under-seat structure', materialRole: 'stoneShadow' },
    { id: 'ApronAndStretchers', level: 'meso', role: 'structural rails tying the legs and seat', materialRole: 'stoneShadow' },
    { id: 'GoldScrolls', level: 'meso', role: 'volute ornament at both backrest ends', materialRole: 'gold' },
  ],
  materialRoles: {
    stoneLight: { baseColor: '#EFE7D6', roughness: 0.82, metalness: 0.02 },
    stoneShadow: { baseColor: '#D8CCB5', roughness: 0.86, metalness: 0.02 },
    gold: { baseColor: '#C9A24A', roughness: 0.3, metalness: 0.85 },
  },
  detailBudget: {
    must: ['rounded seat slab', 'low backrest', 'four legs', 'gold volutes at both ends'],
    optional: ['backrest relief panels', 'leg collars', 'stretcher rails'],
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
  for (let i = 0; i < 2400; i += 1) {
    const x = seeded(i * 3 + 1) * 256;
    const y = seeded(i * 3 + 2) * 256;
    const radius = 0.4 + seeded(i * 3 + 3) * 1.5;
    ctx.fillStyle = seeded(i * 7 + 5) > 0.45 ? 'rgba(120,106,86,0.10)' : 'rgba(255,252,242,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = seamColor;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.24;
  for (let y = 24; y < 256; y += 56) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(256, y + 0.5);
    ctx.stroke();
  }
  for (let row = 0; row < 5; row += 1) {
    const offset = row % 2 === 0 ? 0 : 54;
    for (let x = offset; x <= 256; x += 108) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, row * 56 + 0.5);
      ctx.lineTo(x + 0.5, row * 56 + 56.5);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.6, 1.6);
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
  for (let i = 0; i < 700; i += 1) {
    const x = seeded(i * 5 + 9) * 128;
    const y = seeded(i * 5 + 11) * 128;
    const value = 100 + Math.floor(seeded(i * 5 + 13) * 70);
    ctx.fillStyle = `rgba(${value},${value},${value},0.18)`;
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
  const shadowMap = makeStoneTexture(THREE, '#D8CCB5', 'rgba(120,104,82,0.55)');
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
    map: shadowMap,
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

  return { stoneLight, stoneShadow, gold };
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

function bevelBoxGeometry(THREE, width, height, depth, radius = 0.012, bevel = 0.005) {
  const geometry = new THREE.ExtrudeGeometry(roundedRectShape(THREE, width, height, radius), {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 5,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function buildLegsAndFrame(THREE, parent, materials) {
  const group = new THREE.Group();
  group.name = 'FourLegs_And_Rails';
  parent.add(group);

  const legXs = [-0.555, 0.555];
  const legZs = [-0.155, 0.155];
  const footGeometry = bevelBoxGeometry(THREE, 0.132, 0.035, 0.132, 0.018, 0.004);
  const legGeometry = bevelBoxGeometry(THREE, 0.10, 0.265, 0.10, 0.014, 0.004);
  const collarGeometry = bevelBoxGeometry(THREE, 0.118, 0.022, 0.118, 0.010, 0.003);

  legXs.forEach(x => {
    legZs.forEach(z => {
      const foot = addMesh(group, footGeometry, materials.stoneShadow, `Leg_Foot_${x}_${z}`);
      foot.position.set(x, 0.0215, z);
      const leg = addMesh(group, legGeometry, materials.stoneLight, `Leg_Shaft_${x}_${z}`);
      leg.position.set(x, 0.1675, z);
      const collar = addMesh(group, collarGeometry, materials.stoneShadow, `Leg_Collar_${x}_${z}`);
      collar.position.set(x, 0.265, z);
    });
  });

  [-0.155, 0.155].forEach((z, index) => {
    const stretcher = addMesh(group, bevelBoxGeometry(THREE, 1.02, 0.05, 0.055, 0.012, 0.003), materials.stoneShadow, `Frame_LongStretcher_${index}`);
    stretcher.position.set(0, 0.17, z);
  });

  const sideStretcherLeft = addMesh(group, bevelBoxGeometry(THREE, 0.055, 0.05, 0.26, 0.010, 0.003), materials.stoneShadow, 'Frame_SideStretcher_Left');
  sideStretcherLeft.position.set(-0.555, 0.17, 0);
  const sideStretcherRight = addMesh(group, bevelBoxGeometry(THREE, 0.055, 0.05, 0.26, 0.010, 0.003), materials.stoneShadow, 'Frame_SideStretcher_Right');
  sideStretcherRight.position.set(0.555, 0.17, 0);
}

function buildSeat(THREE, parent, materials) {
  const seat = new THREE.Group();
  seat.name = 'SeatSlab_Assembly';
  parent.add(seat);

  addMesh(seat, bevelBoxGeometry(THREE, 1.388, 0.088, 0.438, 0.028, 0.006), materials.stoneLight, 'SeatSlab_Main')
    .position.y = 0.35;
  addMesh(seat, bevelBoxGeometry(THREE, 1.165, 0.035, 0.40, 0.012, 0.004), materials.stoneShadow, 'SeatSlab_UnderApron')
    .position.y = 0.292;
  addMesh(seat, bevelBoxGeometry(THREE, 1.36, 0.015, 0.014, 0.006, 0.002), materials.stoneLight, 'SeatSlab_FrontNose')
    .position.set(0, 0.335, 0.216);
}

function buildBackrest(THREE, parent, materials) {
  const back = new THREE.Group();
  back.name = 'Backrest_Group';
  parent.add(back);

  [-0.60, 0.60].forEach((x, index) => {
    addMesh(back, bevelBoxGeometry(THREE, 0.07, 0.31, 0.08, 0.012, 0.004), materials.stoneLight, `Backrest_Stile_${index}`)
      .position.set(x, 0.555, -0.155);
  });

  addMesh(back, bevelBoxGeometry(THREE, 1.20, 0.26, 0.05, 0.012, 0.004), materials.stoneShadow, 'Backrest_MainPanel')
    .position.set(0, 0.53, -0.155);

  const panelGeometry = bevelBoxGeometry(THREE, 0.33, 0.15, 0.016, 0.014, 0.004);
  [-0.39, 0, 0.39].forEach((x, index) => {
    const front = addMesh(back, panelGeometry, materials.stoneLight, `Backrest_FrontRelief_${index}`);
    front.position.set(x, 0.53, -0.124);
    const rear = addMesh(back, panelGeometry, materials.stoneLight, `Backrest_RearRelief_${index}`);
    rear.position.set(x, 0.53, -0.186);
  });

  addMesh(back, bevelBoxGeometry(THREE, 1.32, 0.058, 0.085, 0.020, 0.005), materials.stoneLight, 'Backrest_TopRail')
    .position.set(0, 0.686, -0.155);
  addMesh(back, bevelBoxGeometry(THREE, 1.30, 0.018, 0.02, 0.006, 0.003), materials.stoneShadow, 'Backrest_TopRailShadow')
    .position.set(0, 0.653, -0.115);

  addMesh(back, bevelBoxGeometry(THREE, 1.20, 0.025, 0.06, 0.010, 0.003), materials.stoneShadow, 'Backrest_BottomRail')
    .position.set(0, 0.415, -0.155);
}

function scrollPoints(THREE, centerX, centerY, z, direction) {
  const points = [];
  const turns = 1.55;
  const samples = 36;
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const angle = direction * (t * turns * Math.PI * 2 + Math.PI * 0.4);
    const radius = 0.105 * (1 - 0.78 * t);
    points.push(new THREE.Vector3(
      centerX + Math.cos(angle) * radius,
      centerY + Math.sin(angle) * radius,
      z,
    ));
  }
  return points;
}

function buildGoldScrolls(THREE, parent, materials) {
  const group = new THREE.Group();
  group.name = 'GoldScrolls_EndOrnament';
  parent.add(group);

  const leafGeometry = new THREE.SphereGeometry(0.022, 6, 4);
  const centers = [
    { x: -0.60, y: 0.555, z: -0.103, direction: 1 },
    { x: 0.60, y: 0.555, z: -0.103, direction: -1 },
    { x: -0.60, y: 0.555, z: -0.207, direction: -1 },
    { x: 0.60, y: 0.555, z: -0.207, direction: 1 },
  ];

  centers.forEach((center, index) => {
    const points = scrollPoints(THREE, center.x, center.y, center.z, center.direction);
    const curve = new THREE.CatmullRomCurve3(points);
    const scroll = addMesh(group, new THREE.TubeGeometry(curve, 42, 0.009, 5, false), materials.gold, `GoldScroll_Volute_${index}`);
    scroll.castShadow = true;

    const stemStart = points[points.length - 1];
    const stemPoints = [
      stemStart,
      new THREE.Vector3(center.x + center.direction * 0.035, center.y + 0.075, center.z),
      new THREE.Vector3(center.x + center.direction * 0.055, center.y + 0.14, center.z),
    ];
    addMesh(
      group,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stemPoints), 14, 0.007, 5, false),
      materials.gold,
      `GoldScroll_Stem_${index}`,
    );

    [0.0, 0.35, 0.7].forEach((t, leafIndex) => {
      const point = curve.getPoint(t);
      const leaf = addMesh(group, leafGeometry, materials.gold, `GoldScroll_Leaf_${index}_${leafIndex}`);
      leaf.scale.set(1.7, 0.4, 0.8);
      leaf.position.set(point.x + (leafIndex % 2 === 0 ? 0.02 : -0.02), point.y + 0.012, point.z);
      leaf.rotation.z = center.direction * (0.5 + leafIndex * 0.25);
    });

    const rosette = addMesh(group, new THREE.TorusGeometry(0.025, 0.006, 4, 10), materials.gold, `GoldScroll_Rosette_${index}`);
    rosette.position.set(center.x, center.y, center.z);
    const bud = addMesh(group, new THREE.SphereGeometry(0.013, 7, 5), materials.gold, `GoldScroll_Bud_${index}`);
    bud.position.set(center.x, center.y, center.z);
    bud.scale.set(1, 1.5, 1);
  });
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'StoneBenchRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const materials = createMaterials(THREE);
  buildLegsAndFrame(THREE, root, materials);
  buildSeat(THREE, root, materials);
  buildBackrest(THREE, root, materials);
  buildGoldScrolls(THREE, root, materials);

  root.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('Stone bench built: 1.4 x 0.45 x 0.72 m with gold volute ends');
};
