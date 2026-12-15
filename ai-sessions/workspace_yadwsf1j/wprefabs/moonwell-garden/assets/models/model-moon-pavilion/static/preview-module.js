const THREE = require('three');

// æœˆäº­ï¼šç™½è‰²çŸ³ç°å²©å…«è§’äº­ï¼Œå››é¢å°–æ‹±å¼€æ•žï¼Œæ·±è“é‡‰é¢ç©¹é¡¶ + é‡‘è‰²è‚‹æ¡ + æ–°æœˆé¡¶é¥°ã€‚
// åŽŸç‚¹ä¸ºåº•é¢ä¸­å¿ƒï¼Œ+Y å‘ä¸Šï¼Œ+Z ä¸ºæ­£é¢ï¼›çŽ©å®¶ä»Ž -Z ä¾§è¸æ­¥è¿›å…¥ã€‚
const ASSET_BRIEF = {
  identity: {
    objectClass: 'white limestone moon pavilion',
    confidence: 1,
    assumptions: [
      'å…«è§’åˆ—æŸ±ï¼Œå››é¢ä¸ºå°–æ‹±é—¨æ´žï¼Œå››æ–œè§’ä¸ºé€šé€å¼€é—´',
      'æ‹±æ´žå†…è¡¬æ·±è“åµŒæ¿ï¼Œæ‹±ç¼˜é‡‘è‰²çº¿è„šï¼Œæ‹±è‚©é‡‘è‰²èŠ±è‰çº¹',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['Base', 'Columns', 'Arches', 'Roof', 'Finial'],
    proportions: 'ç›´å¾„çº¦ 4.8mï¼Œæ€»é«˜çº¦ 4.44mï¼›æªå£ 3.2mï¼Œç©¹é¡¶ 3.6-4.24mï¼Œæ–°æœˆè‡³ 4.44m',
    identityCues: ['å…«è§’åˆ—æŸ±', 'å°–æ‹±é—¨æ´ž', 'æ·±è“ç©¹é¡¶é‡‘è‚‹', 'é‡‘è‰²æ–°æœˆ'],
  },
  parts: [
    { id: 'Base', role: 'åœ°é¢ä¸Žæ‰¿é‡å°åŸºï¼Œå‰ç½®ä¸€çº§è¸æ­¥', materialRole: 'stoneTrim' },
    { id: 'Columns', role: 'å…«æ ¹å¸¦æŸ±ç¡€ã€å‡¹æ§½æŸ±èº«ã€é‡‘è‰²æŸ±å¤´çš„ç«‹æŸ±', materialRole: 'stoneWall' },
    { id: 'Arches', role: 'å››é¢å°–æ‹±åˆ¸ï¼šçŸ³åµŒæ¿ + æ·±è“æ‹±å†…è¡¬ + é‡‘è‰²çº¿è„š + æ‹±è‚©èŠ±è‰', materialRole: 'stoneWall' },
    { id: 'Roof', role: 'é‡‘è‰²æªä¸‹é¥°å¸¦ã€å‡ºæŒ‘æªå£ã€é¼“åº§å°å°–æ‹±çª—ã€æ·±è“ç©¹é¡¶ä¸Žå…«æ¡é‡‘è‚‹', materialRole: 'domeBlue' },
    { id: 'Finial', role: 'ç©¹é¡¶é‡‘è‰²å°ç ã€å°–é¥°ä¸Žå¼€å£æœä¸Šçš„æ–°æœˆ', materialRole: 'gold' },
    { id: 'Interior', role: 'åœ†å½¢å°ç¥­å›ã€åœ°é¢æœˆçº¹ä¸Žè“è‰²å‘å…‰ç¬¦æ–‡', materialRole: 'glowRune' },
  ],
  details: [
    { id: 'Step', kind: 'contour', mapsTo: 'Base_Step', implementation: 'box with beveled nosing + gold strip' },
    { id: 'ColumnFlutes', kind: 'groove', mapsTo: 'Columns', implementation: 'procedural fluted shaft, 12 flutes' },
    { id: 'GoldCapital', kind: 'contour', mapsTo: 'Columns', implementation: 'gold echinus lathe + abacus block' },
    { id: 'ArchBlueLining', kind: 'contour', mapsTo: 'Arches', implementation: 'deep blue offset arch band extruded through the wall' },
    { id: 'ArchGoldTrim', kind: 'ridge', mapsTo: 'Arches', implementation: 'gold offset arch band, 0.054 wide' },
    { id: 'SpandrelScroll', kind: 'ridge', mapsTo: 'Arches', implementation: 'gold torus volute + leaves per spandrel' },
    { id: 'DomeRibs', kind: 'ridge', mapsTo: 'Roof', implementation: '8 gold tubes along dome meridians' },
    { id: 'DrumWindows', kind: 'hole', mapsTo: 'Roof', implementation: '16 blue pointed arch inset panels with gold rim' },
    { id: 'Crescent', kind: 'contour', mapsTo: 'Finial', implementation: 'extruded gold crescent, horns up' },
    { id: 'FloorRunes', kind: 'emissive', mapsTo: 'Interior', implementation: 'solid glow rings, radial bars and studs' },
  ],
  materialRoles: {
    stoneWall: 'cream limestone with procedural mottling and ashlar joints',
    stonePlain: 'cream limestone for moldings, columns and cornice',
    stoneTrim: 'slightly darker limestone for plinths and recesses',
    gold: 'gilded metal trim, capitals, ribs and crescent',
    domeBlue: 'deep blue glazed dome',
    archBlue: 'deep blue arch lining panels',
    glowRune: 'cyan emissive floor runes',
    moonGold: 'gold floor inlay and altar ornament',
  },
  detailBudget: {
    must: ['å…«æ ¹å‡¹æ§½ç«‹æŸ±', 'å››é¢å°–æ‹±é—¨æ´ž', 'æ·±è“ç©¹é¡¶ä¸Žé‡‘è‚‹', 'æ–°æœˆé¡¶é¥°', 'å†…éƒ¨ç¥­å›ä¸Žå‘å…‰æœˆçº¹'],
    optional: ['é¼“åº§å°çª—', 'æ‹±è‚©å·è‰', 'æªä¸‹é¥°å¸¦'],
  },
};

// ---- ä¸»è¦å°ºå¯¸ï¼ˆç±³ï¼‰ -------------------------------------------------------
const COLUMN_COUNT = 8;
const COLUMN_RADIUS = 2.25;
const SHAFT_RADIUS = 0.11;
const FLOOR_Y = 0.15;
const PLINTH_TOP = 0.26;
const SHAFT_TOP = 1.98;
const CAPITAL_TOP = 2.12;
const PANEL_TOP = 3.22;
const FACET_HALF = COLUMN_RADIUS * Math.sin(Math.PI / 8);
const APOTHEM = COLUMN_RADIUS * Math.cos(Math.PI / 8);
const COLUMN_ANGLES = [];
for (let index = 0; index < COLUMN_COUNT; index += 1) {
  COLUMN_ANGLES.push(((22.5 + index * 45) * Math.PI) / 180);
}

const ARCH = {
  half: 0.756,
  rise: 0.98,
  springY: 2.12,
  liningWidth: 0.042,
  goldWidth: 0.054,
  stoneOffset: 0.03,
};
const ARCH_D = (ARCH.rise * ARCH.rise - ARCH.half * ARCH.half) / (2 * ARCH.half);
const ARCH_R = ARCH.half + ARCH_D;

const OCT_COS = Math.cos(Math.PI / 8);
const octRadius = (apothem) => apothem / OCT_COS;

// ---- ç¨‹åºåŒ–çŸ³æè´´å›¾ -------------------------------------------------------
function hash2(x, y, seed) {
  let value = Math.imul(x + seed * 17, 374761393) ^ Math.imul(y + seed * 31, 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function smoothStep(value) {
  return value * value * (3 - 2 * value);
}

function periodicNoise(u, v, frequency, seed) {
  const x = u * frequency;
  const y = v * frequency;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smoothStep(x - x0);
  const ty = smoothStep(y - y0);
  const wrap = (value) => ((value % frequency) + frequency) % frequency;
  const a = hash2(wrap(x0), wrap(y0), seed);
  const b = hash2(wrap(x0 + 1), wrap(y0), seed);
  const c = hash2(wrap(x0), wrap(y0 + 1), seed);
  const d = hash2(wrap(x0 + 1), wrap(y0 + 1), seed);
  const top = THREE.MathUtils.lerp(a, b, tx);
  const bottom = THREE.MathUtils.lerp(c, d, tx);
  return THREE.MathUtils.lerp(top, bottom, ty);
}

function stoneNoise(u, v, seed) {
  return (
    periodicNoise(u, v, 4, seed) * 0.5 +
    periodicNoise(u, v, 11, seed + 37) * 0.3 +
    periodicNoise(u, v, 37, seed + 91) * 0.2
  );
}

function makeCanvasTexture(bytes, size, colorSpace) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is required for stone textures');
  const image = context.createImageData(size, size);
  image.data.set(bytes);
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

// å¥¶æ²¹ç™½çŸ³ç°å²©ï¼šä½Žé¢‘æ–‘é©³ + ç»†ç²’å™ªå£° + å¯é€‰çŸ³å—ç°ç¼ï¼ˆæ¯è´´å›¾ 1m Ã— 1mï¼Œ2 çš®çŸ³ï¼‰
function makeStoneMaps(size, seed, withJoints) {
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = y * size + x;
      const offset = index * 4;
      const u = x / size;
      const v = y / size;
      const macro = stoneNoise(u, v, seed);
      const meso = periodicNoise(u, v, 21, seed + 311);
      const micro = periodicNoise(u, v, 96, seed + 733);

      let joint = 1;
      if (withJoints) {
        const course = Math.floor(v * 2);
        const inCourse = (v * 2) % 1;
        const shifted = (u * 2 + (course % 2) * 0.5) % 1;
        const seam = 0.014;
        if (inCourse < seam || inCourse > 1 - seam) joint = 0.82;
        if (shifted < seam * 0.8 || shifted > 1 - seam * 0.8) joint = Math.min(joint, 0.84);
      }

      const shade = (0.945 + (macro - 0.5) * 0.14 + (meso - 0.5) * 0.09 + (micro - 0.5) * 0.05) * joint;
      const speck = periodicNoise(u, v, 160, seed + 1201) > 0.93 ? 0.955 : 1;

      albedoData[offset] = THREE.MathUtils.clamp(Math.round(239 * shade * speck), 0, 255);
      albedoData[offset + 1] = THREE.MathUtils.clamp(Math.round(231 * shade * speck * 0.998), 0, 255);
      albedoData[offset + 2] = THREE.MathUtils.clamp(Math.round(214 * shade * 0.994), 0, 255);
      albedoData[offset + 3] = 255;

      const roughness = THREE.MathUtils.clamp(
        (withJoints && joint < 1 ? 0.9 : 0.81) + (meso - 0.5) * 0.07 + (micro - 0.5) * 0.04,
        0.62,
        0.95,
      );
      const roughByte = Math.round(roughness * 255);
      roughData[offset] = roughByte;
      roughData[offset + 1] = roughByte;
      roughData[offset + 2] = roughByte;
      roughData[offset + 3] = 255;
    }
  }

  return {
    albedo: makeCanvasTexture(albedoData, size, THREE.SRGBColorSpace),
    roughness: makeCanvasTexture(roughData, size, THREE.NoColorSpace),
  };
}

// æ·±è“é‡‰é¢ï¼šè½»å¾®ç«–å‘é‡‰ç—•ï¼Œä¸ä½œä¸ºæ›¿ä»£å‡ ä½•çš„ç»†èŠ‚
function makeGlazeTexture(size, seed) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      const streak = periodicNoise(u, v * 3, 6, seed) * 0.55 + periodicNoise(u, v, 24, seed + 71) * 0.45;
      const shade = 0.9 + streak * 0.2;
      data[offset] = THREE.MathUtils.clamp(Math.round(43 * shade), 0, 255);
      data[offset + 1] = THREE.MathUtils.clamp(Math.round(66 * shade), 0, 255);
      data[offset + 2] = THREE.MathUtils.clamp(Math.round(120 * shade), 0, 255);
      data[offset + 3] = 255;
    }
  }
  return makeCanvasTexture(data, size, THREE.SRGBColorSpace);
}

function createMaterials() {
  const plainMaps = makeStoneMaps(512, 1213, false);
  const wallMaps = makeStoneMaps(512, 4517, true);
  const glaze = makeGlazeTexture(256, 907);

  const materials = {};

  materials.stoneWall = new THREE.MeshStandardMaterial({
    name: 'stone_wall',
    color: 0xffffff,
    map: wallMaps.albedo,
    roughnessMap: wallMaps.roughness,
    roughness: 1,
    metalness: 0.02,
    side: THREE.FrontSide,
  });

  materials.stonePlain = new THREE.MeshStandardMaterial({
    name: 'stone_plain',
    color: 0xffffff,
    map: plainMaps.albedo,
    roughnessMap: plainMaps.roughness,
    roughness: 1,
    metalness: 0.02,
    side: THREE.FrontSide,
  });

  materials.stoneTrim = new THREE.MeshStandardMaterial({
    name: 'stone_trim',
    color: 0xeadfcc,
    map: plainMaps.albedo,
    roughnessMap: plainMaps.roughness,
    roughness: 1,
    metalness: 0.03,
    side: THREE.FrontSide,
  });

  materials.gold = new THREE.MeshStandardMaterial({
    name: 'gilded_gold',
    color: 0xc9a24a,
    roughness: 0.3,
    metalness: 0.85,
    envMapIntensity: 1.25,
    side: THREE.FrontSide,
  });

  materials.domeBlue = new THREE.MeshPhysicalMaterial({
    name: 'dome_glaze',
    color: 0xffffff,
    map: glaze,
    metalness: 0.15,
    roughness: 0.32,
    clearcoat: 0.28,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.3,
    side: THREE.FrontSide,
  });

  materials.archBlue = new THREE.MeshStandardMaterial({
    name: 'arch_blue_panel',
    color: 0x22386b,
    roughness: 0.42,
    metalness: 0.2,
    envMapIntensity: 1.1,
    side: THREE.FrontSide,
  });

  materials.windowBlue = new THREE.MeshStandardMaterial({
    name: 'drum_window_blue',
    color: 0x1d3563,
    roughness: 0.38,
    metalness: 0.2,
    emissive: 0x0a1a33,
    emissiveIntensity: 0.6,
    side: THREE.FrontSide,
  });

  materials.glowRune = new THREE.MeshStandardMaterial({
    name: 'rune_glow',
    color: 0x123a4a,
    roughness: 0.4,
    metalness: 0.1,
    emissive: 0x67d8ff,
    emissiveIntensity: 2.1,
    side: THREE.FrontSide,
  });

  return materials;
}

// ---- å‡ ä½•å·¥å…· -------------------------------------------------------------
function addGroup(parent, name) {
  const group = new THREE.Group();
  group.name = name;
  parent.add(group);
  return group;
}

function addMesh(parent, geometry, material, name, position) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  if (position) mesh.position.set(position[0], position[1], position[2]);
  parent.add(mesh);
  return mesh;
}

function latheGeometry(points, segments) {
  const profile = points.map((point) => new THREE.Vector2(point[0], point[1]));
  return new THREE.LatheGeometry(profile, segments);
}

function ringGeometry(innerRadius, outerRadius, height, segments) {
  return latheGeometry(
    [
      [innerRadius, 0],
      [outerRadius, 0],
      [outerRadius, height],
      [innerRadius, height],
      [innerRadius, 0],
    ],
    segments,
  );
}

function torusGeometry(radius, tube, radialSegments, tubularSegments, arc) {
  return new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments, arc);
}

// å¸¦å€’è§’çš„æ–¹å—ï¼šå…ˆåšçŸ©å½¢æˆªé¢å†æ²¿ Z æŒ¤å‡ºå¹¶å€’è§’ï¼Œé¿å…å°–é”æ£±è¾¹
function beveledBox(width, height, depth, bevel) {
  const shape = new THREE.Shape();
  const halfWidth = width / 2 - bevel;
  const halfHeight = height / 2 - bevel;
  shape.moveTo(-halfWidth, -halfHeight);
  shape.lineTo(halfWidth, -halfHeight);
  shape.lineTo(halfWidth, halfHeight);
  shape.lineTo(-halfWidth, halfHeight);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(depth - bevel * 2, 0.004),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
    steps: 1,
  });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  geometry.computeVertexNormals();
  return geometry;
}

// ä¸¤å¿ƒå°–æ‹±è½®å»“ï¼šä»Žå·¦ä¾§èµ·æ‹±ç‚¹ç»æ‹±é¡¶åˆ°å³ä¾§èµ·æ‹±ç‚¹ï¼›offset ä¸ºæ²¿æ‹±å‘å¤–çš„åç§»é‡
function pointedArchPoints(halfWidth, springHeight, rise, offset, steps) {
  const centerOffset = (rise * rise - halfWidth * halfWidth) / (2 * halfWidth);
  const radius = halfWidth + centerOffset + offset;
  const apexLeft = Math.atan2(rise, -centerOffset);
  const apexRight = Math.atan2(rise, centerOffset);
  const points = [];

  for (let index = 0; index <= steps; index += 1) {
    const angle = Math.PI + (apexLeft - Math.PI) * (index / steps);
    points.push([
      centerOffset + radius * Math.cos(angle),
      springHeight + radius * Math.sin(angle),
    ]);
  }
  for (let index = 1; index <= steps; index += 1) {
    const angle = apexRight * (1 - index / steps);
    points.push([
      -centerOffset + radius * Math.cos(angle),
      springHeight + radius * Math.sin(angle),
    ]);
  }
  return points;
}

function archPoints(offset, steps) {
  return pointedArchPoints(ARCH.half, ARCH.springY, ARCH.rise, offset, steps);
}

// å®žå¿ƒå°å°–æ‹±æ¿ï¼ˆé¼“åº§å°çª—ï¼‰ï¼šåº•è¾¹é—­åˆï¼Œè½®å»“æŒ‰é€†æ—¶é’ˆæ–¹å‘
function pointedArchPlateShape(halfWidth, springHeight, rise, bottomY, steps) {
  const shape = new THREE.Shape();
  const outline = pointedArchPoints(halfWidth, springHeight, rise, 0, steps);
  shape.moveTo(-halfWidth, bottomY);
  shape.lineTo(halfWidth, bottomY);
  for (let index = outline.length - 1; index >= 0; index -= 1) {
    shape.lineTo(outline[index][0], outline[index][1]);
  }
  shape.lineTo(-halfWidth, bottomY);
  shape.closePath();
  return shape;
}

// æ‹±åˆ¸çŸ³åµŒæ¿ï¼šå¤–è½®å»“ä¸ºæ•´é¢ï¼Œä¸­é—´æŒ–å‡ºå°–æ‹±é—¨æ´žï¼ˆå•æ¡é—­åˆè½®å»“ï¼Œæ— å­”æ´žè´´ç‰‡ï¼‰
function buildArchPanelShape(steps) {
  const shape = new THREE.Shape();
  const opening = archPoints(ARCH.stoneOffset, steps);
  const halfOpen = opening[0][0] * -1;

  shape.moveTo(-FACET_HALF, FLOOR_Y);
  shape.lineTo(-halfOpen, FLOOR_Y);
  shape.lineTo(-halfOpen, ARCH.springY);
  opening.forEach((point) => shape.lineTo(point[0], point[1]));
  shape.lineTo(halfOpen, FLOOR_Y);
  shape.lineTo(FACET_HALF, FLOOR_Y);
  shape.lineTo(FACET_HALF, PANEL_TOP);
  shape.lineTo(-FACET_HALF, PANEL_TOP);
  shape.closePath();
  return shape;
}

// æ‹±å½¢çŽ¯å¸¦ï¼ˆé‡‘è‰²çº¿è„š / æ·±è“æ‹±å†…è¡¬ï¼‰ï¼šå†…å¤–ä¸¤æ¡åŒå¿ƒåç§»æ‹±çº¿
function buildArchBandShape(innerOffset, outerOffset, steps) {
  const shape = new THREE.Shape();
  const inner = archPoints(innerOffset, steps);
  const outer = archPoints(outerOffset, steps);
  const outerHalf = outer[0][0] * -1;
  const innerHalf = inner[0][0] * -1;

  shape.moveTo(outerHalf, FLOOR_Y);
  shape.lineTo(outerHalf, ARCH.springY);
  for (let index = outer.length - 2; index >= 0; index -= 1) {
    shape.lineTo(outer[index][0], outer[index][1]);
  }
  shape.lineTo(-outerHalf, FLOOR_Y);
  shape.lineTo(-innerHalf, FLOOR_Y);
  shape.lineTo(-innerHalf, ARCH.springY);
  for (let index = 1; index < inner.length; index += 1) {
    shape.lineTo(inner[index][0], inner[index][1]);
  }
  shape.lineTo(innerHalf, FLOOR_Y);
  shape.closePath();
  return shape;
}

// æ–°æœˆè½®å»“ï¼šå¼€å£æœ +Yï¼ˆä¸¤è§’å‘ä¸Šï¼‰ï¼Œç”¨äºŽé¡¶éƒ¨é¡¶é¥°ä¸Žåœ°é¢åµŒçº¹
function crescentShape(outerRadius, innerRadius, innerShift) {
  const shape = new THREE.Shape();
  const startAngle = (165 * Math.PI) / 180;
  const endAngle = (375 * Math.PI) / 180;
  const steps = 26;

  for (let index = 0; index <= steps; index += 1) {
    const angle = startAngle + ((endAngle - startAngle) * index) / steps;
    const x = Math.cos(angle) * outerRadius;
    const y = Math.sin(angle) * outerRadius;
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let index = 0; index <= steps; index += 1) {
    const angle = endAngle - ((endAngle - startAngle) * index) / steps;
    shape.lineTo(Math.cos(angle) * innerRadius, innerShift + Math.sin(angle) * innerRadius);
  }
  shape.closePath();
  return shape;
}

function extrudeShape(shape, depth, bevel, curveSegments) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: curveSegments || 8,
    steps: 1,
  });
  geometry.computeVertexNormals();
  return geometry;
}

// å‡¹æ§½æŸ±èº«ï¼šå¾„å‘æŒ‰ 12 é“å‡¹æ§½è°ƒåˆ¶ï¼Œå¸¦è½»å¾®æ”¶åˆ†
function flutedShaftGeometry(radius, height, flutes, radialSegments, heightSegments) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let row = 0; row <= heightSegments; row += 1) {
    const t = row / heightSegments;
    const y = t * height;
    const taper = 1 - 0.055 * t + 0.012 * Math.sin(Math.PI * t);
    for (let column = 0; column <= radialSegments; column += 1) {
      const angle = (column / radialSegments) * Math.PI * 2;
      const groove = Math.pow(0.5 + 0.5 * Math.cos(angle * flutes), 1.5);
      const r = radius * taper * (1 - 0.095 * groove);
      positions.push(Math.sin(angle) * r, y, Math.cos(angle) * r);
      uvs.push((column / radialSegments) * 3, t * 2);
    }
  }

  const stride = radialSegments + 1;
  for (let row = 0; row < heightSegments; row += 1) {
    for (let column = 0; column < radialSegments; column += 1) {
      const a = row * stride + column;
      const b = a + 1;
      const c = a + stride + 1;
      const d = a + stride;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// ---- å°åŸº -----------------------------------------------------------------
function buildBase(parent, materials) {
  const base = addGroup(parent, 'BaseShell');

  const profile = [
    [0, 0],
    [2.28, 0],
    [2.4, 0.014],
    [2.4, 0.048],
    [2.375, 0.06],
    [2.315, 0.074],
    [2.315, 0.116],
    [2.375, 0.128],
    [2.375, 0.142],
    [2.35, 0.15],
    [0, 0.15],
  ];
  addMesh(base, latheGeometry(profile, 64), materials.stonePlain, 'Base_Solid');

  // å°åŸºä¾§é¢çš„çŸ³æ¿ç¼ï¼ˆç»†çª„æš—è‰²åµŒæ¡ï¼ŒåŽ‹å…¥çŸ³é¢ï¼‰
  for (let index = 0; index < 24; index += 1) {
    const angle = (index / 24) * Math.PI * 2;
    const strip = addMesh(
      base,
      new THREE.BoxGeometry(0.016, 0.04, 0.014),
      materials.stoneTrim,
      `Base_Joint_${String(index + 1).padStart(2, '0')}`,
    );
    strip.position.set(Math.sin(angle) * 2.317, 0.095, Math.cos(angle) * 2.317);
    strip.rotation.y = angle;
  }

  // å°åŸºä¸Šæ²¿çš„ä¸€åœˆç»†é‡‘çº¿ï¼Œå¼ºåŒ–åˆ†å±‚
  addMesh(
    base,
    ringGeometry(2.3, 2.335, 0.006, 64),
    materials.gold,
    'Base_GoldEdge',
    [0, FLOOR_Y + 0.001, 0],
  );

  // æ­£å‰æ–¹ï¼ˆ-Zï¼‰ä¸€çº§è¸æ­¥ï¼šå®½åº¦è¦†ç›–æ‹±æ´žï¼Œå†…ç«¯ä¼¸å…¥å°åŸºé¿å…æ‚¬ç©º
  const step = addMesh(
    base,
    beveledBox(1.92, 0.075, 0.8, 0.012),
    materials.stonePlain,
    'Base_Step',
    [0, 0.0375, -2.53],
  );
  step.rotation.y = 0;

  addMesh(
    base,
    new THREE.BoxGeometry(1.92, 0.012, 0.035),
    materials.gold,
    'Base_StepNosing',
    [0, 0.072, -2.915],
  );

  // è¸æ­¥ä¸¤ä¾§çš„å°ä¾§æ¿ï¼Œé¿å…è–„æ¿æ„Ÿ
  [-1, 1].forEach((sign, index) => {
    addMesh(
      base,
      beveledBox(0.06, 0.075, 0.78, 0.01),
      materials.stoneTrim,
      `Base_StepCheek_${index + 1}`,
      [sign * 0.99, 0.0375, -2.52],
    );
  });
}

// ---- ç«‹æŸ± -----------------------------------------------------------------
function buildColumns(parent, materials) {
  const shaftHeight = SHAFT_TOP - PLINTH_TOP;

  COLUMN_ANGLES.forEach((angle, index) => {
    const column = addGroup(parent, `Column_${String(index + 1).padStart(2, '0')}`);
    column.rotation.y = angle;
    column.position.set(Math.sin(angle) * COLUMN_RADIUS, 0, Math.cos(angle) * COLUMN_RADIUS);

    // æŸ±ç¡€ï¼šä¸¤çº§å¸¦å€’è§’çŸ³åº§
    addMesh(
      column,
      beveledBox(0.32, 0.075, 0.32, 0.014),
      materials.stoneTrim,
      'Column_PlinthLower',
      [0, FLOOR_Y + 0.0375, 0],
    );
    addMesh(
      column,
      beveledBox(0.285, 0.05, 0.285, 0.012),
      materials.stonePlain,
      'Column_PlinthUpper',
      [0, 0.2425, 0],
    );
    const plinthRoll = addMesh(
      column,
      torusGeometry(0.132, 0.012, 6, 24),
      materials.stoneTrim,
      'Column_PlinthRoll',
    );
    plinthRoll.position.y = 0.268;
    plinthRoll.rotation.x = -Math.PI / 2;

    // å‡¹æ§½æŸ±èº«
    addMesh(
      column,
      flutedShaftGeometry(SHAFT_RADIUS, shaftHeight, 12, 48, 8),
      materials.stoneWall,
      'Column_Shaft',
      [0, PLINTH_TOP, 0],
    );

    // æŸ±é¢ˆä¸Žé‡‘è‰²æŸ±å¤´
    const neckRing = addMesh(
      column,
      torusGeometry(0.104, 0.009, 6, 24),
      materials.stoneTrim,
      'Column_Neck',
    );
    neckRing.position.y = 1.985;
    neckRing.rotation.x = -Math.PI / 2;

    addMesh(
      column,
      latheGeometry(
        [
          [0.09, 1.985],
          [0.106, 1.992],
          [0.122, 2.012],
          [0.142, 2.042],
          [0.155, 2.068],
          [0.155, 2.075],
          [0.09, 2.075],
          [0.09, 1.985],
        ],
        24,
      ),
      materials.gold,
      'Column_CapitalEchinus',
    );

    addMesh(
      column,
      beveledBox(0.32, 0.05, 0.32, 0.012),
      materials.gold,
      'Column_CapitalAbacus',
      [0, 2.095, 0],
    );

    const capitalFillet = addMesh(
      column,
      torusGeometry(0.142, 0.008, 6, 24),
      materials.stoneTrim,
      'Column_CapitalFillet',
    );
    capitalFillet.position.y = 2.071;
    capitalFillet.rotation.x = -Math.PI / 2;
  });
}

// ---- æ‹±åˆ¸ -----------------------------------------------------------------
function buildArches(parent, materials) {
  const panelShape = buildArchPanelShape(16);
  const liningShape = buildArchBandShape(0, ARCH.liningWidth, 16);
  const goldShape = buildArchBandShape(ARCH.liningWidth, ARCH.liningWidth + ARCH.goldWidth, 16);

  const cardinalAngles = [0, 90, 180, 270];
  const names = ['PZ', 'PX', 'NZ', 'NX'];

  cardinalAngles.forEach((degrees, index) => {
    const angle = (degrees * Math.PI) / 180;
    const bay = addGroup(parent, `Arch_${names[index]}`);
    bay.rotation.y = angle;
    bay.position.set(0, 0, 0);

    // çŸ³åµŒæ¿ï¼šçœŸå®žé—¨æ´žï¼ŒåŽšåº¦ 0.12
    const panel = addMesh(
      bay,
      extrudeShape(panelShape, 0.12, 0.012, 12),
      materials.stoneWall,
      `Arch_Panel_${names[index]}`,
    );
    panel.position.z = APOTHEM - 0.06;

    // æ·±è“æ‹±å†…è¡¬ï¼šè´¯ç©¿å¢™ä½“åŽšåº¦ï¼Œå½¢æˆå¯è§çš„æ‹±è…¹ä¸Žæ‹±ç¼˜è“åµŒæ¿
    const lining = addMesh(
      bay,
      extrudeShape(liningShape, 0.19, 0, 12),
      materials.archBlue,
      `Arch_BlueLining_${names[index]}`,
    );
    lining.position.z = 2.0;

    // é‡‘è‰²æ‹±ç¼˜çº¿è„š
    const goldBand = addMesh(
      bay,
      extrudeShape(goldShape, 0.06, 0.005, 12),
      materials.gold,
      `Arch_GoldTrim_${names[index]}`,
    );
    goldBand.position.z = 2.13;

    // é—¨æ´žåº•éƒ¨çŸ³æ§›ï¼ˆç•¥å¾®å‡ºæŒ‘ï¼Œä½œä¸ºé—¨æ§›ï¼‰
    addMesh(
      bay,
      beveledBox(1.86, 0.04, 0.16, 0.008),
      materials.stoneTrim,
      `Arch_Sill_${names[index]}`,
      [0, FLOOR_Y + 0.02, APOTHEM + 0.02],
    );

    // æ‹±è‚©é‡‘è‰²èŠ±è‰çº¹ï¼ˆå·¦å³å„ä¸€ç»„å·è‰ï¼‰
    [-1, 1].forEach((sign, sideIndex) => {
      const scroll = addGroup(bay, `Arch_SpandrelScroll_${names[index]}_${sideIndex + 1}`);
      scroll.position.set(sign * 0.58, 2.88, APOTHEM + 0.072);
      scroll.scale.set(sign * 1.35, 1.35, 1.35);

      const volute = addMesh(
        scroll,
        torusGeometry(0.078, 0.015, 6, 22, Math.PI * 1.5),
        materials.gold,
        'ScrollVolute',
      );
      volute.rotation.z = -0.5;

      const stem = addMesh(
        scroll,
        new THREE.CylinderGeometry(0.009, 0.013, 0.16, 6),
        materials.gold,
        'ScrollStem',
        [0.03, -0.1, 0],
      );
      stem.rotation.z = 0.42;

      const leaf = addMesh(
        scroll,
        new THREE.SphereGeometry(0.05, 10, 8),
        materials.gold,
        'ScrollLeaf',
        [0.12, 0.02, 0],
      );
      leaf.scale.set(1, 0.42, 0.5);
      leaf.rotation.z = 0.7;

      const bud = addMesh(
        scroll,
        new THREE.SphereGeometry(0.024, 8, 6),
        materials.gold,
        'ScrollBud',
        [-0.055, 0.075, 0],
      );
    });

    // æ‹±é¡¶é‡‘è‰²æ‹±å¿ƒçŸ³ä¸Žåœ†å½¢èŠ±é¥°
    addMesh(
      bay,
      beveledBox(0.1, 0.12, 0.05, 0.008),
      materials.gold,
      `Arch_Keystone_${names[index]}`,
      [0, 3.125, APOTHEM + 0.082],
    );
    addMesh(
      bay,
      new THREE.CylinderGeometry(0.042, 0.042, 0.024, 16),
      materials.gold,
      `Arch_Rosette_${names[index]}`,
      [0, 3.2, APOTHEM + 0.07],
    ).rotation.x = Math.PI / 2;
  });
}

// ---- å±‹é¡¶ -----------------------------------------------------------------
function buildRoof(parent, materials) {
  const roof = addGroup(parent, 'RoofShell');

  // æªä¸‹é‡‘è‰²é¥°å¸¦ï¼ˆå…«è§’ï¼Œä¸Žç«‹æŸ±å¯¹é½ï¼‰
  const frieze = addMesh(
    roof,
    latheGeometry(
      [
        [octRadius(1.98), 3.155],
        [octRadius(2.16), 3.165],
        [octRadius(2.16), 3.205],
        [octRadius(1.98), 3.215],
        [octRadius(1.98), 3.155],
      ],
      8,
    ),
    materials.gold,
    'Roof_Frieze',
  );
  frieze.rotation.y = Math.PI / 8;

  // æªä¸‹é½¿é¥°ï¼ˆé‡‘è‰²å°æ–—ï¼Œå…«è§’æ¯é¢ 5 ä¸ªï¼‰
  const dentilApothem = 2.172;
  for (let facet = 0; facet < 8; facet += 1) {
    const facetAngle = (facet * 45 * Math.PI) / 180;
    for (let slot = 0; slot < 5; slot += 1) {
      const lateral = (slot - 2) * 0.3;
      const dentil = addMesh(
        roof,
        beveledBox(0.09, 0.05, 0.07, 0.008),
        materials.gold,
        `Roof_Dentil_${facet * 5 + slot + 1}`,
      );
      dentil.position.set(
        Math.sin(facetAngle) * dentilApothem + Math.cos(facetAngle) * lateral,
        3.19,
        Math.cos(facetAngle) * dentilApothem - Math.sin(facetAngle) * lateral,
      );
      dentil.rotation.y = facetAngle;
    }
  }

  // æªå£ï¼šä¸¤çº§å‡ºæŒ‘
  const cornice = addMesh(
    roof,
    latheGeometry(
      [
        [octRadius(1.98), 3.205],
        [octRadius(2.28), 3.215],
        [octRadius(2.32), 3.245],
        [octRadius(2.32), 3.3],
        [octRadius(2.24), 3.34],
        [octRadius(2.1), 3.375],
        [octRadius(2.0), 3.395],
        [octRadius(1.98), 3.395],
        [octRadius(1.98), 3.205],
      ],
      8,
    ),
    materials.stonePlain,
    'Roof_Cornice',
  );
  cornice.rotation.y = Math.PI / 8;

  const corniceEdge = addMesh(
    roof,
    latheGeometry(
      [
        [octRadius(2.3), 3.285],
        [octRadius(2.335), 3.292],
        [octRadius(2.335), 3.312],
        [octRadius(2.3), 3.318],
        [octRadius(2.3), 3.285],
      ],
      8,
    ),
    materials.gold,
    'Roof_CorniceEdge',
  );
  corniceEdge.rotation.y = Math.PI / 8;

  // é¼“åº§ï¼šå¯çœ‹åˆ°å†…ä¾§çš„å®žä½“çŽ¯ï¼Œå¸¦ä¸€åœˆå°å°–æ‹±çª—
  addMesh(
    roof,
    latheGeometry(
      [
        [1.9, 3.38],
        [1.98, 3.38],
        [1.98, 3.6],
        [1.95, 3.625],
        [1.9, 3.625],
        [1.9, 3.38],
      ],
      48,
    ),
    materials.stonePlain,
    'Roof_Drum',
  );

  const windowPaneShape = pointedArchPlateShape(0.062, 0.075, 0.085, 0, 8);
  const windowFrameShape = pointedArchPlateShape(0.082, 0.072, 0.1, -0.008, 8);

  for (let index = 0; index < 16; index += 1) {
    const angle = ((11.25 + index * 22.5) * Math.PI) / 180;
    const bay = addGroup(roof, `DrumWindow_${String(index + 1).padStart(2, '0')}`);
    bay.rotation.y = angle;

    const goldBack = addMesh(
      bay,
      extrudeShape(windowFrameShape, 0.014, 0.003, 8),
      materials.gold,
      'DrumWindow_GoldFrame',
    );
    goldBack.position.set(0, 3.437, 1.972);

    const pane = addMesh(
      bay,
      extrudeShape(windowPaneShape, 0.012, 0.002, 8),
      materials.windowBlue,
      'DrumWindow_Pane',
    );
    pane.position.set(0, 3.44, 1.978);
  }

  // æ·±è“é‡‰é¢ç©¹é¡¶ï¼šå†…å¤–åŒå±‚å£³ï¼Œå®¤å†…å¯è§æ‹±é¡¶
  const outerProfile = [
    [1.96, 3.6],
    [2.03, 3.65],
    [2.05, 3.705],
    [2.03, 3.76],
    [1.97, 3.835],
    [1.89, 3.915],
    [1.79, 3.995],
    [1.66, 4.07],
    [1.5, 4.14],
    [1.31, 4.2],
    [1.08, 4.24],
    [0.82, 4.265],
    [0.55, 4.276],
    [0.28, 4.28],
    [0, 4.28],
  ];
  const innerProfile = outerProfile
    .slice()
    .reverse()
    .map((point) => [point[0] * 0.915, 3.3 + (point[1] - 3.3) * 0.915 - 0.012]);
  const domeProfile = outerProfile.concat(innerProfile);
  domeProfile.push(outerProfile[0]);

  addMesh(
    roof,
    latheGeometry(domeProfile, 48),
    materials.domeBlue,
    'Roof_Dome',
  );

  // ç©¹é¡¶åº•éƒ¨é‡‘è‰²ç®å¸¦
  const domeBand = addMesh(
    roof,
    torusGeometry(2.055, 0.032, 8, 48),
    materials.gold,
    'Roof_DomeBaseBand',
  );
  domeBand.rotation.x = -Math.PI / 2;
  domeBand.position.y = 3.64;

  // 8 æ¡é‡‘è‰²è‚‹æ¡ï¼Œæ²¿ç©¹é¡¶ç»çº¿æ±‡èšåˆ°é¡¶ï¼ˆé¡¶ç«¯æ”¶è¿›é¡¶é¥°åº§å†…ï¼‰
  const ribProfile = outerProfile.filter((point) => point[0] >= 0.5);
  ribProfile.push([0.16, 4.282]);
  for (let index = 0; index < 8; index += 1) {
    const angle = ((22.5 + index * 45) * Math.PI) / 180;
    const points = ribProfile.map((point) => {
      const radius = point[0] + 0.014;
      return new THREE.Vector3(
        Math.sin(angle) * radius,
        point[1] + 0.005,
        Math.cos(angle) * radius,
      );
    });
    const curve = new THREE.CatmullRomCurve3(points);
    addMesh(
      roof,
      new THREE.TubeGeometry(curve, 26, 0.024, 6, false),
      materials.gold,
      `Roof_DomeRib_${index + 1}`,
    );
  }

  // è‚‹æ¡æ±‡èšå¤„çš„é‡‘è‰²é¡¶åº§
  addMesh(
    roof,
    new THREE.SphereGeometry(0.075, 12, 10),
    materials.gold,
    'Roof_RibCrown',
    [0, 4.285, 0],
  );

  // è‚‹æ¡æ ¹éƒ¨çš„é‡‘è‰²å°ç 
  for (let index = 0; index < 8; index += 1) {
    const angle = ((22.5 + index * 45) * Math.PI) / 180;
    addMesh(
      roof,
      new THREE.SphereGeometry(0.045, 10, 8),
      materials.gold,
      `Roof_RibBead_${index + 1}`,
      [Math.sin(angle) * 2.055, 3.638, Math.cos(angle) * 2.055],
    );
  }

  // å®¤å†…ç©¹é¡¶åº•éƒ¨çš„é‡‘çŽ¯ï¼ˆä»Žäº­å†…å¯è§çš„é¡¶æ£šçº¿è„šï¼‰
  const innerCollar = addMesh(
    roof,
    torusGeometry(1.84, 0.026, 6, 48),
    materials.gold,
    'Roof_InnerCollar',
  );
  innerCollar.position.y = 3.59;
  innerCollar.rotation.x = -Math.PI / 2;
}

// ---- é¡¶é¥° -----------------------------------------------------------------
function buildFinial(parent, materials) {
  const finial = addGroup(parent, 'FinialShell');

  addMesh(
    finial,
    latheGeometry(
      [
        [0.17, 4.235],
        [0.15, 4.255],
        [0.11, 4.29],
        [0.07, 4.31],
        [0.055, 4.31],
        [0.055, 4.235],
        [0.17, 4.235],
      ],
      20,
    ),
    materials.gold,
    'Finial_Collar',
  );

  addMesh(
    finial,
    new THREE.SphereGeometry(0.05, 14, 10),
    materials.gold,
    'Finial_Bead',
    [0, 4.325, 0],
  );

  addMesh(
    finial,
    new THREE.CylinderGeometry(0.014, 0.022, 0.1, 8),
    materials.gold,
    'Finial_Spike',
    [0, 4.35, 0],
  );

  const crescent = addMesh(
    finial,
    extrudeShape(crescentShape(0.15, 0.11, 0.03), 0.042, 0.006, 12),
    materials.gold,
    'Finial_Crescent',
  );
  crescent.position.set(0, 4.43, -0.021);
  crescent.rotation.z = 0;
}

// ---- å®¤å†… -----------------------------------------------------------------
function buildInterior(parent, materials) {
  const interior = addGroup(parent, 'InteriorShell');

  // åœ°é¢é‡‘çŽ¯
  const rings = [
    [0.66, 0.7, 0.006, materials.gold, 'Interior_AltarGoldRing'],
    [1.02, 1.05, 0.006, materials.glowRune, 'Interior_RuneRingInner'],
    [1.4, 1.43, 0.006, materials.glowRune, 'Interior_RuneRingOuter'],
    [1.78, 1.8, 0.005, materials.gold, 'Interior_FloorOuterRing'],
  ];
  rings.forEach((entry) => {
    addMesh(
      interior,
      ringGeometry(entry[0], entry[1], entry[2], 64),
      entry[3],
      entry[4],
      [0, FLOOR_Y + 0.003, 0],
    );
  });

  // 8 æ¡æ”¾å°„ç¬¦æ–‡ + 8 é¢—å…‰ç‚¹
  for (let index = 0; index < 8; index += 1) {
    const angle = ((22.5 + index * 45) * Math.PI) / 180;
    const radius = 1.215;
    const bar = addMesh(
      interior,
      new THREE.BoxGeometry(0.05, 0.006, 0.32),
      materials.glowRune,
      `Interior_RuneBar_${index + 1}`,
    );
    bar.position.set(Math.sin(angle) * radius, FLOOR_Y + 0.004, Math.cos(angle) * radius);
    bar.rotation.y = angle;

    const stud = addMesh(
      interior,
      new THREE.CylinderGeometry(0.032, 0.032, 0.008, 12),
      materials.glowRune,
      `Interior_RuneStud_${index + 1}`,
    );
    stud.position.set(Math.sin(angle) * 0.86, FLOOR_Y + 0.004, Math.cos(angle) * 0.86);
  }

  // åœ°é¢æ–°æœˆåµŒçº¹ï¼ˆå¼€å£æœå‘ -Z å…¥å£ï¼‰
  const floorMoon = addMesh(
    interior,
    extrudeShape(crescentShape(0.34, 0.25, 0.07), 0.012, 0.003, 12),
    materials.gold,
    'Interior_FloorCrescent',
  );
  floorMoon.rotation.x = -Math.PI / 2;
  floorMoon.position.set(0, FLOOR_Y + 0.006, -1.18);

  // åœ†å½¢å°ç¥­å›ï¼šé«˜ 0.35m
  addMesh(
    interior,
    latheGeometry(
      [
        [0, 0.15],
        [0.66, 0.15],
        [0.66, 0.19],
        [0.6, 0.205],
        [0.55, 0.21],
        [0, 0.21],
      ],
      48,
    ),
    materials.stoneTrim,
    'Altar_Plinth',
  );

  addMesh(
    interior,
    latheGeometry(
      [
        [0, 0.21],
        [0.52, 0.21],
        [0.55, 0.235],
        [0.55, 0.42],
        [0.52, 0.44],
        [0, 0.44],
      ],
      48,
    ),
    materials.stoneWall,
    'Altar_Body',
  );

  addMesh(
    interior,
    ringGeometry(0.53, 0.565, 0.045, 48),
    materials.gold,
    'Altar_GoldBand',
    [0, 0.44, 0],
  );

  addMesh(
    interior,
    latheGeometry(
      [
        [0, 0.45],
        [0.62, 0.45],
        [0.62, 0.47],
        [0.6, 0.485],
        [0, 0.485],
      ],
      48,
    ),
    materials.stonePlain,
    'Altar_Top',
  );

  addMesh(
    interior,
    ringGeometry(0.56, 0.585, 0.008, 48),
    materials.glowRune,
    'Altar_GlowRing',
    [0, 0.486, 0],
  );

  // ç¥­å›ä¸Šçš„é‡‘è‰²å°æ–°æœˆï¼ˆä¸»é¢˜å‘¼åº”ï¼‰
  const altarMoon = addMesh(
    interior,
    extrudeShape(crescentShape(0.11, 0.082, 0.022), 0.032, 0.005, 10),
    materials.gold,
    'Altar_Crescent',
  );
  altarMoon.position.set(0, 0.593, 0);

  addMesh(
    interior,
    new THREE.CylinderGeometry(0.05, 0.06, 0.02, 16),
    materials.gold,
    'Altar_CrescentFoot',
    [0, 0.495, 0],
  );

  // ç¥­å›ä¾§é¢çš„å››ä¸ªé‡‘è‰²åœ†å½¢æµ®é›•
  for (let index = 0; index < 4; index += 1) {
    const angle = ((index * 90 + 45) * Math.PI) / 180;
    const relief = addMesh(
      interior,
      new THREE.CylinderGeometry(0.07, 0.07, 0.018, 16),
      materials.gold,
      `Altar_Medallion_${index + 1}`,
    );
    relief.position.set(Math.sin(angle) * 0.545, 0.325, Math.cos(angle) * 0.545);
    relief.rotation.z = Math.PI / 2;
    relief.rotation.y = angle;
  }
}

// ---- å…¥å£ -----------------------------------------------------------------
module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'MoonPavilion';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const materials = createMaterials();

  const baseGroup = addGroup(root, 'Base');
  const columnGroup = addGroup(root, 'Columns');
  const archGroup = addGroup(root, 'Arches');
  const roofGroup = addGroup(root, 'Roof');
  const finialGroup = addGroup(root, 'Finial');
  const interiorGroup = addGroup(root, 'Interior');

  buildBase(baseGroup, materials);
  buildColumns(columnGroup, materials);
  buildArches(archGroup, materials);
  buildRoof(roofGroup, materials);
  buildFinial(finialGroup, materials);
  buildInterior(interiorGroup, materials);

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  let meshCount = 0;
  let triangleCount = 0;
  root.traverse((object) => {
    if (!object.isMesh) return;
    meshCount += 1;
    const geometry = object.geometry;
    const index = geometry.getIndex();
    triangleCount += index ? index.count / 3 : geometry.getAttribute('position').count / 3;
  });
  logger.info(`Moon pavilion built: ${meshCount} meshes, ${Math.round(triangleCount)} triangles`);
};




