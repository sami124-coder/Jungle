const THREE = require('three');

// 绳索线段：沿 +Z 从原点延伸到 z=1，运行时按起点/终点与距离缩放旋转
const ASSET_BRIEF = {
  identity: { objectClass: 'rope-line-segment', confidence: 1, assumptions: ['运行时按两点间距离缩放 length 轴'] },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: { primaryMasses: ['RopeLine'], proportions: '单位长度 1 米，绳径约 0.014 米', identityCues: ['RopeSheath'] },
  parts: [
    { id: 'RopeLine', level: 'macro', role: '可拉伸的绳索本体', parent: 'ModelRoot', topologyClass: 'assembled-solid', geometryStrategy: '沿 +Z 的单位长圆柱，原点在一端', materialRole: 'ropeFiber', attachment: null, moving: false, pivotStrategy: null },
  ],
  details: [],
  materialRoles: {
    ropeFiber: { baseColor: 0xb59468, roughness: 0.93, metalness: 0.02 },
  },
  readiness: { pivots: [], sockets: [], anchors: [], colliderIntent: [] },
  detailBudget: { must: ['两端对齐的直绳'], optional: [] },
};

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'ModelRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const material = new THREE.MeshStandardMaterial({ color: 0xb59468, roughness: 0.93, metalness: 0.02, side: THREE.FrontSide });
  material.name = 'ropeFiber';

  const geometry = new THREE.CylinderGeometry(0.007, 0.007, 1, 10, 1, false);
  geometry.translate(0, 0.5, 0);
  geometry.rotateX(Math.PI / 2);
  const line = new THREE.Mesh(geometry, material);
  line.name = 'RopeLine_Shaft';
  root.add(line);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  logger.info('rope line built');
};
