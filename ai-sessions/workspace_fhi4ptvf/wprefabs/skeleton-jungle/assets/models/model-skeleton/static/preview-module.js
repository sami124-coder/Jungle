const THREE = require('three');

// ---------------------------------------------------------------------------
// 模型设计说明：低多边形象牙白骷髅骨架
// 外形：1.25 m 站立人形骨架。窄骨肢、宽胸廓、蝶形骨盆、圆颅骨、长脚掌。
// 识别特征：深色椭球眼窝 + 骨性眉弓；三角形鼻腔；成对弯肋与胸骨；
//          骨盆闭孔；球状关节；五指手骨与脚趾骨。
// 结构：所有可见骨块挂在真实关节 pivot 下，pivot 初始旋转为零；
//      整体上下起伏由模型内部的 MotionRoot 控制。
// 材质角色：bone（暖象牙白主体）、boneJoint（关节球稍深）、
//          tooth（牙齿更亮）、cavity（眼窝/鼻腔深色凹陷）。
// 朝向：+Y 向上，+Z 为正面（眼窝、牙齿、脚趾朝 +Z），+X 为角色右侧。
// ---------------------------------------------------------------------------
const ASSET_BRIEF = {
  identity: {
    objectClass: 'low-poly ivory human skeleton',
    confidence: 1,
    assumptions: [
      'Feet and hands rest naturally beside the body; no T-pose display pose.',
      'Front is +Z: eye sockets, teeth and toes all face +Z.',
    ],
  },
  orientation: { up: '+Y', front: '+Z', right: '+X', left: '-X' },
  silhouette: {
    primaryMasses: ['Skull', 'RibCage', 'Pelvis', 'LimbBones'],
    proportions:
      '1.25 m tall; skull ~0.19 m; shoulder width 0.30 m; rib cage 0.23 m wide; pelvis 0.18 m wide; arm span at rest inside body width',
    identityCues: [
      'dark eye sockets',
      'triangular nasal cavity',
      'paired curved ribs with sternum',
      'butterfly pelvis with closed obturator holes',
      'ball joints, fingers and toe bones',
    ],
  },
  parts: [
    {
      id: 'PelvisPivot',
      role: 'centre mass and hip motion root',
      shape: 'extruded butterfly pelvic plate with obturator holes, sacrum and hip sockets',
      material: 'bone',
      moving: true,
    },
    {
      id: 'ChestPivot',
      role: 'rib cage, spine and shoulder girdle',
      shape: 'stacked vertebrae, six curved rib pairs, sternum, clavicles and scapulae',
      material: 'bone',
      moving: true,
    },
    {
      id: 'HeadPivot',
      role: 'skull and identity read',
      shape: 'faceted cranium, brow ridge, eye socket rings, nasal cavity, maxilla and dental arch',
      material: 'bone + cavity + tooth',
      moving: true,
    },
    {
      id: 'JawPivot',
      role: 'mandible',
      shape: 'U-shaped mandible tube with rami, chin and lower dental arch',
      material: 'bone + tooth',
      moving: true,
    },
    {
      id: 'Arms',
      role: 'upper limbs hanging beside thighs',
      shape: 'humerus, radius/ulna pair, joint balls and two-segment fingers',
      material: 'bone + joint',
      moving: true,
    },
    {
      id: 'Legs',
      role: 'weight-bearing limbs and feet',
      shape: 'femur with femoral head, patella, tibia/fibula, foot bones with metatarsals and toes',
      material: 'bone + joint',
      moving: true,
    },
  ],
  materialRoles: {
    bone: { baseColor: 0xe9ddbe, roughness: 0.78, metalness: 0.0 },
    boneJoint: { baseColor: 0xdbcea8, roughness: 0.84, metalness: 0.0 },
    tooth: { baseColor: 0xf4eeda, roughness: 0.52, metalness: 0.0 },
    cavity: { baseColor: 0x241b14, roughness: 0.95, metalness: 0.0 },
  },
  detailBudget: {
    must: [
      'skull with two dark eye sockets and nasal cavity',
      'upper and lower teeth',
      'stacked spine with rib cage',
      'butterfly pelvis',
      'upper arm / forearm / hand and thigh / shin / foot joints',
    ],
    optional: ['scapulae', 'patellae', 'finger segments', 'toe segments', 'clavicles'],
  },
};

const HIP_Y = 0.67;
const PELVIS_Y = 0.69;
const CHEST_OFFSET_Y = 0.165;
const HEAD_OFFSET_Y = 0.25;
const SHOULDER_X = 0.145;
const SHOULDER_Y = 0.173;
const UPPER_ARM_LEN = 0.255;
const FOREARM_LEN = 0.235;
const THIGH_LEN = 0.295;
const SHIN_LEN = 0.3;
const FOOT_SOLE_POINTS = [
  [-0.0742, -0.049],
  [-0.0742, 0.013],
  [-0.0745, 0.113],
  [-0.073, 0.086],
];
const UP = new THREE.Vector3(0, 1, 0);

function createMaterials() {
  const result = {};
  Object.entries(ASSET_BRIEF.materialRoles).forEach(([id, role]) => {
    const material = new THREE.MeshStandardMaterial({
      color: role.baseColor,
      roughness: role.roughness,
      metalness: role.metalness,
      side: THREE.FrontSide,
    });
    material.name = id;
    result[id] = material;
  });
  return result;
}

function harden(geometry) {
  let output = geometry;
  if (output.index) output = output.toNonIndexed();
  output.computeVertexNormals();
  output.computeBoundingSphere();
  return output;
}

function addMesh(parent, name, geometry, material) {
  const mesh = new THREE.Mesh(harden(geometry), material);
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

// Long bone: tapered shaft with a gently waisted profile and organic jitter.
function createBoneGeometry(length, radiusFrom, radiusTo) {
  const geometry = new THREE.CylinderGeometry(radiusTo, radiusFrom, length, 7, 4, false);
  const position = geometry.attributes.position;
  const point = new THREE.Vector3();
  for (let index = 0; index < position.count; index += 1) {
    point.fromBufferAttribute(position, index);
    const t = THREE.MathUtils.clamp(point.y / length + 0.5, 0, 1);
    const waist = 0.86 + 0.24 * Math.pow(Math.abs(t * 2 - 1), 2);
    const angle = Math.atan2(point.z, point.x);
    const jitter =
      1 + 0.045 * Math.sin(angle * 3 + t * 6.5) + 0.028 * Math.sin(angle * 5 - t * 4.2);
    point.x *= waist * jitter;
    point.z *= waist * jitter;
    position.setXYZ(index, point.x, point.y, point.z);
  }
  position.needsUpdate = true;
  return geometry;
}

function addBone(parent, name, from, to, radiusFrom, radiusTo, material) {
  const a = new THREE.Vector3().fromArray(from);
  const b = new THREE.Vector3().fromArray(to);
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = direction.length();
  if (!(length > 1e-6)) throw new Error(`Bone ${name} has zero length`);
  const mesh = addMesh(
    parent,
    name,
    createBoneGeometry(length, radiusFrom, radiusTo),
    material,
  );
  mesh.position.copy(a).addScaledVector(direction, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, direction.multiplyScalar(1 / length));
  return mesh;
}

function addBall(parent, name, position, radius, material, scale = null) {
  const geometry = new THREE.SphereGeometry(1, 9, 7);
  const s = scale || [1, 1, 1];
  geometry.scale(radius * s[0], radius * s[1], radius * s[2]);
  const mesh = addMesh(parent, name, geometry, material);
  mesh.position.fromArray(position);
  return mesh;
}

function addPlate(parent, name, size, position, rotation, material) {
  const geometry = new THREE.BoxGeometry(size[0], size[1], size[2], 1, 1, 1);
  const mesh = addMesh(parent, name, geometry, material);
  mesh.position.fromArray(position);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  return mesh;
}

function addTube(parent, name, points, radius, material, radialSegments = 5, tubularSegments = 12) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3().fromArray(p)),
    false,
    'catmullrom',
    0.5,
  );
  const geometry = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  return addMesh(parent, name, geometry, material);
}

function buildPelvis(pelvisPivot, materials) {
  const outline = [
    [0, 0.05],
    [-0.028, 0.076],
    [-0.06, 0.07],
    [-0.083, 0.045],
    [-0.086, 0.012],
    [-0.074, -0.014],
    [-0.058, -0.03],
    [-0.042, -0.042],
    [-0.021, -0.054],
    [-0.006, -0.052],
    [0.006, -0.052],
    [0.021, -0.054],
    [0.042, -0.042],
    [0.058, -0.03],
    [0.074, -0.014],
    [0.086, 0.012],
    [0.083, 0.045],
    [0.06, 0.07],
    [0.028, 0.076],
  ];
  const shape = new THREE.Shape();
  outline.forEach(([x, y], index) => {
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  [-1, 1].forEach((sign) => {
    const hole = new THREE.Path();
    hole.absellipse(0.034 * sign, -0.013, 0.012, 0.016, 0, Math.PI * 2, false, 0);
    shape.holes.push(hole);
  });

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geometry.translate(0, 0, -0.018);
  const plate = addMesh(pelvisPivot, 'Pelvis_Plate', geometry, materials.bone);
  plate.rotation.x = -0.08;

  addTube(
    pelvisPivot,
    'Pelvis_IliacCrest',
    [
      [-0.072, 0.066, -0.004],
      [-0.04, 0.073, 0.0],
      [0, 0.058, 0.004],
      [0.04, 0.073, 0.0],
      [0.072, 0.066, -0.004],
    ],
    0.0085,
    materials.bone,
    5,
    14,
  );

  [-1, 1].forEach((sign) => {
    const wing = addBall(
      pelvisPivot,
      `Pelvis_IliacWing${sign < 0 ? 'L' : 'R'}`,
      [0.057 * sign, 0.036, -0.002],
      1,
      materials.bone,
      [0.026, 0.028, 0.022],
    );
    wing.rotation.z = 0.28 * sign;
  });

  addBone(
    pelvisPivot,
    'Pelvis_Sacrum',
    [0, 0.054, -0.03],
    [0, -0.026, -0.034],
    0.028,
    0.015,
    materials.bone,
  );

  [-1, 1].forEach((sign) => {
    const key = sign < 0 ? 'L' : 'R';
    const socket = new THREE.Mesh(
      harden(new THREE.TorusGeometry(0.029, 0.008, 4, 10)),
      materials.boneJoint,
    );
    socket.name = `Pelvis_HipSocket${key}`;
    socket.position.set(0.076 * sign, -0.02, 0.004);
    socket.rotation.y = Math.PI / 2;
    pelvisPivot.add(socket);
  });

  // Lumbar spine sits on the pelvis and reaches the chest pivot.
  const lumbar = [
    [0.018, -0.012],
    [0.052, -0.014],
    [0.086, -0.016],
    [0.12, -0.018],
    [0.15, -0.019],
  ];
  lumbar.forEach(([y, z], index) => {
    buildVertebra(pelvisPivot, `Spine_L${index + 1}`, y, z, 1.0 - index * 0.03, materials);
  });
}

function buildVertebra(parent, name, y, z, scale, materials) {
  const body = new THREE.Mesh(
    harden(new THREE.SphereGeometry(0.021, 8, 5)),
    materials.bone,
  );
  body.name = `${name}_Body`;
  body.scale.set(scale, scale * 0.52, scale * 0.92);
  body.position.set(0, y, z);
  parent.add(body);

  const process = addPlate(
    parent,
    `${name}_Process`,
    [0.013 * scale, 0.03 * scale, 0.013],
    [0, y - 0.006, z - 0.024],
    [0.45, 0, 0],
    materials.bone,
  );
  return process;
}

function buildRibCage(chestPivot, materials) {
  // Six rib pairs, lower pairs shortened like true floating ribs.
  const ribs = [
    { y: 0.155, width: 0.076, front: 0.056, reach: 1.0 },
    { y: 0.132, width: 0.098, front: 0.072, reach: 1.0 },
    { y: 0.107, width: 0.11, front: 0.078, reach: 1.0 },
    { y: 0.082, width: 0.112, front: 0.076, reach: 0.94 },
    { y: 0.057, width: 0.105, front: 0.068, reach: 0.8 },
    { y: 0.034, width: 0.092, front: 0.058, reach: 0.62 },
  ];
  const profile = [
    [0.06, -0.62],
    [0.42, -0.58],
    [0.82, -0.18],
    [1.0, 0.22],
    [0.86, 0.66],
    [0.5, 0.9],
    [0.16, 0.99],
  ];
  const curve = new THREE.CatmullRomCurve3(
    profile.map((p) => new THREE.Vector3(p[0], 0, p[1])),
  );

  ribs.forEach((rib, ribIndex) => {
    [-1, 1].forEach((sign) => {
      const key = sign < 0 ? 'L' : 'R';
      const points = [];
      const steps = 7;
      for (let i = 0; i <= steps; i += 1) {
        const u = (i / steps) * rib.reach;
        const p = curve.getPoint(Math.min(0.999, u));
        points.push([
          p.x * rib.width * sign,
          rib.y - 0.032 * Math.pow(u, 1.25),
          p.z * rib.front,
        ]);
      }
      addTube(
        chestPivot,
        `Rib${ribIndex + 1}_${key}`,
        points,
        0.0075 - ribIndex * 0.0003,
        materials.bone,
        5,
        12,
      );
      const tip = points[points.length - 1];
      addBall(chestPivot, `Rib${ribIndex + 1}_${key}_Tip`, tip, 0.009, materials.boneJoint);
      addBall(chestPivot, `Rib${ribIndex + 1}_${key}_Head`, [0.014 * sign, rib.y, -0.046], 0.0095, materials.boneJoint);
    });
  });

  // Sternum: manubrium plus body plate.
  addPlate(chestPivot, 'Sternum_Manubrium', [0.034, 0.038, 0.013], [0, 0.146, 0.068], [0.16, 0, 0], materials.bone);
  addPlate(chestPivot, 'Sternum_Body', [0.025, 0.09, 0.011], [0, 0.086, 0.073], [0.16, 0, 0], materials.bone);
  addBall(chestPivot, 'Sternum_Xiphoid', [0, 0.034, 0.078], 0.0095, materials.boneJoint);

  // Clavicles and scapulae.
  [-1, 1].forEach((sign) => {
    const key = sign < 0 ? 'L' : 'R';
    addTube(
      chestPivot,
      `Clavicle_${key}`,
      [
        [0.012 * sign, 0.166, 0.052],
        [0.07 * sign, 0.172, 0.036],
        [0.132 * sign, 0.174, 0.012],
      ],
      0.0075,
      materials.bone,
      5,
      10,
    );
    const scapula = addBall(
      chestPivot,
      `Scapula_${key}`,
      [0.082 * sign, 0.108, -0.054],
      1,
      materials.bone,
      [0.04, 0.056, 0.011],
    );
    scapula.rotation.set(0.06, -0.3 * sign, -0.12 * sign);
  });

  // Thoracic vertebrae and neck.
  const thoracic = [0.005, 0.04, 0.075, 0.11, 0.145];
  thoracic.forEach((y, index) => {
    buildVertebra(chestPivot, `Spine_T${index + 1}`, y, -0.02, 1.0 - index * 0.02, materials);
  });
  const cervical = [0.168, 0.192, 0.216, 0.24];
  cervical.forEach((y, index) => {
    buildVertebra(chestPivot, `Spine_C${index + 1}`, y, -0.006, 0.72 - index * 0.02, materials);
  });
}

function buildDentalArch(parent, name, count, radius, centerZ, y, height, materials) {
  for (let i = 0; i < count; i += 1) {
    const a = ((i / (count - 1)) - 0.5) * 1.9;
    const tooth = addPlate(
      parent,
      `${name}${i + 1}`,
      [0.0115, height, 0.009],
      [radius * Math.sin(a), y, centerZ + radius * Math.cos(a)],
      [0, a, 0],
      materials.tooth,
    );
    tooth.scale.setScalar(0.92 + 0.12 * Math.cos(a));
  }
}

function buildSkull(headPivot, jawPivot, materials) {
  // Cranium sits slightly back so the facial block reads in front of it.
  const cranium = addBall(
    headPivot,
    'Skull_Cranium',
    [0, 0.071, -0.01],
    1,
    materials.bone,
    [0.067, 0.073, 0.074],
  );
  cranium.rotation.x = -0.04;

  // Facial plate: one bone shell with real orbit and nasal openings, so the
  // face reads as a skull instead of rings stuck on a sphere.
  const faceOutline = [
    [0, 0.112],
    [-0.05, 0.108],
    [-0.062, 0.08],
    [-0.06, 0.04],
    [-0.05, 0.014],
    [-0.036, 0.004],
    [-0.018, 0.006],
    [0, 0.008],
    [0.018, 0.006],
    [0.036, 0.004],
    [0.05, 0.014],
    [0.06, 0.04],
    [0.062, 0.08],
    [0.05, 0.108],
  ];
  const faceShape = new THREE.Shape();
  faceOutline.forEach(([x, y], index) => {
    if (index === 0) faceShape.moveTo(x, y);
    else faceShape.lineTo(x, y);
  });
  faceShape.closePath();
  [-1, 1].forEach((sign) => {
    const orbit = new THREE.Path();
    orbit.absellipse(0.03 * sign, 0.062, 0.0235, 0.0225, 0, Math.PI * 2, false, 0);
    faceShape.holes.push(orbit);
  });
  const nasalHole = new THREE.Path();
  nasalHole.moveTo(0, 0.054);
  nasalHole.lineTo(-0.017, 0.022);
  nasalHole.lineTo(0.017, 0.022);
  nasalHole.closePath();
  faceShape.holes.push(nasalHole);
  const faceGeometry = new THREE.ExtrudeGeometry(faceShape, {
    depth: 0.018,
    bevelEnabled: false,
    curveSegments: 8,
  });
  faceGeometry.translate(0, 0, 0.047);
  addMesh(headPivot, 'Skull_FacePlate', faceGeometry, materials.bone);

  // Dark cavities sit just behind the plate openings.
  [-1, 1].forEach((sign) => {
    const key = sign < 0 ? 'L' : 'R';
    addBall(
      headPivot,
      `Skull_EyeSocket${key}`,
      [0.03 * sign, 0.062, 0.05],
      1,
      materials.cavity,
      [0.029, 0.028, 0.016],
    );
  });
  addBall(headPivot, 'Skull_NasalCavity', [0, 0.036, 0.048], 1, materials.cavity, [0.023, 0.025, 0.014]);

  // Brow arches sit on the plate above each orbit.
  [-1, 1].forEach((sign) => {
    const brow = addBall(
      headPivot,
      `Skull_Brow${sign < 0 ? 'L' : 'R'}`,
      [0.032 * sign, 0.09, 0.058],
      1,
      materials.bone,
      [0.03, 0.011, 0.012],
    );
    brow.rotation.z = 0.12 * sign;
  });

  [-1, 1].forEach((sign) => {
    const key = sign < 0 ? 'L' : 'R';

    // Cheekbone connects the orbit rim down to the maxilla.
    addTube(
      headPivot,
      `Skull_Cheekbone${key}`,
      [
        [0.05 * sign, 0.042, 0.046],
        [0.055 * sign, 0.028, 0.038],
        [0.044 * sign, 0.014, 0.056],
      ],
      0.008,
      materials.bone,
      5,
      8,
    );

    // Zygomatic arch runs back from the cheek into the temple.
    addTube(
      headPivot,
      `Skull_ZygomaticArch${key}`,
      [
        [0.046 * sign, 0.034, 0.04],
        [0.056 * sign, 0.04, 0.008],
        [0.056 * sign, 0.046, -0.02],
      ],
      0.007,
      materials.bone,
      5,
      8,
    );
    addBall(headPivot, `Skull_ZygomaticEnd${key}`, [0.056 * sign, 0.046, -0.02], 0.0085, materials.bone);
  });

  // Maxilla with an alveolar arch that the upper teeth grow out of.
  addBall(headPivot, 'Skull_Maxilla', [0, 0.012, 0.047], 1, materials.bone, [0.04, 0.015, 0.022]);
  const archPoints = [];
  for (let i = 0; i <= 6; i += 1) {
    const a = ((i / 6) - 0.5) * 1.85;
    archPoints.push([0.05 * Math.sin(a), 0.0, 0.02 + 0.05 * Math.cos(a)]);
  }
  addTube(headPivot, 'Skull_AlveolarRidge', archPoints, 0.0115, materials.bone, 5, 14);

  buildDentalArch(headPivot, 'Tooth_Upper', 7, 0.05, 0.02, -0.012, 0.012, materials);

  // Mandible (jaw) around its own pivot.
  [-1, 1].forEach((sign) => {
    const key = sign < 0 ? 'L' : 'R';
    addTube(
      jawPivot,
      `Jaw_Ramus${key}`,
      [
        [0.05 * sign, 0.006, -0.006],
        [0.055 * sign, -0.012, 0.002],
        [0.05 * sign, -0.03, 0.018],
        [0.03 * sign, -0.04, 0.046],
        [0.009 * sign, -0.043, 0.06],
      ],
      0.0095,
      materials.bone,
      5,
      10,
    );
    addBall(jawPivot, `Jaw_Condyle${key}`, [0.05 * sign, 0.006, -0.006], 0.0095, materials.boneJoint);
    addBall(jawPivot, `Jaw_Angle${key}`, [0.052 * sign, -0.026, 0.008], 0.0085, materials.boneJoint);
  });
  addPlate(jawPivot, 'Jaw_Chin', [0.032, 0.018, 0.024], [0, -0.043, 0.055], [0, 0, 0], materials.bone);
  buildDentalArch(jawPivot, 'Tooth_Lower', 7, 0.045, 0.02, -0.029, 0.011, materials);
}

function buildArm(chestPivot, sign, rig, materials) {
  const key = sign < 0 ? 'L' : 'R';
  const shoulder = new THREE.Group();
  shoulder.name = `ShoulderPivot${key}`;
  shoulder.position.set(SHOULDER_X * sign, SHOULDER_Y, 0);
  chestPivot.add(shoulder);

  addBall(shoulder, `Arm_ShoulderBall${key}`, [0, 0, 0], 0.022, materials.boneJoint);
  const elbowPos = [0.011 * sign, -UPPER_ARM_LEN, 0];
  addBone(
    shoulder,
    `Arm_Humerus${key}`,
    [0.004 * sign, -0.006, 0],
    elbowPos,
    0.0175,
    0.0135,
    materials.bone,
  );

  const elbow = new THREE.Group();
  elbow.name = `ElbowPivot${key}`;
  elbow.position.fromArray(elbowPos);
  shoulder.add(elbow);
  addBall(elbow, `Arm_ElbowBall${key}`, [0, 0, 0], 0.0175, materials.boneJoint);

  const wristPos = [0.002 * sign, -FOREARM_LEN, 0];
  addBone(elbow, `Arm_Radius${key}`, [-0.008 * sign, 0, 0.002], [0, -FOREARM_LEN + 0.004, 0.002], 0.0098, 0.0082, materials.bone);
  addBone(elbow, `Arm_Ulna${key}`, [0.008 * sign, 0, -0.002], wristPos, 0.0085, 0.0068, materials.bone);
  addBall(elbow, `Arm_ElbowTip${key}`, [0.012 * sign, 0.004, -0.008], 0.011, materials.boneJoint);

  const wrist = new THREE.Group();
  wrist.name = `WristPivot${key}`;
  wrist.position.fromArray(wristPos);
  elbow.add(wrist);
  addBall(wrist, `Hand_WristBall${key}`, [0, 0, 0], 0.014, materials.boneJoint);

  addPlate(wrist, `Hand_Palm${key}`, [0.044, 0.052, 0.016], [0, -0.03, 0.003], [0.08, 0, 0], materials.bone);

  const fingerX = [-0.015, -0.005, 0.005, 0.015];
  fingerX.forEach((x, index) => {
    const fx = x * sign;
    const knuckle = [fx, -0.056, 0.006];
    const mid = [fx * 1.04, -0.075, 0.013];
    const tip = [fx * 1.06, -0.092, 0.017];
    addBall(wrist, `Hand_Knuckle${key}${index + 1}`, knuckle, 0.007, materials.boneJoint);
    addBone(wrist, `Hand_Finger${key}${index + 1}A`, knuckle, mid, 0.0052, 0.0046, materials.bone);
    addBone(wrist, `Hand_Finger${key}${index + 1}B`, mid, tip, 0.0046, 0.0038, materials.bone);
  });

  const thumbX = -0.021 * sign;
  const thumbBase = [thumbX, -0.024, 0.006];
  const thumbMid = [thumbX * 1.3, -0.042, 0.02];
  const thumbTip = [thumbX * 1.34, -0.05, 0.03];
  addBall(wrist, `Hand_ThumbBase${key}`, thumbBase, 0.0075, materials.boneJoint);
  addBone(wrist, `Hand_Thumb${key}A`, thumbBase, thumbMid, 0.0058, 0.005, materials.bone);
  addBone(wrist, `Hand_Thumb${key}B`, thumbMid, thumbTip, 0.005, 0.004, materials.bone);

  rig[`shoulder${key}`] = shoulder;
  rig[`elbow${key}`] = elbow;
  rig[`wrist${key}`] = wrist;
}

function buildLeg(pelvisPivot, sign, rig, materials) {
  const key = sign < 0 ? 'L' : 'R';
  const hip = new THREE.Group();
  hip.name = `HipPivot${key}`;
  hip.position.set(0.078 * sign, -0.02, 0.004);
  pelvisPivot.add(hip);

  addBall(hip, `Leg_FemurHead${key}`, [0, 0, 0], 0.0225, materials.boneJoint);
  const kneePos = [-0.018 * sign, -THIGH_LEN, 0];
  addBone(hip, `Leg_FemurNeck${key}`, [0, -0.004, 0.002], [-0.008 * sign, -0.032, 0.002], 0.015, 0.017, materials.bone);
  addBone(hip, `Leg_Femur${key}`, [-0.008 * sign, -0.032, 0.002], kneePos, 0.017, 0.0155, materials.bone);

  const knee = new THREE.Group();
  knee.name = `KneePivot${key}`;
  knee.position.fromArray(kneePos);
  hip.add(knee);
  addBall(knee, `Leg_KneeBall${key}`, [0, 0, 0], 0.0195, materials.boneJoint);
  addBall(knee, `Leg_Patella${key}`, [0, 0.002, 0.022], 1, materials.bone, [0.016, 0.019, 0.008]);

  addBone(knee, `Leg_Tibia${key}`, [0.002 * sign, 0, 0.002], [0.002 * sign, -SHIN_LEN + 0.004, 0.002], 0.0148, 0.0105, materials.bone);
  addBone(knee, `Leg_Fibula${key}`, [0.013 * sign, -0.018, -0.004], [0.011 * sign, -SHIN_LEN + 0.01, -0.002], 0.0062, 0.005, materials.bone);

  const ankle = new THREE.Group();
  ankle.name = `AnklePivot${key}`;
  ankle.position.set(0, -SHIN_LEN, 0);
  knee.add(ankle);
  addBall(ankle, `Foot_AnkleBall${key}`, [0, 0, 0], 0.0145, materials.boneJoint);

  // Foot spans ankle (y=0) down to the ground at y=-0.075 and forward to +Z.
  addPlate(ankle, `Foot_Heel${key}`, [0.052, 0.05, 0.062], [0, -0.048, -0.018], [0.04, 0, 0], materials.bone);
  addBall(ankle, `Foot_Tarsal${key}`, [0, -0.044, 0.014], 1, materials.bone, [0.03, 0.021, 0.032]);

  const toeXs = [-0.019, -0.007, 0.006, 0.018];
  toeXs.forEach((x, index) => {
    const tx = x * sign;
    const metaFrom = [tx * 0.85, -0.062, 0.024];
    const metaTo = [tx, -0.067, 0.086];
    const toeTo = [tx * 1.05 + 0.004 * sign, -0.069, 0.113];
    addBone(ankle, `Foot_Metatarsal${key}${index + 1}`, metaFrom, metaTo, 0.006, 0.0052, materials.bone);
    addBone(ankle, `Foot_Toe${key}${index + 1}`, metaTo, toeTo, 0.0052, 0.0042, materials.bone);
    addBall(ankle, `Foot_ToeTip${key}${index + 1}`, toeTo, 0.0044, materials.boneJoint);
  });

  rig[`hip${key}`] = hip;
  rig[`knee${key}`] = knee;
  rig[`ankle${key}`] = ankle;
}

function captureRest(nodes) {
  const rest = {};
  Object.entries(nodes).forEach(([key, node]) => {
    rest[key] = {
      node,
      position: node.position.clone(),
      quaternion: node.quaternion.clone(),
      scale: node.scale.clone(),
    };
  });
  return rest;
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const materials = createMaterials();

  const root = new THREE.Group();
  root.name = 'SkeletonRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const motion = new THREE.Group();
  motion.name = 'MotionRoot';
  root.add(motion);

  const pelvis = new THREE.Group();
  pelvis.name = 'PelvisPivot';
  pelvis.position.set(0, PELVIS_Y, 0);
  motion.add(pelvis);

  const chest = new THREE.Group();
  chest.name = 'ChestPivot';
  chest.position.set(0, CHEST_OFFSET_Y, -0.004);
  pelvis.add(chest);

  const head = new THREE.Group();
  head.name = 'HeadPivot';
  head.position.set(0, HEAD_OFFSET_Y, 0.004);
  chest.add(head);

  const jaw = new THREE.Group();
  jaw.name = 'JawPivot';
  jaw.position.set(0, -0.006, -0.014);
  head.add(jaw);

  const rig = { motion, pelvis, chest, head, jaw };

  buildPelvis(pelvis, materials);
  buildRibCage(chest, materials);
  buildSkull(head, jaw, materials);
  buildArm(chest, -1, rig, materials);
  buildArm(chest, 1, rig, materials);
  buildLeg(pelvis, -1, rig, materials);
  buildLeg(pelvis, 1, rig, materials);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  const rest = captureRest(rig);
  const euler = new THREE.Euler();
  const delta = new THREE.Quaternion();

  function applyRotation(key, x, y, z) {
    const entry = rest[key];
    euler.set(x, y, z, 'XYZ');
    delta.setFromEuler(euler);
    entry.node.quaternion.copy(entry.quaternion).multiply(delta);
  }

  function resetPositions() {
    Object.values(rest).forEach((entry) => {
      entry.node.position.copy(entry.position);
    });
  }

  runtime.animations.register({
    root,
    targets: [
      { node: motion, channels: ['position'] },
      { node: pelvis, channels: ['quaternion'] },
      { node: chest, channels: ['quaternion'] },
      { node: head, channels: ['quaternion'] },
      { node: jaw, channels: ['quaternion'] },
      { node: rig.shoulderL, channels: ['quaternion'] },
      { node: rig.shoulderR, channels: ['quaternion'] },
      { node: rig.elbowL, channels: ['quaternion'] },
      { node: rig.elbowR, channels: ['quaternion'] },
      { node: rig.wristL, channels: ['quaternion'] },
      { node: rig.wristR, channels: ['quaternion'] },
      { node: rig.hipL, channels: ['quaternion'] },
      { node: rig.hipR, channels: ['quaternion'] },
      { node: rig.kneeL, channels: ['quaternion'] },
      { node: rig.kneeR, channels: ['quaternion'] },
      { node: rig.ankleL, channels: ['quaternion'] },
      { node: rig.ankleR, channels: ['quaternion'] },
    ],
    actions: [
      {
        // Walk: 1.0 s loop. Contact at 0 s / 0.5 s; passing poses at 0.25 s / 0.75 s.
        name: 'Walk',
        duration: 1.0,
        fps: 30,
        sampleAt(t) {
          const theta = (Math.PI * 2 * t) / 1.0;
          const swing = Math.cos(theta);
          const lateral = Math.sin(theta);

          // Leg pose first, then drop MotionRoot so the lower sole touches y = 0.
          const feet = [-1, 1].map((sign) => {
            const phase = theta + (sign < 0 ? 0 : Math.PI);
            const lift = Math.max(0, -Math.sin(phase));
            const hipX = -0.32 * Math.cos(phase);
            const kneeX = 0.06 + 0.62 * Math.pow(lift, 1.4);
            const ankleX = -(hipX + kneeX) + 0.12 * lift * lift;
            const ankleY = HIP_Y - THIGH_LEN * Math.cos(hipX) - SHIN_LEN * Math.cos(hipX + kneeX);
            const pitch = hipX + kneeX + ankleX;
            const cosPitch = Math.cos(pitch);
            const sinPitch = Math.sin(pitch);
            let soleY = Infinity;
            FOOT_SOLE_POINTS.forEach(([y, z]) => {
              soleY = Math.min(soleY, ankleY + y * cosPitch - z * sinPitch);
            });
            return { sign, hipX, kneeX, ankleX, soleY };
          });

          resetPositions();
          motion.position.copy(rest.motion.position);
          motion.position.y += -Math.min(feet[0].soleY, feet[1].soleY);
          motion.position.x += -0.007 * lateral;

          applyRotation('pelvis', 0, -0.045 * swing, -0.014 * lateral);
          applyRotation('chest', -0.018 - 0.008 * Math.cos(2 * theta), 0.055 * swing, 0.01 * lateral);
          applyRotation('head', 0.012, -0.028 * swing, 0);

          applyRotation('shoulderL', 0.3 * swing, 0, 0.03);
          applyRotation('shoulderR', -0.3 * swing, 0, -0.03);
          applyRotation('elbowL', -(0.1 + 0.1 * (0.5 - 0.5 * swing)), 0, 0);
          applyRotation('elbowR', -(0.1 + 0.1 * (0.5 + 0.5 * swing)), 0, 0);
          applyRotation('wristL', 0.05 * lateral, 0, 0);
          applyRotation('wristR', -0.05 * lateral, 0, 0);

          feet.forEach(({ sign, hipX, kneeX, ankleX }) => {
            const key = sign < 0 ? 'L' : 'R';
            applyRotation(`hip${key}`, hipX, 0, 0.012 * sign);
            applyRotation(`knee${key}`, kneeX, 0, 0);
            applyRotation(`ankle${key}`, ankleX, 0, 0);
          });
        },
      },
      {
        // Idle: 2.0 s loop. Slow breath and weight shift, feet stay planted.
        name: 'Idle',
        duration: 2.0,
        fps: 30,
        sampleAt(t) {
          const wave = Math.sin((Math.PI * 2 * t) / 2.0);

          resetPositions();
          motion.position.copy(rest.motion.position);

          applyRotation('pelvis', 0, 0.01 * wave, 0.012 * wave);
          applyRotation('chest', -0.016 * wave, -0.016 * wave, -0.009 * wave);
          applyRotation('head', 0.014 * wave, -0.032 * wave, 0.006 * wave);

          applyRotation('shoulderL', 0.02 * wave, 0, 0.02 + 0.008 * wave);
          applyRotation('shoulderR', 0.02 * wave, 0, -0.02 - 0.008 * wave);
          applyRotation('elbowL', -0.1 - 0.028 * wave, 0, 0);
          applyRotation('elbowR', -0.1 - 0.028 * wave, 0, 0);
          applyRotation('wristL', 0.02 * wave, 0, 0);
          applyRotation('wristR', -0.02 * wave, 0, 0);

          [-1, 1].forEach((sign) => {
            const key = sign < 0 ? 'L' : 'R';
            const hipX = 0.008 * wave;
            const kneeX = 0.03 + 0.01 * wave;
            applyRotation(`hip${key}`, hipX, 0, 0);
            applyRotation(`knee${key}`, kneeX, 0, 0);
            applyRotation(`ankle${key}`, -(hipX + kneeX), 0, 0);
          });
        },
      },
      {
        // Run: faster planted-foot gait with stronger counter-rotation and forward lean.
        name: 'Run',
        duration: 0.62,
        fps: 30,
        sampleAt(t) {
          const theta = (Math.PI * 2 * t) / 0.62;
          const swing = Math.cos(theta);
          const lateral = Math.sin(theta);
          const feet = [-1, 1].map((sign) => {
            const phase = theta + (sign < 0 ? 0 : Math.PI);
            const lift = Math.max(0, -Math.sin(phase));
            const hipX = -0.52 * Math.cos(phase);
            const kneeX = 0.12 + 0.92 * Math.pow(lift, 1.25);
            const ankleX = -(hipX + kneeX) + 0.18 * lift;
            const ankleY = HIP_Y - THIGH_LEN * Math.cos(hipX) - SHIN_LEN * Math.cos(hipX + kneeX);
            const pitch = hipX + kneeX + ankleX;
            let soleY = Infinity;
            FOOT_SOLE_POINTS.forEach(([y, z]) => {
              soleY = Math.min(soleY, ankleY + y * Math.cos(pitch) - z * Math.sin(pitch));
            });
            return { sign, hipX, kneeX, ankleX, soleY };
          });
          resetPositions();
          motion.position.copy(rest.motion.position);
          motion.position.y += -Math.min(feet[0].soleY, feet[1].soleY) + 0.012 * Math.max(0, Math.sin(theta * 2));
          applyRotation('pelvis', -0.08, -0.08 * swing, -0.025 * lateral);
          applyRotation('chest', 0.14, 0.11 * swing, 0.02 * lateral);
          applyRotation('head', -0.05, -0.045 * swing, 0);
          applyRotation('shoulderL', 0.58 * swing, 0, 0.05);
          applyRotation('shoulderR', -0.58 * swing, 0, -0.05);
          applyRotation('elbowL', -0.38, 0, 0);
          applyRotation('elbowR', -0.38, 0, 0);
          feet.forEach(({ sign, hipX, kneeX, ankleX }) => {
            const key = sign < 0 ? 'L' : 'R';
            applyRotation(`hip${key}`, hipX, 0, 0.018 * sign);
            applyRotation(`knee${key}`, kneeX, 0, 0);
            applyRotation(`ankle${key}`, ankleX, 0, 0);
          });
        },
      },
      {
        name: 'Frightened',
        duration: 0.9,
        fps: 30,
        sampleAt(t) {
          const p = Math.min(1, t / 0.9);
          const shake = Math.sin(p * Math.PI * 8) * (1 - p);
          resetPositions();
          motion.position.copy(rest.motion.position);
          applyRotation('pelvis', -0.12 * Math.sin(p * Math.PI), 0, 0.04 * shake);
          applyRotation('chest', 0.28 * Math.sin(p * Math.PI), 0.08 * shake, 0);
          applyRotation('head', -0.22, 0.18 * shake, 0.08 * shake);
          applyRotation('shoulderL', -0.8, 0, 0.42);
          applyRotation('shoulderR', -0.8, 0, -0.42);
          applyRotation('elbowL', -0.72, 0, 0);
          applyRotation('elbowR', -0.72, 0, 0);
          applyRotation('hipL', 0.08, 0, 0);
          applyRotation('hipR', -0.08, 0, 0);
          applyRotation('kneeL', 0.18, 0, 0);
          applyRotation('kneeR', 0.18, 0, 0);
          applyRotation('ankleL', -0.26, 0, 0);
          applyRotation('ankleR', -0.10, 0, 0);
        },
      },
      {
        name: 'Talk',
        duration: 2.4,
        fps: 30,
        sampleAt(t) {
          const wave = Math.sin((Math.PI * 2 * t) / 2.4);
          const gesture = Math.sin((Math.PI * 4 * t) / 2.4);
          resetPositions();
          motion.position.copy(rest.motion.position);
          applyRotation('pelvis', 0, 0.025 * wave, 0.01 * wave);
          applyRotation('chest', -0.02, -0.08 * wave, 0);
          applyRotation('head', -0.02 + 0.05 * wave, 0.18 * wave, 0.02 * gesture);
          applyRotation('jaw', 0.08 + 0.09 * Math.max(0, gesture), 0, 0);
          applyRotation('shoulderL', -0.18 + 0.12 * gesture, 0, 0.12);
          applyRotation('shoulderR', 0.03, 0, -0.04);
          applyRotation('elbowL', -0.48 + 0.12 * wave, 0, 0);
          applyRotation('elbowR', -0.14, 0, 0);
          ['L', 'R'].forEach((key) => {
            applyRotation(`hip${key}`, 0, 0, 0);
            applyRotation(`knee${key}`, 0.04, 0, 0);
            applyRotation(`ankle${key}`, -0.04, 0, 0);
          });
        },
      },
    ],
  });

  logger.info('Skeleton built: articulated Walk, Idle, Run, Frightened and Talk curves');
};
