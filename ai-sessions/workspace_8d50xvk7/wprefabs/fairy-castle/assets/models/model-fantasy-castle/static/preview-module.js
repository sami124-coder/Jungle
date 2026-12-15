const THREE = require('three');

/*
 * å¤§åž‹ç«¥è¯åŸŽå ¡ï¼ˆå¯è¿›å…¥ Â· å¤šå±‚ Â· å®Œæ•´å®¤å†…ï¼‰
 * å‚è€ƒï¼šæµ…ç±³ç™½çŸ³å¢™ / é’´è“å°–é¡¶ / é‡‘è‰²è£…é¥° / å“¥ç‰¹å°–æ‹±çª— / åœ†è§’å¡”æ¥¼ / é€šé«˜å¤§åŽ…
 *
 * åæ ‡ï¼š+Y å‘ä¸Šï¼Œ+Z ä¸ºæ­£é¢ï¼ˆä¸»å…¥å£ï¼‰ï¼Œå…¥å£å®Œæˆé¢ y=0ã€‚
 * æ¥¼å±‚å®Œæˆé¢ï¼šF1 0.00 / F2 3.30 / F3 6.60 / F4Â·å±‹é¡¶å¹³å° 9.90ï¼›æ¥¼æ¿åŽš 0.30ã€‚
 * ä¸»ä½“å¤–è½®å»“ xâˆˆ[-12,12]ã€zâˆˆ[-8,8]ï¼Œå¤–å¢™åŽš 0.55ï¼›å››è§’å¡”æ¥¼åœ†å¿ƒ (Â±12.6, Â±8.6)ã€‚
 */

let LAST_STATS = null;
const REVIEW_CLIP_Y = null; // review // review // review
const REVIEW_CLIP_Z = null; // review // review // review // temporary front cut for sectional views // review // review // review // set to 3.02 / 6.32 / 9.62 for temporary sectional floor plans
const ASSET_BRIEF = {
  identity: {
    objectClass: 'large fairy-tale castle with walkable multi-level interior',
    confidence: 1,
    assumptions: [
      'å±‚é«˜ 3.3mã€å‡€é«˜ 3.0mï¼Œæ»¡è¶³ 0.84m é«˜è§’è‰²é€šè¿‡',
      'ä¸»å…¥å£åœ°é¢ä¸Žå¤–éƒ¨åœ°é¢åŒæ ‡é«˜ y=0ï¼Œè§’è‰²å¯ç›´æŽ¥è¿›å…¥',
      'é—¨æ‰‡ä¸ºå¼€å¯çŠ¶æ€è´´å¢™ï¼Œé—¨æ´žä¿æŒé€šè¡Œ',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['KeepBody', 'FrontTowers', 'RearTowers', 'HipRoof', 'EntryPorch'],
    proportions: 'ä¸»ä½“ 24Ã—16ï¼Œå‰å¡”é«˜ 19.7ï¼ŒåŽå¡”é«˜ 15.4ï¼Œä¸­å¤®å±‹è„Š 14.2',
    identityCues: ['blue conical roofs', 'gold finials', 'pointed arch windows', 'stone balustrades', 'banner with gold star'],
  },
  parts: [
    { id: 'KeepBody', level: 'macro', role: 'main masonry mass with 3 floors', materialRole: 'stone' },
    { id: 'TowerRing', level: 'macro', role: 'four corner round towers with rooms each level', materialRole: 'stone' },
    { id: 'HipRoof', level: 'macro', role: 'central blue hip roof with dormers', materialRole: 'roofBlue' },
    { id: 'EntryPorch', level: 'meso', role: 'projecting portal with arch, window and gable', materialRole: 'stone' },
    { id: 'StairSystem', level: 'meso', role: 'grand straight stair + two tower spirals', materialRole: 'stoneLight' },
    { id: 'Balustrades', level: 'meso', role: 'terrace, balcony, loggia and stair guards', materialRole: 'stoneLight' },
    { id: 'WindowGlow', level: 'micro', role: 'warm glowing panes and gold mullions', materialRole: 'glowPane' },
  ],
  materialRoles: {
    stone: 'cream limestone walls',
    stoneLight: 'pale trim, balusters, stair treads',
    stoneDark: 'plinth, cornices, thresholds',
    floorStone: 'paved halls and corridors',
    woodFloor: 'plank floors in rooms',
    wood: 'furniture bodies',
    woodDark: 'doors, beams, dark cabinet',
    roofBlue: 'blue slate roofs',
    roofDeep: 'tower cones and shaded roof',
    gold: 'finials, trim, mullions, emblems',
    fabricBlue: 'banners, carpets',
    fabricPurple: 'canopies, curtains',
    fabricCream: 'linen, pillows',
    glowPane: 'warm window glass',
    glowLamp: 'candle and lamp flames',
    glassDark: 'window recess backing',
  },
  detailBudget: {
    must: ['entrance arch passable', 'three connected stair systems', 'rooms on every floor', 'roof terrace reachable', 'glowing windows'],
    optional: ['wisteria planters', 'wall sconces', 'chimneys'],
  },
};

// ---------------------------------------------------------------- materials

const MATERIAL_DEFS = {
  stone: { color: 0xe8dfcd, roughness: 0.93, metalness: 0.0 },
  stoneLight: { color: 0xf4eddf, roughness: 0.9, metalness: 0.0 },
  stoneDark: { color: 0xc7bca6, roughness: 0.95, metalness: 0.0 },
  stoneTrim: { color: 0xefe7d6, roughness: 0.86, metalness: 0.0 },
  floorStone: { color: 0xd8cdb8, roughness: 0.82, metalness: 0.0 },
  woodFloor: { color: 0xc2925f, roughness: 0.72, metalness: 0.0 },
  wood: { color: 0x9a6b43, roughness: 0.62, metalness: 0.0 },
  woodDark: { color: 0x6b482f, roughness: 0.6, metalness: 0.0 },
  roofBlue: { color: 0x3e5fa6, roughness: 0.5, metalness: 0.12 },
  roofDeep: { color: 0x2f4a86, roughness: 0.52, metalness: 0.1 },
  gold: { color: 0xe3b85c, roughness: 0.28, metalness: 0.9 },
  goldDark: { color: 0xb98f3f, roughness: 0.34, metalness: 0.85 },
  fabricBlue: { color: 0x4066b0, roughness: 0.88, metalness: 0.0 },
  fabricNavy: { color: 0x2c3f78, roughness: 0.88, metalness: 0.0 },
  fabricPurple: { color: 0x7c6bb4, roughness: 0.86, metalness: 0.0 },
  fabricCream: { color: 0xf2e7d6, roughness: 0.92, metalness: 0.0 },
  carpetBlue: { color: 0x2f4c8e, roughness: 0.95, metalness: 0.0 },
  glassDark: { color: 0x24334f, roughness: 0.35, metalness: 0.2 },
  glowPane: { color: 0xffd9a0, emissive: 0xffab4f, emissiveIntensity: 1.05, roughness: 0.55, metalness: 0.0 },
  glowLamp: { color: 0xfff1d0, emissive: 0xffc068, emissiveIntensity: 1.7, roughness: 0.5, metalness: 0.0 },
  ironDark: { color: 0x3a3f4a, roughness: 0.55, metalness: 0.55 },
  leaf: { color: 0x6e9b5e, roughness: 0.88, metalness: 0.0 },
  flower: { color: 0xb08bd0, roughness: 0.82, metalness: 0.0 },
  bookRed: { color: 0x8c4a3f, roughness: 0.8, metalness: 0.0 },
  bookGreen: { color: 0x4b6b57, roughness: 0.8, metalness: 0.0 },
  bookBlue: { color: 0x3f5a86, roughness: 0.8, metalness: 0.0 },
  bookTan: { color: 0xbfa47a, roughness: 0.8, metalness: 0.0 },
  bookPurple: { color: 0x6a5580, roughness: 0.8, metalness: 0.0 },
};

// ---------------------------------------------------------------- constants

const LV0 = 0.0;
const LV1 = 3.3;
const LV2 = 6.6;
const LV3 = 9.9;
const SLAB = 0.3;

const HALL = { x0: -5.5, x1: 5.5, z0: 1.0, z1: 7.45, top: 6.3 };

const TOWERS = [
  { id: 'FL', x: -12.6, z: 8.6, ro: 3.0, ri: 2.5, top: 13.2, roofH: 6.6, door: -34.3, levels: [0, 3.3, 6.6, 9.9] },
  { id: 'FR', x: 12.6, z: 8.6, ro: 3.0, ri: 2.5, top: 13.2, roofH: 6.6, door: -145.7, levels: [0, 3.3, 6.6, 9.9] },
  { id: 'BL', x: -12.6, z: -8.6, ro: 2.8, ri: 2.3, top: 9.9, roofH: 5.5, door: 34.3, levels: [0, 3.3, 6.6] },
  { id: 'BR', x: 12.6, z: -8.6, ro: 2.8, ri: 2.3, top: 9.9, roofH: 5.5, door: 145.7, levels: [0, 3.3, 6.6] },
];

const SPIRAL_BR = { towerId: 'BR', base: LV1, top: LV2 };
const SPIRAL_FR = { towerId: 'FR', base: LV2, top: LV3 };

// ---------------------------------------------------------------- utilities

function deg(d) { return (d * Math.PI) / 180; }

function M4(x, y, z, ry, rx, rz) {
  const m = new THREE.Matrix4();
  m.makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
  m.setPosition(x, y, z);
  return m;
}

function V3(x, y, z) { return new THREE.Vector3(x, y, z); }

function createMaterials() {
  const out = {};
  Object.keys(MATERIAL_DEFS).forEach((key) => {
    const def = MATERIAL_DEFS[key];
    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: def.roughness === undefined ? 0.8 : def.roughness,
      metalness: def.metalness === undefined ? 0 : def.metalness,
      emissive: def.emissive === undefined ? 0x000000 : def.emissive,
      emissiveIntensity: def.emissiveIntensity === undefined ? 1 : def.emissiveIntensity,
      side: THREE.FrontSide,
    });
    mat.name = key;
    out[key] = mat;
  });
  return out;
}

// ---------------------------------------------------------------- collector

function createCollector(materials) {
  const buckets = new Map();

  function add(name, matKey, geom, matrix) {
    if (!geom) return;
    const g = geom.index ? geom.toNonIndexed() : geom.clone();
    if (matrix) g.applyMatrix4(matrix);
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    if (!pos || !nor) throw new Error('geometry attribute missing: ' + name);
    const key = name + '|' + matKey;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { name, matKey, position: [], normal: [], uv: [] };
      buckets.set(key, bucket);
    }
    bucket.position.push(Float32Array.from(pos.array));
    bucket.normal.push(Float32Array.from(nor.array));
    const uv = g.getAttribute('uv');
    if (uv && uv.array.length === pos.count * 2) {
      bucket.uv.push(Float32Array.from(uv.array));
    } else {
      bucket.uv.push(new Float32Array(pos.count * 2));
    }
    g.dispose();
  }

  function flush(root, log) {
    let count = 0;
    const stats = [];
    buckets.forEach((bucket) => {
      const join = (list) => {
        let total = 0;
        list.forEach((a) => { total += a.length; });
        const out = new Float32Array(total);
        let offset = 0;
        list.forEach((a) => { out.set(a, offset); offset += a.length; });
        return out;
      };
      let position = join(bucket.position);
      let normal = join(bucket.normal);
      let uv = join(bucket.uv);
      if (REVIEW_CLIP_Y !== null || REVIEW_CLIP_Z !== null) {
        const kp = [];
        const kn = [];
        const ku = [];
        for (let t = 0; t + 8 < position.length; t += 9) {
          if (REVIEW_CLIP_Y !== null) {
            const y = (position[t + 1] + position[t + 4] + position[t + 7]) / 3;
            if (y > REVIEW_CLIP_Y) continue;
          }
          if (REVIEW_CLIP_Z !== null) {
            const zc = (position[t + 2] + position[t + 5] + position[t + 8]) / 3;
            if (zc > REVIEW_CLIP_Z) continue;
          }
          for (let k = 0; k < 9; k += 1) { kp.push(position[t + k]); kn.push(normal[t + k]); }
          const u0 = (t / 9) * 6;
          for (let k = 0; k < 6; k += 1) ku.push(uv[u0 + k]);
        }
        position = Float32Array.from(kp);
        normal = Float32Array.from(kn);
        uv = Float32Array.from(ku);
      }
      stats.push([bucket.name, Math.round(position.length / 9)]);
      if (position.length === 0) return;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
      geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, materials[bucket.matKey] || materials.stone);
      mesh.name = bucket.name;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
      count += 1;
    });
    stats.sort((a, b) => b[1] - a[1]);
    LAST_STATS = 'meshes=' + count + ' tris=' + stats.reduce((a, b) => a + b[1], 0) + ' | ' +
      stats.slice(0, 16).map((s) => s[0] + ':' + s[1]).join(', ');
    if (log) log(LAST_STATS);
    return count;
  }

  return { add, flush, count: () => buckets.size };
}

// ---------------------------------------------------------------- primitives

function addBoxMat(col, name, matKey, sx, sy, sz, matrix) {
  col.add(name, matKey, new THREE.BoxGeometry(Math.abs(sx), Math.abs(sy), Math.abs(sz)), matrix);
}

function boxSpan(col, name, matKey, x0, x1, y0, y1, z0, z1) {
  addBoxMat(col, name, matKey, x1 - x0, y1 - y0, z1 - z0,
    M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
}

function addCyl(col, name, matKey, radius, height, x, y, z, segments, radiusTop) {
  const top = radiusTop === undefined ? radius : radiusTop;
  col.add(name, matKey, new THREE.CylinderGeometry(top, radius, height, segments || 16, 1, false), M4(x, y, z));
}

function addCone(col, name, matKey, radius, height, x, y, z, segments) {
  col.add(name, matKey, new THREE.ConeGeometry(radius, height, segments || 24, 1, false), M4(x, y, z));
}

function addSphere(col, name, matKey, radius, x, y, z, seg) {
  col.add(name, matKey, new THREE.SphereGeometry(radius, seg || 10, 6), M4(x, y, z));
}

function addBeam(col, name, matKey, a, b, w, h) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (!(len > 1e-5)) return;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize());
  const matrix = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
  col.add(name, matKey, new THREE.BoxGeometry(len, h, w), matrix);
}

// ---------------------------------------------------------------- arches

function archPath(path, w, ySill, ySpring, yApex, cx) {
  const half = w / 2;
  const rise = Math.max(0.001, yApex - ySpring);
  const c = (rise * rise - half * half) / (2 * half);
  const R = c + half;
  if (!(R > 0.001)) return false;
  const leftEnd = Math.atan2(rise, -c);
  const rightStart = Math.atan2(rise, c);
  path.moveTo(cx - half, ySill);
  path.lineTo(cx - half, ySpring);
  path.absarc(cx + c, ySpring, R, Math.PI, leftEnd, true);
  path.absarc(cx - c, ySpring, R, rightStart, 0, true);
  path.lineTo(cx + half, ySill);
  path.closePath();
  return true;
}

function archShape(w, ySill, ySpring, yApex, cx) {
  const shape = new THREE.Shape();
  archPath(shape, w, ySill, ySpring, yApex, cx || 0);
  return shape;
}

function archRingShape(w, ySill, ySpring, yApex, margin) {
  const outer = archShape(w + margin * 2, ySill - margin, ySpring + margin * 0.3, yApex + margin, 0);
  const hole = new THREE.Path();
  archPath(hole, w, ySill, ySpring, yApex, 0);
  outer.holes.push(hole);
  return outer;
}

// ---------------------------------------------------------------- walls

function addWall(col, cfg) {
  const a = cfg.a;
  const b = cfg.b;
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  if (!(len > 0.01)) return null;
  const rotY = Math.atan2(-dz, dx);
  const cx = (a[0] + b[0]) / 2;
  const cz = (a[1] + b[1]) / 2;
  const wallM = M4(cx, cfg.y0, cz, rotY);
  const thick = cfg.t || 0.2;
  const matKey = cfg.mat || 'stone';

  const shape = new THREE.Shape();
  shape.moveTo(-len / 2, 0);
  shape.lineTo(len / 2, 0);
  shape.lineTo(len / 2, cfg.h);
  shape.lineTo(-len / 2, cfg.h);
  shape.closePath();

  const dirX = dx / len;
  const dirZ = dz / len;
  const openings = (cfg.openings || []).map((op) => ({
    u: (op.p[0] - cx) * dirX + (op.p[1] - cz) * dirZ,
    w: op.w,
    sill: op.sill - cfg.y0,
    spring: op.spring - cfg.y0,
    apex: op.apex - cfg.y0,
    type: op.type || 'window',
    mullions: op.mullions !== false,
  }));

  openings.forEach((op) => {
    if (op.type === 'rect') {
      const hole = new THREE.Path();
      hole.moveTo(op.u - op.w / 2, op.sill);
      hole.lineTo(op.u + op.w / 2, op.sill);
      hole.lineTo(op.u + op.w / 2, op.apex);
      hole.lineTo(op.u - op.w / 2, op.apex);
      hole.closePath();
      shape.holes.push(hole);
    } else {
      const hole = new THREE.Path();
      archPath(hole, op.w, op.sill, op.spring, op.apex, op.u);
      shape.holes.push(hole);
    }
  });

  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 8 });
  geometry.translate(0, 0, -thick / 2);
  col.add(cfg.name, matKey, geometry, wallM);

  openings.forEach((op) => {
    if (op.type === 'window') addWindowDetail(col, cfg.name, wallM, op, thick);
    if (op.type === 'door') addDoorDetail(col, cfg.name, wallM, op, thick);
    if (op.type === 'arch') addArchTrim(col, cfg.name, wallM, op, thick);
  });

  return { wallM, len, thick };
}

function localBox(col, name, matKey, wallM, x0, x1, y0, y1, z0, z1) {
  col.add(name, matKey, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0),
    wallM.clone().multiply(M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));
}

function localShape(col, name, matKey, wallM, u, shape, depth, zCenter, curveSegments) {
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depth, bevelEnabled: false, curveSegments: curveSegments || 8,
  });
  geom.translate(0, 0, -depth / 2);
  col.add(name, matKey, geom, wallM.clone().multiply(M4(u, 0, zCenter || 0)));
}

function addWindowDetail(col, wallName, wallM, op, thick) {
  localShape(col, 'Detail_WindowFrame', 'stoneTrim', wallM, op.u,
    archRingShape(op.w, op.sill, op.spring, op.apex, 0.16), thick + 0.16, 0, 5);
  localShape(col, 'Detail_WindowPane', 'glowPane', wallM, op.u,
    archShape(op.w - 0.16, op.sill + 0.08, op.spring, op.apex - 0.1, 0), 0.06, 0, 4);
  localBox(col, 'Detail_WindowSill', 'stoneTrim', wallM,
    op.u - op.w / 2 - 0.28, op.u + op.w / 2 + 0.28, op.sill - 0.14, op.sill, -thick / 2 - 0.14, thick / 2 + 0.14);
  localBox(col, 'Detail_WindowSillGold', 'gold', wallM,
    op.u - op.w / 2 - 0.24, op.u + op.w / 2 + 0.24, op.sill - 0.17, op.sill - 0.13, -thick / 2 - 0.12, thick / 2 + 0.12);
  if (op.mullions) {
    localBox(col, 'Detail_WindowMullion', 'gold', wallM, op.u - 0.035, op.u + 0.035,
      op.sill + 0.1, op.apex - 0.14, -0.03, 0.03);
    localBox(col, 'Detail_WindowTransom', 'gold', wallM,
      op.u - op.w / 2 + 0.1, op.u + op.w / 2 - 0.1, op.spring - 0.03, op.spring + 0.03, -0.03, 0.03);
  }
}

function addDoorDetail(col, wallName, wallM, op, thick) {
  localShape(col, 'Detail_DoorFrame', 'stoneTrim', wallM, op.u,
    archRingShape(op.w, op.sill, op.spring, op.apex, 0.15), thick + 0.14, 0);
  localBox(col, 'Detail_Threshold', 'stoneDark', wallM,
    op.u - op.w / 2 - 0.2, op.u + op.w / 2 + 0.2, op.sill - 0.06, op.sill + 0.03, -thick / 2 - 0.1, thick / 2 + 0.1);
}

function addArchTrim(col, wallName, wallM, op, thick) {
  localShape(col, 'Detail_ArchTrim', 'stoneTrim', wallM, op.u,
    archRingShape(op.w, op.sill, op.spring, op.apex, 0.22), thick + 0.12, 0);
  localShape(col, 'Detail_ArchGold', 'gold', wallM, op.u,
    archRingShape(op.w - 0.12, op.sill, op.spring, op.apex - 0.12, 0.05), thick + 0.2, 0);
}

// ---------------------------------------------------------------- slabs

function keepFloorShape(holes) {
  const FR_R = 2.5;
  const BR_R = 2.3;
  const fz = 8.6;
  const bz = -8.6;
  const fx = 12.6;

  const pFRFront = [fx - Math.sqrt(FR_R * FR_R - 0.36), 8];
  const pFREast = [12, fz - Math.sqrt(FR_R * FR_R - 0.36)];
  const pFLFront = [-pFRFront[0], 8];
  const pFLWest = [-12, pFREast[1]];
  const pBRBack = [fx - Math.sqrt(BR_R * BR_R - 0.36), -8];
  const pBREast = [12, bz + Math.sqrt(BR_R * BR_R - 0.36)];
  const pBLBack = [-pBRBack[0], -8];
  const pBLWest = [-12, pBREast[1]];

  const arc = (shape, c, r, from, to) => {
    const a0 = Math.atan2(from[1] - c[1], from[0] - c[0]);
    let a1 = Math.atan2(to[1] - c[1], to[0] - c[0]);
    while (a1 > a0) a1 -= Math.PI * 2;
    shape.absarc(c[0], c[1], r, a0, a1, true);
  };

  const shape = new THREE.Shape();
  shape.moveTo(pFRFront[0], pFRFront[1]);
  shape.lineTo(pFLFront[0], pFLFront[1]);
  arc(shape, [-fx, fz], FR_R, pFLFront, pFLWest);
  shape.lineTo(pFLWest[0], pBLWest[1]);
  arc(shape, [-fx, bz], BR_R, pBLWest, pBLBack);
  shape.lineTo(pBRBack[0], pBRBack[1]);
  arc(shape, [fx, bz], BR_R, pBRBack, pBREast);
  shape.lineTo(pFREast[0], pFREast[1]);
  arc(shape, [fx, fz], FR_R, pFREast, pFRFront);
  shape.closePath();

  (holes || []).forEach((h) => shape.holes.push(h));
  return shape;
}

function rectPath(x0, z0, x1, z1) {
  const p = new THREE.Path();
  p.moveTo(x0, z0);
  p.lineTo(x0, z1);
  p.lineTo(x1, z1);
  p.lineTo(x1, z0);
  p.closePath();
  return p;
}

function slabFromShape(col, name, matKey, shape, yTop, thickness) {
  const geom = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 16 });
  const matrix = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  matrix.premultiply(M4(0, yTop, 0));
  col.add(name, matKey, geom, matrix);
}

function slabRect(col, name, matKey, x0, x1, z0, z1, yTop, thickness) {
  boxSpan(col, name, matKey, x0, x1, yTop - thickness, yTop, z0, z1);
}

function circleShape(radius, cx, cz) {
  const s = new THREE.Shape();
  s.absarc(cx || 0, cz || 0, radius, 0, Math.PI * 2, false);
  return s;
}

function sectorShape(rOut, rIn, a0, a1, cx, cz) {
  const s = new THREE.Shape();
  s.absarc(cx || 0, cz || 0, rOut, a0, a1, false);
  if (rIn > 0.0001) s.absarc(cx || 0, cz || 0, rIn, a1, a0, true);
  else s.lineTo(cx || 0, cz || 0);
  s.closePath();
  return s;
}

// ---------------------------------------------------------------- balustrade

function balustrade(col, name, p0, p1, y, height, matKey) {
  const dx = p1[0] - p0[0];
  const dz = p1[1] - p0[1];
  const len = Math.hypot(dx, dz);
  if (!(len > 0.15)) return;
  const rotY = Math.atan2(-dz, dx);
  const m = M4((p0[0] + p1[0]) / 2, y, (p0[1] + p1[1]) / 2, rotY);
  const h = height || 1.0;

  localBox(col, 'Balustrade_Rail', matKey, m, -len / 2, len / 2, 0.05, 0.16, -0.1, 0.1);
  localBox(col, 'Balustrade_Cap', matKey, m, -len / 2, len / 2, h - 0.13, h, -0.14, 0.14);
  localBox(col, 'Balustrade_Rail2', matKey, m, -len / 2, len / 2, h - 0.3, h - 0.24, -0.11, 0.11);

  [0, 1].forEach((i) => {
    const x = i === 0 ? -len / 2 + 0.16 : len / 2 - 0.16;
    localBox(col, 'Balustrade_Pier', matKey, m, x - 0.17, x + 0.17, 0, h + 0.12, -0.17, 0.17);
    localBox(col, 'Balustrade_PierCap', 'stoneLight', m, x - 0.21, x + 0.21, h + 0.12, h + 0.2, -0.21, 0.21);
  });

  const count = Math.max(1, Math.floor((len - 0.5) / 0.46));
  const gap = (len - 0.5) / count;
  for (let i = 0; i < count; i += 1) {
    const x = -len / 2 + 0.25 + gap * (i + 0.5);
    localBox(col, 'Balustrade_Baluster', matKey, m, x - 0.055, x + 0.055, 0.16, h - 0.3, -0.055, 0.055);
    localBox(col, 'Balustrade_BalusterCap', matKey, m, x - 0.085, x + 0.085, h - 0.56, h - 0.3, -0.085, 0.085);
  }
}

// ---------------------------------------------------------------- stairs

function buildGrandStair(col) {
  const x0 = -5.5;
  const x1 = -3.7;
  const rise = 0.165;
  const tread = 0.32;
  const n = 20;
  const zBottom = 7.4;

  for (let i = 0; i < n; i += 1) {
    const zFront = zBottom - tread * i;
    const zBack = zFront - tread;
    const top = rise * (i + 1);
    boxSpan(col, 'GrandStair_Steps', 'stoneLight', x0, x1, top - 0.44, top, zBack, zFront);
    boxSpan(col, 'GrandStair_Cheek', 'stone', x1 - 0.15, x1, 0, top - 0.02, zBack, zFront);
  }

  for (let i = 0; i < n; i += 1) {
    const zc = zBottom - tread * (i + 0.5);
    const top = rise * (i + 1);
    addCyl(col, 'GrandStair_Baluster', 'stoneLight', 0.055, 0.95, x1 + 0.1, top + 0.475, zc, 8, 0.045);
    boxSpan(col, 'GrandStair_BalBase', 'stoneLight', x1 + 0.03, x1 + 0.17, top + 0.02, top + 0.14, zc - 0.07, zc + 0.07);
  }
  addBeam(col, 'GrandStair_Handrail', 'stoneLight',
    V3(x1 + 0.1, rise + 0.95, zBottom - tread * 0.5),
    V3(x1 + 0.1, rise * n + 0.95, zBottom - tread * (n - 0.5)),
    0.14, 0.12);
  boxSpan(col, 'GrandStair_Newel', 'stoneLight', x1 + 0.02, x1 + 0.2, 0, 1.25, zBottom - 0.04, zBottom + 0.14);
  addSphere(col, 'GrandStair_NewelBall', 'gold', 0.11, x1 + 0.11, 1.34, zBottom + 0.05, 12);
}

function buildSpiral(col, cfg) {
  const tower = TOWERS.find((t) => t.id === cfg.towerId);
  const steps = 18;
  const rise = (cfg.top - cfg.base) / steps;
  const sweep = (Math.PI * 2) / steps;
  const rOut = tower.ri - 0.1;
  const rIn = 0.2;
  const base = deg(tower.door);

  for (let i = 0; i < steps; i += 1) {
    const a0 = base + sweep * i;
    const a1 = a0 + sweep * 1.03;
    const top = cfg.base + rise * (i + 1);
    const shape = sectorShape(rOut, rIn, a0, a1, tower.x, tower.z);
    const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false, curveSegments: 6 });
    const matrix = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    matrix.premultiply(M4(0, top, 0));
    col.add('TowerStair_' + tower.id, 'stoneLight', geom, matrix);

    const mid = (a0 + a1) / 2;
    const bx = tower.x + Math.cos(mid) * (rOut - 0.13);
    const bz = tower.z + Math.sin(mid) * (rOut - 0.13);
    addCyl(col, 'TowerStair_' + tower.id + '_bal', 'stoneLight', 0.05, 0.92, bx, top + 0.46, bz, 8, 0.04);
    addBeam(col, 'TowerStair_' + tower.id + '_rail', 'goldDark',
      V3(tower.x + Math.cos(a0) * (rOut - 0.13), top + 0.92, tower.z + Math.sin(a0) * (rOut - 0.13)),
      V3(tower.x + Math.cos(a1) * (rOut - 0.13), top + 0.92, tower.z + Math.sin(a1) * (rOut - 0.13)),
      0.09, 0.09);
  }

  addCyl(col, 'TowerStair_' + tower.id + '_newel', 'stoneLight', 0.2, cfg.top - cfg.base + 0.5,
    tower.x, (cfg.base + cfg.top) / 2, tower.z, 14, 0.2);
  addCyl(col, 'TowerStair_' + tower.id + '_newelcap', 'goldDark', 0.26, 0.12, tower.x, cfg.top + 0.3, tower.z, 14, 0.26);
}

// ---------------------------------------------------------------- towers

function towerRingShape(ro, ri, a0, a1) {
  const s = new THREE.Shape();
  s.absarc(0, 0, ro, a0, a1, false);
  s.absarc(0, 0, ri, a1, a0, true);
  s.closePath();
  return s;
}

function subtractArcs(from, to, gaps) {
  let out = [[from, to]];
  gaps.forEach((g) => {
    const next = [];
    out.forEach((s) => {
      if (g[1] <= s[0] || g[0] >= s[1]) { next.push(s); return; }
      if (g[0] > s[0]) next.push([s[0], g[0]]);
      if (g[1] < s[1]) next.push([g[1], s[1]]);
    });
    out = next;
  });
  return out;
}

function buildTower(col, tower) {
  const levels = tower.levels;
  const doorHalf = 18;
  const winOffsets = [140, 220];
  const winHalf = 10;

  for (let li = 0; li < levels.length; li += 1) {
    const y0 = levels[li];
    const y1 = li + 1 < levels.length ? levels[li + 1] : tower.top;
    const wallH = y1 - y0;
    if (wallH < 0.4) continue;

    const sill = y0 + 1.05;
    const head = y0 + Math.min(2.45, wallH - 0.35);
    const doorTop = head;
    const winC = winOffsets.map((o) => tower.door + o);
    const winGaps = winC.map((a) => [a - winHalf, a + winHalf]);
    const doorGap = [[tower.door - doorHalf, tower.door + doorHalf]];

    const band = (ya, yb, gaps) => {
      if (yb - ya < 0.02) return;
      const segs = subtractArcs(tower.door + doorHalf, tower.door + 360 - doorHalf, gaps);
      segs.forEach((s) => {
        if (s[1] - s[0] < 0.4) return;
        const shape = towerRingShape(tower.ro, tower.ri, deg(s[0]), deg(s[1]));
        const geom = new THREE.ExtrudeGeometry(shape, { depth: yb - ya, bevelEnabled: false, curveSegments: 9 });
        const matrix = new THREE.Matrix4().makeRotationX(Math.PI / 2);
        matrix.premultiply(M4(tower.x, yb, tower.z));
        col.add('Tower_' + tower.id, 'stone', geom, matrix);
      });
    };

    band(y0, sill, doorGap);
    band(sill, head, doorGap.concat(winGaps));

    band(head, y1, []);

    // tower windows
    winC.forEach((aDeg) => {
      if (sill + 0.2 >= head) return;
      const a = deg(aDeg);
      const rMid = (tower.ro + tower.ri) / 2;
      const px = tower.x + Math.cos(a) * rMid;
      const pz = tower.z + Math.sin(a) * rMid;
      const m = M4(px, sill, pz, Math.PI / 2 - a);
      const w = 1.02;
      const hh = head - sill;
      const spring = hh - 0.42;
      const outer = archRingShape(w, 0, spring, hh, 0.14);
      const g1 = new THREE.ExtrudeGeometry(outer, { depth: 0.55, bevelEnabled: false, curveSegments: 6 });
      g1.translate(0, 0, -0.275);
      col.add('Tower_WindowFrame', 'stoneTrim', g1, m);
      const pane = archShape(w - 0.16, 0.1, spring, hh - 0.12, 0);
      const g3 = new THREE.ExtrudeGeometry(pane, { depth: 0.06, bevelEnabled: false, curveSegments: 5 });
      col.add('Tower_WindowPane', 'glowPane', g3, m);
      localBox(col, 'Tower_WindowMullion', 'gold', m, -0.03, 0.03, 0.12, hh - 0.14, -0.03, 0.03);
      localBox(col, 'Tower_WindowTransom', 'gold', m, -w / 2 + 0.08, w / 2 - 0.08, spring - 0.03, spring + 0.03, -0.03, 0.03);
    });

    // door casing on inner face
    if (doorTop > y0 + 0.6) {
      const a = deg(tower.door);
      const px = tower.x + Math.cos(a) * (tower.ri + 0.06);
      const pz = tower.z + Math.sin(a) * (tower.ri + 0.06);
      const m = M4(px, y0, pz, Math.PI / 2 - a);
      localBox(col, 'Tower_' + tower.id + '_doorcase', 'stoneTrim', m, -0.95, 0.95, 0, 0.14, -0.05, 0.05);
      localBox(col, 'Tower_' + tower.id + '_doorcase', 'stoneTrim', m, -0.95, -0.78, 0, doorTop - y0, -0.06, 0.06);
      localBox(col, 'Tower_' + tower.id + '_doorcase', 'stoneTrim', m, 0.78, 0.95, 0, doorTop - y0, -0.06, 0.06);
    }
  }

  // floor discs
  const groundShape = circleShape(tower.ri, tower.x, tower.z);
  slabFromShape(col, 'Tower_' + tower.id + '_floor', 'floorStone', groundShape, 0, SLAB);

  for (let li = 1; li < levels.length; li += 1) {
    const y = levels[li];
    let hole = null;
    if (tower.id === 'BR' && Math.abs(y - LV2) < 0.01) hole = y;
    if (tower.id === 'FR' && Math.abs(y - LV3) < 0.01) hole = y;
    if (hole !== null) {
      const shape = sectorShape(tower.ri, 0, deg(tower.door), deg(tower.door + 340), tower.x, tower.z);
      slabFromShape(col, 'Tower_' + tower.id + '_floor', 'floorStone', shape, y, SLAB);
    } else {
      const shape = circleShape(tower.ri, tower.x, tower.z);
      slabFromShape(col, 'Tower_' + tower.id + '_floor', 'floorStone', shape, y, SLAB);
    }
  }

  const ceilY = tower.levels[tower.levels.length - 1] + 3.0;
  slabFromShape(col, 'Tower_' + tower.id + '_ceiling', 'stoneDark',
    circleShape(tower.ri, tower.x, tower.z), ceilY, 0.24);

  // cone roof
  const coneR = tower.ro + 0.42;
  addCone(col, 'Tower_' + tower.id + '_cone', 'roofDeep', coneR, tower.roofH, tower.x, tower.top + tower.roofH / 2, tower.z, 24);
  addCyl(col, 'Tower_' + tower.id + '_eave', 'stoneDark', coneR + 0.08, 0.22, tower.x, tower.top + 0.08, tower.z, 24, coneR + 0.08);
  const apexY = tower.top + tower.roofH;
  addSphere(col, 'Tower_' + tower.id + '_finial', 'gold', 0.24, tower.x, apexY + 0.18, tower.z, 12);
  addCyl(col, 'Tower_' + tower.id + '_spike', 'gold', 0.05, 1.5, tower.x, apexY + 1.0, tower.z, 8, 0.02);
  boxSpan(col, 'Tower_' + tower.id + '_flag', 'fabricBlue', tower.x + 0.02, tower.x + 1.15, apexY + 1.45, apexY + 1.95, tower.z - 0.02, tower.z + 0.02);
  addSphere(col, 'Tower_' + tower.id + '_flagstar', 'gold', 0.13, tower.x + 0.58, apexY + 1.7, tower.z + 0.05, 10);
}

// ---------------------------------------------------------------- roof

function addStar(col, name, matKey, radius, x, y, z, rotY, points) {
  const shape = new THREE.Shape();
  const n = points || 5;
  for (let i = 0; i < n * 2; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.44;
    const a = (Math.PI / n) * i - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, { depth: radius * 0.22, bevelEnabled: false });
  geom.translate(0, 0, -radius * 0.11);
  col.add(name, matKey, geom, M4(x, y, z, rotY || 0));
}

function buildRoof(col) {
  const x0 = -7.5;
  const x1 = 7.5;
  const z0 = -5.0;
  const z1 = 5.0;
  const eave = LV3;
  const ridgeY = 14.2;
  const ridgeX0 = -2.5;
  const ridgeX1 = 2.5;

  const positions = [];
  const tri = (a, b, c) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const A = [x0, eave, z1];
  const B = [x1, eave, z1];
  const C = [x1, eave, z0];
  const D = [x0, eave, z0];
  const R0 = [ridgeX0, ridgeY, 0];
  const R1 = [ridgeX1, ridgeY, 0];
  tri(A, B, R1); tri(A, R1, R0);
  tri(C, D, R0); tri(C, R0, R1);
  tri(D, A, R0);
  tri(B, C, R1);
  tri(A, D, C); tri(A, C, B);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.computeVertexNormals();
  col.add('Roof_Hip', 'roofBlue', geom, null);

  addBeam(col, 'Roof_Ridge', 'goldDark', V3(ridgeX0 - 0.1, ridgeY + 0.06, 0), V3(ridgeX1 + 0.1, ridgeY + 0.06, 0), 0.24, 0.16);
  [[A, R0], [B, R1], [C, R1], [D, R0]].forEach((pair, i) => {
    addBeam(col, 'Roof_HipCap' + i, 'goldDark',
      V3(pair[0][0], pair[0][1] + 0.05, pair[0][2]), V3(pair[1][0], pair[1][1] + 0.05, pair[1][2]), 0.16, 0.12);
  });

  boxSpan(col, 'Roof_Fascia', 'stoneDark', x0 - 0.35, x1 + 0.35, eave - 0.32, eave + 0.04, z0 - 0.35, z0 + 0.1);
  boxSpan(col, 'Roof_Fascia', 'stoneDark', x0 - 0.35, x1 + 0.35, eave - 0.32, eave + 0.04, z1 - 0.1, z1 + 0.35);
  boxSpan(col, 'Roof_Fascia', 'stoneDark', x0 - 0.35, x0 + 0.1, eave - 0.32, eave + 0.04, z0, z1);
  boxSpan(col, 'Roof_Fascia', 'stoneDark', x1 - 0.1, x1 + 0.35, eave - 0.32, eave + 0.04, z0, z1);

  [-4.0, 0, 4.0].forEach((dx, i) => {
    const y = 11.3;
    const z = 5 - (y - eave) * (5 / (ridgeY - eave)) + 0.15;
    boxSpan(col, 'Roof_Dormer' + i, 'stone', dx - 0.85, dx + 0.85, y - 0.7, y + 0.85, z - 0.9, z + 0.5);

    const gshape = new THREE.Shape();
    gshape.moveTo(-0.98, 0);
    gshape.lineTo(0.98, 0);
    gshape.lineTo(0, 0.78);
    gshape.closePath();
    const gg = new THREE.ExtrudeGeometry(gshape, { depth: 1.5, bevelEnabled: false });
    const gm = M4(dx, y + 0.85, z + 0.52).multiply(M4(0, 0, -1.5));
    col.add('Roof_DormerRoof' + i, 'roofDeep', gg, gm);

    const pane = archShape(0.72, 0.05, 0.58, 0.95, 0);
    col.add('Roof_DormerPane' + i, 'glowPane',
      new THREE.ExtrudeGeometry(pane, { depth: 0.06, bevelEnabled: false }), M4(dx, y - 0.55, z + 0.52));
    const frame = archRingShape(0.82, 0.02, 0.58, 1.02, 0.08);
    const fg = new THREE.ExtrudeGeometry(frame, { depth: 0.14, bevelEnabled: false });
    fg.translate(0, 0, -0.07);
    col.add('Roof_DormerFrame' + i, 'stoneTrim', fg, M4(dx, y - 0.55, z + 0.5));
  });

  [[-4.6, -2.4], [4.6, -2.4]].forEach((p, i) => {
    boxSpan(col, 'Roof_Chimney' + i, 'stone', p[0] - 0.5, p[0] + 0.5, 12.0, 14.9, p[1] - 0.5, p[1] + 0.5);
    boxSpan(col, 'Roof_ChimneyCap' + i, 'stoneDark', p[0] - 0.62, p[0] + 0.62, 14.9, 15.12, p[1] - 0.62, p[1] + 0.62);
    boxSpan(col, 'Roof_ChimneyPot' + i, 'stoneDark', p[0] - 0.26, p[0] + 0.26, 15.12, 15.5, p[1] - 0.26, p[1] + 0.26);
  });

  // lantern turret on the ridge
  const drumY = ridgeY + 0.55;
  col.add('Roof_Lantern', 'stoneLight', new THREE.CylinderGeometry(1.2, 1.3, 2.0, 8, 1, false), M4(0, drumY, 0, Math.PI / 8));
  for (let i = 0; i < 4; i += 1) {
    const a = (Math.PI / 2) * i + Math.PI / 4;
    const px = Math.cos(a) * 1.24;
    const pz = Math.sin(a) * 1.24;
    const pane = archShape(0.68, 0.45, 0.95, 1.32, 0);
    col.add('Roof_LanternPane', 'glowPane',
      new THREE.ExtrudeGeometry(pane, { depth: 0.06, bevelEnabled: false }), M4(px, drumY - 1.0, pz, Math.PI / 2 - a));
  }
  addCone(col, 'Roof_LanternRoof', 'roofDeep', 1.55, 2.2, 0, drumY + 2.1, 0, 8);
  addSphere(col, 'Roof_LanternFinial', 'gold', 0.22, 0, drumY + 3.32, 0, 12);
  addStar(col, 'Roof_Star', 'gold', 0.5, 0, drumY + 3.95, 0, 0, 10);
}

// ---------------------------------------------------------------- porch

function buildPorch(col) {
  const x0 = -3.4;
  const x1 = 3.4;
  const zFront = 10.4;
  const zBack = 7.45;
  const top = 6.6;

  addWall(col, {
    name: 'Porch_Front', a: [x0, zFront - 0.275], b: [x1, zFront - 0.275], y0: 0, h: top, t: 0.55, mat: 'stone',
    openings: [
      { p: [0, zFront - 0.275], w: 3.2, sill: 0, spring: 2.6, apex: 4.3, type: 'arch' },
      { p: [0, zFront - 0.275], w: 2.2, sill: 4.75, spring: 5.65, apex: 6.15, type: 'window' },
    ],
  });

  [-1, 1].forEach((s) => {
    addWall(col, {
      name: 'Porch_Side', a: [s * (x1 - 0.275), zBack], b: [s * (x1 - 0.275), zFront], y0: 0, h: top, t: 0.55, mat: 'stone',
      openings: [
        { p: [s * (x1 - 0.275), 9.4], w: 1.0, sill: 1.5, spring: 2.4, apex: 3.0, type: 'window', mullions: false },
      ],
    });
  });

  slabRect(col, 'Porch_Ceiling', 'stoneTrim', x0, x1, zBack - 0.1, zFront, top, 0.3);

  const g = new THREE.Shape();
  g.moveTo(x0, top);
  g.lineTo(x1, top);
  g.lineTo(0, 9.3);
  g.closePath();
  col.add('Porch_Gable', 'stone', new THREE.ExtrudeGeometry(g, { depth: 0.5, bevelEnabled: false }), M4(0, 0, zFront - 0.5));
  addBeam(col, 'Porch_GableTrim', 'stoneLight', V3(x0 - 0.1, top + 0.04, zFront - 0.1), V3(-0.04, 9.38, zFront - 0.1), 0.42, 0.28);
  addBeam(col, 'Porch_GableTrim', 'stoneLight', V3(x1 + 0.1, top + 0.04, zFront - 0.1), V3(0.04, 9.38, zFront - 0.1), 0.42, 0.28);
  addStar(col, 'Porch_GableStar', 'gold', 0.42, 0, 7.55, zFront + 0.02, 0, 8);

  // cornice under the porch roof
  boxSpan(col, 'Porch_Cornice', 'stoneTrim', x0 - 0.16, x1 + 0.16, top - 0.2, top + 0.06, zBack, zFront + 0.16);

  const eaveY = top - 0.16;
  const over = 0.85;
  const ridgeY = 9.4;
  const roofLen = Math.hypot(x1 + over, ridgeY - eaveY);
  const ang = Math.atan2(ridgeY - eaveY, -(x1 + over));
  [-1, 1].forEach((s) => {
    const geom = new THREE.BoxGeometry(roofLen, 0.34, zFront - zBack + 1.5);
    col.add('Porch_Roof', 'roofBlue', geom,
      M4((s * (x1 + over)) / 2, (eaveY + ridgeY) / 2 + 0.12, (zFront + zBack) / 2 + 0.25, 0, 0, s * ang));
    // fascia board along the eave
    col.add('Porch_RoofFascia', 'stoneDark', new THREE.BoxGeometry(0.22, 0.3, zFront - zBack + 1.5),
      M4(s * (x1 + over), eaveY + 0.02, (zFront + zBack) / 2 + 0.25));
  });
  addBeam(col, 'Porch_Ridge', 'goldDark', V3(0, ridgeY + 0.2, zBack - 0.3), V3(0, ridgeY + 0.2, zFront + 0.6), 0.24, 0.2);
  addSphere(col, 'Porch_Finial', 'gold', 0.17, 0, ridgeY + 0.42, zFront + 0.4, 10);

  // double doors are omitted: the archway stays fully open for direct entry
  [-2.35, 2.35].forEach((bx, i) => addBanner(col, 'Porch_Banner' + i, bx, 6.05, zFront + 0.04, 0.95, 2.1));
  [-1.95, 1.95].forEach((lx, i) => addLantern(col, 'Porch_Lantern' + i, lx, 3.1, zFront + 0.12, 0.34));

  slabRect(col, 'Porch_Terrace', 'stoneTrim', x0 - 1.6, x1 + 1.6, zFront, 14.2, 0.02, 0.14);
  boxSpan(col, 'Porch_TerraceEdge', 'stoneDark', x0 - 1.7, x1 + 1.7, -0.16, 0.04, 14.2, 14.45);
  // side railings only, path to the door stays clear
  balustrade(col, 'Porch_TerraceBal', [x0 - 1.5, 14.0], [-2.5, 14.0], 0.02, 0.95, 'stoneLight');
  balustrade(col, 'Porch_TerraceBal', [2.5, 14.0], [x1 + 1.5, 14.0], 0.02, 0.95, 'stoneLight');
}

function localPoint(base, x, y, z) {
  const v = new THREE.Vector3(x, y, z).applyMatrix4(base);
  return [v.x, v.y, v.z];
}

function addBanner(col, name, x, yTop, z, width, height, ry) {
  const base = M4(x, yTop, z, ry || 0);
  col.add(name + '_rod', 'gold', new THREE.CylinderGeometry(0.045, 0.045, width + 0.24, 8),
    base.clone().multiply(M4(0, 0, 0, 0, 0, Math.PI / 2)));
  localBox(col, name + '_cloth', 'fabricBlue', base, -width / 2, width / 2, -height, -0.05, -0.03, 0.03);
  const p = new THREE.Shape();
  p.moveTo(-width / 2, 0);
  p.lineTo(width / 2, 0);
  p.lineTo(0, -0.45);
  p.closePath();
  col.add(name + '_tip', 'fabricBlue', new THREE.ExtrudeGeometry(p, { depth: 0.06, bevelEnabled: false }),
    base.clone().multiply(M4(0, -height, -0.03)));
  const sp = localPoint(base, 0, -height * 0.55, 0.06);
  addStar(col, name + '_star', 'gold', width * 0.26, sp[0], sp[1], sp[2], ry || 0, 5);
  const f0 = localPoint(base, -width / 2 - 0.12, 0, 0);
  const f1 = localPoint(base, width / 2 + 0.12, 0, 0);
  addSphere(col, name + '_finial', 'gold', 0.06, f0[0], f0[1], f0[2], 8);
  addSphere(col, name + '_finial', 'gold', 0.06, f1[0], f1[1], f1[2], 8);
}

function addLantern(col, name, x, y, z, size) {
  const s = size || 0.3;
  boxSpan(col, name + '_arm', 'ironDark', x - 0.03, x + 0.03, y, y + 0.05, z - 0.2, z + 0.02);
  addCyl(col, name + '_body', 'goldDark', s * 0.5, s * 1.5, x, y + 0.05, z + 0.16, 6, s * 0.65);
  addSphere(col, name + '_flame', 'glowLamp', s * 0.34, x, y + 0.12, z + 0.16, 10);
  addCone(col, 'Balustrade_Cap', 'goldDark', s * 0.66, s * 0.6, x, y + 0.05 + s * 0.75, z + 0.16, 6);
}

// ---------------------------------------------------------------- keep shell

function buildKeepShell(col) {
  // plinth skirt outside the wall faces (front split around the porch)
  const py0 = -0.3;
  const py1 = 0.06;
  boxSpan(col, 'Base_Plinth', 'stoneDark', -12.4, -3.9, py0, py1, 8.0, 8.4);
  boxSpan(col, 'Base_Plinth', 'stoneDark', 3.9, 12.4, py0, py1, 8.0, 8.4);
  boxSpan(col, 'Base_Plinth', 'stoneDark', -12.4, 12.4, py0, py1, -8.4, -8.0);
  boxSpan(col, 'Base_Plinth', 'stoneDark', 12.0, 12.4, py0, py1, -8.0, 8.0);
  boxSpan(col, 'Base_Plinth', 'stoneDark', -12.4, -12.0, py0, py1, -8.0, 8.0);

  addWall(col, {
    name: 'Wall_Front', a: [-10.1, 7.725], b: [10.1, 7.725], y0: 0, h: 9.9, t: 0.55, mat: 'stone',
    openings: [
      { p: [0, 7.725], w: 4.6, sill: 0, spring: 3.0, apex: 4.5, type: 'arch' },
      { p: [-4.4, 7.725], w: 1.5, sill: 1.2, spring: 2.4, apex: 3.2, type: 'window' },
      { p: [4.4, 7.725], w: 1.5, sill: 1.2, spring: 2.4, apex: 3.2, type: 'window' },
      { p: [-7.6, 7.725], w: 1.5, sill: 4.3, spring: 5.5, apex: 6.2, type: 'window' },
      { p: [7.6, 7.725], w: 1.5, sill: 4.3, spring: 5.5, apex: 6.2, type: 'window' },
      { p: [-8.6, 7.725], w: 1.5, sill: 7.4, spring: 8.5, apex: 9.2, type: 'window' },
      { p: [8.6, 7.725], w: 1.5, sill: 7.4, spring: 8.5, apex: 9.2, type: 'window' },
      { p: [-4.7, 7.725], w: 1.4, sill: 6.6, spring: 8.1, apex: 8.95, type: 'door' },
      { p: [4.7, 7.725], w: 1.4, sill: 7.4, spring: 8.5, apex: 9.2, type: 'window' },
    ],
  });

  addWall(col, {
    name: 'Wall_Back', a: [10.1, -7.725], b: [-10.1, -7.725], y0: 0, h: 9.9, t: 0.55, mat: 'stone',
    openings: [
      { p: [5.0, -7.725], w: 1.4, sill: 1.3, spring: 2.5, apex: 3.15, type: 'window' },
      { p: [0, -7.725], w: 1.4, sill: 1.3, spring: 2.5, apex: 3.15, type: 'window' },
      { p: [-5.0, -7.725], w: 1.4, sill: 1.3, spring: 2.5, apex: 3.15, type: 'window' },
      { p: [5.0, -7.725], w: 1.4, sill: 4.3, spring: 5.5, apex: 6.15, type: 'window' },
      { p: [0, -7.725], w: 1.4, sill: 4.3, spring: 5.5, apex: 6.15, type: 'window' },
      { p: [-5.0, -7.725], w: 1.4, sill: 4.3, spring: 5.5, apex: 6.15, type: 'window' },
      { p: [5.0, -7.725], w: 1.4, sill: 7.4, spring: 8.5, apex: 9.15, type: 'window' },
      { p: [0, -7.725], w: 1.4, sill: 7.4, spring: 8.5, apex: 9.15, type: 'window' },
      { p: [-5.0, -7.725], w: 1.4, sill: 7.4, spring: 8.5, apex: 9.15, type: 'window' },
    ],
  });

  addWall(col, {
    name: 'Wall_East', a: [11.725, 6.0], b: [11.725, -6.0], y0: 0, h: 9.9, t: 0.55, mat: 'stone',
    openings: [
      { p: [11.725, 3.4], w: 1.4, sill: 1.1, spring: 2.3, apex: 3.0, type: 'window' },
      { p: [11.725, 5.6], w: 1.4, sill: 1.1, spring: 2.3, apex: 3.0, type: 'window' },
      { p: [11.725, -2.4], w: 1.4, sill: 1.1, spring: 2.3, apex: 3.0, type: 'window' },
      { p: [11.725, 2.4], w: 1.4, sill: 4.2, spring: 5.4, apex: 6.1, type: 'window' },
      { p: [11.725, 5.8], w: 1.4, sill: 3.3, spring: 4.9, apex: 5.9, type: 'door' },
      { p: [11.725, -2.4], w: 1.4, sill: 4.2, spring: 5.4, apex: 6.1, type: 'window' },
      { p: [11.725, 3.4], w: 1.4, sill: 7.4, spring: 8.5, apex: 9.1, type: 'window' },
      { p: [11.725, 0.2], w: 1.4, sill: 7.4, spring: 8.5, apex: 9.1, type: 'window' },
      { p: [11.725, -3.2], w: 1.4, sill: 7.4, spring: 8.5, apex: 9.1, type: 'window' },
    ],
  });

  addWall(col, {
    name: 'Wall_West', a: [-11.725, -6.0], b: [-11.725, 6.0], y0: 0, h: 9.9, t: 0.55, mat: 'stone',
    openings: [
      { p: [-11.725, 3.4], w: 1.4, sill: 1.1, spring: 2.3, apex: 3.0, type: 'window' },
      { p: [-11.725, 5.6], w: 1.4, sill: 1.1, spring: 2.3, apex: 3.0, type: 'window' },
      { p: [-11.725, -2.4], w: 1.4, sill: 1.1, spring: 2.3, apex: 3.0, type: 'window' },
      { p: [-11.725, 2.4], w: 1.4, sill: 4.2, spring: 5.4, apex: 6.1, type: 'window' },
      { p: [-11.725, 5.8], w: 1.4, sill: 3.3, spring: 4.9, apex: 5.9, type: 'door' },
      { p: [-11.725, -2.4], w: 1.4, sill: 4.2, spring: 5.4, apex: 6.1, type: 'window' },
      { p: [-11.725, 3.4], w: 1.4, sill: 7.4, spring: 8.5, apex: 9.1, type: 'window' },
      { p: [-11.725, 0.2], w: 1.4, sill: 7.4, spring: 8.5, apex: 9.1, type: 'window' },
      { p: [-11.725, -3.2], w: 1.4, sill: 7.4, spring: 8.5, apex: 9.1, type: 'window' },
    ],
  });

  [LV1, LV2].forEach((y, i) => {
    boxSpan(col, 'Wall_Band' + i, 'stoneTrim', -12.14, 12.14, y - 0.18, y + 0.08, -8.14, 8.14);
  });
  boxSpan(col, 'Wall_BandTop', 'stoneTrim', -12.14, 12.14, 9.72, 9.9, -8.14, 8.14);

  [-6.0, 0.0, 6.0].forEach((pz, i) => {
    [-1, 1].forEach((s) => {
      boxSpan(col, 'Wall_Pilaster' + i, 'stoneTrim',
        s > 0 ? 11.95 : -12.2, s > 0 ? 12.2 : -11.95, 0.1, 9.6, pz - 0.3, pz + 0.3);
    });
  });
  [-8.6, 8.6].forEach((px, i) => {
    [-1, 1].forEach((s) => {
      boxSpan(col, 'Wall_PilasterF' + i, 'stoneTrim', px - 0.3, px + 0.3, 0.1, 9.6,
        s > 0 ? 7.95 : -8.2, s > 0 ? 8.2 : -7.95);
    });
  });
}

// ---------------------------------------------------------------- interior

function buildSlabs(col) {
  slabFromShape(col, 'Floor_F1', 'floorStone', keepFloorShape([]), 0, SLAB);
  slabFromShape(col, 'Floor_F2', 'floorStone', keepFloorShape([rectPath(HALL.x0, HALL.z0, HALL.x1, HALL.z1)]), LV1, SLAB);
  slabFromShape(col, 'Floor_F3', 'floorStone', keepFloorShape([]), LV2, SLAB);
  slabFromShape(col, 'Floor_F4', 'floorStone', keepFloorShape([]), LV3, SLAB);
}

function buildInterior_F1(col) {
  addWall(col, {
    name: 'Int_HallNorth', a: [-5.5, 1.0], b: [5.5, 1.0], y0: 0, h: 6.3, t: 0.2, mat: 'stoneTrim',
    openings: [
      { p: [0, 1.0], w: 3.2, sill: 0, spring: 2.4, apex: 3.3, type: 'arch' },
      { p: [-4.6, 1.0], w: 1.7, sill: 3.3, spring: 4.85, apex: 5.65, type: 'arch', mullions: false },
      { p: [1.6, 1.0], w: 4.4, sill: 3.3, spring: 5.4, apex: 6.05, type: 'arch', mullions: false },
    ],
  });
  balustrade(col, 'Int_Loggia', [-0.6, 0.98], [3.8, 0.98], LV1, 1.0, 'stoneLight');

  addWall(col, { name: 'Int_HallWest', a: [-5.5, 7.45], b: [-5.5, 1.0], y0: 0, h: 6.3, t: 0.2, mat: 'stoneTrim' });
  addWall(col, {
    name: 'Int_HallEast', a: [5.5, 1.0], b: [5.5, 7.45], y0: 0, h: 6.3, t: 0.2, mat: 'stoneTrim',
    openings: [{ p: [5.5, 4.6], w: 1.4, sill: 0, spring: 2.0, apex: 2.65, type: 'door' }],
  });

  addWall(col, {
    name: 'Int_DiningWest', a: [-5.5, 1.0], b: [-5.5, -5.4], y0: 0, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [{ p: [-5.5, -2.4], w: 1.4, sill: 0, spring: 2.0, apex: 2.65, type: 'door' }],
  });
  addWall(col, {
    name: 'Int_DiningEast', a: [5.5, -5.4], b: [5.5, 1.0], y0: 0, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [{ p: [5.5, -3.0], w: 1.4, sill: 0, spring: 2.0, apex: 2.65, type: 'door' }],
  });
  addWall(col, {
    name: 'Int_RearCorridor', a: [-11.45, -5.4], b: [11.45, -5.4], y0: 0, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [
      { p: [0, -5.4], w: 3.0, sill: 0, spring: 2.2, apex: 3.0, type: 'arch' },
      { p: [-7.4, -5.4], w: 1.4, sill: 0, spring: 2.0, apex: 2.65, type: 'door' },
      { p: [7.4, -5.4], w: 1.4, sill: 0, spring: 2.0, apex: 2.65, type: 'door' },
    ],
  });
  addWall(col, {
    name: 'Int_StorageNorth', a: [-11.45, 1.0], b: [-5.5, 1.0], y0: 0, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [{ p: [-9.8, 1.0], w: 1.2, sill: 0, spring: 1.9, apex: 2.5, type: 'door' }],
  });
  addWall(col, {
    name: 'Int_KitchenSouth', a: [5.5, 1.0], b: [11.45, 1.0], y0: 0, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [{ p: [9.8, 1.0], w: 1.2, sill: 0, spring: 1.9, apex: 2.5, type: 'door' }],
  });

  boxSpan(col, 'Finish_HallCarpet', 'carpetBlue', -1.55, 1.55, 0.02, 0.045, 2.4, 7.4);
  boxSpan(col, 'Finish_HallCarpetTrim', 'goldDark', -1.64, 1.64, 0.02, 0.05, 2.36, 2.46);
  boxSpan(col, 'Finish_HallCarpetTrim', 'goldDark', -1.64, 1.64, 0.02, 0.05, 7.34, 7.44);
  boxSpan(col, 'Finish_HallCarpetTrim', 'goldDark', -1.64, -1.54, 0.02, 0.05, 2.4, 7.4);
  boxSpan(col, 'Finish_HallCarpetTrim', 'goldDark', 1.54, 1.64, 0.02, 0.05, 2.4, 7.4);
  boxSpan(col, 'Finish_DiningFloor', 'woodFloor', -5.4, 5.4, 0.0, 0.02, -5.3, 0.9);
  boxSpan(col, 'Finish_DiningCarpet', 'carpetBlue', -3.9, 3.9, 0.02, 0.04, -4.9, 0.4);
  boxSpan(col, 'Finish_DiningCarpetTrim', 'goldDark', -3.98, 3.98, 0.02, 0.045, -4.98, -4.88);
  boxSpan(col, 'Finish_DiningCarpetTrim', 'goldDark', -3.98, 3.98, 0.02, 0.045, 0.38, 0.48);
  boxSpan(col, 'Finish_DiningCarpetTrim', 'goldDark', -3.98, -3.88, 0.02, 0.045, -4.9, 0.4);
  boxSpan(col, 'Finish_DiningCarpetTrim', 'goldDark', 3.88, 3.98, 0.02, 0.045, -4.9, 0.4);
  boxSpan(col, 'Finish_StoneW', 'floorStone', -11.35, -5.6, 0.0, 0.02, 1.1, 7.35);
  boxSpan(col, 'Finish_StoneE', 'floorStone', 5.6, 11.35, 0.0, 0.02, 1.1, 7.35);
  boxSpan(col, 'Finish_StoneW2', 'floorStone', -11.35, -5.6, 0.0, 0.02, -5.3, 0.9);
  boxSpan(col, 'Finish_StoneE2', 'floorStone', 5.6, 11.35, 0.0, 0.02, -5.3, 0.9);
  boxSpan(col, 'Finish_RearCorridor', 'floorStone', -11.35, 11.35, 0.0, 0.02, -7.35, -5.5);

  for (let i = 0; i < 5; i += 1) {
    const z = 2.2 + i * 1.25;
    boxSpan(col, 'Hall_Beam', 'woodDark', -5.4, 5.4, 6.04, 6.28, z - 0.1, z + 0.1);
  }
}

function buildInterior_F2(col) {
  addWall(col, {
    name: 'Int_F2South_W', a: [-11.45, 1.0], b: [-5.6, 1.0], y0: LV1, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [{ p: [-9.7, 1.0], w: 1.4, sill: LV1, spring: 5.0, apex: 5.65, type: 'door' }],
  });
  addWall(col, {
    name: 'Int_F2South_E', a: [5.6, 1.0], b: [11.45, 1.0], y0: LV1, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [{ p: [9.7, 1.0], w: 1.4, sill: LV1, spring: 5.0, apex: 5.65, type: 'door' }],
  });
  addWall(col, {
    name: 'Int_F2CorridorN', a: [-11.45, -1.0], b: [11.45, -1.0], y0: LV1, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [
      { p: [0, -1.0], w: 2.4, sill: LV1, spring: 5.3, apex: 6.1, type: 'arch', mullions: false },
      { p: [-8.6, -1.0], w: 1.4, sill: LV1, spring: 5.0, apex: 5.65, type: 'door' },
      { p: [-3.4, -1.0], w: 1.4, sill: LV1, spring: 5.0, apex: 5.65, type: 'door' },
      { p: [3.4, -1.0], w: 1.4, sill: LV1, spring: 5.0, apex: 5.65, type: 'door' },
      { p: [8.6, -1.0], w: 1.4, sill: LV1, spring: 5.0, apex: 5.65, type: 'door' },
    ],
  });
  addWall(col, {
    name: 'Int_F2Rear', a: [-11.45, -5.4], b: [11.45, -5.4], y0: LV1, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [
      { p: [0, -5.4], w: 2.4, sill: LV1, spring: 5.3, apex: 6.1, type: 'arch', mullions: false },
      { p: [-8.6, -5.4], w: 1.4, sill: LV1, spring: 5.0, apex: 5.65, type: 'door' },
      { p: [8.6, -5.4], w: 1.4, sill: LV1, spring: 5.0, apex: 5.65, type: 'door' },
    ],
  });
  addWall(col, { name: 'Int_F2LinkW', a: [-1.2, -5.4], b: [-1.2, -1.0], y0: LV1, h: 3.0, t: 0.2, mat: 'stoneTrim' });
  addWall(col, { name: 'Int_F2LinkE', a: [1.2, -5.4], b: [1.2, -1.0], y0: LV1, h: 3.0, t: 0.2, mat: 'stoneTrim' });
  addWall(col, { name: 'Int_F2DivW', a: [-5.5, -5.4], b: [-5.5, -1.0], y0: LV1, h: 3.0, t: 0.2, mat: 'stoneTrim' });
  addWall(col, { name: 'Int_F2DivE', a: [5.5, -5.4], b: [5.5, -1.0], y0: LV1, h: 3.0, t: 0.2, mat: 'stoneTrim' });

  boxSpan(col, 'Finish_F2Library', 'woodFloor', -11.35, -5.6, LV1, LV1 + 0.02, 1.1, 7.35);
  boxSpan(col, 'Finish_F2Bedroom', 'woodFloor', 5.6, 11.35, LV1, LV1 + 0.02, 1.1, 7.35);
  boxSpan(col, 'Finish_F2Corridor', 'floorStone', -11.35, 11.35, LV1, LV1 + 0.02, -0.9, 0.9);
  boxSpan(col, 'Finish_F2Study', 'woodFloor', -11.35, -5.6, LV1, LV1 + 0.02, -5.3, -1.1);
  boxSpan(col, 'Finish_F2Bed2', 'woodFloor', -5.4, -1.3, LV1, LV1 + 0.02, -5.3, -1.1);
  boxSpan(col, 'Finish_F2Bed3', 'woodFloor', 1.3, 5.4, LV1, LV1 + 0.02, -5.3, -1.1);
  boxSpan(col, 'Finish_F2Parlor', 'woodFloor', 5.6, 11.35, LV1, LV1 + 0.02, -5.3, -1.1);
  boxSpan(col, 'Finish_F2Link', 'floorStone', -1.1, 1.1, LV1, LV1 + 0.02, -5.3, -1.0);
  boxSpan(col, 'Finish_F2Rear', 'floorStone', -11.35, 11.35, LV1, LV1 + 0.02, -7.35, -5.5);

  for (let i = 0; i < 4; i += 1) {
    boxSpan(col, 'F2_LibraryBeam', 'woodDark', -11.3, -5.7, LV1 + 2.86, LV1 + 3.0, 1.9 + i * 1.5, 2.1 + i * 1.5);
  }
}

function buildInterior_F3(col) {
  addWall(col, {
    name: 'Int_F3CorridorN', a: [-11.45, -1.0], b: [11.45, -1.0], y0: LV2, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [
      { p: [0, -1.0], w: 2.4, sill: LV2, spring: 8.6, apex: 9.4, type: 'arch', mullions: false },
      { p: [-8.6, -1.0], w: 1.4, sill: LV2, spring: 8.3, apex: 8.95, type: 'door' },
      { p: [-3.4, -1.0], w: 1.4, sill: LV2, spring: 8.3, apex: 8.95, type: 'door' },
      { p: [8.6, -1.0], w: 1.4, sill: LV2, spring: 8.3, apex: 8.95, type: 'door' },
    ],
  });
  addWall(col, {
    name: 'Int_F3Rear', a: [-11.45, -5.4], b: [11.45, -5.4], y0: LV2, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [{ p: [0, -5.4], w: 2.4, sill: LV2, spring: 8.6, apex: 9.4, type: 'arch', mullions: false }],
  });
  addWall(col, { name: 'Int_F3LinkW', a: [-1.2, -5.4], b: [-1.2, -1.0], y0: LV2, h: 3.0, t: 0.2, mat: 'stoneTrim' });
  addWall(col, { name: 'Int_F3LinkE', a: [1.2, -5.4], b: [1.2, -1.0], y0: LV2, h: 3.0, t: 0.2, mat: 'stoneTrim' });
  addWall(col, { name: 'Int_F3DivW', a: [-5.5, -5.4], b: [-5.5, -1.0], y0: LV2, h: 3.0, t: 0.2, mat: 'stoneTrim' });

  addWall(col, {
    name: 'Int_F3AxialW', a: [-1.2, 1.0], b: [-1.2, 7.45], y0: LV2, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [{ p: [-1.2, 4.6], w: 1.4, sill: LV2, spring: 8.3, apex: 8.95, type: 'door' }],
  });
  addWall(col, {
    name: 'Int_F3AxialE', a: [1.2, 7.45], b: [1.2, 1.0], y0: LV2, h: 3.0, t: 0.2, mat: 'stoneTrim',
    openings: [{ p: [1.2, 4.6], w: 1.4, sill: LV2, spring: 8.3, apex: 8.95, type: 'door' }],
  });
  addWall(col, { name: 'Int_F3SouthW', a: [-11.45, 1.0], b: [-1.3, 1.0], y0: LV2, h: 3.0, t: 0.2, mat: 'stoneTrim' });
  addWall(col, { name: 'Int_F3SouthE', a: [1.3, 1.0], b: [11.45, 1.0], y0: LV2, h: 3.0, t: 0.2, mat: 'stoneTrim' });

  boxSpan(col, 'Finish_F3Master', 'woodFloor', -11.35, -1.3, LV2, LV2 + 0.02, 1.1, 7.35);
  boxSpan(col, 'Finish_F3Drawing', 'woodFloor', 1.3, 11.35, LV2, LV2 + 0.02, 1.1, 7.35);
  boxSpan(col, 'Finish_F3Corridor', 'floorStone', -11.35, 11.35, LV2, LV2 + 0.02, -0.9, 0.9);
  boxSpan(col, 'Finish_F3Axial', 'floorStone', -1.1, 1.1, LV2, LV2 + 0.02, 1.0, 7.35);
  boxSpan(col, 'Finish_F3Bed2', 'woodFloor', -11.35, -5.6, LV2, LV2 + 0.02, -5.3, -1.1);
  boxSpan(col, 'Finish_F3Closet', 'woodFloor', -5.4, -1.3, LV2, LV2 + 0.02, -5.3, -1.1);
  boxSpan(col, 'Finish_F3Study', 'woodFloor', 1.3, 11.35, LV2, LV2 + 0.02, -5.3, -1.1);
  boxSpan(col, 'Finish_F3Link', 'floorStone', -1.1, 1.1, LV2, LV2 + 0.02, -5.3, -1.0);
  boxSpan(col, 'Finish_F3Rear', 'floorStone', -11.35, 11.35, LV2, LV2 + 0.02, -7.35, -5.5);
}

function buildBalconies(col) {
  boxSpan(col, 'Balcony_BaseE', 'stoneLight', 12.0, 13.5, 3.05, 3.3, 4.8, 7.2);
  boxSpan(col, 'Balcony_CorbelE', 'stoneDark', 12.0, 13.2, 2.75, 3.05, 5.0, 5.4);
  boxSpan(col, 'Balcony_CorbelE', 'stoneDark', 12.0, 13.2, 2.75, 3.05, 6.6, 7.0);
  balustrade(col, 'Balcony_RailE1', [13.4, 7.1], [13.4, 4.9], LV1, 1.0, 'stoneLight');
  balustrade(col, 'Balcony_RailE2', [12.05, 7.1], [13.45, 7.1], LV1, 1.0, 'stoneLight');
  balustrade(col, 'Balcony_RailE3', [12.05, 4.9], [13.45, 4.9], LV1, 1.0, 'stoneLight');

  boxSpan(col, 'Balcony_BaseW', 'stoneLight', -13.5, -12.0, 3.05, 3.3, 4.8, 7.2);
  boxSpan(col, 'Balcony_CorbelW', 'stoneDark', -13.2, -12.0, 2.75, 3.05, 5.0, 5.4);
  boxSpan(col, 'Balcony_CorbelW', 'stoneDark', -13.2, -12.0, 2.75, 3.05, 6.6, 7.0);
  balustrade(col, 'Balcony_RailW1', [-13.4, 4.9], [-13.4, 7.1], LV1, 1.0, 'stoneLight');
  balustrade(col, 'Balcony_RailW2', [-13.45, 7.1], [-12.05, 7.1], LV1, 1.0, 'stoneLight');
  balustrade(col, 'Balcony_RailW3', [-13.45, 4.9], [-12.05, 4.9], LV1, 1.0, 'stoneLight');

  boxSpan(col, 'Balcony_BaseF', 'stoneLight', -6.2, -3.4, 6.35, 6.6, 8.0, 9.35);
  boxSpan(col, 'Balcony_CorbelF', 'stoneDark', -6.0, -5.2, 6.05, 6.35, 8.0, 8.6);
  boxSpan(col, 'Balcony_CorbelF', 'stoneDark', -4.4, -3.6, 6.05, 6.35, 8.0, 8.6);
  balustrade(col, 'Balcony_RailF1', [-6.1, 9.3], [-3.5, 9.3], LV2, 1.0, 'stoneLight');
  balustrade(col, 'Balcony_RailF2', [-6.1, 8.05], [-6.1, 9.25], LV2, 1.0, 'stoneLight');
  balustrade(col, 'Balcony_RailF3', [-3.5, 8.05], [-3.5, 9.25], LV2, 1.0, 'stoneLight');
}

function buildTerrace(col) {
  balustrade(col, 'Terrace_RailS', [-9.6, 7.85], [9.6, 7.85], LV3, 1.05, 'stoneLight');
  balustrade(col, 'Terrace_RailN', [9.6, -7.85], [-9.6, -7.85], LV3, 1.05, 'stoneLight');
  balustrade(col, 'Terrace_RailE', [11.85, 5.6], [11.85, -5.6], LV3, 1.05, 'stoneLight');
  balustrade(col, 'Terrace_RailW', [-11.85, -5.6], [-11.85, 5.6], LV3, 1.05, 'stoneLight');

  [[-10.6, 6.9], [10.6, 6.9], [-10.6, -6.9], [10.6, -6.9]].forEach((p, i) => {
    boxSpan(col, 'Terrace_Planter' + i, 'stoneTrim', p[0] - 0.6, p[0] + 0.6, LV3, LV3 + 0.55, p[1] - 0.6, p[1] + 0.6);
    for (let k = 0; k < 7; k += 1) {
      const a = (Math.PI * 2 * k) / 7;
      addSphere(col, 'Terrace_Leaf' + i, 'leaf', 0.26, p[0] + Math.cos(a) * 0.32, LV3 + 0.72, p[1] + Math.sin(a) * 0.32, 8);
      addSphere(col, 'Terrace_Flower' + i, 'flower', 0.16, p[0] + Math.cos(a) * 0.4, LV3 + 0.88, p[1] + Math.sin(a) * 0.4, 8);
    }
  });

  [[-8.4, 6.6], [8.4, 6.6]].forEach((p, i) => {
    addCyl(col, 'Terrace_LampPost' + i, 'ironDark', 0.09, 2.2, p[0], LV3 + 1.1, p[1], 8, 0.07);
    addCyl(col, 'Terrace_LampBody' + i, 'goldDark', 0.24, 0.5, p[0], LV3 + 2.35, p[1], 6, 0.3);
    addSphere(col, 'Terrace_LampFlame' + i, 'glowLamp', 0.18, p[0], LV3 + 2.35, p[1], 10);
  });

  [[-5.1, 12.6], [5.1, 12.6], [-6.6, 13.6], [6.6, 13.6]].forEach((p, i) => {
    addSphere(col, 'Entry_Shrub' + i, 'leaf', 0.62, p[0], 0.55, p[1], 10);
    addSphere(col, 'Entry_ShrubTop' + i, 'leaf', 0.42, p[0], 1.02, p[1], 8);
    for (let k = 0; k < 4; k += 1) {
      const a = (Math.PI * 2 * k) / 4 + i;
      addSphere(col, 'Entry_ShrubFlower' + i, 'flower', 0.16, p[0] + Math.cos(a) * 0.45, 0.88, p[1] + Math.sin(a) * 0.45, 8);
    }
  });
}

// ---------------------------------------------------------------- furniture

function fCyl(col, name, matKey, base, radius, height, x, y, z, seg, radiusTop) {
  const top = radiusTop === undefined ? radius : radiusTop;
  col.add(name, matKey, new THREE.CylinderGeometry(top, radius, height, seg || 10, 1, false),
    base.clone().multiply(M4(x, y, z)));
}

function fTable(col, base, w, d, h, mat) {
  localBox(col, 'Furn_TableTop', mat, base, -w / 2, w / 2, h - 0.09, h, -d / 2, d / 2);
  localBox(col, 'Furn_TableApron', mat, base, -w / 2 + 0.07, w / 2 - 0.07, h - 0.24, h - 0.1, -d / 2 + 0.06, d / 2 - 0.06);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    localBox(col, 'Furn_TableLeg', mat, base,
      sx * (w / 2 - 0.09) - 0.045, sx * (w / 2 - 0.09) + 0.045, 0, h - 0.09,
      sz * (d / 2 - 0.09) - 0.045, sz * (d / 2 - 0.09) + 0.045);
  });
  localBox(col, 'Furn_TableStretcher', mat, base, -w / 2 + 0.1, w / 2 - 0.1, 0.12, 0.2, -0.03, 0.03);
}

function fChair(col, base, mat, cushion) {
  const s = 0.46;
  localBox(col, 'Furn_ChairSeat', mat, base, -s / 2, s / 2, 0.4, 0.48, -s / 2, s / 2);
  localBox(col, 'Furn_ChairBack', mat, base, -s / 2, s / 2, 0.48, 0.98, -s / 2, -s / 2 + 0.08);
  localBox(col, 'Furn_ChairBackRail', mat, base, -s / 2 + 0.03, s / 2 - 0.03, 0.92, 0.98, -s / 2 + 0.08, -s / 2 + 0.12);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    localBox(col, 'Furn_ChairLeg', mat, base,
      sx * (s / 2 - 0.06) - 0.035, sx * (s / 2 - 0.06) + 0.035, 0, 0.4,
      sz * (s / 2 - 0.06) - 0.035, sz * (s / 2 - 0.06) + 0.035);
  });
  localBox(col, 'Furn_Cushion', cushion || 'fabricBlue', base, -s / 2 + 0.035, s / 2 - 0.035, 0.48, 0.55, -s / 2 + 0.035, s / 2 - 0.035);
}

function fStool(col, base, mat) {
  fCyl(col, 'Furn_Stool', mat, base, 0.22, 0.09, 0, 0.42, 0, 10, 0.22);
  [[-1, -1], [1, -1], [0, 1]].forEach(([sx, sz]) => {
    localBox(col, 'Furn_StoolLeg', mat, base,
      sx * 0.13 - 0.03, sx * 0.13 + 0.03, 0, 0.4, sz * 0.13 - 0.03, sz * 0.13 + 0.03);
  });
}

function fBench(col, base, w) {
  localBox(col, 'Furn_Bench', 'wood', base, -w / 2, w / 2, 0.4, 0.5, -0.24, 0.24);
  [-1, 1].forEach((s) => {
    localBox(col, 'Furn_BenchLeg', 'woodDark', base, s * (w / 2 - 0.14) - 0.06, s * (w / 2 - 0.14) + 0.06, 0, 0.4, -0.2, 0.2);
    localBox(col, 'Furn_BenchBrace', 'woodDark', base, s * (w / 2 - 0.2), s * (w / 2 - 0.08), 0.12, 0.2, -0.2, 0.2);
  });
}

function fSofa(col, base, w, mat) {
  const d = 0.85;
  localBox(col, 'Furn_SofaBase', mat, base, -w / 2, w / 2, 0.12, 0.4, -d / 2, d / 2);
  localBox(col, 'Furn_SofaSeat', 'fabricCream', base, -w / 2 + 0.1, w / 2 - 0.1, 0.4, 0.52, -d / 2 + 0.12, d / 2 - 0.04);
  localBox(col, 'Furn_SofaBack', mat, base, -w / 2, w / 2, 0.4, 1.0, -d / 2, -d / 2 + 0.18);
  localBox(col, 'Furn_SofaBackCushion', 'fabricCream', base, -w / 2 + 0.1, w / 2 - 0.1, 0.52, 0.92, -d / 2 + 0.18, -d / 2 + 0.32);
  [-1, 1].forEach((s) => {
    localBox(col, 'Furn_SofaArm', mat, base, s * (w / 2 - 0.16) - 0.02, s * (w / 2) + 0.02, 0.4, 0.78, -d / 2, d / 2);
  });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    localBox(col, 'Furn_SofaLeg', 'woodDark', base, sx * (w / 2 - 0.12) - 0.04, sx * (w / 2 - 0.12) + 0.04, 0, 0.12, sz * (d / 2 - 0.1) - 0.04, sz * (d / 2 - 0.1) + 0.04);
  });
}

function fArmchair(col, base, mat) {
  localBox(col, 'Furn_ArmBase', mat, base, -0.38, 0.38, 0.12, 0.42, -0.38, 0.38);
  localBox(col, 'Furn_ArmSeat', 'fabricCream', base, -0.32, 0.32, 0.42, 0.56, -0.32, 0.34);
  localBox(col, 'Furn_ArmBack', mat, base, -0.38, 0.38, 0.42, 1.0, -0.4, -0.22);
  [-1, 1].forEach((s) => {
    localBox(col, 'Furn_ArmSide', mat, base, s * 0.34 - 0.05, s * 0.34 + 0.05, 0.42, 0.72, -0.36, 0.36);
  });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    localBox(col, 'Furn_ArmLeg', 'woodDark', base, sx * 0.3 - 0.035, sx * 0.3 + 0.035, 0, 0.12, sz * 0.3 - 0.035, sz * 0.3 + 0.035);
  });
}

function fBed(col, base, w, l, canopy) {
  localBox(col, 'Furn_BedFrame', 'wood', base, -w / 2, w / 2, 0.12, 0.42, -l / 2, l / 2);
  localBox(col, 'Furn_Mattress', 'fabricCream', base, -w / 2 + 0.05, w / 2 - 0.05, 0.42, 0.62, -l / 2 + 0.05, l / 2 - 0.05);
  localBox(col, 'Furn_Headboard', 'wood', base, -w / 2, w / 2, 0.2, 1.2, -l / 2 - 0.09, -l / 2 + 0.01);
  localBox(col, 'Furn_Pillow', 'fabricCream', base, -w / 2 + 0.14, -0.05, 0.62, 0.8, -l / 2 + 0.12, -l / 2 + 0.58);
  localBox(col, 'Furn_Pillow', 'fabricCream', base, 0.05, w / 2 - 0.14, 0.62, 0.8, -l / 2 + 0.12, -l / 2 + 0.58);
  localBox(col, 'Furn_Duvet', 'fabricBlue', base, -w / 2 + 0.03, w / 2 - 0.03, 0.56, 0.7, -l / 2 + 0.75, l / 2 - 0.04);
  localBox(col, 'Furn_DuvetFold', 'fabricCream', base, -w / 2 + 0.03, w / 2 - 0.03, 0.68, 0.76, -l / 2 + 0.7, -l / 2 + 0.95);
  if (canopy) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      localBox(col, 'Furn_BedPost', 'woodDark', base,
        sx * (w / 2) - 0.06, sx * (w / 2) + 0.06, 0, 2.15, sz * (l / 2) - 0.06, sz * (l / 2) + 0.06);
    });
    localBox(col, 'Furn_Canopy', 'fabricPurple', base, -w / 2 - 0.1, w / 2 + 0.1, 2.05, 2.17, -l / 2 - 0.1, l / 2 + 0.1);
    localBox(col, 'Furn_CanopyTrim', 'gold', base, -w / 2 - 0.12, w / 2 + 0.12, 2.0, 2.05, -l / 2 - 0.12, l / 2 + 0.12);
    [-1, 1].forEach((s) => {
      localBox(col, 'Furn_Curtain', 'fabricPurple', base, s * (w / 2) - 0.04, s * (w / 2) + 0.06, 0.55, 2.06, -l / 2 + 0.12, -l / 2 + 0.85);
    });
  }
}

function fShelf(col, base, w, h, d, rows, seed) {
  localBox(col, 'Furn_ShelfSide', 'wood', base, -w / 2, -w / 2 + 0.07, 0, h, -d / 2, d / 2);
  localBox(col, 'Furn_ShelfSide', 'wood', base, w / 2 - 0.07, w / 2, 0, h, -d / 2, d / 2);
  localBox(col, 'Furn_ShelfBack', 'woodDark', base, -w / 2, w / 2, 0, h, -d / 2, -d / 2 + 0.04);
  localBox(col, 'Furn_ShelfTop', 'wood', base, -w / 2 - 0.04, w / 2 + 0.04, h - 0.07, h + 0.03, -d / 2 - 0.03, d / 2);
  const books = ['bookRed', 'bookGreen', 'bookBlue', 'bookTan', 'bookPurple'];
  for (let r = 0; r < rows; r += 1) {
    const y = 0.08 + (r * (h - 0.16)) / rows;
    localBox(col, 'Furn_ShelfBoard', 'wood', base, -w / 2 + 0.07, w / 2 - 0.07, y - 0.04, y, -d / 2 + 0.04, d / 2 - 0.02);
    let x = -w / 2 + 0.12;
    let i = 0;
    while (x < w / 2 - 0.16) {
      const bw = 0.05 + ((i + r + (seed || 0)) % 3) * 0.025;
      const bh = 0.18 + ((i * 7 + r * 5 + (seed || 0)) % 4) * 0.03;
      localBox(col, 'Furn_Books', books[(i + r + (seed || 0)) % books.length], base,
        x, x + bw, y, y + Math.min(bh, 0.3), -d / 2 + 0.06, d / 2 - 0.05);
      x += bw + 0.014;
      i += 1;
    }
  }
}

function fWardrobe(col, base, w, h, d) {
  localBox(col, 'Furn_WardrobeBody', 'wood', base, -w / 2, w / 2, 0.08, h, -d / 2, d / 2);
  localBox(col, 'Furn_WardrobeCornice', 'woodDark', base, -w / 2 - 0.05, w / 2 + 0.05, h - 0.12, h + 0.04, -d / 2 - 0.04, d / 2 + 0.04);
  localBox(col, 'Furn_WardrobeBase', 'woodDark', base, -w / 2 - 0.03, w / 2 + 0.03, 0, 0.1, -d / 2 - 0.03, d / 2 + 0.03);
  [-1, 1].forEach((s) => {
    localBox(col, 'Furn_WardrobeDoor', 'woodDark', base, s * 0.02, s * (w / 2 - 0.045), 0.16, h - 0.18, d / 2 - 0.02, d / 2 + 0.02);
    localBox(col, 'Furn_WardrobePanel', 'wood', base, s * 0.06, s * (w / 2 - 0.09), 0.3, h - 0.32, d / 2 + 0.02, d / 2 + 0.035);
    fCyl(col, 'Furn_Handle', 'gold', base, 0.025, 0.12, s * 0.09, 1.15, d / 2 + 0.05, 8, 0.025);
  });
}

function fRug(col, x, z, w, d, y, mat) {
  localBox(col, 'Furn_Rug', mat || 'carpetBlue', M4(x, y, z), -w / 2, w / 2, 0, 0.014, -d / 2, d / 2);
  localBox(col, 'Furn_RugBorder', 'goldDark', M4(x, y, z), -w / 2, w / 2, 0.014, 0.018, -d / 2, -d / 2 + 0.07);
  localBox(col, 'Furn_RugBorder', 'goldDark', M4(x, y, z), -w / 2, w / 2, 0.014, 0.018, d / 2 - 0.07, d / 2);
  localBox(col, 'Furn_RugBorder', 'goldDark', M4(x, y, z), -w / 2, -w / 2 + 0.07, 0.014, 0.018, -d / 2, d / 2);
  localBox(col, 'Furn_RugBorder', 'goldDark', M4(x, y, z), w / 2 - 0.07, w / 2, 0.014, 0.018, -d / 2, d / 2);
}

function fChandelier(col, x, yCeil, z, radius) {
  const y = yCeil - 1.75;
  fCyl(col, 'Furn_ChandChain', 'ironDark', M4(x, 0, z), 0.025, 1.6, 0, yCeil - 0.8, 0, 6, 0.025);
  fCyl(col, 'Furn_ChandShaft', 'goldDark', M4(x, 0, z), 0.06, 0.5, 0, y, 0, 8, 0.06);
  fCyl(col, 'Furn_ChandPlate', 'goldDark', M4(x, 0, z), radius * 0.35, 0.08, 0, y - 0.3, 0, 8, radius * 0.45);
  const ring = new THREE.TorusGeometry(radius, 0.05, 5, 14);
  col.add('Furn_ChandRing', 'gold', ring, M4(x, y, z, 0, Math.PI / 2, 0));
  const count = 8;
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count;
    const cx = x + Math.cos(a) * radius;
    const cz = z + Math.sin(a) * radius;
    fCyl(col, 'Furn_ChandCandle', 'fabricCream', M4(cx, 0, cz), 0.035, 0.16, 0, y + 0.13, 0, 6, 0.035);
    addSphere(col, 'Furn_ChandFlame', 'glowLamp', 0.05, cx, y + 0.25, cz, 8);
  }
  // hanging spires
  for (let i = 0; i < 4; i += 1) {
    const a = (Math.PI * 2 * i) / 4 + Math.PI / 4;
    addBeam(col, 'Furn_ChandArm', 'goldDark',
      V3(x, y + 0.12, z), V3(x + Math.cos(a) * radius, y + 0.12, z + Math.sin(a) * radius), 0.04, 0.04);
  }
}

function fSconce(col, x, y, z, ry) {
  const base = M4(x, y, z, ry);
  localBox(col, 'Furn_SconcePlate', 'goldDark', base, -0.09, 0.09, -0.14, 0.14, -0.03, 0.02);
  localBox(col, 'Furn_SconceArm', 'goldDark', base, -0.025, 0.025, -0.02, 0.03, 0.02, 0.2);
  fCyl(col, 'Furn_SconceCup', 'gold', base, 0.06, 0.14, 0, 0.1, 0.2, 6, 0.09);
  fCyl(col, 'Furn_SconceCandle', 'fabricCream', base, 0.032, 0.12, 0, 0.2, 0.2, 6, 0.032);
  addSphere(col, 'Furn_SconceFlame', 'glowLamp', 0.05, x + Math.sin(ry) * 0.2, y + 0.3, z + Math.cos(ry) * 0.2, 8);
}

function fFireplace(col, base, w) {
  const h = 1.9;
  localBox(col, 'Furn_Hearth', 'stoneLight', base, -w / 2 - 0.15, w / 2 + 0.15, 0, 0.12, -0.15, 0.62);
  [-1, 1].forEach((s) => {
    localBox(col, 'Furn_FireJamb', 'stone', base, s * (w / 2 - 0.2) - 0.2, s * (w / 2 - 0.2) + 0.2, 0, h - 0.35, -0.2, 0.42);
  });
  localBox(col, 'Furn_FireLintel', 'stone', base, -w / 2, w / 2, h - 0.35, h, -0.2, 0.45);
  localBox(col, 'Furn_FireMantel', 'stoneLight', base, -w / 2 - 0.16, w / 2 + 0.16, h, h + 0.14, -0.24, 0.52);
  localBox(col, 'Furn_FireBox', 'glassDark', base, -w / 2 + 0.24, w / 2 - 0.24, 0.12, h - 0.35, -0.16, 0.16);
  localBox(col, 'Furn_FireEmbers', 'glowLamp', base, -w / 2 + 0.34, w / 2 - 0.34, 0.12, 0.34, -0.1, 0.2);
  localBox(col, 'Furn_FireLog', 'woodDark', base, -w / 2 + 0.3, w / 2 - 0.3, 0.2, 0.3, -0.02, 0.14);
}

function fBarrel(col, base) {
  fCyl(col, 'Furn_Barrel', 'wood', base, 0.3, 0.8, 0, 0.4, 0, 12, 0.26);
  fCyl(col, 'Furn_BarrelHoop', 'ironDark', base, 0.315, 0.06, 0, 0.2, 0, 12, 0.315);
  fCyl(col, 'Furn_BarrelHoop', 'ironDark', base, 0.315, 0.06, 0, 0.62, 0, 12, 0.315);
  fCyl(col, 'Furn_BarrelTop', 'woodDark', base, 0.27, 0.04, 0, 0.81, 0, 12, 0.27);
}

function fCrate(col, base, s) {
  const k = s || 0.7;
  localBox(col, 'Furn_Crate', 'wood', base, -k / 2, k / 2, 0, k, -k / 2, k / 2);
  localBox(col, 'Furn_CrateSlat', 'woodDark', base, -k / 2 - 0.01, k / 2 + 0.01, k * 0.3, k * 0.4, -k / 2 - 0.01, k / 2 + 0.01);
  localBox(col, 'Furn_CrateSlat', 'woodDark', base, -k / 2 - 0.01, k / 2 + 0.01, k * 0.65, k * 0.75, -k / 2 - 0.01, k / 2 + 0.01);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    localBox(col, 'Furn_CrateCorner', 'woodDark', base, sx * k / 2 - 0.04, sx * k / 2 + 0.04, 0, k, sz * k / 2 - 0.04, sz * k / 2 + 0.04);
  });
}

function fChest(col, base, w) {
  localBox(col, 'Furn_Chest', 'wood', base, -w / 2, w / 2, 0, 0.5, -0.28, 0.28);
  localBox(col, 'Furn_ChestLid', 'woodDark', base, -w / 2 - 0.02, w / 2 + 0.02, 0.5, 0.62, -0.3, 0.3);
  localBox(col, 'Furn_ChestBand', 'ironDark', base, -0.08, 0.08, 0, 0.62, -0.3, 0.3);
  addSphere(col, 'Furn_ChestLock', 'gold', 0.05, 0, 0.4, 0.3, 8);
}

function fTelescope(col, base) {
  const legs = [[-1, 0.6], [1, 0.6], [0, -1]];
  legs.forEach(([sx, sz]) => {
    const a = V3(sx * 0.25, 0.02, sz * 0.25);
    const b = V3(0, 1.1, 0);
    addBeam(col, 'Furn_TelescopeLeg', 'woodDark', a, b, 0.05, 0.05);
  });
  fCyl(col, 'Furn_TelescopeMount', 'goldDark', base, 0.1, 0.16, 0, 1.15, 0, 8, 0.1);
  const tube = new THREE.CylinderGeometry(0.09, 0.07, 1.0, 10);
  col.add('Furn_TelescopeTube', 'gold', tube, base.clone().multiply(M4(0, 1.35, 0, 0, 0, Math.PI * 0.32)));
}

function fPottedPlant(col, base) {
  fCyl(col, 'Furn_Pot', 'stoneDark', base, 0.16, 0.4, 0, 0.2, 0, 10, 0.2);
  for (let i = 0; i < 5; i += 1) {
    const a = (Math.PI * 2 * i) / 5;
    addSphere(col, 'Furn_PlantLeaf', 'leaf', 0.2, (base.elements[12] + Math.cos(a) * 0.16),
      0.62 + (i % 2) * 0.08, (base.elements[14] + Math.sin(a) * 0.16), 8);
  }
}

function fCandleSet(col, base, y) {
  [-0.18, 0, 0.18].forEach((dx, i) => {
    fCyl(col, 'Furn_Candle', 'fabricCream', base, 0.03, 0.18 + i * 0.05, dx, y + 0.09 + i * 0.025, 0, 6, 0.03);
    addSphere(col, 'Furn_CandleFlame', 'glowLamp', 0.04, base.elements[12] + dx, y + 0.21 + i * 0.05, base.elements[14], 8);
  });
}

function buildFurnishings(col) {
  // ============================================================ F1
  // --- Great Hall
  fChandelier(col, 0, 6.3, 4.3, 1.05);
  fBench(col, M4(4.68, 0.02, 2.8, Math.PI / 2), 1.9);
  fBench(col, M4(4.68, 0.02, 6.5, Math.PI / 2), 1.9);
  fTable(col, M4(3.4, 0.02, 1.36, 0), 1.0, 0.5, 0.8, 'woodDark');
  fPottedPlant(col, M4(3.4, 0.02, 6.9));
  fPottedPlant(col, M4(3.4, 0.02, 2.4));
  addBanner(col, 'Hall_BannerE1', 5.32, 5.15, 1.8, 1.0, 2.3, -Math.PI / 2);
  addBanner(col, 'Hall_BannerE2', 5.32, 5.15, 6.4, 1.0, 2.3, -Math.PI / 2);
  fSconce(col, 5.32, 2.6, 2.6, -Math.PI / 2);
  fSconce(col, 5.32, 2.6, 5.8, -Math.PI / 2);

  // --- Dining Hall
  fTable(col, M4(0, 0.02, -2.2), 1.2, 3.6, 0.78, 'wood');
  // two seats on each long side, facing the table across its width
  [-1, 1].forEach((sx) => {
    [-3.2, -1.2].forEach((cz) => {
      fChair(col, M4(sx * 1.05, 0.02, cz, sx > 0 ? -Math.PI / 2 : Math.PI / 2), 'wood');
    });
  });
  // one head seat at each end of the table
  fChair(col, M4(0, 0.02, -4.35, 0), 'wood');
  fChair(col, M4(0, 0.02, -0.05, Math.PI), 'wood');
  fChandelier(col, 0, 3.0, -2.2, 0.8);
  fCandleSet(col, M4(0, 0.78, -2.2), 0.78);
  fFireplace(col, M4(-3.6, 0.02, -5.12, 0), 1.9);
  fTable(col, M4(-5.05, 0.02, -0.6, Math.PI / 2), 1.7, 0.5, 0.85, 'woodDark');
  fSconce(col, -1.2, 2.5, -5.28, 0);
  fSconce(col, 2.4, 2.5, -5.28, 0);

  // --- Storage (west wing F1)
  fShelf(col, M4(-11.05, 0.02, 3.0, Math.PI / 2), 2.2, 1.9, 0.34, 4, 1);
  fBarrel(col, M4(-10.4, 0.02, 1.7));
  fBarrel(col, M4(-9.6, 0.02, 1.7));
  fBarrel(col, M4(-10.0, 0.02, 2.5));
  fCrate(col, M4(-7.0, 0.02, 5.4), 0.8);
  fCrate(col, M4(-7.0, 0.80, 5.4), 0.7);
  fCrate(col, M4(-7.9, 0.02, 5.6), 0.7);
  fCrate(col, M4(-6.2, 0.02, 6.6), 0.6);
  fSconce(col, -5.66, 2.5, 5.0, -Math.PI / 2);

  // --- Pantry (west wing, behind the hall)
  fShelf(col, M4(-11.05, 0.02, -4.4, Math.PI / 2), 1.6, 1.9, 0.34, 4, 2);
  fShelf(col, M4(-11.05, 0.02, -2.6, Math.PI / 2), 1.6, 1.9, 0.34, 4, 0);
  fTable(col, M4(-8.6, 0.02, -4.4, 0), 1.8, 0.9, 0.85, 'wood');
  fBarrel(col, M4(-7.2, 0.02, -4.7));
  fBarrel(col, M4(-6.5, 0.02, -4.4));
  fCrate(col, M4(-6.6, 0.02, -2.6), 0.65);
  fCandleSet(col, M4(-8.6, 0.85, -4.4), 0.85);

  // --- Kitchen (east wing F1)
  fTable(col, M4(8.4, 0.02, 4.6, Math.PI / 2), 2.2, 1.0, 0.9, 'wood');
  fFireplace(col, M4(11.18, 0.02, 2.5, -Math.PI / 2), 2.0);
  fShelf(col, M4(5.95, 0.02, 2.8, Math.PI / 2), 2.0, 1.8, 0.34, 3, 3);
  fBarrel(col, M4(6.4, 0.02, 6.9));
  fBarrel(col, M4(7.2, 0.02, 7.0));
  // pot rack
  addBeam(col, 'Furn_PotRackBar', 'ironDark', V3(7.0, 2.5, 6.2), V3(9.6, 2.5, 6.2), 0.08, 0.08);
  [7.05, 9.55].forEach((hx) => {
    fCyl(col, 'Furn_PotRackHanger', 'ironDark', M4(hx, 0, 6.2), 0.03, 0.5, 0, 2.75, 0, 6, 0.03);
  });
  [7.6, 8.3, 9.0].forEach((px) => {
    fCyl(col, 'Furn_PotHook', 'ironDark', M4(px, 0, 6.2), 0.02, 0.28, 0, 2.36, 0, 5, 0.02);
    fCyl(col, 'Furn_Pot', 'ironDark', M4(px, 0, 6.2), 0.16, 0.18, 0, 2.12, 0, 10, 0.13);
  });
  fSconce(col, 5.66, 2.5, 5.6, Math.PI / 2);
  fPottedPlant(col, M4(10.6, 0.02, 4.8));

  // --- Parlor (east wing F1)
  fFireplace(col, M4(9.0, 0.02, -5.14, 0), 2.0);
  fRug(col, 9.0, -3.6, 3.2, 2.8, 0.021);
  fSofa(col, M4(9.0, 0.02, -2.9, Math.PI), 2.0, 'fabricBlue');
  fTable(col, M4(9.0, 0.02, -4.05, 0), 1.4, 0.7, 0.45, 'woodDark');
  fArmchair(col, M4(6.9, 0.02, -4.4, Math.PI / 2), 'fabricPurple');
  fArmchair(col, M4(10.92, 0.02, -4.2, -Math.PI / 2), 'fabricPurple');
  fSconce(col, 6.95, 2.5, -5.28, 0);

  // --- Rear corridor F1
  fBench(col, M4(-3.2, 0.02, -7.15), 2.0);
  fBench(col, M4(3.2, 0.02, -7.15), 2.0);
  fSconce(col, -6.4, 2.5, -7.38, 0);
  fSconce(col, 6.4, 2.5, -7.38, 0);

  // --- F1 tower rooms
  fBarrel(col, M4(-12.2, 0.02, 7.4));
  fCrate(col, M4(-13.3, 0.02, 7.8), 0.65);
  fShelf(col, M4(-13.2, 0.02, 9.6, -Math.PI / 2), 1.4, 1.7, 0.3, 3, 2);
  fTable(col, M4(12.0, 0.02, 7.6, Math.PI / 2), 1.1, 0.6, 0.78, 'woodDark');
  fStool(col, M4(11.2, 0.02, 7.9), 'wood');
  // weapon rack
  localBox(col, 'Furn_WeaponRack', 'woodDark', M4(13.5, 0.02, 9.3, -Math.PI / 2), -0.8, 0.8, 0.9, 1.9, -0.06, 0.06);
  [-0.5, 0, 0.5].forEach((dy) => {
    addBeam(col, 'Furn_Spear', 'ironDark', V3(13.42, 0.1, 9.3 + dy), V3(13.42, 2.35, 9.3 + dy), 0.045, 0.045);
  });
  fShelf(col, M4(-13.4, 0.02, -7.6, Math.PI / 2), 1.6, 1.7, 0.3, 3, 4);
  fCrate(col, M4(-13.0, 0.02, -9.6), 0.6);
  fCrate(col, M4(11.4, 0.02, -9.6), 0.7);
  fCrate(col, M4(13.4, 0.02, -7.4), 0.6);
  fBarrel(col, M4(12.2, 0.02, -9.4));

  // ============================================================ F2
  const y2 = LV1 + 0.02;
  // --- Library
  [2.4, 3.9, 5.4].forEach((pz, i) => fShelf(col, M4(-11.03, y2, pz, Math.PI / 2), 1.35, 2.5, 0.36, 5, i));
  [-9.3, -7.8].forEach((px, i) => fShelf(col, M4(px, y2, 7.15, 0), 1.35, 2.5, 0.36, 5, i + 2));
  fTable(col, M4(-8.4, y2, 4.0, Math.PI / 2), 1.0, 2.0, 0.78, 'wood');
  [-0.9, 0.9].forEach((dz) => {
    fChair(col, M4(-9.4, y2, 4.0 + dz, -Math.PI / 2), 'wood');
    fChair(col, M4(-7.4, y2, 4.0 + dz, Math.PI / 2), 'wood');
  });
  fRug(col, -8.4, 4.0, 3.1, 3.4, LV1 + 0.021);
  fChandelier(col, -8.4, 6.3, 4.0, 0.75);
  // ladder
  addBeam(col, 'Furn_LadderRail', 'wood', V3(-10.55, y2, 2.6), V3(-10.5, y2 + 2.5, 2.6), 0.06, 0.06);
  addBeam(col, 'Furn_LadderRail', 'wood', V3(-10.55, y2, 3.2), V3(-10.5, y2 + 2.5, 3.2), 0.06, 0.06);
  for (let i = 0; i < 6; i += 1) {
    const yy = y2 + 0.3 + i * 0.4;
    addBeam(col, 'Furn_LadderRung', 'wood', V3(-10.53, yy, 2.6), V3(-10.53, yy, 3.2), 0.04, 0.04);
  }
  fSconce(col, -6.6, LV1 + 2.5, 1.18, Math.PI);
  fPottedPlant(col, M4(-6.0, y2, 6.9));

  // --- Royal bedroom
  fBed(col, M4(10.0, y2, 3.6, -Math.PI / 2), 1.9, 2.2, true);
  fRug(col, 8.8, 3.6, 3.0, 2.8, LV1 + 0.021);
  [-1, 1].forEach((s) => {
    fTable(col, M4(10.95, y2, 3.6 + s * 1.15, 0), 0.45, 0.45, 0.55, 'woodDark');
    fCandleSet(col, M4(10.95, y2 + 0.56, 3.6 + s * 1.15), 0.55);
  });
  fWardrobe(col, M4(6.05, y2, 6.6, Math.PI / 2), 1.8, 2.3, 0.62);
  fTable(col, M4(6.1, y2, 2.1, -Math.PI / 2), 0.5, 1.1, 0.8, 'wood');
  fChair(col, M4(6.9, y2, 2.1, Math.PI / 2), 'wood');
  fChandelier(col, 8.6, 6.3, 4.6, 0.8);
  fSconce(col, 6.9, LV1 + 2.5, 1.18, Math.PI);
  // curtains on the balcony door
  localBox(col, 'Furn_Curtain', 'fabricPurple', M4(11.6, 0, 5.8), -0.06, 0.06, LV1 + 0.2, LV1 + 2.3, -0.7, -0.45);
  localBox(col, 'Furn_Curtain', 'fabricPurple', M4(11.6, 0, 5.8), -0.06, 0.06, LV1 + 0.2, LV1 + 2.3, 0.45, 0.7);

  // --- Study (west wing F2)
  fTable(col, M4(-10.55, y2, -3.4, Math.PI / 2), 0.9, 1.8, 0.78, 'woodDark');
  fChair(col, M4(-9.6, y2, -3.4, Math.PI / 2), 'wood');
  [-10.2, -8.75].forEach((px, i) => fShelf(col, M4(px, y2, -5.14, 0), 1.3, 2.3, 0.34, 4, i + 1));
  fArmchair(col, M4(-7.0, y2, -2.2, Math.PI * 0.85), 'fabricPurple');
  fTable(col, M4(-7.9, y2, -1.7, 0), 0.5, 0.5, 0.5, 'woodDark');
  fRug(col, -8.6, -3.0, 2.8, 2.6, LV1 + 0.021);
  fSconce(col, -7.4, LV1 + 2.5, -1.18, 0);

  // --- Guest bedroom (F2 centre west)
  fBed(col, M4(-3.35, y2, -4.3, 0), 1.5, 2.0, false);
  fTable(col, M4(-4.55, y2, -4.95, 0), 0.4, 0.4, 0.55, 'woodDark');
  fWardrobe(col, M4(-1.55, y2, -2.3, -Math.PI / 2), 1.4, 2.1, 0.58);
  fRug(col, -3.35, -3.4, 2.2, 2.4, LV1 + 0.021);
  fSconce(col, -2.6, LV1 + 2.5, -1.18, 0);

  // --- Bedroom 3 (F2 centre east)
  fBed(col, M4(3.35, y2, -4.3, 0), 1.5, 2.0, false);
  fTable(col, M4(4.55, y2, -4.95, 0), 0.4, 0.4, 0.55, 'woodDark');
  fWardrobe(col, M4(5.14, y2, -2.4, Math.PI / 2), 1.3, 2.1, 0.55);
  fRug(col, 3.35, -3.4, 2.2, 2.4, LV1 + 0.021);
  fSconce(col, 2.6, LV1 + 2.5, -1.18, 0);

  // --- Parlor F2 (north east)
  fFireplace(col, M4(8.6, y2, -5.16, 0), 2.0);
  fRug(col, 8.6, -3.4, 3.4, 3.0, LV1 + 0.021);
  fSofa(col, M4(8.6, y2, -2.55, Math.PI), 2.0, 'fabricBlue');
  fTable(col, M4(8.6, y2, -3.7, 0), 1.5, 0.75, 0.45, 'woodDark');
  fArmchair(col, M4(6.6, y2, -3.7, Math.PI / 2), 'fabricPurple');
  fArmchair(col, M4(10.6, y2, -3.7, -Math.PI / 2), 'fabricPurple');
  fSconce(col, 6.5, LV1 + 2.5, -1.18, 0);

  // --- Rear corridor + link F2
  fBench(col, M4(-3.6, y2, -7.15), 1.9);
  fBench(col, M4(3.6, y2, -7.15), 1.9);
  fSconce(col, -6.4, LV1 + 2.5, -7.38, 0);
  fSconce(col, 6.4, LV1 + 2.5, -7.38, 0);
  fPottedPlant(col, M4(-1.9, y2, -1.6));
  fPottedPlant(col, M4(1.9, y2, -1.6));

  // --- F2 tower rooms
  fTable(col, M4(-12.1, y2, 9.8, Math.PI), 1.0, 0.6, 0.78, 'woodDark');
  fChair(col, M4(-12.1, y2, 8.9, 0), 'wood');
  fShelf(col, M4(-13.5, y2, 9.4, -Math.PI / 2), 1.2, 1.9, 0.3, 3, 5);
  fArmchair(col, M4(12.6, y2, 9.9, Math.PI), 'fabricPurple');
  fTable(col, M4(12.6, y2, 8.9, 0), 0.45, 0.45, 0.5, 'woodDark');
  fRug(col, 12.6, 9.2, 1.9, 1.9, LV1 + 0.021);
  fChest(col, M4(-12.6, y2, -9.9, 0), 1.1);
  fSconce(col, 10.6, LV1 + 2.5, -7.38, 0);

  // ============================================================ F3
  const y3 = LV2 + 0.02;
  // --- Master bedroom
  fBed(col, M4(-8.6, y3, 3.0, 0), 2.4, 2.4, true);
  fRug(col, -8.6, 3.2, 3.6, 3.0, LV2 + 0.021);
  [-1, 1].forEach((s) => {
    fTable(col, M4(-8.6 + s * 1.5, y3, 1.6, 0), 0.45, 0.45, 0.55, 'woodDark');
    fCandleSet(col, M4(-8.6 + s * 1.5, y3 + 0.56, 1.6), 0.55);
  });
  fFireplace(col, M4(-11.2, y3, 4.9, Math.PI / 2), 1.8);
  fArmchair(col, M4(-9.8, y3, 5.2, -Math.PI / 2), 'fabricPurple');
  fArmchair(col, M4(-7.0, y3, 5.3, -Math.PI * 0.75), 'fabricPurple');
  fTable(col, M4(-6.1, y3, 6.3, Math.PI / 2), 1.1, 0.6, 0.8, 'wood');
  fChair(col, M4(-6.1, y3, 5.55, 0), 'wood');
  fWardrobe(col, M4(-1.62, y3, 2.4, -Math.PI / 2), 1.7, 2.3, 0.6);
  fChandelier(col, -6.2, 9.6, 3.8, 0.85);
  fSconce(col, -2.6, LV2 + 2.5, 1.18, Math.PI);
  fPottedPlant(col, M4(-2.6, y3, 6.6));

  // --- Drawing room
  fFireplace(col, M4(11.2, y3, 2.4, -Math.PI / 2), 1.9);
  fRug(col, 7.8, 4.4, 4.0, 3.4, LV2 + 0.021);
  fSofa(col, M4(6.4, y3, 4.4, Math.PI / 2), 2.0, 'fabricBlue');
  fSofa(col, M4(9.2, y3, 4.4, -Math.PI / 2), 2.0, 'fabricBlue');
  fTable(col, M4(7.8, y3, 4.4, 0), 1.5, 0.8, 0.45, 'woodDark');
  fArmchair(col, M4(7.8, y3, 2.6, 0), 'fabricPurple');
  fArmchair(col, M4(7.8, y3, 6.2, Math.PI), 'fabricPurple');
  fTable(col, M4(2.2, y3, 2.1, Math.PI / 2), 1.9, 0.55, 0.85, 'woodDark');
  fChandelier(col, 7.6, 9.6, 4.4, 0.9);
  fSconce(col, 2.3, LV2 + 2.5, 3.0, Math.PI / 2);
  fPottedPlant(col, M4(2.4, y3, 6.8));

  // --- Bedroom 2 (F3 north west)
  fBed(col, M4(-8.6, y3, -4.2, 0), 1.6, 2.0, false);
  fTable(col, M4(-7.4, y3, -4.9, 0), 0.4, 0.4, 0.55, 'woodDark');
  fWardrobe(col, M4(-5.94, y3, -2.5, Math.PI / 2), 1.4, 2.2, 0.55);
  fRug(col, -8.6, -3.2, 2.4, 2.4, LV2 + 0.021);
  fSconce(col, -10.0, LV2 + 2.5, -1.18, 0);

  // --- Closet
  fWardrobe(col, M4(-4.9, y3, -5.1, 0), 1.8, 2.3, 0.6);
  fWardrobe(col, M4(-2.6, y3, -5.1, 0), 1.6, 2.3, 0.6);
  fChest(col, M4(-3.9, y3, -2.1, 0), 1.2);
  fStool(col, M4(-2.0, y3, -2.6), 'wood');

  // --- Observatory study
  fTable(col, M4(4.8, y3, -3.6, 0), 2.0, 1.0, 0.8, 'wood');
  fChair(col, M4(3.8, y3, -2.7, Math.PI), 'wood');
  fChair(col, M4(5.8, y3, -2.7, Math.PI), 'wood');
  [2.6, 5.0].forEach((px, i) => fShelf(col, M4(px, y3, -5.14, 0), 1.3, 2.3, 0.34, 4, i + 2));
  fTelescope(col, M4(9.9, y3, -2.6, -Math.PI * 0.2));
  fArmchair(col, M4(7.6, y3, -4.4, Math.PI * 0.7), 'fabricPurple');
  fRug(col, 6.4, -3.4, 3.2, 2.8, LV2 + 0.021);
  fSconce(col, 8.6, LV2 + 2.5, -1.18, 0);

  // --- F3 corridors
  fBench(col, M4(-4.6, y3, -7.15), 1.9);
  fBench(col, M4(4.6, y3, -7.15), 1.9);
  fSconce(col, -1.66, LV2 + 2.5, 3.4, -Math.PI / 2);
  fSconce(col, 1.66, LV2 + 2.5, 6.0, Math.PI / 2);
  fPottedPlant(col, M4(-0.8, y3, 6.9));
  fChest(col, M4(-12.0, y3, -9.9, 0), 1.0);
  fSconce(col, 10.6, LV2 + 2.5, -7.38, 0);
  // F3 front-left tower room (reached from the master bedroom)
  fArmchair(col, M4(-12.6, y3, 10.2, Math.PI), 'fabricPurple');
  fTable(col, M4(-13.3, y3, 9.2, Math.PI / 2), 0.5, 0.5, 0.5, 'woodDark');
  fRug(col, -12.6, 9.6, 1.9, 1.9, LV2 + 0.021);
  fShelf(col, M4(-14.0, y3, 8.6, -Math.PI / 2), 1.2, 1.9, 0.3, 3, 3);

  // ============================================================ F4 terrace
  fBench(col, M4(-6.4, LV3 + 0.02, 7.1, Math.PI), 2.0);
  fBench(col, M4(6.4, LV3 + 0.02, 7.1, Math.PI), 2.0);
  fTable(col, M4(0, LV3 + 0.02, 7.1, 0), 1.2, 0.6, 0.78, 'wood');
  fCandleSet(col, M4(0, LV3 + 0.8, 7.1), 0.8);
  fPottedPlant(col, M4(-9.8, LV3 + 0.02, 5.6));
  fPottedPlant(col, M4(9.8, LV3 + 0.02, 5.6));
}

// ---------------------------------------------------------------- factory

let THREE_RUNTIME = null;

function build(moduleRoot, runtime) {
  const T = (runtime && runtime.THREE) || THREE_RUNTIME || THREE;
  if (!T) throw new Error('three runtime not available');
  THREE_RUNTIME = T;

  if (runtime && runtime.helpers && typeof runtime.helpers.clearGroup === 'function') {
    runtime.helpers.clearGroup(moduleRoot);
  }

  const materials = createMaterials();
  const col = createCollector(materials);

  buildKeepShell(col);
  buildSlabs(col);
  buildInterior_F1(col);
  buildInterior_F2(col);
  buildInterior_F3(col);
  TOWERS.forEach((tower) => buildTower(col, tower));
  buildGrandStair(col);
  buildSpiral(col, SPIRAL_BR);
  buildSpiral(col, SPIRAL_FR);
  buildPorch(col);
  buildBalconies(col);
  buildRoof(col);
  buildTerrace(col);
  buildFurnishings(col);

  const root = new T.Group();
  root.name = 'FairyCastle';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const structure = new T.Group();
  structure.name = 'Structure';
  root.add(structure);
  const count = col.flush(structure, runtime && runtime.logger && runtime.logger.info
    ? (msg) => runtime.logger.info(msg)
    : null);

  if (runtime && runtime.logger && typeof runtime.logger.info === 'function') {
    runtime.logger.info('fairy castle built with ' + count + ' merged meshes');
  }
}

module.exports = function previewModule(moduleRoot, runtime) {
  build(moduleRoot, runtime || {});
};



















