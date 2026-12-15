const THREE = require('three');

// 治疗药瓶：琥珀色玻璃瓶 + 软木塞 + 皮革标签
const ASSET_BRIEF = {
  identity: { objectClass: 'healing-potion-bottle', confidence: 1, assumptions: ['瓶内液体用实心玻璃色表现，不做透明'] },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: { primaryMasses: ['Bottle'], proportions: '高约 0.085 米，瓶身直径约 0.036 米', identityCues: ['Cork', 'Label'] },
  parts: [
    { id: 'Bottle', level: 'macro', role: '瓶身与瓶颈', parent: 'ModelRoot', topologyClass: 'assembled-solid', geometryStrategy: '圆柱瓶身加收窄瓶颈', materialRole: 'glassAmber', attachment: null, moving: false, pivotStrategy: null },
    { id: 'Cork', level: 'meso', role: '软木塞', parent: 'Bottle', topologyClass: 'assembled-solid', geometryStrategy: '小圆柱塞在瓶颈上', materialRole: 'corkWood', attachment: { parentId: 'Bottle', contactType: 'overlap', overlap: 0.004, gapTolerance: 0.001 }, moving: false, pivotStrategy: null },
    { id: 'Label', level: 'meso', role: '皮革标签环', parent: 'Bottle', topologyClass: 'assembled-solid', geometryStrategy: '略大的薄圆环套在瓶身', materialRole: 'leatherLabel', attachment: { parentId: 'Bottle', contactType: 'overlap', overlap: 0.002, gapTolerance: 0.001 }, moving: false, pivotStrategy: null },
  ],
  details: [],
  materialRoles: {
    glassAmber: { baseColor: 0x9c4a1c, roughness: 0.22, metalness: 0.06 },
    corkWood: { baseColor: 0xb98a55, roughness: 0.88, metalness: 0.02 },
    leatherLabel: { baseColor: 0xdad0b4, roughness: 0.7, metalness: 0.02 },
  },
  readiness: { pivots: [], sockets: [], anchors: [], colliderIntent: [{ partId: 'Bottle', type: 'box', size: [0.036, 0.085, 0.036] }] },
  detailBudget: { must: ['瓶身', '软木塞', '标签'], optional: [] },
};

function makeGroup(parent, name) {
  const group = new THREE.Group();
  group.name = name;
  parent.add(group);
  return group;
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'ModelRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const materials = {};
  Object.entries(ASSET_BRIEF.materialRoles).forEach(([id, role]) => {
    const mat = new THREE.MeshStandardMaterial({ color: role.baseColor, roughness: role.roughness, metalness: role.metalness, side: THREE.FrontSide });
    mat.name = id;
    materials[id] = mat;
  });

  const bottle = makeGroup(root, 'Bottle');
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.018, 0.052, 16), materials.glassAmber);
  body.name = 'Bottle_Body';
  body.position.y = 0.026;
  bottle.add(body);

  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.017, 0.012, 16), materials.glassAmber);
  shoulder.name = 'Bottle_Shoulder';
  shoulder.position.y = 0.058;
  bottle.add(shoulder);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.012, 14), materials.glassAmber);
  neck.name = 'Bottle_Neck';
  neck.position.y = 0.07;
  bottle.add(neck);

  const cork = makeGroup(bottle, 'Cork');
  const corkMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.014, 14), materials.corkWood);
  corkMesh.name = 'Cork_Plug';
  corkMesh.position.y = 0.081;
  cork.add(corkMesh);

  const labelGroup = makeGroup(bottle, 'Label');
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0188, 0.0188, 0.024, 18, 1, true), materials.leatherLabel);
  label.name = 'Label_Band';
  label.position.y = 0.028;
  labelGroup.add(label);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('medicine bottle built');
};
