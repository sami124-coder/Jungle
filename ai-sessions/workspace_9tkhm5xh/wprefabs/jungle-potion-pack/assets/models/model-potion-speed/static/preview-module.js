// 加速药水：细高玻璃瓶 + 琥珀金发光液体 + 软木塞 + 金色瓶颈环 + 闪电标签
const THREE = require('three');

const ASSET_BRIEF = {
  identity: {
    objectClass: 'speed potion glass bottle',
    confidence: 1,
    assumptions: [
      '标签用细绳系在瓶颈金色环上，向前垂在肩部之前',
      '液体填充到肩部，瓶口附近留出空气层',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['GlassShell', 'LiquidBody', 'CorkStopper', 'NeckRings', 'HangingTag'],
    proportions: '总高约 0.211m；瓶身最大直径 0.078m，细长直瓶身 + 圆弧肩 + 短颈',
    identityCues: ['tallSlimBody', 'goldNeckRings', 'amberLiquid', 'lightningTag'],
  },
  parts: [
    {
      id: 'GlassShell',
      level: 'macro',
      role: '透明玻璃瓶身，能看到内部液体',
      parent: 'PotionVisualPivot',
      topologyClass: 'lathed-vessel',
      geometryStrategy: '车削闭合壳体：细长瓶身、圆弧肩、外壁+瓶口环面+内壁+瓶底，壁厚 2.4mm',
      materialRole: 'glass',
      attachment: null,
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'LiquidBody',
      level: 'macro',
      role: '瓶内琥珀金药水',
      parent: 'PotionVisualPivot',
      topologyClass: 'lathed-solid',
      geometryStrategy: '按内壁轮廓内缩 1.2mm 的车削实心体，液面在肩部',
      materialRole: 'liquidAmber',
      attachment: { parentId: 'GlassShell', contactType: 'contained', gapTolerance: 0.001 },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'CorkStopper',
      level: 'meso',
      role: '封住瓶口的软木塞',
      parent: 'PotionVisualPivot',
      topologyClass: 'lathed-solid',
      geometryStrategy: '下段插入瓶颈、上段外露的锥形车削体，顶部圆角',
      materialRole: 'cork',
      attachment: { parentId: 'GlassShell', contactType: 'inserted', embedDepth: 0.006 },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'NeckRings',
      level: 'meso',
      role: '瓶颈金色金属环与挂绳固定点',
      parent: 'PotionVisualPivot',
      topologyClass: 'torus-rings',
      geometryStrategy: '两个圆环贴合瓶颈外径',
      materialRole: 'gold',
      attachment: { parentId: 'GlassShell', contactType: 'sleeved', gapTolerance: 0.0005 },
      moving: false,
      pivotStrategy: null,
    },
    {
      id: 'HangingTag',
      level: 'meso',
      role: '正面标签，闪电符号表示加速',
      parent: 'PotionVisualPivot',
      topologyClass: 'extruded-plate',
      geometryStrategy: '圆角矩形薄板带穿孔，闪电由多边形挤出薄片',
      materialRole: 'tagPaperAndAmber',
      attachment: { parentId: 'NeckRings', contactType: 'tied-string' },
      moving: false,
      pivotStrategy: null,
    },
  ],
  materialRoles: {
    glass: '透明高光玻璃，低粗糙度加 clearcoat',
    liquidAmber: '琥珀金半透感液体，轻微自发光',
    cork: '暖棕软木，高粗糙度与程序化斑点纹理',
    gold: '金属度高的暖金色五金',
    tagPaperAndAmber: '米色纸标签配琥珀金闪电',
  },
  detailBudget: {
    must: ['细高瓶身', '琥珀金液体', '软木塞', '金色瓶颈环', '闪电标签'],
    optional: ['标签挂绳', '标签穿孔', '瓶口唇边'],
  },
};

function vec(x, y) {
  return new THREE.Vector2(x, y);
}

function ellipseArc(cx, cy, rx, ry, fromAngle, toAngle, steps) {
  const out = [];
  const count = Math.max(2, Math.floor(steps));
  for (let i = 0; i <= count; i += 1) {
    const angle = fromAngle + ((toAngle - fromAngle) * i) / count;
    out.push(vec(rx * Math.sin(angle), cy - ry * Math.cos(angle)));
  }
  return out;
}

function profileSpline(points, samples) {
  const curve = new THREE.SplineCurve(points);
  const raw = curve.getPoints(samples);
  const out = [];
  let lastY = -Infinity;
  raw.forEach((p) => {
    const y = Math.max(p.y, lastY + 1e-6);
    lastY = y;
    out.push(vec(Math.max(p.x, 0.0002), y));
  });
  return out;
}

// 由外轮廓生成带真实壁厚的闭合车削轮廓：外壁上行 -> 瓶口环面 -> 内壁下行 -> 瓶底内面。
function makeShell(outerPoints, thickness) {
  const rimY = outerPoints[outerPoints.length - 1].y;
  const shell = outerPoints.map((p) => vec(p.x, p.y));
  const inner = outerPoints.map((p) => vec(Math.max(p.x - thickness, 0), Math.min(p.y + thickness, rimY)));
  for (let i = inner.length - 1; i >= 0; i -= 1) {
    shell.push(inner[i]);
  }
  return { shell, inner };
}

function makeLiquid(innerPoints, fillY, gap) {
  const points = [];
  innerPoints.forEach((p) => {
    if (p.y < fillY - 1e-5) {
      points.push(vec(p.x <= 0 ? 0 : Math.max(p.x - gap, 0.0012), p.y));
    }
  });
  const last = points[points.length - 1];
  if (last != null) {
    points.push(vec(last.x, fillY));
  }
  points.push(vec(0, fillY));
  return points;
}

function makeCorkTexture() {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (ctx == null) return null;
    ctx.fillStyle = '#c99a68';
    ctx.fillRect(0, 0, 96, 96);
    let seed = 48271;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 720; i += 1) {
      const x = rand() * 96;
      const y = rand() * 96;
      const radius = 0.4 + rand() * 1.5;
      ctx.fillStyle = rand() > 0.55 ? 'rgba(104,68,36,0.4)' : 'rgba(238,206,164,0.4)';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 1);
    return texture;
  } catch (error) {
    return null;
  }
}

function createMaterials() {
  const materials = {};

  materials.glass = new THREE.MeshPhysicalMaterial({
    color: 0xfff4d8,
    roughness: 0.05,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  materials.glass.name = 'potion-glass';

  materials.liquidAmber = new THREE.MeshStandardMaterial({
    color: 0xefa51f,
    emissive: 0xa8600a,
    emissiveIntensity: 0.42,
    roughness: 0.32,
    metalness: 0,
    side: THREE.FrontSide,
  });
  materials.liquidAmber.name = 'potion-liquid-speed';

  materials.cork = new THREE.MeshStandardMaterial({
    color: 0xd8b183,
    map: makeCorkTexture(),
    roughness: 0.88,
    metalness: 0,
    side: THREE.FrontSide,
  });
  materials.cork.name = 'potion-cork';

  materials.gold = new THREE.MeshStandardMaterial({
    color: 0xe8b23f,
    roughness: 0.26,
    metalness: 0.94,
    side: THREE.FrontSide,
  });
  materials.gold.name = 'potion-gold';

  materials.string = new THREE.MeshStandardMaterial({
    color: 0xc2ad82,
    roughness: 0.85,
    metalness: 0,
    side: THREE.FrontSide,
  });
  materials.string.name = 'potion-string';

  materials.tagPaper = new THREE.MeshStandardMaterial({
    color: 0xf1e4c4,
    roughness: 0.7,
    metalness: 0,
    side: THREE.FrontSide,
  });
  materials.tagPaper.name = 'potion-tag-paper';

  materials.tagAmber = new THREE.MeshStandardMaterial({
    color: 0xc9761a,
    emissive: 0x8a4a08,
    emissiveIntensity: 0.4,
    roughness: 0.45,
    metalness: 0,
    side: THREE.FrontSide,
  });
  materials.tagAmber.name = 'potion-tag-speed-symbol';

  return materials;
}

function roundedRectShape(width, height, radius) {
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

function lightningShape(scaleX, scaleY, offsetY) {
  const unit = [
    [0.2, 1.0],
    [-0.5, 0.05],
    [-0.1, 0.05],
    [-0.25, -1.0],
    [0.5, 0.0],
    [0.1, 0.0],
  ];
  const shape = new THREE.Shape();
  unit.forEach(([x, y], index) => {
    const px = x * scaleX;
    const py = y * scaleY + offsetY;
    if (index === 0) {
      shape.moveTo(px, py);
    } else {
      shape.lineTo(px, py);
    }
  });
  shape.closePath();
  return shape;
}

function buildSegment(a, b, radius, material, name) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = direction.length();
  if (!Number.isFinite(length) || length < 1e-5) return null;
  const geometry = new THREE.CylinderGeometry(radius, radius, length, 8, 1, false);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.copy(a).addScaledVector(direction, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return mesh;
}

function buildTag(materials, pivot, root) {
  const tagGroup = new THREE.Group();
  tagGroup.name = 'HangingTag';
  tagGroup.position.set(0.0185, 0.1580, 0.0310);
  tagGroup.rotation.set(-0.30, -0.28, 0.05);
  pivot.add(tagGroup);

  const tagWidth = 0.0300;
  const tagHeight = 0.0380;
  const tagDepth = 0.0028;
  const holeCenterY = 0.0140;

  const tagShape = roundedRectShape(tagWidth, tagHeight, 0.0060);
  const tagHole = new THREE.Path();
  tagHole.absarc(0, holeCenterY, 0.0022, 0, Math.PI * 2, true);
  tagShape.holes.push(tagHole);
  const tagGeometry = new THREE.ExtrudeGeometry(tagShape, {
    depth: tagDepth,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.0005,
    bevelSize: 0.0005,
    bevelSegments: 2,
    curveSegments: 12,
  });
  tagGeometry.translate(0, 0, -tagDepth / 2);
  const tagPlate = new THREE.Mesh(tagGeometry, materials.tagPaper);
  tagPlate.name = 'HangingTag_Plate';
  tagGroup.add(tagPlate);

  const symbolZ = tagDepth / 2 + 0.00055;
  const boltGeometry = new THREE.ExtrudeGeometry(lightningShape(0.0100, 0.0110, -0.0040), {
    depth: 0.0012,
    steps: 1,
    bevelEnabled: false,
    curveSegments: 4,
  });
  const bolt = new THREE.Mesh(boltGeometry, materials.tagAmber);
  bolt.name = 'HangingTag_SymbolLightning';
  bolt.position.set(0, 0, symbolZ);
  tagGroup.add(bolt);

  const tagAnchor = new THREE.Object3D();
  tagAnchor.name = 'HangingTag_StringAnchor';
  tagAnchor.position.set(0, holeCenterY, 0);
  tagGroup.add(tagAnchor);

  root.updateMatrixWorld(true);
  const anchorWorld = new THREE.Vector3();
  tagAnchor.getWorldPosition(anchorWorld);
  const stringEnd = root.worldToLocal(anchorWorld.clone());

  const stringStart = new THREE.Vector3(0.0079, 0.1710, 0.0116);
  const stringMesh = buildSegment(stringStart, stringEnd, 0.0011, materials.string, 'HangingTag_String');
  if (stringMesh != null) {
    pivot.add(stringMesh);
  }
}

module.exports = function previewModule(moduleRoot, runtime) {
  const helpers = runtime && runtime.helpers;
  if (helpers && typeof helpers.clearGroup === 'function') {
    helpers.clearGroup(moduleRoot);
  }

  const root = new THREE.Group();
  root.name = 'SpeedPotion';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const pivot = new THREE.Group();
  pivot.name = 'PotionVisualPivot';
  root.add(pivot);

  const materials = createMaterials();

  // 玻璃壳体：细长直瓶身 + 圆弧肩 + 短颈
  const bodySpline = profileSpline(
    [
      vec(0.0325, 0.0062),
      vec(0.0348, 0.0120),
      vec(0.0372, 0.0250),
      vec(0.0386, 0.0450),
      vec(0.0391, 0.0700),
      vec(0.0391, 0.0950),
    ],
    24
  );

  const glassOuter = [
    vec(0.0000, 0.0000),
    vec(0.0160, 0.0000),
    vec(0.0230, 0.0006),
    vec(0.0290, 0.0026),
  ]
    .concat(bodySpline)
    .concat(ellipseArc(0, 0.0950, 0.0391, 0.0450, Math.PI / 2, 2.78, 22))
    .concat([
      vec(0.0134, 0.1450),
      vec(0.0134, 0.1560),
      vec(0.0134, 0.1680),
      vec(0.0136, 0.1800),
      vec(0.0138, 0.1885),
    ]);

  const shell = makeShell(glassOuter, 0.0024);
  const glassMesh = new THREE.Mesh(new THREE.LatheGeometry(shell.shell, 64), materials.glass);
  glassMesh.name = 'GlassShell_Body';
  pivot.add(glassMesh);

  const liquidMesh = new THREE.Mesh(
    new THREE.LatheGeometry(makeLiquid(shell.inner, 0.1250, 0.0014), 64),
    materials.liquidAmber
  );
  liquidMesh.name = 'LiquidBody_Fill';
  pivot.add(liquidMesh);

  // 软木塞：下段插入瓶颈，上段外露并带圆角顶面
  const corkProfile = [
    vec(0.0000, 0.1828),
    vec(0.0094, 0.1828),
    vec(0.0104, 0.1842),
    vec(0.0107, 0.1862),
    vec(0.0109, 0.1882),
    vec(0.0131, 0.1896),
    vec(0.0138, 0.1930),
    vec(0.0138, 0.2018),
    vec(0.0132, 0.2062),
    vec(0.0104, 0.2092),
    vec(0.0053, 0.2108),
    vec(0.0000, 0.2112),
  ];
  const corkMesh = new THREE.Mesh(new THREE.LatheGeometry(corkProfile, 40), materials.cork);
  corkMesh.name = 'CorkStopper_Plug';
  pivot.add(corkMesh);

  // 金色瓶颈环
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.0139, 0.0021, 12, 44), materials.gold);
  collar.name = 'NeckRings_Collar';
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.1720;
  pivot.add(collar);

  const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.0140, 0.0013, 10, 44), materials.gold);
  rimBand.name = 'NeckRings_Rim';
  rimBand.rotation.x = Math.PI / 2;
  rimBand.position.y = 0.1868;
  pivot.add(rimBand);

  buildTag(materials, pivot, root);

  pivot.traverse((object) => {
    if (!object.isMesh) return;
    const isTransparent = !!(object.material && object.material.transparent);
    object.castShadow = !isTransparent;
    object.receiveShadow = !isTransparent;
  });

  if (runtime && runtime.logger) {
    runtime.logger.info('Speed potion built: 0.211m tall, slim body 0.078m wide');
  }
};
