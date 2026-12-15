const THREE = require('three');

// ---------------------------------------------------------------------------
// ASSET BRIEF - double-leaf timber gate with iron reinforcement for the
// fairy-tale gatehouse. The two leaves fill the 3.6 m x 5.1 m arched opening,
// hinge on the outer jambs and swing outward toward +Z (the road side).
// ---------------------------------------------------------------------------
const ASSET_BRIEF = {
  identity: {
    objectClass: 'double-leaf castle gate (outward opening)',
    confidence: 1,
    assumptions: [
      'The gate is installed inside the existing gatehouse arch; the stone surround is not part of this resource.',
      'The two leaves are rigid moving parts driven by their pivot groups at runtime.',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['LeftDoorPivot', 'RightDoorPivot'],
    proportions: '3.58 m wide, 5.10 m high at the arch crown, 0.16 m thick',
    identityCues: ['pale oak plank faces', 'black iron bands and rivets', 'curved iron arch rim', 'ring handles'],
  },
  parts: [
    {
      id: 'LeftDoorPivot',
      level: 'macro',
      role: 'hinge group for the left leaf; rotates around the left jamb',
      parent: 'CastleGate',
      topologyClass: 'rigid-moving',
      geometryStrategy: 'quarter-arch leaf built from plank faces over a solid core',
      materialRole: 'oak',
      attachment: null,
      moving: true,
      pivotStrategy: 'vertical Y axis at local origin, leaf extends toward +X',
    },
    {
      id: 'RightDoorPivot',
      level: 'macro',
      role: 'hinge group for the right leaf; rotates around the right jamb',
      parent: 'CastleGate',
      topologyClass: 'rigid-moving',
      geometryStrategy: 'mirrored quarter-arch leaf built from plank faces over a solid core',
      materialRole: 'oak',
      attachment: null,
      moving: true,
      pivotStrategy: 'vertical Y axis at local origin, leaf extends toward -X',
    },
    {
      id: 'Ironwork',
      level: 'meso',
      role: 'structural reinforcement and readable hardware',
      parent: 'DoorLeaves',
      topologyClass: 'surface-detail',
      geometryStrategy: 'horizontal bands, diagonal braces, hinge collars, rivets, curved arch rim, ring handles, lock plate',
      materialRole: 'iron',
      attachment: { parentId: 'DoorLeaves', contactType: 'surface', overlap: 0.004, gapTolerance: 0.002 },
      moving: true,
      pivotStrategy: null,
    },
    {
      id: 'Threshold',
      level: 'micro',
      role: 'iron threshold plate that hides the floor seam under the closed leaves',
      parent: 'CastleGate',
      topologyClass: 'static-detail',
      geometryStrategy: 'thin plate with studs, 3.56 m wide, 0.03 m high',
      materialRole: 'iron',
      attachment: { parentId: 'CastleGate', contactType: 'rest', overlap: 0, gapTolerance: 0.002 },
      moving: false,
      pivotStrategy: null,
    },
  ],
  materialRoles: {
    oak: 'main warm brown oak planks with tonal variation between boards',
    oakDark: 'recessed core and shaded plank gaps',
    iron: 'near-black forged iron bands, braces, hinges and studs',
    ironEdge: 'slightly lighter worn iron edges',
    brass: 'warm brass ring handles and small accents',
  },
  detailBudget: {
    must: ['two full-height arch leaves', 'seven plank faces per leaf', 'four iron bands per leaf', 'rivets', 'curved arch rim', 'ring handles', 'hinge collars'],
    optional: ['diagonal braces', 'lock plate', 'threshold studs'],
  },
};

const GATE = Object.freeze({
  hingeX: 1.79,
  leafWidth: 1.78,
  archRadius: 1.8,
  springY: 3.3,
  thickness: 0.14,
  faceThickness: 0.02,
  plankCount: 7,
  plankGap: 0.012,
  bandHeights: [0.6, 1.55, 2.5, 3.2],
});

function topYForLeft(x) {
  const dx = x - GATE.hingeX;
  return GATE.springY + Math.sqrt(Math.max(0, GATE.archRadius * GATE.archRadius - dx * dx));
}

function topYForRight(x) {
  const dx = x + GATE.hingeX;
  return GATE.springY + Math.sqrt(Math.max(0, GATE.archRadius * GATE.archRadius - dx * dx));
}

function createLeafShape(xStart, xEnd, topY) {
  const shape = new THREE.Shape();
  const steps = 18;
  shape.moveTo(xStart, 0);
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = xStart + (xEnd - xStart) * t;
    shape.lineTo(x, topY(x));
  }
  shape.lineTo(xEnd, 0);
  shape.closePath();
  return shape;
}

function createExtrudedLeaf(xStart, xEnd, topY, depth, bevel) {
  const shape = createLeafShape(xStart, xEnd, topY);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel,
    bevelThickness: bevel ? 0.008 : 0,
    bevelSize: bevel ? 0.008 : 0,
    bevelSegments: bevel ? 1 : 0,
    curveSegments: 12,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function addBox(parent, name, width, height, depth, x, y, z, material, rotationZ) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  if (rotationZ !== undefined) mesh.rotation.z = rotationZ;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, name, radius, height, x, y, z, material, axis) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 10), material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createMaterials() {
  const makeWood = (name, color, roughness) => {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0,
      side: THREE.FrontSide,
    });
    material.name = name;
    return material;
  };

  const mats = {
    oak: makeWood('oak', 0x5f432d, 0.82),
    oakWarm: makeWood('oakWarm', 0x735137, 0.78),
    oakDark: makeWood('oakDark', 0x46311f, 0.88),
    oakCore: makeWood('oakCore', 0x3b291b, 0.92),
  };

  mats.iron = new THREE.MeshStandardMaterial({
    color: 0x24272c,
    roughness: 0.46,
    metalness: 0.82,
    side: THREE.FrontSide,
  });
  mats.iron.name = 'iron';

  mats.ironEdge = new THREE.MeshStandardMaterial({
    color: 0x363b42,
    roughness: 0.38,
    metalness: 0.88,
    side: THREE.FrontSide,
  });
  mats.ironEdge.name = 'ironEdge';

  mats.brass = new THREE.MeshStandardMaterial({
    color: 0xa9864c,
    roughness: 0.3,
    metalness: 0.9,
    side: THREE.FrontSide,
  });
  mats.brass.name = 'brass';

  mats.recess = new THREE.MeshStandardMaterial({
    color: 0x120f0c,
    roughness: 0.95,
    metalness: 0,
    side: THREE.FrontSide,
  });
  mats.recess.name = 'recess';

  return mats;
}

function buildLeaf(parent, side, mats) {
  const sign = side === 'left' ? 1 : -1;
  const xNear = 0;
  const xFar = sign * GATE.leafWidth;
  const topY = side === 'left' ? topYForLeft : topYForRight;
  const xMin = Math.min(xNear, xFar);
  const xMax = Math.max(xNear, xFar);

  const core = new THREE.Mesh(
    createExtrudedLeaf(xMin, xMax, topY, 0.12, false),
    mats.oakCore,
  );
  core.name = `${side === 'left' ? 'Left' : 'Right'}DoorCore`;
  core.castShadow = true;
  core.receiveShadow = true;
  parent.add(core);

  const usableWidth = GATE.leafWidth - GATE.plankGap * (GATE.plankCount - 1);
  const plankWidth = usableWidth / GATE.plankCount;
  const plankMaterials = [mats.oak, mats.oakWarm, mats.oak, mats.oakDark, mats.oak, mats.oakWarm, mats.oak];
  const gapDirection = sign;

  for (let i = 0; i < GATE.plankCount; i += 1) {
    const offset = i * (plankWidth + GATE.plankGap);
    const xa = gapDirection > 0 ? offset : -offset - plankWidth;
    const xb = xa + plankWidth * gapDirection;
    const shapeMin = Math.min(xa, xb);
    const shapeMax = Math.max(xa, xb);
    const material = plankMaterials[i % plankMaterials.length];

    const frontGeometry = createExtrudedLeaf(shapeMin, shapeMax, topY, GATE.faceThickness, true);
    const front = new THREE.Mesh(frontGeometry, material);
    front.name = `${side === 'left' ? 'Left' : 'Right'}PlankFront${i + 1}`;
    front.position.z = 0.068;
    front.castShadow = true;
    front.receiveShadow = true;
    parent.add(front);

    const back = new THREE.Mesh(frontGeometry.clone(), material);
    back.name = `${side === 'left' ? 'Left' : 'Right'}PlankBack${i + 1}`;
    back.position.z = -0.068;
    back.castShadow = true;
    back.receiveShadow = true;
    parent.add(back);
  }

  const leafCenterX = sign * GATE.leafWidth * 0.5;
  const label = side === 'left' ? 'Left' : 'Right';

  GATE.bandHeights.forEach((bandY, index) => {
    const band = addBox(
      parent,
      `${label}IronBand${index + 1}`,
      GATE.leafWidth - 0.03,
      0.16,
      0.035,
      leafCenterX,
      bandY,
      0.087,
      mats.iron,
    );
    const backBand = addBox(
      parent,
      `${label}IronBandBack${index + 1}`,
      GATE.leafWidth - 0.03,
      0.16,
      0.035,
      leafCenterX,
      bandY,
      -0.087,
      mats.iron,
    );
    band.castShadow = true;
    backBand.castShadow = true;

    const rivetXs = [0.18, 0.53, 0.89, 1.25, 1.6];
    rivetXs.forEach((rivetX, rivetIndex) => {
      const x = sign * rivetX;
      addCylinder(parent, `${label}Band${index + 1}RivetFront${rivetIndex + 1}`, 0.028, 0.018, x, bandY, 0.108, mats.ironEdge, 'z');
      addCylinder(parent, `${label}Band${index + 1}RivetBack${rivetIndex + 1}`, 0.028, 0.018, x, bandY, -0.108, mats.ironEdge, 'z');
    });
  });

  const braceStart = { x: sign * 0.14, y: 0.36 };
  const braceEnd = { x: sign * 1.66, y: 2.78 };
  const braceDx = braceEnd.x - braceStart.x;
  const braceDy = braceEnd.y - braceStart.y;
  const braceLength = Math.sqrt(braceDx * braceDx + braceDy * braceDy);
  const braceAngle = Math.atan2(braceDy, braceDx);
  const braceMidX = (braceStart.x + braceEnd.x) / 2;
  const braceMidY = (braceStart.y + braceEnd.y) / 2;
  addBox(parent, `${label}DiagonalBraceFront`, braceLength, 0.14, 0.03, braceMidX, braceMidY, 0.108, mats.iron, braceAngle);
  addBox(parent, `${label}DiagonalBraceBack`, braceLength, 0.14, 0.03, braceMidX, braceMidY, -0.108, mats.iron, braceAngle);

  GATE.bandHeights.forEach((hingeY, index) => {
    addCylinder(parent, `${label}HingeCollar${index + 1}`, 0.075, 0.3, 0, hingeY, 0, mats.ironEdge);
  });

  const handleX = sign * 1.6;
  addBox(parent, `${label}HandlePlateFront`, 0.2, 0.2, 0.03, handleX, 1.82, 0.085, mats.iron);
  addBox(parent, `${label}HandlePlateBack`, 0.2, 0.2, 0.03, handleX, 1.82, -0.085, mats.iron);
  const ringFront = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 10, 26), mats.brass);
  ringFront.name = `${label}RingHandleFront`;
  ringFront.position.set(handleX, 1.68, 0.115);
  ringFront.castShadow = true;
  parent.add(ringFront);
  const ringBack = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 10, 26), mats.brass);
  ringBack.name = `${label}RingHandleBack`;
  ringBack.position.set(handleX, 1.68, -0.115);
  ringBack.castShadow = true;
  parent.add(ringBack);
  addCylinder(parent, `${label}RingBossFront`, 0.045, 0.035, handleX, 1.86, 0.1, mats.brass, 'z');
  addCylinder(parent, `${label}RingBossBack`, 0.045, 0.035, handleX, 1.86, -0.1, mats.brass, 'z');

  if (side === 'left') {
    addBox(parent, 'LockPlate', 0.16, 0.3, 0.03, 1.66, 1.32, 0.092, mats.iron);
    addBox(parent, 'LockPlateRim', 0.22, 0.36, 0.02, 1.66, 1.32, 0.075, mats.ironEdge);
    addCylinder(parent, 'LockKeyhole', 0.026, 0.025, 1.66, 1.3, 0.112, mats.recess, 'z');
    addBox(parent, 'LatchBar', 0.42, 0.07, 0.045, 1.48, 1.55, 0.1, mats.iron);
    addCylinder(parent, 'LatchPivot', 0.05, 0.05, 1.29, 1.55, 0.1, mats.ironEdge, 'z');
  }

  const rimSegments = 12;
  for (let i = 0; i < rimSegments; i += 1) {
    const t0 = i / rimSegments;
    const t1 = (i + 1) / rimSegments;
    const x0 = xMin + (xMax - xMin) * t0;
    const x1 = xMin + (xMax - xMin) * t1;
    const y0 = topY(x0);
    const y1 = topY(x1);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const length = Math.sqrt(dx * dx + dy * dy) + 0.018;
    const angle = Math.atan2(dy, dx);
    const midX = (x0 + x1) * 0.5;
    const midY = (y0 + y1) * 0.5;
    addBox(parent, `${label}ArchRimFront${i + 1}`, length, 0.1, 0.035, midX, midY, 0.087, mats.iron, angle);
    addBox(parent, `${label}ArchRimBack${i + 1}`, length, 0.1, 0.035, midX, midY, -0.087, mats.iron, angle);
  }
}

function buildThreshold(root, mats) {
  const group = new THREE.Group();
  group.name = 'Threshold';
  root.add(group);

  addBox(group, 'ThresholdPlate', 3.56, 0.03, 0.42, 0, 0.015, -0.02, mats.iron);
  for (let i = 0; i < 9; i += 1) {
    const x = -1.56 + i * 0.39;
    addCylinder(group, `ThresholdStud${i + 1}`, 0.022, 0.016, x, 0.034, -0.02, mats.ironEdge);
  }
}

module.exports = function previewModule(moduleRoot, runtime) {
  runtime.helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'CastleGate';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const mats = createMaterials();

  const leftPivot = new THREE.Group();
  leftPivot.name = 'LeftDoorPivot';
  leftPivot.position.set(-GATE.hingeX, 0, 0);
  root.add(leftPivot);
  const leftDoor = new THREE.Group();
  leftDoor.name = 'LeftDoor';
  leftPivot.add(leftDoor);
  buildLeaf(leftDoor, 'left', mats);

  const rightPivot = new THREE.Group();
  rightPivot.name = 'RightDoorPivot';
  rightPivot.position.set(GATE.hingeX, 0, 0);
  root.add(rightPivot);
  const rightDoor = new THREE.Group();
  rightDoor.name = 'RightDoor';
  rightPivot.add(rightDoor);
  buildLeaf(rightDoor, 'right', mats);

  buildThreshold(root, mats);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  runtime.logger.info('Castle gate built: two outward-opening arch leaves, iron bands, rivets, ring handles and threshold.');
};
