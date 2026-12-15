const THREE = require('three');

// ---------------------------------------------------------------------------
// Ghost Knight / 焰颅骑士
// 参考图特征：极瘦长的黑色金属骑士、球形关节、层叠尖角裙甲、巨大圆形护肩、
// 破旧长披风、右手倒提长剑；头部没有血肉，只有一顶尖刺颈冠与燃烧的骷髅火焰。
// 语义朝向：+Z 为正面，+Y 向上，角色原点在两脚之间地面 y=0。
// ---------------------------------------------------------------------------

const ASSET_BRIEF = {
  identity: {
    objectClass: 'ghost knight character',
    confidence: 1,
    assumptions: [
      '参考图为概念设定图，盔甲接缝与披风内侧走向按可见轮廓补全',
      '火焰为实体化的风格化火焰层，运行时另配粒子增强燃烧感',
    ],
  },
  orientation: {
    up: '+Y',
    front: '+Z',
  },
  silhouette: {
    primaryMasses: ['Torso', 'Cape', 'Pauldrons', 'Legs', 'FlameSkull'],
    proportions: '总高约 1.32m（不含火焰），火焰顶约 2.0m；肩宽 0.44m，腰宽 0.18m，腿长 0.74m',
    identityCues: ['火焰骷髅头', '球形关节', '尖刺护肩', '倒提长剑', '破旧长披风'],
  },
  parts: [
    { id: 'Torso', role: '窄腰宽胸的黑色板甲，带竖向棱线与余烬散热缝', material: 'ironDark' },
    { id: 'Pauldrons', role: '双球护肩与顶部小球装饰', material: 'ironMid' },
    { id: 'Arms', role: '细长手臂与球形肘腕关节', material: 'ironDark' },
    { id: 'Legs', role: '极长细腿、球膝与尖头铁靴', material: 'ironDark' },
    { id: 'SkirtArmor', role: '腰部两层尖角裙甲', material: 'ironMid' },
    { id: 'Cape', role: '肩后垂到地面的破旧披风，下摆带暗红余烬内衬', material: 'capeCloth' },
    { id: 'Skull', role: '火焰中的骨质骷髅脸', material: 'bone' },
    { id: 'Flame', role: '骷髅头顶向上收束的多股火舌', material: 'flame' },
    { id: 'Sword', role: '右手倒提的黑色长剑，剑身有赤红血槽光', material: 'ironMid' },
  ],
  detailBudget: {
    must: ['火焰骷髅', '尖刺颈冠', '球形关节', '双层裙甲', '长剑与血槽光', '披风余烬下摆'],
    optional: ['胸甲铆钉', '护肩包边', '靴尖余烬'],
  },
  readiness: {
    pivots: ['HipsPivot', 'TorsoPivot', 'HeadPivot', 'ShoulderR', 'ElbowR', 'HandR',
      'ThighL', 'KneeL', 'AnkleL', 'CapeSeg1', 'FlameA'],
    sockets: ['FlameRoot'],
    colliderIntent: [{ partId: 'Torso', type: 'capsule', size: [0.45, 1.35] }],
  },
};

const DIM = {
  hipY: 0.8,
  thigh: 0.27,
  shin: 0.43,
  shoulderY: 1.12,
  shoulderX: 0.185,
  upperArm: 0.2,
  forearm: 0.18,
  headY: 1.18,
  skullY: 1.32,
};

function makeMaterial(name, color, roughness, metalness, extra) {
  const material = new THREE.MeshStandardMaterial(Object.assign({
    color,
    roughness,
    metalness,
    side: THREE.FrontSide,
  }, extra || {}));
  material.name = name;
  return material;
}

function createMaterials() {
  return {
    // 无环境贴图时金属度过高会整体发黑，这里用中低金属度 + 较亮基色还原被磨旧的铁灰色
    ironDark: makeMaterial('iron-dark', 0x383943, 0.54, 0.42),
    ironMid: makeMaterial('iron-mid', 0x474854, 0.48, 0.48),
    ironSoft: makeMaterial('iron-highlight', 0x6d6e7c, 0.4, 0.55),
    ironRust: makeMaterial('iron-rust-edge', 0x6b4030, 0.6, 0.32),
    ironDeep: makeMaterial('iron-deep', 0x121216, 0.72, 0.28),
    ember: makeMaterial('ember-glow', 0xd9480c, 0.46, 0.15, {
      emissive: 0xff3a00, emissiveIntensity: 1.15,
    }),
    emberBright: makeMaterial('ember-bright', 0xff8a2a, 0.35, 0.1, {
      emissive: 0xff5a10, emissiveIntensity: 1.5,
    }),
    // 火焰中的骷髅是烧红的骨质轮廓，本身发橙红光，眼窝为暗色空洞
    bone: makeMaterial('bone-pale', 0xd9762f, 0.6, 0.05, {
      emissive: 0xff4a10, emissiveIntensity: 0.55,
    }),
    boneShade: makeMaterial('bone-shadow', 0xb1541f, 0.66, 0.04, {
      emissive: 0x8f2b05, emissiveIntensity: 0.4,
    }),
    eyeGlow: makeMaterial('eye-glow', 0xff8a2a, 0.3, 0.05, {
      emissive: 0xff3d00, emissiveIntensity: 2.2,
    }),
    flameOuter: makeMaterial('flame-outer', 0xe8440e, 0.78, 0.02, {
      emissive: 0xff2f00, emissiveIntensity: 1.05,
    }),
    flameMid: makeMaterial('flame-mid', 0xff8a22, 0.72, 0.02, {
      emissive: 0xff5c00, emissiveIntensity: 1.15,
    }),
    flameCore: makeMaterial('flame-core', 0xffc862, 0.6, 0.02, {
      emissive: 0xffa02a, emissiveIntensity: 1.35,
    }),
    flameWhite: makeMaterial('flame-white', 0xffe6ac, 0.55, 0.02, {
      emissive: 0xffc04a, emissiveIntensity: 1.5,
    }),
    capeCloth: makeMaterial('cape-cloth', 0x1a1a20, 0.88, 0.12),
    capeLining: makeMaterial('cape-ember-lining', 0x2a0b05, 0.84, 0.08, {
      emissive: 0x3d0d02, emissiveIntensity: 0.28,
    }),
    leather: makeMaterial('grip-leather', 0x1d1815, 0.9, 0.02),
  };
}

function addMesh(group, mesh, name) {
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function makeGroup(parent, name, x, y, z) {
  const g = new THREE.Group();
  g.name = name;
  if (x !== undefined) g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function limbMesh(parent, name, rTop, rBottom, length, material) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, length, 10, 1, false);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = -length / 2;
  return addMesh(parent, mesh, name);
}

function ballMesh(parent, name, radius, material, sx, sy, sz) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), material);
  if (sx !== undefined) mesh.scale.set(sx, sy, sz);
  return addMesh(parent, mesh, name);
}

function boxMesh(parent, name, w, h, d, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  return addMesh(parent, mesh, name);
}

// 有厚度的披风布片：上端在原点，向下延伸，带褶皱、外翻与破损下摆。
function buildCapeGeometry(widthTop, widthBottom, length, thickness, options) {
  const opts = options || {};
  const cols = opts.cols || 12;
  const rows = opts.rows || 8;
  const curveBack = opts.curveBack === undefined ? 0.1 : opts.curveBack;
  const wrap = opts.wrap === undefined ? 0.035 : opts.wrap;
  const hem = opts.hem === undefined ? 0.06 : opts.hem;
  const folds = opts.folds === undefined ? 5.0 : opts.folds;
  const foldAmp = opts.foldAmp === undefined ? 0.014 : opts.foldAmp;
  const halfT = thickness * 0.5;
  const outer = [];
  const inner = [];
  const positions = [];

  for (let j = 0; j <= rows; j += 1) {
    const v = j / rows;
    const rowOuter = [];
    const rowInner = [];
    for (let i = 0; i <= cols; i += 1) {
      const u = i / cols;
      const s = u * 2 - 1;
      const halfW = widthTop * 0.5 + (widthBottom * 0.5 - widthTop * 0.5) * v;
      let y = -length * v;
      if (j === rows && hem > 0) {
        const tatter = Math.abs(Math.sin(u * 19.7 + 1.3)) * 0.55 + Math.abs(Math.sin(u * 7.1)) * 0.45;
        y -= hem * tatter;
      }
      // 竖向布褶：主褶 + 轻微不规则的次褶，越靠下越明显
      const fold = (Math.sin(u * Math.PI * folds) * 0.72 + Math.sin(u * Math.PI * folds * 2.3 + 1.1) * 0.28)
        * foldAmp * (0.3 + 0.7 * v);
      const z = -curveBack * v * v + wrap * s * s + fold;
      const baseX = s * halfW;
      rowOuter.push([baseX, y, z - halfT]);
      rowInner.push([baseX, y, z + halfT]);
    }
    outer.push(rowOuter);
    inner.push(rowInner);
  }

  const outerBase = 0;
  const innerBase = (rows + 1) * (cols + 1);
  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i <= cols; i += 1) {
      positions.push(outer[j][i][0], outer[j][i][1], outer[j][i][2]);
    }
  }
  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i <= cols; i += 1) {
      positions.push(inner[j][i][0], inner[j][i][1], inner[j][i][2]);
    }
  }

  const indices = [];
  const idx = (base, j, i) => base + j * (cols + 1) + i;

  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const a = idx(outerBase, j, i);
      const b = idx(outerBase, j, i + 1);
      const c = idx(outerBase, j + 1, i);
      const d = idx(outerBase, j + 1, i + 1);
      indices.push(a, b, d, a, d, c);
      const ai = idx(innerBase, j, i);
      const bi = idx(innerBase, j, i + 1);
      const ci = idx(innerBase, j + 1, i);
      const di = idx(innerBase, j + 1, i + 1);
      indices.push(ai, di, bi, ai, ci, di);
    }
  }

  const rimQuad = (a, b, c, d) => { indices.push(a, b, c, a, c, d); };
  for (let j = 0; j < rows; j += 1) {
    rimQuad(idx(outerBase, j, 0), idx(innerBase, j, 0), idx(innerBase, j + 1, 0), idx(outerBase, j + 1, 0));
    rimQuad(idx(outerBase, j, cols), idx(outerBase, j + 1, cols), idx(innerBase, j + 1, cols), idx(innerBase, j, cols));
  }
  for (let i = 0; i < cols; i += 1) {
    rimQuad(idx(outerBase, 0, i), idx(outerBase, 0, i + 1), idx(innerBase, 0, i + 1), idx(innerBase, 0, i));
    rimQuad(idx(outerBase, rows, i), idx(innerBase, rows, i), idx(innerBase, rows, i + 1), idx(outerBase, rows, i + 1));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// 火舌：向上收束并带弯曲与扭转的封闭实体。
function buildFlameGeometry(height, radius, bendX, bendZ, twist) {
  const levels = 9;
  const radial = 8;
  const profile = [0.72, 0.98, 1.0, 0.94, 0.78, 0.58, 0.36, 0.16, 0.0];
  const positions = [];
  const indices = [];

  for (let j = 0; j < levels; j += 1) {
    const v = j / (levels - 1);
    const r = radius * profile[j] * (j === levels - 1 ? 0.05 : 1);
    const cx = bendX * Math.pow(v, 1.7);
    const cz = bendZ * Math.pow(v, 1.7);
    const y = height * v;
    for (let i = 0; i < radial; i += 1) {
      const a = (i / radial) * Math.PI * 2 + twist * v;
      positions.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
    }
  }
  for (let j = 0; j < levels - 1; j += 1) {
    for (let i = 0; i < radial; i += 1) {
      const i2 = (i + 1) % radial;
      const a = j * radial + i;
      const b = j * radial + i2;
      const c = (j + 1) * radial + i;
      const d = (j + 1) * radial + i2;
      indices.push(a, c, b, b, c, d);
    }
  }
  const baseCenter = positions.length / 3;
  positions.push(0, 0, 0);
  for (let i = 0; i < radial; i += 1) {
    const i2 = (i + 1) % radial;
    indices.push(baseCenter, i2, i);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildBladeGeometry(length, width, thickness) {
  const sections = [
    { v: 0, w: width * 0.55, t: thickness },
    { v: 0.06, w: width, t: thickness },
    { v: 0.7, w: width * 0.86, t: thickness * 0.9 },
    { v: 0.9, w: width * 0.5, t: thickness * 0.72 },
  ];
  const ring = (w, t, y) => [
    [w * 0.5, y, 0],
    [0, y, t * 0.5],
    [-w * 0.5, y, 0],
    [0, y, -t * 0.5],
  ];
  const positions = [];
  const indices = [];
  for (let s = 0; s < sections.length; s += 1) {
    const sec = sections[s];
    const pts = ring(sec.w, sec.t, -sec.v * length);
    for (let i = 0; i < 4; i += 1) positions.push(pts[i][0], pts[i][1], pts[i][2]);
  }
  for (let s = 0; s < sections.length - 1; s += 1) {
    for (let i = 0; i < 4; i += 1) {
      const i2 = (i + 1) % 4;
      const a = s * 4 + i;
      const b = s * 4 + i2;
      const c = (s + 1) * 4 + i;
      const d = (s + 1) * 4 + i2;
      indices.push(a, b, c, b, d, c);
    }
  }
  const tip = positions.length / 3;
  positions.push(0, -length, 0);
  const last = (sections.length - 1) * 4;
  for (let i = 0; i < 4; i += 1) {
    const i2 = (i + 1) % 4;
    indices.push(last + i, last + i2, tip);
  }
  const capCenter = positions.length / 3;
  positions.push(0, 0, 0);
  for (let i = 0; i < 4; i += 1) {
    const i2 = (i + 1) % 4;
    indices.push(capCenter, i2, i);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSkirtPlateShape(width, height) {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.5, 0);
  shape.lineTo(width * 0.5, 0);
  shape.lineTo(width * 0.46, -height * 0.6);
  shape.lineTo(0, -height);
  shape.lineTo(-width * 0.46, -height * 0.6);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.translate(0, 0, -0.008);
  return geo;
}

function buildChestPlateShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.09, 0);
  shape.lineTo(0.09, 0);
  shape.lineTo(0.112, 0.17);
  shape.lineTo(0.06, 0.225);
  shape.lineTo(0, 0.17);
  shape.lineTo(-0.06, 0.225);
  shape.lineTo(-0.112, 0.17);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 1,
    curveSegments: 2,
  });
}

function buildSword(materials, handPivot) {
  const sword = makeGroup(handPivot, 'SwordPivot', 0, 0.0, 0.012);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.017, 0.16, 8), materials.leather);
  addMesh(sword, grip, 'SwordGrip').position.y = -0.005;

  ballMesh(sword, 'SwordPommel', 0.034, materials.ironMid, 1, 0.92, 1).position.y = 0.098;

  // 简洁十字护手：直横条 + 两端圆球
  const guard = boxMesh(sword, 'SwordGuard', 0.3, 0.022, 0.04, materials.ironMid);
  guard.position.y = -0.092;
  const guardRound = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 8), materials.ironSoft);
  guardRound.rotation.x = Math.PI / 2;
  addMesh(sword, guardRound, 'SwordGuardCenter').position.y = -0.092;
  const tipL = ballMesh(sword, 'SwordGuardTipL', 0.026, materials.ironSoft);
  tipL.position.set(-0.15, -0.092, 0);
  const tipR = ballMesh(sword, 'SwordGuardTipR', 0.026, materials.ironSoft);
  tipR.position.set(0.15, -0.092, 0);

  // 宽厚巨大的黑色剑身
  const blade = new THREE.Mesh(buildBladeGeometry(0.64, 0.115, 0.026), materials.ironMid);
  blade.position.y = -0.104;
  addMesh(sword, blade, 'SwordBlade');

  // 剑脊血槽与两侧刃口的高温红光
  const fuller = boxMesh(sword, 'SwordFuller', 0.016, 0.46, 0.007, materials.ember);
  fuller.position.set(0, -0.36, 0.012);
  const fullerBack = boxMesh(sword, 'SwordFullerBack', 0.016, 0.46, 0.007, materials.ember);
  fullerBack.position.set(0, -0.36, -0.012);
  for (let i = 0; i < 2; i += 1) {
    const sx = i === 0 ? -1 : 1;
    const bevel = boxMesh(sword, 'SwordEdgeBevel' + i, 0.016, 0.46, 0.03, materials.ironSoft);
    bevel.position.set(sx * 0.046, -0.34, 0);
    const edge = boxMesh(sword, 'SwordEdgeGlow' + i, 0.007, 0.44, 0.031, materials.emberBright);
    edge.position.set(sx * 0.054, -0.33, 0);
  }

  const tipGlow = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 6), materials.emberBright);
  tipGlow.rotation.x = Math.PI;
  addMesh(sword, tipGlow, 'SwordTipEmber').position.set(0, -0.732, 0);

  return sword;
}

function buildCharacter(materials) {
  const root = new THREE.Group();
  root.name = 'GhostKnightRoot';
  root.userData.assetBrief = ASSET_BRIEF;

  const motion = makeGroup(root, 'MotionRoot', 0, 0, 0);
  const hips = makeGroup(motion, 'HipsPivot', 0, DIM.hipY, 0);

  // 骨盆
  const pelvis = ballMesh(hips, 'PelvisShell', 0.1, materials.ironDark, 1.0, 0.7, 0.88);
  pelvis.position.y = -0.01;

  const torso = makeGroup(hips, 'TorsoPivot', 0, 0.02, 0);

  // 腰部
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.078, 0.1, 10), materials.ironDeep);
  waist.position.y = 0.055;
  waist.scale.z = 0.82;
  addMesh(torso, waist, 'WaistShell');

  // 胸甲主体
  const chestGeo = new THREE.CylinderGeometry(0.163, 0.098, 0.29, 12, 1, false);
  const chest = new THREE.Mesh(chestGeo, materials.ironDark);
  chest.position.y = 0.205;
  chest.scale.z = 0.68;
  addMesh(torso, chest, 'ChestShell');

  // 胸口纵向中脊
  const ridge = boxMesh(torso, 'ChestRidge', 0.03, 0.25, 0.052, materials.ironSoft);
  ridge.position.set(0, 0.205, 0.082);
  const ridgeLow = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.1, 4), materials.ironSoft);
  ridgeLow.rotation.x = Math.PI;
  ridgeLow.rotation.y = Math.PI / 4;
  addMesh(torso, ridgeLow, 'ChestRidgePoint').position.set(0, 0.055, 0.072);

  // 胸甲面板
  const plate = new THREE.Mesh(buildChestPlateShape(), materials.ironMid);
  plate.position.set(0, 0.05, 0.078);
  addMesh(torso, plate, 'ChestPlate');
  const plateTrim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.007, 5, 20, Math.PI), materials.ironSoft);
  plateTrim.position.set(0, 0.125, 0.083);
  plateTrim.scale.y = 1.1;
  addMesh(torso, plateTrim, 'ChestPlateTrim');

  // 胸甲竖向棱线
  for (let i = 0; i < 2; i += 1) {
    const sx = i === 0 ? -1 : 1;
    const rib = boxMesh(torso, 'ChestRib' + i, 0.016, 0.17, 0.014, materials.ironSoft);
    rib.position.set(sx * 0.052, 0.16, 0.098);
    rib.rotation.z = sx * 0.03;
  }

  // 胸前余烬散热缝（参考图为左胸三道明亮的橙色横条）
  for (let i = 0; i < 3; i += 1) {
    const slit = boxMesh(torso, 'ChestEmberSlit' + i, 0.078, 0.013, 0.02, materials.ember);
    slit.position.set(-0.052, 0.13 + i * 0.042, 0.105);
    slit.rotation.z = -0.12;
    slit.rotation.y = 0.26;
  }

  // 锁骨护甲：把两侧护肩和胸甲连成一体
  const yoke = boxMesh(torso, 'ShoulderYoke', 0.29, 0.05, 0.115, materials.ironMid);
  yoke.position.set(0, 0.335, 0.006);
  const yokeTrim = boxMesh(torso, 'ShoulderYokeTrim', 0.25, 0.013, 0.02, materials.ironRust);
  yokeTrim.position.set(0, 0.31, 0.072);

  // 护肩（固定在躯干上，避免跟随手臂大幅摆动）
  const pauldronL = makeGroup(torso, 'PauldronL', -0.19, 0.355, 0);
  ballMesh(pauldronL, 'PauldronShellL', 0.096, materials.ironMid, 1.0, 0.94, 0.98);
  const pauldronLowL = ballMesh(pauldronL, 'PauldronLowerL', 0.066, materials.ironDark, 1.0, 0.8, 1.0);
  pauldronLowL.position.set(-0.012, -0.07, 0);
  ballMesh(pauldronL, 'PauldronFinialL', 0.028, materials.ironSoft).position.set(-0.012, 0.1, 0);
  const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 6, 18), materials.ironRust);
  rimL.rotation.x = Math.PI / 2;
  addMesh(pauldronL, rimL, 'PauldronRimL').position.y = 0.018;

  const pauldronR = makeGroup(torso, 'PauldronR', 0.19, 0.355, 0);
  ballMesh(pauldronR, 'PauldronShellR', 0.096, materials.ironMid, 1.0, 0.94, 0.98);
  const pauldronLowR = ballMesh(pauldronR, 'PauldronLowerR', 0.066, materials.ironDark, 1.0, 0.8, 1.0);
  pauldronLowR.position.set(0.012, -0.07, 0);
  ballMesh(pauldronR, 'PauldronFinialR', 0.028, materials.ironSoft).position.set(0.012, 0.1, 0);
  const rimR = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 6, 18), materials.ironRust);
  rimR.rotation.x = Math.PI / 2;
  addMesh(pauldronR, rimR, 'PauldronRimR').position.y = 0.018;

  // 裙甲：两层尖角甲片
  const skirtLong = [-1.15, -0.72, -0.28, 0.28, 0.72, 1.15, Math.PI - 0.1, -Math.PI + 0.1];
  for (let i = 0; i < skirtLong.length; i += 1) {
    const a = skirtLong[i];
    const plateGroup = makeGroup(hips, 'SkirtPlateLong' + i, Math.sin(a) * 0.088, 0.008, Math.cos(a) * 0.088);
    plateGroup.rotation.y = a;
    const mesh = new THREE.Mesh(buildSkirtPlateShape(0.12, 0.24), i % 2 === 0 ? materials.ironMid : materials.ironDark);
    mesh.rotation.x = -0.3;
    mesh.position.z = 0.024;
    addMesh(plateGroup, mesh, 'SkirtSheetLong' + i);
    const trim = boxMesh(plateGroup, 'SkirtTrim' + i, 0.068, 0.012, 0.014, materials.ironRust);
    trim.position.set(0, -0.205, 0.05);
    trim.rotation.x = -0.3;
  }
  const skirtShort = [-0.92, -0.46, 0, 0.46, 0.92, Math.PI];
  for (let i = 0; i < skirtShort.length; i += 1) {
    const a = skirtShort[i];
    const plateGroup = makeGroup(hips, 'SkirtPlateShort' + i, Math.sin(a) * 0.082, 0.045, Math.cos(a) * 0.082);
    plateGroup.rotation.y = a;
    const mesh = new THREE.Mesh(buildSkirtPlateShape(0.145, 0.18), materials.ironDark);
    mesh.rotation.x = -0.42;
    mesh.position.z = 0.026;
    addMesh(plateGroup, mesh, 'SkirtSheetShort' + i);
  }
  // 腰带
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.017, 6, 16), materials.ironRust);
  belt.rotation.x = Math.PI / 2;
  addMesh(hips, belt, 'BeltRing').position.y = 0.035;
  const buckle = boxMesh(hips, 'BeltBuckle', 0.055, 0.05, 0.024, materials.ironSoft);
  buckle.position.set(0, 0.035, 0.09);

  // 头部：黑铁头壳 + 骨质骷髅脸
  const head = makeGroup(torso, 'HeadPivot', 0, 0.4, 0);
  const crown = makeGroup(head, 'CrownRoot', 0, -0.045, 0);
  // 颈根一圈向外张开的尖刺颈冠，正/侧/背视都能看见轮廓
  for (let i = 0; i < 11; i += 1) {
    const a = (i / 11) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.14, 5), materials.ironMid);
    spike.position.set(Math.cos(a) * 0.1, 0.03, Math.sin(a) * 0.1);
    spike.rotation.z = Math.cos(a) * 0.85;
    spike.rotation.x = -Math.sin(a) * 0.85;
    addMesh(crown, spike, 'CrownSpike' + i);
  }
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.016, 6, 18), materials.ironSoft);
  crownRing.rotation.x = Math.PI / 2;
  addMesh(crown, crownRing, 'CrownRing').position.y = 0.0;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.1, 8), materials.ironDeep);
  addMesh(head, neck, 'NeckColumn').position.y = 0.035;

  const skull = makeGroup(head, 'SkullPivot', 0, DIM.skullY - DIM.headY, 0);
  // 颅骨后脑与下颌同色的暗红骨质，避免侧面出现黑色球体
  const shell = ballMesh(skull, 'SkullShell', 0.064, materials.boneShade, 1.0, 1.05, 1.0);
  shell.position.y = 0.004;
  // 烧红的骷髅面：整体橙红发光，眼窝为暗色空洞，眉眼内低外高形成凶狠感
  const face = ballMesh(skull, 'SkullFaceBone', 0.062, materials.bone, 1.0, 1.12, 0.7);
  face.position.set(0, -0.004, 0.04);
  for (let i = 0; i < 2; i += 1) {
    const sx = i === 0 ? -1 : 1;
    const brow = boxMesh(skull, 'SkullBrow' + i, 0.052, 0.016, 0.028, materials.bone);
    brow.position.set(sx * 0.027, 0.024, 0.066);
    brow.rotation.z = sx * 0.36;
  }
  const cheekL = boxMesh(skull, 'SkullCheekL', 0.024, 0.034, 0.03, materials.boneShade);
  cheekL.position.set(-0.046, -0.032, 0.058);
  const cheekR = boxMesh(skull, 'SkullCheekR', 0.024, 0.034, 0.03, materials.boneShade);
  cheekR.position.set(0.046, -0.032, 0.058);
  for (let i = 0; i < 2; i += 1) {
    const sx = i === 0 ? -1 : 1;
    const socket = ballMesh(skull, 'EyeSocket' + i, 0.026, materials.ironDeep, 1.0, 1.15, 0.7);
    socket.position.set(sx * 0.028, -0.002, 0.072);
    const eye = ballMesh(skull, 'EyeEmber' + i, 0.0115, materials.eyeGlow, 1, 1.15, 0.8);
    eye.position.set(sx * 0.028, -0.002, 0.084);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.03, 3), materials.ironDeep);
  nose.rotation.x = Math.PI;
  nose.rotation.y = Math.PI;
  addMesh(skull, nose, 'NoseCavity').position.set(0, -0.044, 0.082);
  const maxilla = boxMesh(skull, 'SkullMaxilla', 0.064, 0.03, 0.032, materials.bone);
  maxilla.position.set(0, -0.062, 0.072);
  const mouth = boxMesh(skull, 'SkullMouthGap', 0.058, 0.016, 0.022, materials.ironDeep);
  mouth.position.set(0, -0.078, 0.086);
  const jaw = boxMesh(skull, 'SkullJaw', 0.07, 0.03, 0.05, materials.bone);
  jaw.position.set(0, -0.096, 0.058);
  jaw.rotation.x = 0.22;
  for (let i = 0; i < 6; i += 1) {
    const tooth = boxMesh(skull, 'Tooth' + i, 0.009, 0.016, 0.011, materials.bone);
    tooth.position.set(-0.03 + i * 0.012, -0.071, 0.09);
  }

  // 火焰：底座火团 + 前后错落的火舌，亮色火舌置于最前，正面能看出红橙黄的层次
  const flameRoot = makeGroup(skull, 'FlameRoot', 0, 0.1, 0);
  const flameSpecs = [
    { key: 'FlameBase', h: 0.15, r: 0.072, x: 0, z: -0.008, y: -0.02, bx: 0.006, bz: -0.004, twist: 0.2, mat: materials.flameMid },
    { key: 'FlameA', h: 0.42, r: 0.058, x: 0, z: -0.03, y: 0.04, bx: 0.06, bz: -0.03, twist: 0.7, mat: materials.flameOuter },
    { key: 'FlameB', h: 0.33, r: 0.048, x: -0.072, z: 0.0, y: 0.03, bx: -0.075, bz: 0.02, twist: -0.9, mat: materials.flameOuter },
    { key: 'FlameC', h: 0.36, r: 0.05, x: 0.072, z: 0.005, y: 0.035, bx: 0.075, bz: 0.03, twist: 1.0, mat: materials.flameOuter },
    { key: 'FlameD', h: 0.3, r: 0.042, x: -0.03, z: -0.05, y: 0.04, bx: -0.02, bz: -0.06, twist: -0.6, mat: materials.flameMid },
    { key: 'FlameE', h: 0.28, r: 0.04, x: 0.04, z: -0.045, y: 0.05, bx: 0.03, bz: -0.05, twist: 0.45, mat: materials.flameMid },
    { key: 'FlameF', h: 0.33, r: 0.036, x: 0.0, z: 0.035, y: 0.055, bx: 0.01, bz: 0.04, twist: -0.5, mat: materials.flameMid },
    { key: 'FlameG', h: 0.24, r: 0.03, x: -0.055, z: 0.035, y: 0.04, bx: -0.05, bz: 0.04, twist: 0.8, mat: materials.flameMid },
    { key: 'FlameH', h: 0.22, r: 0.028, x: 0.058, z: 0.04, y: 0.04, bx: 0.045, bz: 0.04, twist: -0.7, mat: materials.flameMid },
    { key: 'FlameI', h: 0.2, r: 0.024, x: 0.02, z: 0.05, y: 0.09, bx: 0.02, bz: 0.03, twist: 0.5, mat: materials.flameCore },
  ];
  const flames = [];
  flameSpecs.forEach((spec) => {
    const pivot = makeGroup(flameRoot, spec.key + 'Pivot', spec.x, spec.y, spec.z);
    const mesh = new THREE.Mesh(buildFlameGeometry(spec.h, spec.r, spec.bx, spec.bz, spec.twist), spec.mat);
    addMesh(pivot, mesh, spec.key + 'Mesh');
    flames.push({ pivot, key: spec.key, phase: spec.x * 13 + spec.h * 7 });
  });
  const corePivot = makeGroup(flameRoot, 'FlameCorePivot', -0.004, 0.06, 0.045);
  addMesh(corePivot, new THREE.Mesh(buildFlameGeometry(0.32, 0.044, 0.02, 0.02, 0.3), materials.flameCore), 'FlameCoreMesh');
  const hotPivot = makeGroup(flameRoot, 'FlameHotPivot', 0.008, 0.1, 0.055);
  addMesh(hotPivot, new THREE.Mesh(buildFlameGeometry(0.22, 0.026, 0.01, 0.01, -0.2), materials.flameWhite), 'FlameHotMesh');
  flames.push({ pivot: corePivot, key: 'FlameCore', phase: 2.1 });
  flames.push({ pivot: hotPivot, key: 'FlameHot', phase: 4.3 });

  // 披风：窄肩垂落、竖向布褶明显、下摆接近地面（参考图为贴背直垂，不做喇叭外扩）
  const capeRoot = makeGroup(torso, 'CapeRoot', 0, 0.335, -0.075);
  const mantle = new THREE.Mesh(buildCapeGeometry(0.34, 0.42, 0.2, 0.016, { cols: 14, rows: 4, curveBack: 0.02, wrap: 0.05, hem: 0.02, folds: 4.5, foldAmp: 0.01 }), materials.capeCloth);
  addMesh(capeRoot, mantle, 'CapeMantle');
  const mantleTrim = new THREE.Mesh(buildCapeGeometry(0.36, 0.4, 0.028, 0.011, { cols: 12, rows: 1, curveBack: 0.008, wrap: 0.045, hem: 0.008, folds: 4.5, foldAmp: 0.008 }), materials.ironRust);
  mantleTrim.position.set(0, -0.18, 0.01);
  addMesh(capeRoot, mantleTrim, 'CapeMantleTrim');

  const capeSeg1 = makeGroup(capeRoot, 'CapeSeg1', 0, -0.02, 0);
  const capeSheet1 = new THREE.Mesh(buildCapeGeometry(0.32, 0.36, 0.36, 0.02, { cols: 14, rows: 8, curveBack: 0.035, wrap: 0.045, hem: 0, folds: 5, foldAmp: 0.017 }), materials.capeCloth);
  addMesh(capeSeg1, capeSheet1, 'CapeSheet1');
  const capeSeg2 = makeGroup(capeSeg1, 'CapeSeg2', 0, -0.345, 0);
  const capeSheet2 = new THREE.Mesh(buildCapeGeometry(0.36, 0.42, 0.34, 0.02, { cols: 14, rows: 8, curveBack: 0.05, wrap: 0.05, hem: 0, folds: 5, foldAmp: 0.02 }), materials.capeCloth);
  addMesh(capeSeg2, capeSheet2, 'CapeSheet2');
  const capeSeg3 = makeGroup(capeSeg2, 'CapeSeg3', 0, -0.33, 0);
  const capeSheet3 = new THREE.Mesh(buildCapeGeometry(0.42, 0.48, 0.33, 0.02, { cols: 16, rows: 7, curveBack: 0.07, wrap: 0.05, hem: 0.05, folds: 5, foldAmp: 0.024 }), materials.capeCloth);
  addMesh(capeSeg3, capeSheet3, 'CapeSheet3');
  const lining = new THREE.Mesh(buildCapeGeometry(0.4, 0.45, 0.09, 0.005, { cols: 14, rows: 2, curveBack: 0.01, wrap: 0.04, hem: 0.035, folds: 5, foldAmp: 0.012 }), materials.capeLining);
  lining.position.set(0, -0.245, 0.016);
  addMesh(capeSeg3, lining, 'CapeEmberLining');

  const cloakPin = ballMesh(torso, 'CapeClasp', 0.028, materials.ember);
  cloakPin.position.set(0, 0.345, -0.098);

  // 手臂
  function buildArm(side) {
    const s = side === 'L' ? -1 : 1;
    const shoulder = makeGroup(torso, 'Shoulder' + side, s * DIM.shoulderX, 0.34, 0);
    limbMesh(shoulder, 'UpperArm' + side, 0.042, 0.034, DIM.upperArm, materials.ironDark);
    const elbow = makeGroup(shoulder, 'Elbow' + side, 0, -DIM.upperArm, 0);
    ballMesh(elbow, 'ElbowBall' + side, 0.046, materials.ironSoft);
    limbMesh(elbow, 'Forearm' + side, 0.036, 0.028, DIM.forearm, materials.ironDark);
    const hand = makeGroup(elbow, 'Hand' + side, 0, -DIM.forearm, 0);
    ballMesh(hand, 'WristBall' + side, 0.034, materials.ironSoft);
    const cuff = boxMesh(hand, 'GauntletCuff' + side, 0.062, 0.05, 0.052, materials.ironMid);
    cuff.position.set(0, -0.012, 0.004);
    const palm = boxMesh(hand, 'Palm' + side, 0.054, 0.064, 0.04, materials.ironDark);
    palm.position.set(0, -0.048, 0.008);
    for (let i = 0; i < 3; i += 1) {
      const finger = boxMesh(hand, 'Finger' + side + i, 0.015, 0.042, 0.017, materials.ironSoft);
      finger.position.set(-0.017 + i * 0.017, -0.086, 0.028);
      finger.rotation.x = 0.25;
    }
    return { shoulder, elbow, hand };
  }
  const armL = buildArm('L');
  const armR = buildArm('R');
  const sword = buildSword(materials, armR.hand);

  // 腿
  function buildLeg(side) {
    const s = side === 'L' ? -1 : 1;
    const thigh = makeGroup(hips, 'Thigh' + side, s * 0.072, 0, 0);
    ballMesh(thigh, 'HipBall' + side, 0.06, materials.ironSoft, 1, 0.95, 1);
    limbMesh(thigh, 'ThighBone' + side, 0.05, 0.04, DIM.thigh, materials.ironDark);
    const thighPlate = boxMesh(thigh, 'ThighPlate' + side, 0.074, 0.13, 0.034, materials.ironMid);
    thighPlate.position.set(0, -0.10, 0.036);
    thighPlate.rotation.x = 0.05;
    const knee = makeGroup(thigh, 'Knee' + side, 0, -DIM.thigh, 0);
    // 球形膝关节比大腿更宽，正/背/侧视都能看出独立球体
    ballMesh(knee, 'KneeBall' + side, 0.062, materials.ironSoft);
    const kneeCap = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.075, 5), materials.ironRust);
    kneeCap.rotation.x = Math.PI;
    addMesh(knee, kneeCap, 'KneeSpike' + side).position.set(0, 0.0, 0.05);
    limbMesh(knee, 'ShinBone' + side, 0.034, 0.026, DIM.shin, materials.ironDark);
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.03, 0.3, 8, 1, false), materials.ironMid);
    greave.position.y = -0.17;
    addMesh(knee, greave, 'Greave' + side);
    const ankle = makeGroup(knee, 'Ankle' + side, 0, -DIM.shin, 0);
    ballMesh(ankle, 'AnkleBall' + side, 0.042, materials.ironSoft);
    const foot = makeGroup(ankle, 'Foot' + side, 0, 0, 0);
    foot.rotation.y = s * 0.12;
    const heel = boxMesh(foot, 'FootHeel' + side, 0.078, 0.052, 0.12, materials.ironDark);
    heel.position.set(0, -0.072, 0.016);
    const toeGeo = new THREE.ConeGeometry(0.048, 0.34, 4);
    toeGeo.rotateY(Math.PI / 4);
    toeGeo.rotateX(Math.PI / 2);
    const toe = new THREE.Mesh(toeGeo, materials.ironDark);
    toe.position.set(0, -0.066, 0.19);
    toe.scale.set(1.0, 0.5, 1.0);
    addMesh(foot, toe, 'FootToe' + side);
    const toeEmber = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 4), materials.ember);
    toeEmber.rotation.x = Math.PI / 2;
    addMesh(foot, toeEmber, 'FootTipEmber' + side).position.set(0, -0.066, 0.358);
    const sole = boxMesh(foot, 'FootSole' + side, 0.072, 0.012, 0.26, materials.ironDeep);
    sole.position.set(0, -0.094, 0.09);
    return { thigh, knee, ankle };
  }
  const legL = buildLeg('L');
  const legR = buildLeg('R');

  // 收集可动节点
  const nodes = {
    MotionRoot: motion,
    HipsPivot: hips,
    TorsoPivot: torso,
    HeadPivot: head,
    SkullPivot: skull,
    ShoulderL: armL.shoulder,
    ShoulderR: armR.shoulder,
    ElbowL: armL.elbow,
    ElbowR: armR.elbow,
    HandL: armL.hand,
    HandR: armR.hand,
    SwordPivot: sword,
    ThighL: legL.thigh,
    ThighR: legR.thigh,
    KneeL: legL.knee,
    KneeR: legR.knee,
    AnkleL: legL.ankle,
    AnkleR: legR.ankle,
    CapeSeg1: capeSeg1,
    CapeSeg2: capeSeg2,
    CapeSeg3: capeSeg3,
    FlameRoot: flameRoot,
    FlameBase: flames[0].pivot,
    FlameA: flames[1].pivot,
    FlameB: flames[2].pivot,
    FlameC: flames[3].pivot,
    FlameD: flames[4].pivot,
    FlameE: flames[5].pivot,
    FlameF: flames[6].pivot,
    FlameG: flames[7].pivot,
    FlameH: flames[8].pivot,
    FlameI: flames[9].pivot,
    FlameCore: flames[10].pivot,
    FlameHot: flames[11].pivot,
  };

  // 初始姿态：骑士自然站立，右手倒提长剑
  nodes.HipsPivot.rotation.set(0, 0, 0);
  nodes.TorsoPivot.rotation.set(0.03, 0, 0);
  nodes.HeadPivot.rotation.set(-0.02, 0, 0);
  nodes.SkullPivot.rotation.set(0, 0, 0);
  nodes.ShoulderR.rotation.set(-0.08, 0, 0.1);
  nodes.ElbowR.rotation.set(-0.22, 0, 0);
  nodes.HandR.rotation.set(0.3, 0, -0.1);
  nodes.ShoulderL.rotation.set(-0.03, 0, -0.08);
  nodes.ElbowL.rotation.set(-0.12, 0, 0);
  nodes.HandL.rotation.set(0.1, 0, 0.05);
  nodes.ThighL.rotation.set(0, 0, -0.02);
  nodes.ThighR.rotation.set(0, 0, 0.02);
  nodes.KneeL.rotation.set(0.04, 0, 0);
  nodes.KneeR.rotation.set(0.04, 0, 0);
  nodes.AnkleL.rotation.set(-0.03, 0, 0);
  nodes.AnkleR.rotation.set(-0.03, 0, 0);
  nodes.CapeSeg1.rotation.set(0.02, 0, 0);
  nodes.CapeSeg2.rotation.set(0.02, 0, 0);
  nodes.CapeSeg3.rotation.set(0.03, 0, 0);

  return { root, motion, nodes, flames };
}

// ---------------------------------------------------------------------------
// 动作
// ---------------------------------------------------------------------------

const ANIM_NODES = [
  'MotionRoot', 'HipsPivot', 'TorsoPivot', 'HeadPivot', 'SkullPivot',
  'ShoulderL', 'ShoulderR', 'ElbowL', 'ElbowR', 'HandL', 'HandR', 'SwordPivot',
  'ThighL', 'ThighR', 'KneeL', 'KneeR', 'AnkleL', 'AnkleR',
  'CapeSeg1', 'CapeSeg2', 'CapeSeg3',
  'FlameBase', 'FlameA', 'FlameB', 'FlameC', 'FlameD', 'FlameE', 'FlameF',
  'FlameG', 'FlameH', 'FlameI', 'FlameCore', 'FlameHot',
];

function registerActions(root, nodes, runtime) {
  const rest = {};
  ANIM_NODES.forEach((name) => {
    const node = nodes[name];
    rest[name] = {
      q: node.quaternion.clone(),
      p: node.position.clone(),
      s: node.scale.clone(),
    };
  });

  const qDelta = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pTmp = new THREE.Vector3();
  const FLAME_KEYS = ANIM_NODES.filter((name) => name.indexOf('Flame') === 0 && name !== 'FlameRoot');

  function setQ(name, x, y, z) {
    euler.set(x, y, z, 'XYZ');
    qDelta.setFromEuler(euler);
    nodes[name].quaternion.copy(rest[name].q).multiply(qDelta);
  }
  function setRootY(dy) {
    pTmp.copy(rest.MotionRoot.p);
    pTmp.y += dy;
    nodes.MotionRoot.position.copy(pTmp);
  }
  function setFlameScale(name, sy, sxz) {
    nodes[name].scale.set(rest[name].s.x * (sxz || 1), rest[name].s.y * sy, rest[name].s.z * (sxz || 1));
  }
  function resetFlameScales() {
    FLAME_KEYS.forEach((name) => setFlameScale(name, 1, 1));
  }

  const TAU = Math.PI * 2;
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function smooth(u) { return u * u * (3 - 2 * u); }
  function mix(a, b, u) { return a + (b - a) * u; }

  // 火焰持续摇曳：按节点序号生成错开的相位与频率，加节点无需再维护映射表
  function poseFlame(time, intensity, leanX, leanZ) {
    const k = intensity;
    for (let i = 0; i < FLAME_KEYS.length; i += 1) {
      const name = FLAME_KEYS[i];
      const ph = i * 1.7;
      const f1 = 2.4 + (i % 5) * 0.37;
      const f2 = 1.9 + (i % 4) * 0.31;
      const aX = 0.035 + (i % 3) * 0.014;
      const aZ = 0.045 + (i % 4) * 0.013;
      const wobX = Math.sin(time * f1 + ph) * aX * k + leanX * 0.35;
      const wobZ = Math.sin(time * f2 + ph * 1.7) * aZ * k + leanZ * 0.35;
      setQ(name, wobX, Math.sin(time * f1 * 0.7 + ph) * 0.12 * k, wobZ);
      const sy = 1 + Math.sin(time * f1 * 1.6 + ph * 1.3) * 0.06 * k;
      setFlameScale(name, sy, 1 - (sy - 1) * 0.45);
    }
  }

  function applyBase() {
    setRootY(0);
    setQ('HipsPivot', 0, 0, 0);
    setQ('TorsoPivot', 0.03, 0, 0);
    setQ('HeadPivot', -0.02, 0, 0);
    setQ('SkullPivot', 0, 0, 0);
    setQ('ShoulderR', -0.08, 0, 0.1);
    setQ('ElbowR', -0.22, 0, 0);
    setQ('HandR', 0.3, 0, -0.1);
    setQ('ShoulderL', -0.03, 0, -0.08);
    setQ('ElbowL', -0.12, 0, 0);
    setQ('HandL', 0.1, 0, 0.05);
    setQ('SwordPivot', 0, 0, 0);
    setQ('ThighL', 0, 0, -0.02);
    setQ('ThighR', 0, 0, 0.02);
    setQ('KneeL', 0.04, 0, 0);
    setQ('KneeR', 0.04, 0, 0);
    setQ('AnkleL', -0.03, 0, 0);
    setQ('AnkleR', -0.03, 0, 0);
    setQ('CapeSeg1', 0.02, 0, 0);
    setQ('CapeSeg2', 0.02, 0, 0);
    setQ('CapeSeg3', 0.03, 0, 0);
    resetFlameScales();
  }

  function poseIdle(t) {
    applyBase();
    const w = TAU / 4;
    const breathe = Math.sin(w * t);
    const breathe2 = Math.sin(w * t + 1.2);
    setRootY(0.004 * breathe);
    setQ('HipsPivot', 0.006 * breathe2, 0.012 * Math.sin(w * t + 0.7), 0.008 * Math.sin(w * t));
    setQ('TorsoPivot', 0.03 + 0.013 * breathe, -0.012 * Math.sin(w * t + 0.5), 0.007 * Math.sin(w * t + 1.1));
    setQ('HeadPivot', -0.02 - 0.012 * breathe, 0.025 * Math.sin(w * t + 0.3), 0.006 * breathe2);
    setQ('SkullPivot', 0.01 * Math.sin(2 * w * t), 0.014 * Math.sin(w * t + 0.9), 0.008 * breathe2);
    setQ('ShoulderR', -0.08 + 0.01 * breathe, 0.02 * breathe2, 0.1 + 0.008 * breathe);
    setQ('ElbowR', -0.22 + 0.014 * Math.sin(w * t + 0.4), 0, 0);
    setQ('HandR', 0.3 + 0.01 * breathe2, 0.01 * breathe, -0.1);
    setQ('ShoulderL', -0.03 + 0.01 * breathe, -0.015 * breathe2, -0.08 - 0.008 * breathe);
    setQ('ElbowL', -0.12 + 0.012 * Math.sin(w * t + 0.9), 0, 0);
    setQ('SwordPivot', 0.022 * Math.sin(w * t + 0.9), 0.01 * breathe2, 0.014 * Math.sin(w * t + 0.2));
    setQ('CapeSeg1', 0.02 + 0.012 * Math.sin(w * t + 0.5), 0.008 * Math.sin(w * t + 0.1), 0.01 * Math.sin(w * t + 0.2));
    setQ('CapeSeg2', 0.02 + 0.018 * Math.sin(w * t + 0.2), 0.012 * Math.sin(w * t + 0.4), 0.014 * Math.sin(w * t + 0.6));
    setQ('CapeSeg3', 0.03 + 0.024 * Math.sin(w * t - 0.1), 0.016 * Math.sin(w * t + 0.7), 0.02 * Math.sin(w * t + 1.0));
    poseFlame(t, 1.0, 0.02 * breathe, 0.03 * breathe2);
  }

  function poseLocomotion(t, cfg) {
    applyBase();
    const phase = TAU * (t / cfg.duration) + (cfg.phaseOffset || 0);
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    const c2 = Math.cos(2 * phase);
    const stride = cfg.stride;
    const kneeBase = cfg.kneeBase;
    const kneeLift = cfg.kneeLift;
    const kneeL = kneeBase + kneeLift * Math.max(0, c);
    const kneeR = kneeBase + kneeLift * Math.max(0, -c);
    const thighL = -stride * s;
    const thighR = stride * s;
    const ankleL = -(thighL + kneeL) * 0.8 + 0.3 * Math.max(0, -s) - 0.1 * Math.max(0, s);
    const ankleR = -(thighR + kneeR) * 0.8 + 0.3 * Math.max(0, s) - 0.1 * Math.max(0, -s);

    setRootY(cfg.hipBase + cfg.hipDrop * (1 - c2) * 0.5 + cfg.hipBounce * c2);
    setQ('HipsPivot', cfg.hipPitch, cfg.hipYaw * s, cfg.hipRoll * s);
    setQ('TorsoPivot', cfg.lean + cfg.torsoBob * c2, -cfg.torsoYaw * s, -cfg.hipRoll * 0.6 * s);
    setQ('HeadPivot', -cfg.lean * 0.7, cfg.torsoYaw * 0.5 * s, 0.02 * s);
    setQ('SkullPivot', 0.02 * c2, 0.03 * s, 0.015 * s);

    setQ('ThighL', thighL, 0, -0.02);
    setQ('ThighR', thighR, 0, 0.02);
    setQ('KneeL', kneeL, 0, 0);
    setQ('KneeR', kneeR, 0, 0);
    setQ('AnkleL', ankleL, 0, 0);
    setQ('AnkleR', ankleR, 0, 0);

    setQ('ShoulderL', -0.03 + cfg.armSwingL * s, 0, -0.08 - cfg.armOut * 0.4);
    setQ('ElbowL', -cfg.elbowL - cfg.elbowPump * Math.max(0, s), 0, 0);
    setQ('HandL', 0.1 + 0.06 * Math.max(0, s), 0, 0.05);
    setQ('ShoulderR', -0.08 + cfg.armSwingR * s, 0.02 * s, 0.1 + cfg.armOut);
    setQ('ElbowR', -cfg.elbowR - cfg.elbowPump * 0.3 * Math.max(0, -s), 0, 0);
    setQ('HandR', 0.3 + 0.02 * c2, 0, -0.1);
    setQ('SwordPivot', cfg.swordPitch + 0.07 * Math.sin(phase - 0.9), 0.02 * c2, cfg.swordRoll + 0.03 * s);

    setQ('CapeSeg1', cfg.cape1 + cfg.capeAmp * Math.sin(phase - 0.5), 0.05 * Math.sin(phase - 0.7), cfg.capeSide * s);
    setQ('CapeSeg2', cfg.cape2 + cfg.capeAmp * 1.5 * Math.sin(phase - 1.05), 0.08 * Math.sin(phase - 1.2), cfg.capeSide * 1.4 * s);
    setQ('CapeSeg3', cfg.cape3 + cfg.capeAmp * 2.1 * Math.sin(phase - 1.6), 0.12 * Math.sin(phase - 1.7), cfg.capeSide * 1.8 * s);

    poseFlame(t, cfg.flame, -cfg.lean * 0.5, -cfg.capeSide * 0.4 * s);
  }

  function poseTurn(t, duration) {
    applyBase();
    const u = clamp01(t / duration);
    const a = Math.sin(Math.PI * u);
    const spin = Math.sin(Math.PI * u) * 0.55;
    setRootY(-0.012 * a);
    setQ('HipsPivot', 0.02, spin, 0.04 * a);
    setQ('TorsoPivot', 0.05, -spin * 0.55, -0.03 * a);
    setQ('HeadPivot', -0.03, -spin * 0.25, 0);
    setQ('SkullPivot', 0, -0.12 * a, 0.02 * a);
    setQ('ThighL', -0.22 * a, 0.12 * a, -0.02);
    setQ('KneeL', 0.04 + 0.5 * a, 0, 0);
    setQ('AnkleL', -0.1 - 0.2 * a, 0, 0);
    setQ('ThighR', 0.06 * a, -0.06 * a, 0.02);
    setQ('KneeR', 0.04 + 0.12 * a, 0, 0);
    setQ('AnkleR', -0.04, 0, 0);
    setQ('ShoulderL', -0.03 - 0.12 * a, 0, -0.08 - 0.22 * a);
    setQ('ElbowL', -0.12 - 0.3 * a, 0, 0);
    setQ('ShoulderR', -0.08 + 0.1 * a, 0, 0.1 + 0.1 * a);
    setQ('ElbowR', -0.22 - 0.1 * a, 0, 0);
    setQ('HandR', 0.3, 0, -0.1);
    setQ('SwordPivot', 0.12 * a, 0.1 * a, 0.06 * a);
    setQ('CapeSeg1', 0.06 + 0.16 * a, 0, 0.22 * a);
    setQ('CapeSeg2', 0.06 + 0.26 * a, 0, 0.32 * a);
    setQ('CapeSeg3', 0.08 + 0.34 * a, 0, 0.4 * a);
    poseFlame(t, 1.15, -0.04 * a, 0.1 * a);
  }

  function poseWalkStart(t, duration) {
    applyBase();
    const u = clamp01(t / duration);
    const a = Math.sin(Math.PI * u);
    const b = Math.sin(Math.PI * Math.min(1, u * 1.25));
    setRootY(-0.012 * a);
    setQ('HipsPivot', 0.02 * a, 0.06 * a, 0.02 * a);
    setQ('TorsoPivot', 0.03 + 0.1 * a, -0.08 * a, 0);
    setQ('HeadPivot', -0.02 - 0.05 * a, 0.03 * a, 0);
    setQ('SkullPivot', 0.01 * b, 0, 0);
    setQ('ThighL', -0.28 * a, 0, -0.02);
    setQ('KneeL', 0.04 + 0.36 * a, 0, 0);
    setQ('AnkleL', -0.16 * a, 0, 0);
    setQ('ThighR', 0.14 * a, 0, 0.02);
    setQ('KneeR', 0.04 + 0.18 * a, 0, 0);
    setQ('AnkleR', -0.06 - 0.1 * a, 0, 0);
    setQ('ShoulderL', -0.03 + 0.24 * a, 0, -0.08);
    setQ('ElbowL', -0.12 - 0.18 * a, 0, 0);
    setQ('ShoulderR', -0.08 - 0.12 * a, 0, 0.1);
    setQ('ElbowR', -0.22 - 0.1 * a, 0, 0);
    setQ('HandR', 0.3, 0, -0.1);
    setQ('SwordPivot', -0.05 * a, 0, 0.02 * a);
    setQ('CapeSeg1', 0.02 + 0.1 * a, 0, 0.03 * a);
    setQ('CapeSeg2', 0.02 + 0.16 * a, 0, 0.05 * a);
    setQ('CapeSeg3', 0.03 + 0.22 * a, 0, 0.07 * a);
    poseFlame(t, 1.0 + 0.3 * a, -0.05 * a, 0.02 * a);
  }

  function poseStop(t, duration) {
    applyBase();
    const u = clamp01(t / duration);
    const a = Math.sin(Math.PI * u);
    const settle = Math.sin(Math.PI * Math.min(1, u * 1.6));
    setRootY(-0.02 * a);
    setQ('HipsPivot', 0.04 * a, -0.03 * a, 0.015 * a);
    setQ('TorsoPivot', 0.03 + 0.1 * settle, 0.04 * a, -0.01 * a);
    setQ('HeadPivot', -0.02 - 0.06 * settle, -0.02 * a, 0);
    setQ('SkullPivot', 0.015 * a, 0, 0);
    setQ('ThighL', -0.1 * settle, 0, -0.02);
    setQ('KneeL', 0.04 + 0.28 * settle, 0, 0);
    setQ('AnkleL', -0.08 * settle, 0, 0);
    setQ('ThighR', 0.06 * settle, 0, 0.02);
    setQ('KneeR', 0.04 + 0.2 * settle, 0, 0);
    setQ('AnkleR', -0.06 * settle, 0, 0);
    setQ('ShoulderL', -0.03 + 0.14 * a, 0, -0.08);
    setQ('ElbowL', -0.12 - 0.12 * a, 0, 0);
    setQ('ShoulderR', -0.08 - 0.08 * a, 0, 0.1);
    setQ('ElbowR', -0.22 - 0.06 * a, 0, 0);
    setQ('HandR', 0.3, 0, -0.1);
    setQ('SwordPivot', 0.06 * a, 0, 0.02 * a);
    setQ('CapeSeg1', 0.02 + 0.12 * a, 0, 0);
    setQ('CapeSeg2', 0.02 + 0.2 * a, 0, 0);
    setQ('CapeSeg3', 0.03 + 0.26 * a, 0, 0);
    poseFlame(t, 1.0 + 0.2 * a, 0.03 * a, 0);
  }

  function poseJump(t, duration) {
    applyBase();
    const u = clamp01(t / duration);
    let knee;
    let thigh;
    let arm;
    let lean;
    let y = 0;
    if (u < 0.18) {
      const k = smooth(u / 0.18);
      knee = mix(0.04, 0.62, k);
      thigh = mix(0, -0.3, k);
      arm = mix(0, 0.45, k);
      lean = mix(0.03, 0.16, k);
      y = -0.03 * k;
    } else if (u < 0.34) {
      const k = smooth((u - 0.18) / 0.16);
      knee = mix(0.62, 0.02, k);
      thigh = mix(-0.3, 0.05, k);
      arm = mix(0.45, -0.3, k);
      lean = mix(0.16, -0.02, k);
      y = mix(-0.03, 0.02, k);
    } else if (u < 0.62) {
      const k = smooth((u - 0.34) / 0.28);
      knee = mix(0.02, 0.55, k);
      thigh = mix(0.05, -0.35, k);
      arm = mix(-0.3, 0.1, k);
      lean = mix(-0.02, 0.04, k);
      y = 0.01;
    } else if (u < 0.8) {
      const k = smooth((u - 0.62) / 0.18);
      knee = mix(0.55, 0.66, k);
      thigh = mix(-0.35, -0.18, k);
      arm = mix(0.1, 0.35, k);
      lean = mix(0.04, 0.14, k);
      y = mix(0.01, -0.025, k);
    } else {
      const k = smooth((u - 0.8) / 0.2);
      knee = mix(0.66, 0.04, k);
      thigh = mix(-0.18, 0, k);
      arm = mix(0.35, 0, k);
      lean = mix(0.14, 0.03, k);
      y = mix(-0.025, 0, k);
    }
    setRootY(y);
    setQ('HipsPivot', lean * 0.2, 0, 0);
    setQ('TorsoPivot', lean, 0, 0);
    setQ('HeadPivot', -lean * 0.6, 0, 0);
    setQ('SkullPivot', 0.02, 0, 0);
    setQ('ThighL', thigh - 0.04, 0, -0.02);
    setQ('ThighR', thigh + 0.04, 0, 0.02);
    setQ('KneeL', knee, 0, 0);
    setQ('KneeR', knee * 0.92, 0, 0);
    setQ('AnkleL', -(thigh + knee) * 0.7 + 0.16, 0, 0);
    setQ('AnkleR', -(thigh + knee) * 0.7 + 0.16, 0, 0);
    setQ('ShoulderL', -0.03 - arm, 0, -0.08 - arm * 0.35);
    setQ('ElbowL', -0.12 - arm * 0.7, 0, 0);
    setQ('ShoulderR', -0.08 - arm * 0.45, 0, 0.1 + arm * 0.2);
    setQ('ElbowR', -0.22 - arm * 0.3, 0, 0);
    setQ('HandR', 0.3, 0, -0.1);
    setQ('SwordPivot', 0.16 * arm, 0, 0);
    setQ('CapeSeg1', 0.02 + 0.1 * arm + 0.08, 0, 0);
    setQ('CapeSeg2', 0.02 + 0.16 * arm + 0.12, 0, 0);
    setQ('CapeSeg3', 0.03 + 0.22 * arm + 0.16, 0, 0);
    poseFlame(t, 1.35, -0.1 * arm, 0);
  }

  function poseSwordSwing(t, duration) {
    applyBase();
    const u = clamp01(t / duration);
    let wind;
    let strike;
    if (u < 0.28) {
      wind = smooth(u / 0.28);
      strike = 0;
    } else if (u < 0.52) {
      wind = 1 - smooth((u - 0.28) / 0.24);
      strike = smooth((u - 0.28) / 0.24);
    } else {
      wind = 0;
      strike = 1 - smooth((u - 0.52) / 0.48);
    }
    const tw = wind - strike;
    setRootY(-0.02 * strike - 0.01 * wind);
    setQ('HipsPivot', 0.02 * strike, 0.18 * wind - 0.3 * strike, 0.03 * strike);
    setQ('TorsoPivot', 0.03 - 0.04 * strike, 0.35 * wind - 0.42 * strike, 0.03 * strike);
    setQ('HeadPivot', -0.02, -0.15 * wind + 0.2 * strike, 0);
    setQ('SkullPivot', 0.03 * strike, 0.12 * strike, 0);
    setQ('ShoulderR', -0.08 + 0.75 * wind - 1.35 * strike, 0.1 * tw, 0.1 + 0.5 * wind - 0.55 * strike);
    setQ('ElbowR', -0.22 - 0.55 * wind + 0.45 * strike, 0, 0);
    setQ('HandR', 0.3 - 0.2 * wind + 0.35 * strike, 0, -0.1);
    setQ('SwordPivot', -0.25 * wind - 0.55 * strike, 0.25 * wind - 0.4 * strike, 0.3 * wind);
    setQ('ShoulderL', -0.03 - 0.25 * wind + 0.55 * strike, 0, -0.08 - 0.3 * wind);
    setQ('ElbowL', -0.12 - 0.45 * wind + 0.2 * strike, 0, 0);
    setQ('ThighL', -0.12 * wind - 0.2 * strike, 0, -0.02);
    setQ('KneeL', 0.04 + 0.22 * wind + 0.28 * strike, 0, 0);
    setQ('AnkleL', -0.04 - 0.12 * strike, 0, 0);
    setQ('ThighR', 0.14 * wind + 0.18 * strike, 0, 0.02);
    setQ('KneeR', 0.04 + 0.1 * wind + 0.2 * strike, 0, 0);
    setQ('AnkleR', -0.04 - 0.08 * strike, 0, 0);
    setQ('CapeSeg1', 0.02 + 0.1 * wind + 0.18 * strike, 0, 0.12 * wind - 0.2 * strike);
    setQ('CapeSeg2', 0.02 + 0.16 * wind + 0.26 * strike, 0, 0.18 * wind - 0.28 * strike);
    setQ('CapeSeg3', 0.03 + 0.22 * wind + 0.34 * strike, 0, 0.24 * wind - 0.36 * strike);
    poseFlame(t, 1.2 + 0.5 * strike, -0.12 * strike, 0.08 * wind);
  }

  const targets = ANIM_NODES.map((name) => ({
    node: nodes[name],
    channels: name === 'MotionRoot' ? ['position'] : ['quaternion'],
  }));
  FLAME_KEYS.forEach((name) => {
    const target = targets.find((item) => item.node === nodes[name]);
    target.channels.push('scale');
  });

  runtime.animations.register({
    root,
    targets,
    actions: [
      { name: 'Idle', duration: 4, fps: 30, sampleAt(t) { poseIdle(t); } },
      {
        name: 'Walk', duration: 0.8, fps: 30,
        sampleAt(t) {
          poseLocomotion(t, {
            duration: 0.8,
            stride: 0.46,
            kneeBase: 0.1,
            kneeLift: 0.55,
            hipBase: 0,
            hipDrop: 0.035,
            hipBounce: 0,
            hipPitch: 0.02,
            hipYaw: 0.1,
            hipRoll: 0.035,
            lean: 0.05,
            torsoBob: 0.012,
            torsoYaw: 0.1,
            armSwingL: 0.28,
            armSwingR: 0.16,
            armOut: 0.02,
            elbowL: 0.14,
            elbowR: 0.22,
            elbowPump: 0.12,
            swordPitch: 0.03,
            swordRoll: 0,
            cape1: 0.08,
            cape2: 0.1,
            cape3: 0.12,
            capeAmp: 0.035,
            capeSide: 0.04,
            flame: 1.1,
          });
        },
      },
      {
        name: 'Run', duration: 0.55, fps: 30,
        sampleAt(t) {
          poseLocomotion(t, {
            duration: 0.55,
            stride: 0.86,
            kneeBase: 0.16,
            kneeLift: 1.0,
            hipBase: 0.02,
            hipDrop: 0.04,
            hipBounce: 0.022,
            hipPitch: 0.07,
            hipYaw: 0.16,
            hipRoll: 0.05,
            lean: 0.17,
            torsoBob: 0.03,
            torsoYaw: 0.18,
            armSwingL: 0.6,
            armSwingR: 0.34,
            armOut: 0.05,
            elbowL: 0.5,
            elbowR: 0.45,
            elbowPump: 0.3,
            swordPitch: 0.22,
            swordRoll: 0.06,
            cape1: 0.16,
            cape2: 0.22,
            cape3: 0.26,
            capeAmp: 0.09,
            capeSide: 0.06,
            flame: 1.5,
          });
        },
      },
      { name: 'Turn', duration: 0.6, fps: 30, sampleAt(t) { poseTurn(t, 0.6); } },
      { name: 'WalkStart', duration: 0.5, fps: 30, sampleAt(t) { poseWalkStart(t, 0.5); } },
      { name: 'Stop', duration: 0.5, fps: 30, sampleAt(t) { poseStop(t, 0.5); } },
      { name: 'Jump', duration: 0.9, fps: 30, sampleAt(t) { poseJump(t, 0.9); } },
      { name: 'SwordSwing', duration: 1.1, fps: 30, sampleAt(t) { poseSwordSwing(t, 1.1); } },
    ],
  });

  runtime.logger.info('Ghost Knight rig registered: Idle / Walk / Run / Turn / WalkStart / Stop / Jump / SwordSwing');
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers } = runtime;
  helpers.clearGroup(moduleRoot);

  const materials = createMaterials();
  const built = buildCharacter(materials);
  moduleRoot.add(built.root);

  built.root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  registerActions(built.root, built.nodes, runtime);
  runtime.logger.info('Ghost Knight model built');
};
