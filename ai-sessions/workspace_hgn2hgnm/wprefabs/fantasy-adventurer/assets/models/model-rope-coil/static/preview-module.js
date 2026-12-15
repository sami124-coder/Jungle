const THREE = require('three');

// 绳圈：三圈缠绕的麻绳 + 绑带，静止道具，可挂在背包或手持
const ASSET_BRIEF = {
  identity: { objectClass: 'coiled-rope', confidence: 1, assumptions: ['整圈麻绳作为单个刚体部件使用'] },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: { primaryMasses: ['Coil'], proportions: '外径约 0.11 米，绳粗约 0.018 米', identityCues: ['CoilLoops', 'TieBand'] },
  parts: [
    { id: 'Coil', level: 'macro', role: '缠绕的绳圈主体', parent: 'ModelRoot', topologyClass: 'assembled-solid', geometryStrategy: '三个错位薄圆环叠成盘绕外观', materialRole: 'ropeFiber', attachment: null, moving: false, pivotStrategy: null },
    { id: 'TieBand', level: 'meso', role: '固定绳圈的皮革绑带', parent: 'Coil', topologyClass: 'assembled-solid', geometryStrategy: '细长方体穿过绳圈中心', materialRole: 'leatherBand', attachment: { parentId: 'Coil', contactType: 'overlap', overlap: 0.004, gapTolerance: 0.001 }, moving: false, pivotStrategy: null },
  ],
  details: [
    { id: 'TieBuckle', region: 'Coil/front', kind: 'hardware', affects: 'geometry', mapsTo: 'Coil_TieBuckle', implementation: '小金属扣贴在绑带上', scale: '0.02 米', confidence: 1 },
  ],
  materialRoles: {
    ropeFiber: { baseColor: 0xb9986a, roughness: 0.92, metalness: 0.02 },
    leatherBand: { baseColor: 0x6b3f23, roughness: 0.72, metalness: 0.04 },
    brass: { baseColor: 0xb08b46, roughness: 0.42, metalness: 0.75 },
  },
  readiness: { pivots: [], sockets: [], anchors: [], colliderIntent: [{ partId: 'Coil', type: 'box', size: [0.11, 0.05, 0.11] }] },
  detailBudget: { must: ['绳圈轮廓', '绑带'], optional: ['金属扣'] },
};

function makeGroup(parent, name) {
  const group = new THREE.Group();
  group.name = name;
  parent.add(group);
  return group;
}

function buildMaterials() {
  const out = {};
  Object.entries(ASSET_BRIEF.materialRoles).forEach(([id, role]) => {
    const mat = new THREE.MeshStandardMaterial({ color: role.baseColor, roughness: role.roughness, metalness: role.metalness, side: THREE.FrontSide });
    mat.name = id;
    out[id] = mat;
  });
  return out;
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'ModelRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const materials = buildMaterials();
  const coil = makeGroup(root, 'Coil');
  const band = makeGroup(coil, 'TieBand');

  const loopGeometry = new THREE.TorusGeometry(0.046, 0.0095, 10, 48);
  for (let i = 0; i < 3; i++) {
    const loop = new THREE.Mesh(loopGeometry, materials.ropeFiber);
    loop.name = 'Coil_Loop' + (i + 1);
    loop.rotation.x = Math.PI / 2;
    loop.position.set((i - 1) * 0.0055, i * 0.0125, (i - 1) * 0.004);
    loop.scale.setScalar(1 - i * 0.03);
    coil.add(loop);
  }

  const bandBar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.05, 0.112), materials.leatherBand);
  bandBar.name = 'TieBand_Strap';
  bandBar.position.set(0.02, 0.022, 0);
  band.add(bandBar);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.016, 0.006), materials.brass);
  buckle.name = 'Coil_TieBuckle';
  buckle.position.set(0.02, 0.028, 0.057);
  band.add(buckle);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('rope coil built');
};
