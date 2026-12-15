const THREE = require('three');

const ASSET_BRIEF = {
  identity: {
    objectClass: 'warm glowing garden lantern on a stone plinth',
    confidence: 1,
    assumptions: [
      'The lantern is a static light fixture; no flame animation is authored.',
      'The glow halo is a translucent disc, not a runtime light component.',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['StoneBase', 'GoldPost', 'HexGlassHouse', 'RoofCap', 'Finial'],
    proportions: '1.15 m tall; 0.34 m square stone base; 0.30 m wide glass house; 0.34 m tall glass',
    identityCues: ['layered square stone base', 'slender gold shaft', 'six-sided warm glass', 'flared roof', 'moonlit halo'],
  },
  parts: [
    { id: 'StoneBase', level: 'macro', role: 'weight, ground contact and square footprint', materialRole: 'stoneLight' },
    { id: 'GoldPost', level: 'macro', role: 'slender support between base and lamp', materialRole: 'gold' },
    { id: 'HexGlassHouse', level: 'macro', role: 'six-sided transparent light chamber with visible wick', materialRole: 'warmGlass' },
    { id: 'GoldCage', level: 'meso', role: 'six corner bars and top/bottom hex bands', materialRole: 'gold' },
    { id: 'RoofCap', level: 'macro', role: 'flared hexagonal roof and rim', materialRole: 'gold' },
    { id: 'Finial', level: 'meso', role: 'ball and spike crown', materialRole: 'gold' },
    { id: 'Halo', level: 'meso', role: 'small additive glow disc under the roof', materialRole: 'warmGlow' },
  ],
  materialRoles: {
    stoneLight: { baseColor: '#EFE7D6', roughness: 0.82, metalness: 0.02 },
    stoneShadow: { baseColor: '#D8CCB5', roughness: 0.86, metalness: 0.02 },
    gold: { baseColor: '#C9A24A', roughness: 0.3, metalness: 0.85 },
    warmGlass: { baseColor: '#FFD9A0', emissive: '#FFCB7A', emissiveIntensity: 2.0 },
    warmGlow: { baseColor: '#FFCB7A', opacity: 0.3 },
  },
  detailBudget: {
    must: ['0.22 m layered stone base', 'thin gold post', 'six-sided glass with wick', 'gold roof and finial', 'halo disc'],
    optional: ['base relief panels', 'roof corner beads', 'shaft collars'],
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
  for (let i = 0; i < 2200; i += 1) {
    const x = seeded(i * 3 + 1) * 256;
    const y = seeded(i * 3 + 2) * 256;
    const radius = 0.4 + seeded(i * 3 + 3) * 1.4;
    ctx.fillStyle = seeded(i * 7 + 5) > 0.45 ? 'rgba(120,106,86,0.10)' : 'rgba(255,252,242,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = seamColor;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.26;
  for (let y = 32; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(256, y + 0.5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.4, 1.4);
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

  const goldRoof = new THREE.MeshStandardMaterial({
    color: '#D6B05A',
    roughness: 0.36,
    metalness: 0.55,
    roughnessMap: metalRoughness,
  });
  goldRoof.name = 'burnished-gold-roof';

  const goldDark = new THREE.MeshStandardMaterial({
    color: '#A17C36',
    roughness: 0.4,
    metalness: 0.82,
    roughnessMap: metalRoughness,
  });
  goldDark.name = 'deep-gold';

  const warmGlass = new THREE.MeshPhysicalMaterial({
    color: '#FFE2B4',
    emissive: '#FFCB7A',
    emissiveIntensity: 2.0,
    roughness: 0.18,
    metalness: 0,
    transparent: true,
    opacity: 0.40,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  warmGlass.name = 'warm-lantern-glass';

  const innerGlow = new THREE.MeshStandardMaterial({
    color: '#FFE3B0',
    emissive: '#FFB65A',
    emissiveIntensity: 1.4,
    roughness: 0.4,
    metalness: 0,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  innerGlow.name = 'inner-lantern-glow';

  const flame = new THREE.MeshStandardMaterial({
    color: '#FFF1C9',
    emissive: '#FFDFA0',
    emissiveIntensity: 3.2,
    roughness: 0.25,
    metalness: 0,
  });
  flame.name = 'lantern-flame';

  const halo = new THREE.MeshBasicMaterial({
    color: '#FFCB7A',
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  halo.name = 'lantern-halo';

  const haloSoft = new THREE.MeshBasicMaterial({
    color: '#FFD79A',
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  haloSoft.name = 'lantern-halo-soft';

  return { stoneLight, stoneShadow, gold, goldRoof, goldDark, warmGlass, innerGlow, flame, halo, haloSoft };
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

function bevelBoxGeometry(THREE, width, height, depth, radius = 0.01, bevel = 0.004) {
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

function buildBase(THREE, parent, materials) {
  const base = new THREE.Group();
  base.name = 'StoneBase_LayeredPlinth';
  parent.add(base);

  addMesh(base, bevelBoxGeometry(THREE, 0.332, 0.04, 0.332, 0.012, 0.004), materials.stoneShadow, 'StoneBase_Foot')
    .position.y = 0.024;
  addMesh(base, bevelBoxGeometry(THREE, 0.30, 0.13, 0.30, 0.012, 0.004), materials.stoneShadow, 'StoneBase_Body')
    .position.y = 0.105;
  addMesh(base, bevelBoxGeometry(THREE, 0.33, 0.03, 0.33, 0.010, 0.004), materials.stoneLight, 'StoneBase_Cornice')
    .position.y = 0.185;
  addMesh(base, bevelBoxGeometry(THREE, 0.30, 0.02, 0.30, 0.008, 0.003), materials.gold, 'StoneBase_GoldStep')
    .position.y = 0.207;

  const panelGeometry = bevelBoxGeometry(THREE, 0.19, 0.085, 0.012, 0.010, 0.003);
  const sides = [
    { position: [0, 0.105, 0.154], rotation: 0, name: 'Front' },
    { position: [0, 0.105, -0.154], rotation: Math.PI, name: 'Back' },
    { position: [0.154, 0.105, 0], rotation: Math.PI / 2, name: 'Right' },
    { position: [-0.154, 0.105, 0], rotation: -Math.PI / 2, name: 'Left' },
  ];
  sides.forEach(side => {
    const panel = addMesh(base, panelGeometry, materials.stoneLight, `StoneBase_ReliefPanel_${side.name}`);
    panel.position.set(side.position[0], side.position[1], side.position[2]);
    panel.rotation.y = side.rotation;
  });

  const cornerGeometry = bevelBoxGeometry(THREE, 0.045, 0.13, 0.045, 0.008, 0.003);
  const corners = [
    [0.143, 0.105, 0.143], [-0.143, 0.105, 0.143],
    [0.143, 0.105, -0.143], [-0.143, 0.105, -0.143],
  ];
  corners.forEach((position, index) => {
    addMesh(base, cornerGeometry, materials.stoneLight, `StoneBase_CornerPost_${index}`)
      .position.set(position[0], position[1], position[2]);
  });
}

function buildPostAndHouse(THREE, parent, materials) {
  const post = new THREE.Group();
  post.name = 'GoldPost_And_GlassHouse';
  parent.add(post);

  addMesh(post, new THREE.CylinderGeometry(0.032, 0.038, 0.025, 12), materials.gold, 'GoldPost_TopCollar')
    .position.y = 0.233;
  addMesh(post, new THREE.CylinderGeometry(0.024, 0.028, 0.27, 12), materials.gold, 'GoldPost_Shaft')
    .position.y = 0.38;
  addMesh(post, new THREE.CylinderGeometry(0.036, 0.036, 0.022, 12), materials.goldDark, 'GoldPost_MidCollar')
    .position.y = 0.43;
  addMesh(post, new THREE.CylinderGeometry(0.036, 0.026, 0.035, 12), materials.gold, 'GoldPost_LampCollar')
    .position.y = 0.505;

  addMesh(post, new THREE.CylinderGeometry(0.182, 0.182, 0.018, 6).rotateY(Math.PI / 6), materials.gold, 'GlassHouse_BottomBand')
    .position.y = 0.541;
  addMesh(post, new THREE.CylinderGeometry(0.180, 0.180, 0.016, 6).rotateY(Math.PI / 6), materials.gold, 'GlassHouse_TopBand')
    .position.y = 0.916;
  const glass = addMesh(
    post,
    new THREE.CylinderGeometry(0.173, 0.173, 0.34, 6, 1, true),
    materials.warmGlass,
    'GlassHouse_HexShell',
  );
  glass.position.y = 0.735;
  glass.rotation.y = Math.PI / 6;
  glass.castShadow = false;

  const innerShell = addMesh(
    post,
    new THREE.CylinderGeometry(0.148, 0.148, 0.32, 6, 1, true),
    materials.innerGlow,
    'GlassHouse_InnerGlow',
  );
  innerShell.position.y = 0.735;
  innerShell.rotation.y = Math.PI / 6;
  innerShell.castShadow = false;

  addMesh(post, new THREE.CylinderGeometry(0.012, 0.012, 0.20, 8), materials.goldDark, 'GlassHouse_WickStem')
    .position.y = 0.65;
  const flame = addMesh(post, new THREE.SphereGeometry(0.034, 10, 8), materials.flame, 'GlassHouse_WickFlame');
  flame.position.y = 0.735;
  flame.scale.set(0.75, 1.5, 0.75);
  flame.castShadow = false;

  const barGeometry = new THREE.BoxGeometry(0.022, 0.35, 0.022);
  for (let i = 0; i < 6; i += 1) {
    const angle = Math.PI / 6 + (i * Math.PI) / 3;
    const bar = addMesh(post, barGeometry, materials.gold, `GlassHouse_CornerBar_${i}`);
    bar.position.set(Math.sin(angle) * 0.176, 0.735, Math.cos(angle) * 0.176);
    bar.rotation.y = angle;
  }

  const beadGeometry = new THREE.SphereGeometry(0.016, 8, 6);
  for (let i = 0; i < 6; i += 1) {
    const angle = Math.PI / 6 + (i * Math.PI) / 3;
    addMesh(post, beadGeometry, materials.gold, `GlassHouse_BottomBead_${i}`)
      .position.set(Math.sin(angle) * 0.176, 0.551, Math.cos(angle) * 0.176);
    addMesh(post, beadGeometry, materials.gold, `GlassHouse_TopBead_${i}`)
      .position.set(Math.sin(angle) * 0.176, 0.906, Math.cos(angle) * 0.176);
  }

  const halo = new THREE.Mesh(new THREE.RingGeometry(0.158, 0.205, 36), materials.halo);
  halo.name = 'GlassHouse_HaloDisc';
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.941;
  halo.renderOrder = 5;
  halo.castShadow = false;
  post.add(halo);

  const haloBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.196, 0.207, 0.038, 36, 1, true),
    materials.haloSoft,
  );
  haloBand.name = 'GlassHouse_HaloBand';
  haloBand.position.y = 0.953;
  haloBand.renderOrder = 5;
  haloBand.castShadow = false;
  post.add(haloBand);

  addMesh(post, new THREE.CylinderGeometry(0.205, 0.205, 0.014, 6).rotateY(Math.PI / 6), materials.gold, 'Roof_LowerRim')
    .position.y = 0.932;
  addMesh(post, new THREE.CylinderGeometry(0.085, 0.205, 0.095, 6).rotateY(Math.PI / 6), materials.goldRoof, 'Roof_FlaredCap')
    .position.y = 0.987;
  addMesh(post, new THREE.CylinderGeometry(0.060, 0.060, 0.012, 6).rotateY(Math.PI / 6), materials.goldDark, 'Roof_TopPlate')
    .position.y = 1.037;

  for (let i = 0; i < 6; i += 1) {
    const angle = Math.PI / 6 + (i * Math.PI) / 3;
    const bead = addMesh(post, new THREE.SphereGeometry(0.018, 8, 6), materials.goldDark, `Roof_CornerBead_${i}`);
    bead.position.set(Math.sin(angle) * 0.190, 0.938, Math.cos(angle) * 0.190);

    const start = new THREE.Vector3(Math.sin(angle) * 0.202, 0.943, Math.cos(angle) * 0.202);
    const end = new THREE.Vector3(Math.sin(angle) * 0.087, 1.032, Math.cos(angle) * 0.087);
    const direction = end.clone().sub(start);
    const rib = addMesh(
      post,
      new THREE.CylinderGeometry(0.0065, 0.0065, direction.length(), 6),
      materials.goldDark,
      `Roof_RadialRib_${i}`,
    );
    rib.position.copy(start).add(end).multiplyScalar(0.5);
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  }

  addMesh(post, new THREE.SphereGeometry(0.026, 10, 8), materials.gold, 'Finial_Ball')
    .position.y = 1.047;
  addMesh(post, new THREE.ConeGeometry(0.028, 0.072, 10), materials.gold, 'Finial_Spike')
    .position.y = 1.096;
  addMesh(post, new THREE.SphereGeometry(0.010, 8, 6), materials.gold, 'Finial_Tip')
    .position.y = 1.140;
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'LanternRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const materials = createMaterials(THREE);
  buildBase(THREE, root, materials);
  buildPostAndHouse(THREE, root, materials);

  root.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('Lantern built: 1.15 m tall stone-based hexagonal warm light');
};
