/*
 * ç«¥è¯åŸŽå ¡ä¾§ç¿¼ï¼ˆåŸŽå¢™æ¨¡å—ï¼‰ â€” å‡ ä½•æ¨¡åž‹
 *
 * ASSET_BRIEF
 * å¤–å½¢ï¼šé•¿å‘çŸ©å½¢åŸŽå¢™ä½“é‡ï¼Œ14.0(X) x 6.6(Z) x 5.05(Y)ï¼›æµ…ç±³ç™½ç¢çŸ³å¢™é¢ï¼Œåœ†æ¶¦è½¬è§’å£æŸ±ï¼Œ
 *       ä¸‰è”å“¥ç‰¹å°–æ‹±çª—ï¼Œå®Œæ•´åŸŽåž› + å¯è¡Œèµ°æ­¥é“ï¼›+X çŸ­è¾¹ä¸ºæ‹±å½¢å…¥å£ã€‚
 * éƒ¨ä»¶ï¼š
 *   stoneShell      å¤–å¢™ï¼ˆçœŸå®žç©¿é€æ´žå£ï¼‰ã€å‹’è„šã€è…°çº¿ã€è½¬è§’å£æŸ±ã€æ‰˜çŸ³ã€åŸŽåž›
 *   walkwayDeck     3.60 æ ‡é«˜æ­¥é“æ¥¼æ¿ + æ¥¼æ¢¯äº•æ´žå£ + çŸ³æ æ¿
 *   windowBays      å°–æ‹±çª—ï¼ˆçŸ³å¥— + ç«–æ£‚ + åŒå¶çª—èŠ± + é“…æ¡æš–çŽ»ç’ƒ + å†…å¤–çª—å°ï¼‰
 *   archEntrance    +X æ‹±å½¢å…¥å£ï¼ˆä¸¤çº§çŸ³å¥— + æ‹±å¿ƒçŸ³ + è“ç°çŸ³æ¿æŠ«æªï¼‰
 *   stairFlights    åŒè·‘æŠ˜è¿”çŸ³æ¢¯ï¼šçº§é«˜ 0.15ã€è¸é¢ 0.32ã€11+11 çº§ã€å¹³å° 1.80
 *   guardRails      æ¢¯æ®µçŸ³æ æ¿ã€æ¥¼æ¢¯äº•æ æ¿
 *   hallInterior    çŸ³æ¿åœ°é¢ã€è‚‹æ‹±é¡¶ã€ç¯çƒ›ã€æ——å¸œã€é•¿æ¡Œé•¿å‡³ã€æ¡¶ç®±
 * æè´¨è§’è‰²ï¼šæµ…ç±³ç™½çŸ³ç°å²©ï¼ˆä¸»ï¼‰ã€è±¡ç‰™ç™½çŸ³æ¡†ï¼ˆæ¬¡ï¼‰ã€æš–ç°çŸ³æ¿åœ°ã€æ·±æ©¡æœ¨ã€è“ç°çŸ³æ¿ç“¦ã€
 *           æ·±é“ã€æ——å¸œè“é‡‘ã€æš–é»„çŽ»ç’ƒä¸Žçƒ›ç„°
 * æœå‘ï¼š+Z ä¸ºçª—ç«‹é¢ï¼Œ+X ä¸ºå…¥å£ï¼ŒY å‘ä¸Šï¼Œå…¥å£å®Œæˆé¢å±€éƒ¨ Y = 0
 */
module.exports = function (root, runtime) {
  const THREE = (runtime && runtime.THREE) || require('three');

  if (runtime && runtime.helpers && typeof runtime.helpers.clearGroup === 'function') {
    runtime.helpers.clearGroup(root);
  } else {
    while (root.children.length) root.remove(root.children[0]);
  }

  const ASSET_BRIEF = {
    object: 'fairytale castle wall wing, enterable with internal stair to wall-walk',
    silhouette: 'long rectangular stone wall block; rounded corner buttress pilasters; crenellated parapet on a walkable deck',
    parts: [
      { name: 'stoneShell', role: 'main mass and enclosure', shape: 'ashlar walls with real pointed-arch openings, plinth, string course, corbel table', material: 'limestone' },
      { name: 'walkwayDeck', role: 'walkable defensive walkway', shape: 'stone slab deck at 3.60 with stair well opening and stone balustrade', material: 'limestoneTrim' },
      { name: 'windowBays', role: 'gothic identity', shape: 'pointed-arch windows with moulded surrounds, mullion, twin tracery lights, leaded warm glass', material: 'limestoneTrimGlass' },
      { name: 'archEntrance', role: 'enterable side entrance', shape: 'pointed arch opening on +X short wall with stepped surround, keystone, slate pent roof', material: 'limestoneTrimSlate' },
      { name: 'stairFlights', role: 'vertical circulation', shape: 'two stone flights of 11 treads each, rise 0.15 / run 0.32, mid landing at 1.80, top landing at 3.60', material: 'limestoneTrim' },
      { name: 'guardRails', role: 'fall protection', shape: 'stepped masonry balustrade between flights, sloped stair rail, stair-well parapet', material: 'limestoneTrim' },
      { name: 'hallInterior', role: 'usable interior', shape: 'flagstone floor, ribbed stone ceiling, chandelier, banners, long oak table, benches, barrels, crates', material: 'mixed' },
    ],
    materialRoles: {
      limestone: 'pale ivory ashlar wall surface, coarse-cut blocks, tight grey joints',
      limestoneTrim: 'smoother ivory dressed stone for frames, copings, rails, steps',
      flagstone: 'warm grey interior floor slabs',
      oak: 'dark structural timber and furniture',
      slate: 'blue-grey shingle entrance pent roof',
      iron: 'dark wrought iron fixtures',
      banner: 'deep blue cloth with gold heraldic lily ornament',
      glass: 'warm leaded glass with soft interior glow',
    },
    detailBudget: {
      must: ['real pointed-arch window openings', 'real enterable arch entrance', 'crenellated walkable parapet', 'continuous stone stair to the walkway', 'stone balustrades at every drop', 'ribbed ceiling and warm lighting fixtures'],
      optional: ['corbel table under parapet', 'quoin blocks on corners', 'small props on table'],
    },
  };
  root.userData.assetBrief = ASSET_BRIEF;

  // ---------------------------------------------------------------- constants
  const HALF_L = 7.0;
  const HALF_D = 3.3;
  const WALL_T = 0.62;
  const INNER_X = HALF_L - WALL_T; // 6.38
  const INNER_Z = HALF_D - WALL_T; // 2.68
  const BASE_TOP = 0.35;
  const CEIL_Y = 3.32;
  const DECK_Y = 3.60;
  const PARAPET_TOP = 4.45;
  const MERLON_TOP = 5.05;
  const STEP_RISE = 0.15;
  const STEP_RUN = 0.32;

  const STAIR_X_TOP = -1.15;
  const STAIR_X_END = -4.67;
  const STAIR_X_LANDING = -INNER_X;
  const FLIGHT_A_Z0 = -1.46;
  const FLIGHT_A_Z1 = -0.46;
  const FLIGHT_B_Z0 = -INNER_Z;
  const FLIGHT_B_Z1 = -1.68;
  const LANDING_Y = 1.80;
  const WELL_X0 = -INNER_X;
  const WELL_X1 = STAIR_X_TOP;
  const WELL_Z0 = -INNER_Z;
  const WELL_Z1 = -0.30;

  const UV_WALL = [1 / 3.6, 1 / 2.0];
  const UV_TRIM = [1 / 2.6, 1 / 1.6];
  const UV_FLOOR = [1 / 2.4, 1 / 2.4];
  const UV_WOOD = [1 / 1.8, 1 / 1.8];
  const UV_SLATE = [1 / 0.55, 1 / 0.55];

  // ---------------------------------------------------------------- helpers
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function random() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context is required');
    return { canvas, context };
  }

  function canvasTexture(canvas) {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
  }

  function toHex(r, g, b) {
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + clamp(r) + clamp(g) + clamp(b);
  }

  // ---------------------------------------------------------------- textures
  function makeAshlarTexture(options) {
    const cfg = options || {};
    const size = 512;
    const { canvas, context } = makeCanvas(size, size);
    const rows = cfg.rows || 5;
    const cols = cfg.cols || 4;
    const base = cfg.base || [233, 226, 211];
    const joint = cfg.joint || [163, 154, 139];
    const random = mulberry32(cfg.seed || 7);
    const rowH = size / rows;
    const colW = size / cols;
    const jointPx = cfg.jointPx || 3;

    context.fillStyle = toHex(joint[0], joint[1], joint[2]);
    context.fillRect(0, 0, size, size);

    for (let r = 0; r < rows; r += 1) {
      const offset = (r % 2) * colW * 0.5;
      for (let c = -1; c <= cols; c += 1) {
        const x = c * colW + offset;
        const y = r * rowH;
        const tint = (random() - 0.5) * (cfg.variance || 14);
        const warm = (random() - 0.5) * 5;
        context.fillStyle = toHex(base[0] + tint + warm, base[1] + tint, base[2] + tint - warm * 0.5);
        context.fillRect(x + jointPx * 0.5, y + jointPx * 0.5, colW - jointPx, rowH - jointPx);
        context.fillStyle = 'rgba(255,255,255,0.12)';
        context.fillRect(x + jointPx, y + jointPx, colW - jointPx * 2, 2);
        context.fillStyle = 'rgba(90,80,66,0.18)';
        context.fillRect(x + jointPx, y + rowH - jointPx - 3, colW - jointPx * 2, 3);
        const marks = cfg.marks || 22;
        for (let m = 0; m < marks; m += 1) {
          const mx = x + jointPx + random() * (colW - jointPx * 2);
          const my = y + jointPx + random() * (rowH - jointPx * 2);
          context.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(120,110,95,0.10)';
          context.beginPath();
          context.arc(mx, my, 1 + random() * 4, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
    for (let s = 0; s < 26; s += 1) {
      const sx = random() * size;
      const sy = random() * size;
      const radius = 6 + random() * 22;
      const grad = context.createRadialGradient(sx, sy, 0, sx, sy, radius);
      grad.addColorStop(0, 'rgba(150,138,116,0.09)');
      grad.addColorStop(1, 'rgba(150,138,116,0)');
      context.fillStyle = grad;
      context.beginPath();
      context.arc(sx, sy, radius, 0, Math.PI * 2);
      context.fill();
    }
    return canvas;
  }

  function makeFlagstoneTexture() {
    const size = 512;
    const { canvas, context } = makeCanvas(size, size);
    const random = mulberry32(31);
    context.fillStyle = '#9a9080';
    context.fillRect(0, 0, size, size);
    const cells = [
      [0, 0, 0.4, 0.34], [0.4, 0, 0.3, 0.34], [0.7, 0, 0.3, 0.34],
      [0, 0.34, 0.22, 0.36], [0.22, 0.34, 0.48, 0.36], [0.7, 0.34, 0.3, 0.36],
      [0, 0.7, 0.52, 0.3], [0.52, 0.7, 0.24, 0.3], [0.76, 0.7, 0.24, 0.3],
    ];
    cells.forEach((cell, index) => {
      const x = cell[0] * size;
      const y = cell[1] * size;
      const w = cell[2] * size;
      const h = cell[3] * size;
      const tint = (random() - 0.5) * 16;
      context.fillStyle = toHex(186 + tint, 177 + tint, 162 + tint);
      context.fillRect(x + 2, y + 2, w - 4, h - 4);
      context.fillStyle = 'rgba(255,255,255,0.10)';
      context.fillRect(x + 3, y + 3, w - 6, 2);
      context.fillStyle = 'rgba(70,62,50,0.14)';
      context.fillRect(x + 3, y + h - 5, w - 6, 3);
      for (let m = 0; m < 40; m += 1) {
        context.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(90,80,66,0.06)';
        context.beginPath();
        context.arc(x + random() * w, y + random() * h, 1 + random() * 5, 0, Math.PI * 2);
        context.fill();
      }
      if (index === 3) {
        context.strokeStyle = 'rgba(90,80,66,0.16)';
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(x + w * 0.2, y + h * 0.2);
        context.lineTo(x + w * 0.5, y + h * 0.5);
        context.lineTo(x + w * 0.42, y + h * 0.86);
        context.stroke();
      }
    });
    return canvas;
  }

  function makeWoodTexture() {
    const size = 512;
    const { canvas, context } = makeCanvas(size, size);
    const random = mulberry32(53);
    context.fillStyle = toHex(104, 74, 51);
    context.fillRect(0, 0, size, size);
    for (let i = 0; i < 96; i += 1) {
      const y = random() * size;
      const amp = 1 + random() * 5;
      context.strokeStyle = random() > 0.45 ? 'rgba(58,38,24,0.30)' : 'rgba(150,112,80,0.22)';
      context.lineWidth = 0.8 + random() * 2.2;
      context.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const yy = y + Math.sin((x / size) * Math.PI * 2 * (1 + random() * 0.4)) * amp;
        if (x === 0) context.moveTo(x, yy);
        else context.lineTo(x, yy);
      }
      context.stroke();
    }
    for (let i = 0; i < 8; i += 1) {
      context.strokeStyle = 'rgba(52,34,21,0.35)';
      context.lineWidth = 1.4;
      context.beginPath();
      context.ellipse(random() * size, random() * size, 3 + random() * 6, 8 + random() * 12, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = 'rgba(255,235,205,0.06)';
    context.fillRect(0, 0, size, size);
    return canvas;
  }

  function makeSlateTexture() {
    const size = 512;
    const { canvas, context } = makeCanvas(size, size);
    const random = mulberry32(71);
    context.fillStyle = '#4d565f';
    context.fillRect(0, 0, size, size);
    const rows = 7;
    const rowH = size / rows;
    const tileW = size / 6;
    for (let r = 0; r < rows; r += 1) {
      const offset = (r % 2) * tileW * 0.5;
      for (let c = -1; c <= 6; c += 1) {
        const x = c * tileW + offset;
        const y = r * rowH;
        const tint = (random() - 0.5) * 20;
        context.fillStyle = toHex(104 + tint, 114 + tint, 124 + tint);
        context.beginPath();
        context.moveTo(x + 2, y + rowH);
        context.lineTo(x + 2, y + 5);
        context.quadraticCurveTo(x + tileW * 0.5, y - 3, x + tileW - 2, y + 5);
        context.lineTo(x + tileW - 2, y + rowH);
        context.closePath();
        context.fill();
        context.strokeStyle = 'rgba(38,44,50,0.55)';
        context.lineWidth = 1.6;
        context.stroke();
        context.fillStyle = 'rgba(255,255,255,0.07)';
        context.fillRect(x + 4, y + 6, tileW - 8, 2);
      }
    }
    return canvas;
  }

  function makeBannerTexture() {
    const w = 160;
    const h = 320;
    const { canvas, context } = makeCanvas(w, h);
    context.fillStyle = '#2c4168';
    context.fillRect(0, 0, w, h);
    const grad = context.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(10,20,40,0.30)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(10,20,40,0.30)');
    context.fillStyle = grad;
    context.fillRect(0, 0, w, h);
    context.strokeStyle = '#c6a055';
    context.lineWidth = 7;
    context.strokeRect(10, 10, w - 20, h - 20);
    context.lineWidth = 2;
    context.strokeRect(19, 19, w - 38, h - 38);

    // heraldic lily ornament (no cross, no religious emblem)
    const cx = w / 2;
    const cy = h * 0.42;
    context.fillStyle = '#c6a055';
    context.beginPath();
    context.ellipse(cx, cy - 26, 13, 34, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(cx - 30, cy - 2, 11, 28, -0.7, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(cx + 30, cy - 2, 11, 28, 0.7, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(cx, cy + 30, 34, 15, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(cx - 5, cy + 32, 10, 44);
    context.beginPath();
    context.ellipse(cx - 16, cy + 82, 14, 9, 0.5, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(cx + 16, cy + 82, 14, 9, -0.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(20,30,52,0.55)';
    context.beginPath();
    context.moveTo(0, h - 34);
    context.lineTo(w / 2, h - 8);
    context.lineTo(w, h - 34);
    context.lineTo(w, h);
    context.lineTo(0, h);
    context.closePath();
    context.fill();
    return canvas;
  }

  function makeGlassTexture() {
    const size = 256;
    const { canvas, context } = makeCanvas(size, size);
    const grad = context.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#f7e4b4');
    grad.addColorStop(0.55, '#f0cf92');
    grad.addColorStop(1, '#d9b071');
    context.fillStyle = grad;
    context.fillRect(0, 0, size, size);
    context.strokeStyle = 'rgba(70,58,40,0.75)';
    context.lineWidth = 3;
    const step = 32;
    for (let i = -size; i < size * 2; i += step) {
      context.beginPath();
      context.moveTo(i, 0);
      context.lineTo(i + size, size);
      context.stroke();
      context.beginPath();
      context.moveTo(i + size, 0);
      context.lineTo(i, size);
      context.stroke();
    }
    return canvas;
  }

  function makeRugTexture() {
    const w = 256;
    const h = 176;
    const { canvas, context } = makeCanvas(w, h);
    context.fillStyle = '#7a3430';
    context.fillRect(0, 0, w, h);
    context.strokeStyle = '#c6a055';
    context.lineWidth = 9;
    context.strokeRect(9, 9, w - 18, h - 18);
    context.strokeStyle = '#e0c489';
    context.lineWidth = 3;
    context.strokeRect(20, 20, w - 40, h - 40);
    context.strokeStyle = 'rgba(198,160,85,0.85)';
    context.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const cx = 46 + i * 41;
      const cy = h / 2;
      context.beginPath();
      context.moveTo(cx, cy - 22);
      context.lineTo(cx + 15, cy);
      context.lineTo(cx, cy + 22);
      context.lineTo(cx - 15, cy);
      context.closePath();
      context.stroke();
    }
    const random = mulberry32(91);
    for (let i = 0; i < 260; i += 1) {
      context.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
      context.fillRect(random() * w, random() * h, 2, 2);
    }
    return canvas;
  }

  const texWall = canvasTexture(makeAshlarTexture({ seed: 7, rows: 5, cols: 4 }));
  const texTrim = canvasTexture(makeAshlarTexture({ seed: 23, rows: 6, cols: 4, base: [242, 236, 224], joint: [196, 188, 173], variance: 8, jointPx: 2, marks: 12 }));
  const texFloor = canvasTexture(makeFlagstoneTexture());
  const texWood = canvasTexture(makeWoodTexture());
  const texSlate = canvasTexture(makeSlateTexture());
  const texBanner = canvasTexture(makeBannerTexture());
  const texGlass = canvasTexture(makeGlassTexture());
  const texRug = canvasTexture(makeRugTexture());

  // ---------------------------------------------------------------- materials
  const mats = {
    wall: new THREE.MeshStandardMaterial({ map: texWall, color: 0xe4dbcb, roughness: 0.92, metalness: 0.0 }),
    trim: new THREE.MeshStandardMaterial({ map: texTrim, color: 0xf6f1e8, roughness: 0.84, metalness: 0.0 }),
    floor: new THREE.MeshStandardMaterial({ map: texFloor, color: 0xc9c0b1, roughness: 0.9, metalness: 0.0 }),
    step: new THREE.MeshStandardMaterial({ map: texTrim, color: 0xe0d7c7, roughness: 0.8, metalness: 0.0 }),
    rib: new THREE.MeshStandardMaterial({ map: texTrim, color: 0xd9cfbe, roughness: 0.88, metalness: 0.0 }),
    oak: new THREE.MeshStandardMaterial({ map: texWood, color: 0xffffff, roughness: 0.72, metalness: 0.0 }),
    oakDark: new THREE.MeshStandardMaterial({ map: texWood, color: 0xb59a86, roughness: 0.76, metalness: 0.0 }),
    slate: new THREE.MeshStandardMaterial({ map: texSlate, color: 0xffffff, roughness: 0.7, metalness: 0.02 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x3b3b40, roughness: 0.45, metalness: 0.85 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc6a055, roughness: 0.32, metalness: 0.9 }),
    banner: new THREE.MeshStandardMaterial({ map: texBanner, color: 0xffffff, roughness: 0.88, metalness: 0.0 }),
    glass: new THREE.MeshStandardMaterial({
      map: texGlass,
      color: 0xffffff,
      roughness: 0.32,
      metalness: 0.0,
      emissive: 0xd6a061,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.86,
    }),
    wax: new THREE.MeshStandardMaterial({ color: 0xf1e6d2, roughness: 0.7, metalness: 0.0 }),
    flame: new THREE.MeshStandardMaterial({ color: 0xffd79a, emissive: 0xffb257, emissiveIntensity: 2.4, roughness: 0.5 }),
    rug: new THREE.MeshStandardMaterial({ map: texRug, color: 0xb0a49b, roughness: 0.95, metalness: 0.0 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xb9a891, roughness: 0.62, metalness: 0.0 }),
  };

  // ---------------------------------------------------------------- mesh utils
  function planarUV(geometry, su, sv) {
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    if (!position || !normal) return;
    const uv = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i += 1) {
      const nx = Math.abs(normal.getX(i));
      const ny = Math.abs(normal.getY(i));
      const nz = Math.abs(normal.getZ(i));
      let u;
      let v;
      if (nz >= nx && nz >= ny) {
        u = position.getX(i);
        v = position.getY(i);
      } else if (nx >= ny) {
        u = position.getZ(i);
        v = position.getY(i);
      } else {
        u = position.getX(i);
        v = position.getZ(i);
      }
      uv[i * 2] = u * su;
      uv[i * 2 + 1] = v * sv;
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }

  function addMesh(parent, name, geometry, material, uv) {
    if (uv) planarUV(geometry, uv[0], uv[1]);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }

  function boxRange(parent, name, x0, x1, y0, y1, z0, z1, material, uv) {
    const geometry = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    geometry.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return addMesh(parent, name, geometry, material, uv);
  }

  function boxCentered(parent, name, w, h, d, cx, cy, cz, material, uv) {
    return boxRange(parent, name, cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, cz - d / 2, cz + d / 2, material, uv);
  }

  function cylinder(parent, name, radiusTop, radiusBottom, height, cx, cy, cz, material, segments, uv) {
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments || 20, 1);
    geometry.translate(cx, cy, cz);
    return addMesh(parent, name, geometry, material, uv);
  }

  function archPoints(halfW, springH, rise, bottomY, seg) {
    const count = seg || 14;
    const c = (rise * rise - halfW * halfW) / (2 * halfW);
    const radius = halfW + c;
    if (!(radius > 0)) throw new Error('arch radius must be positive');
    const apexAngle = Math.atan2(rise, c);
    const points = [[-halfW, bottomY], [-halfW, springH]];
    for (let i = count; i >= 1; i -= 1) {
      const angle = (apexAngle * i) / count;
      points.push([-(-c + radius * Math.cos(angle)), springH + radius * Math.sin(angle)]);
    }
    for (let i = count - 1; i >= 0; i -= 1) {
      const angle = (apexAngle * i) / count;
      points.push([-c + radius * Math.cos(angle), springH + radius * Math.sin(angle)]);
    }
    points.push([halfW, bottomY]);
    return points;
  }

  function pathFromPoints(points, offsetX) {
    const path = new THREE.Path();
    const dx = offsetX || 0;
    points.forEach((point, index) => {
      if (index === 0) path.moveTo(point[0] + dx, point[1]);
      else path.lineTo(point[0] + dx, point[1]);
    });
    path.closePath();
    return path;
  }

  function archRingShape(halfInner, springH, rise, bottomInner, margin, bottomOuter) {
    const outer = archPoints(halfInner + margin, springH, rise + margin * 0.85, bottomOuter, 16);
    const inner = archPoints(halfInner, springH, rise, bottomInner, 16);
    const shape = new THREE.Shape();
    outer.concat(inner.slice().reverse()).forEach((point, index) => {
      if (index === 0) shape.moveTo(point[0], point[1]);
      else shape.lineTo(point[0], point[1]);
    });
    shape.closePath();
    return shape;
  }

  function extrudeShape(shape, depth) {
    return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1, steps: 1 });
  }

  function slopedPanel(parent, name, x0, y0, x1, y1, z0, z1, height, material, uv) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const length = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx);
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    const thickness = Math.abs(z1 - z0);
    const geometry = new THREE.BoxGeometry(length, height, thickness);
    geometry.rotateZ(angle);
    geometry.translate(
      (x0 + x1) / 2 + nx * height * 0.5,
      (y0 + y1) / 2 + ny * height * 0.5,
      (z0 + z1) / 2,
    );
    return addMesh(parent, name, geometry, material, uv);
  }

  // ---------------------------------------------------------------- groups
  const model = new THREE.Group();
  model.name = 'CastleWallWing';
  root.add(model);

  const groups = {
    shell: new THREE.Group(),
    deck: new THREE.Group(),
    windows: new THREE.Group(),
    entrance: new THREE.Group(),
    stairs: new THREE.Group(),
    interior: new THREE.Group(),
    fittings: new THREE.Group(),
  };
  groups.shell.name = 'StoneShell';
  groups.deck.name = 'WalkwayDeck';
  groups.windows.name = 'WindowBays';
  groups.entrance.name = 'ArchEntrance';
  groups.stairs.name = 'StairFlights';
  groups.interior.name = 'HallInterior';
  groups.fittings.name = 'FixturesAndFurniture';
  model.add(groups.shell, groups.deck, groups.windows, groups.entrance, groups.stairs, groups.interior, groups.fittings);

  // ---------------------------------------------------------------- walls
  const WIN = { halfW: 0.575, bottom: 1.05, spring: 2.30, rise: 0.72, centers: [-4.0, 0.0, 4.0] };
  const BACK_WIN_CENTERS = [1.4, 4.6];
  const OCULUS = { x: -5.3, y: 2.95, r: 0.48 };

  function buildWallWithHoles(name, length, height, thickness, bottom, holes, material, uv) {
    const shape = new THREE.Shape();
    const half = length / 2;
    shape.moveTo(-half, bottom);
    shape.lineTo(half, bottom);
    shape.lineTo(half, height);
    shape.lineTo(-half, height);
    shape.closePath();
    holes.forEach((hole) => shape.holes.push(hole));
    const geometry = extrudeShape(shape, thickness);
    return addMesh(groups.shell, name, geometry, material, uv);
  }

  function windowHolePath(cx) {
    return pathFromPoints(archPoints(WIN.halfW, WIN.spring, WIN.rise, WIN.bottom, 14), cx);
  }

  const wallFront = buildWallWithHoles(
    'WallFacadeZPlus',
    2 * HALF_L,
    PARAPET_TOP,
    WALL_T,
    0,
    WIN.centers.map(windowHolePath),
    mats.wall,
    UV_WALL,
  );
  wallFront.geometry.translate(0, 0, INNER_Z);

  const oculusHole = pathFromPoints(
    (function () {
      const points = [];
      for (let i = 0; i < 24; i += 1) {
        const angle = (i / 24) * Math.PI * 2;
        points.push([OCULUS.x + Math.cos(angle) * OCULUS.r, OCULUS.y + Math.sin(angle) * OCULUS.r]);
      }
      return points;
    })(),
  );
  const wallBack = buildWallWithHoles(
    'WallFacadeZMinus',
    2 * HALF_L,
    PARAPET_TOP,
    WALL_T,
    0,
    BACK_WIN_CENTERS.map(windowHolePath).concat([oculusHole]),
    mats.wall,
    UV_WALL,
  );
  wallBack.geometry.translate(0, 0, -HALF_D);

  const doorHole = pathFromPoints(archPoints(0.95, 1.55, 1.10, -0.02, 16), 0);
  const wallEast = buildWallWithHoles(
    'WallEntranceXPlus',
    2 * HALF_D,
    PARAPET_TOP + 0.20,
    WALL_T,
    -0.20,
    [doorHole],
    mats.wall,
    null,
  );
  wallEast.geometry.rotateY(Math.PI / 2);
  wallEast.geometry.translate(INNER_X, 0, 0);
  planarUV(wallEast.geometry, UV_WALL[0], UV_WALL[1]);

  const wallWest = buildWallWithHoles(
    'WallEndXMinus',
    2 * HALF_D,
    PARAPET_TOP + 0.20,
    WALL_T,
    -0.20,
    [],
    mats.wall,
    null,
  );
  wallWest.geometry.rotateY(-Math.PI / 2);
  wallWest.geometry.translate(-INNER_X, 0, 0);
  planarUV(wallWest.geometry, UV_WALL[0], UV_WALL[1]);

  // plinth skirt
  boxRange(groups.shell, 'PlinthFront', -HALF_L - 0.06, HALF_L + 0.06, -0.06, BASE_TOP, INNER_Z - 0.06, HALF_D + 0.06, mats.trim, UV_TRIM);
  boxRange(groups.shell, 'PlinthBack', -HALF_L - 0.06, HALF_L + 0.06, -0.06, BASE_TOP, -HALF_D - 0.06, -INNER_Z + 0.06, mats.trim, UV_TRIM);
  boxRange(groups.shell, 'PlinthEast', INNER_X - 0.06, HALF_L + 0.06, -0.06, BASE_TOP, -INNER_Z + 0.06, INNER_Z - 0.06, mats.trim, UV_TRIM);
  boxRange(groups.shell, 'PlinthWest', -HALF_L - 0.06, -INNER_X + 0.06, -0.06, BASE_TOP, -INNER_Z + 0.06, INNER_Z - 0.06, mats.trim, UV_TRIM);

  // interior floor
  boxRange(groups.interior, 'HallFloor', -INNER_X, INNER_X, -0.16, 0.0, -INNER_Z, INNER_Z, mats.floor, UV_FLOOR);

  // string course
  const stringY0 = CEIL_Y - 0.04;
  const stringY1 = CEIL_Y + 0.10;
  boxRange(groups.shell, 'StringCourseFront', -HALF_L - 0.07, HALF_L + 0.07, stringY0, stringY1, HALF_D - 0.02, HALF_D + 0.09, mats.trim, UV_TRIM);
  boxRange(groups.shell, 'StringCourseBack', -HALF_L - 0.07, HALF_L + 0.07, stringY0, stringY1, -HALF_D - 0.09, -HALF_D + 0.02, mats.trim, UV_TRIM);
  boxRange(groups.shell, 'StringCourseEast', HALF_L - 0.02, HALF_L + 0.09, stringY0, stringY1, -HALF_D, HALF_D, mats.trim, UV_TRIM);
  boxRange(groups.shell, 'StringCourseWest', -HALF_L - 0.09, -HALF_L + 0.02, stringY0, stringY1, -HALF_D, HALF_D, mats.trim, UV_TRIM);

  // rounded corner buttress pilasters
  [
    [-HALF_L, HALF_D], [HALF_L, HALF_D], [-HALF_L, -HALF_D], [HALF_L, -HALF_D],
  ].forEach((corner, index) => {
    const cx = corner[0];
    const cz = corner[1];
    const isEntryCorner = cx > 0 && cz > 0;
    const top = isEntryCorner ? PARAPET_TOP : PARAPET_TOP;
    cylinder(groups.shell, `CornerPilaster${index + 1}`, 0.32, 0.36, top - BASE_TOP, cx, (top + BASE_TOP) / 2, cz, mats.trim, 24, UV_TRIM);
    boxCentered(groups.shell, `CornerPilasterBase${index + 1}`, 0.74, 0.20, 0.74, cx, BASE_TOP + 0.10, cz, mats.trim, UV_TRIM);
    boxCentered(groups.shell, `CornerPilasterCapital${index + 1}`, 0.70, 0.16, 0.70, cx, top - 0.08, cz, mats.trim, UV_TRIM);
  });

  // ---------------------------------------------------------------- battlements
  const MERLON_W = 0.62;
  const PITCH = 1.15;
  const CORBEL_H = 0.22;

  function merlonRowX(namePrefix, zInner, zOuter, from, to) {
    const count = Math.max(1, Math.floor((to - from) / PITCH));
    const start = from + ((to - from) - (count - 1) * PITCH - MERLON_W) / 2 + MERLON_W / 2;
    const z0 = Math.min(zInner, zOuter);
    const z1 = Math.max(zInner, zOuter);
    for (let i = 0; i < count; i += 1) {
      const center = start + i * PITCH;
      boxRange(groups.shell, `${namePrefix}Merlon${i + 1}`, center - MERLON_W / 2, center + MERLON_W / 2, PARAPET_TOP, MERLON_TOP, z0, z1, mats.wall, UV_WALL);
      const cz0 = zOuter > zInner ? zOuter - 0.02 : zOuter - 0.10;
      const cz1 = zOuter > zInner ? zOuter + 0.10 : zOuter + 0.02;
      boxRange(groups.shell, `${namePrefix}Corbel${i + 1}`, center - 0.15, center + 0.15, PARAPET_TOP - CORBEL_H, PARAPET_TOP, Math.min(cz0, cz1), Math.max(cz0, cz1), mats.trim, UV_TRIM);
    }
  }

  function merlonRowZ(namePrefix, xInner, xOuter, from, to) {
    const count = Math.max(1, Math.floor((to - from) / PITCH));
    const start = from + ((to - from) - (count - 1) * PITCH - MERLON_W) / 2 + MERLON_W / 2;
    const x0 = Math.min(xInner, xOuter);
    const x1 = Math.max(xInner, xOuter);
    for (let i = 0; i < count; i += 1) {
      const center = start + i * PITCH;
      boxRange(groups.shell, `${namePrefix}Merlon${i + 1}`, x0, x1, PARAPET_TOP, MERLON_TOP, center - MERLON_W / 2, center + MERLON_W / 2, mats.wall, UV_WALL);
      const cx0 = xOuter > xInner ? xOuter - 0.02 : xOuter - 0.10;
      const cx1 = xOuter > xInner ? xOuter + 0.10 : xOuter + 0.02;
      boxRange(groups.shell, `${namePrefix}Corbel${i + 1}`, Math.min(cx0, cx1), Math.max(cx0, cx1), PARAPET_TOP - CORBEL_H, PARAPET_TOP, center - 0.15, center + 0.15, mats.trim, UV_TRIM);
    }
  }

  merlonRowX('Front', INNER_Z, HALF_D, -HALF_L + 0.1, HALF_L - 0.1);
  merlonRowX('Back', -INNER_Z, -HALF_D, -HALF_L + 0.1, HALF_L - 0.1);
  merlonRowZ('East', INNER_X, HALF_L, -HALF_D + WALL_T, HALF_D - WALL_T);
  merlonRowZ('West', -INNER_X, -HALF_L, -HALF_D + WALL_T, HALF_D - WALL_T);

  // ---------------------------------------------------------------- deck slab
  const deckY0 = CEIL_Y;
  const deckMid = 3.45;
  const deckY1 = DECK_Y;
  boxRange(groups.deck, 'DeckCeilingMain', STAIR_X_TOP, INNER_X, deckY0, deckMid, -INNER_Z, INNER_Z, mats.rib, UV_TRIM);
  boxRange(groups.deck, 'DeckCeilingFront', WELL_X0, STAIR_X_TOP, deckY0, deckMid, WELL_Z1, INNER_Z, mats.rib, UV_TRIM);
  boxRange(groups.deck, 'DeckSlabMain', STAIR_X_TOP, INNER_X, deckMid, deckY1, -INNER_Z, INNER_Z, mats.floor, UV_FLOOR);
  boxRange(groups.deck, 'DeckSlabFront', WELL_X0, STAIR_X_TOP, deckMid, deckY1, WELL_Z1, INNER_Z, mats.floor, UV_FLOOR);
  boxRange(groups.deck, 'DeckEdgeBand', WELL_X0, STAIR_X_TOP, deckY1 - 0.03, deckY1 + 0.02, WELL_Z1, WELL_Z1 + 0.16, mats.trim, UV_TRIM);

  // ceiling ribs under the deck slab
  [0.4, 2.4, 4.4].forEach((ribX, index) => {
    const segments = 10;
    const spanZ = 2 * INNER_Z;
    const rise = 0.30;
    for (let s = 0; s < segments; s += 1) {
      const t0 = s / segments;
      const t1 = (s + 1) / segments;
      const z0 = -INNER_Z + t0 * spanZ;
      const z1 = -INNER_Z + t1 * spanZ;
      const y0 = CEIL_Y - 0.24 + Math.sin(t0 * Math.PI) * rise;
      const y1 = CEIL_Y - 0.24 + Math.sin(t1 * Math.PI) * rise;
      const angle = Math.atan2(y1 - y0, z1 - z0);
      const geometry = new THREE.BoxGeometry(0.26, 0.16, Math.abs(z1 - z0) + 0.02);
      geometry.rotateX(-angle);
      geometry.translate(ribX, (y0 + y1) / 2, (z0 + z1) / 2);
      addMesh(groups.interior, `CeilingRib${index + 1}Seg${s + 1}`, geometry, mats.rib, UV_TRIM);
    }
  });
  boxRange(groups.interior, 'CeilingCorniceFront', -INNER_X, INNER_X, CEIL_Y - 0.14, CEIL_Y, INNER_Z - 0.16, INNER_Z, mats.trim, UV_TRIM);
  boxRange(groups.interior, 'CeilingCorniceBack', -INNER_X, INNER_X, CEIL_Y - 0.14, CEIL_Y, -INNER_Z, -INNER_Z + 0.16, mats.trim, UV_TRIM);
  boxRange(groups.interior, 'CeilingCorniceWest', -INNER_X, -INNER_X + 0.16, CEIL_Y - 0.14, CEIL_Y, -INNER_Z, INNER_Z, mats.trim, UV_TRIM);
  boxRange(groups.interior, 'CeilingCorniceEast', INNER_X - 0.16, INNER_X, CEIL_Y - 0.14, CEIL_Y, -INNER_Z, WELL_Z1, mats.trim, UV_TRIM);

  // ---------------------------------------------------------------- windows
  const glassDepth = 0.035;
  const wallCenterZ = INNER_Z + WALL_T * 0.5;

  function buildWindow(cx, isFront, index) {
    const label = (isFront ? 'FrontWindow' : 'BackWindow') + index;
    const zSign = isFront ? 1 : -1;
    const faceZ = isFront ? INNER_Z : -INNER_Z;
    const trim = 0.20;

    const ringShape = archRingShape(WIN.halfW + 0.01, WIN.spring, WIN.rise, WIN.bottom, trim, WIN.bottom - 0.07);
    const ringGeo = extrudeShape(ringShape, 0.12);
    ringGeo.translate(cx, 0, isFront ? faceZ - 0.02 : faceZ - 0.10);
    addMesh(groups.windows, `${label}Surround`, ringGeo, mats.trim, UV_TRIM);

    const glassShape = new THREE.Shape();
    archPoints(WIN.halfW - 0.015, WIN.spring, WIN.rise - 0.015, WIN.bottom + 0.01, 14).forEach((point, i) => {
      if (i === 0) glassShape.moveTo(point[0] + cx, point[1]);
      else glassShape.lineTo(point[0] + cx, point[1]);
    });
    glassShape.closePath();
    const glassGeo = extrudeShape(glassShape, glassDepth);
    glassGeo.translate(0, 0, (isFront ? 1 : -1) * wallCenterZ - glassDepth * 0.5);
    const glass = addMesh(groups.windows, `${label}LeadedGlass`, glassGeo, mats.glass, [1 / 1.2, 1 / 1.2]);

    const mullionZ = isFront ? INNER_Z + 0.15 : -INNER_Z - 0.15;
    boxRange(groups.windows, `${label}Mullion`, cx - 0.045, cx + 0.045, WIN.bottom + 0.02, WIN.spring - 0.02, mullionZ - 0.07, mullionZ + 0.07, mats.trim, UV_TRIM);
    boxRange(groups.windows, `${label}Transom`, cx - WIN.halfW + 0.05, cx + WIN.halfW - 0.05, WIN.spring - 0.02, WIN.spring + 0.06, mullionZ - 0.06, mullionZ + 0.06, mats.trim, UV_TRIM);
    [-0.27, 0.27].forEach((dx, i) => {
      const tracery = archRingShape(0.235, WIN.spring + 0.34, 0.11, WIN.spring + 0.04, 0.05, WIN.spring + 0.03);
      const geo = extrudeShape(tracery, 0.09);
      geo.translate(cx + dx, 0, mullionZ - 0.045);
      addMesh(groups.windows, `${label}Tracery${i + 1}`, geo, mats.trim, UV_TRIM);
    });

    // inner sill
    const inZ0 = isFront ? INNER_Z - 0.28 : -INNER_Z - 0.01;
    const inZ1 = isFront ? INNER_Z + 0.01 : -INNER_Z + 0.28;
    boxRange(groups.windows, `${label}Sill`, cx - WIN.halfW - 0.20, cx + WIN.halfW + 0.20, WIN.bottom - 0.13, WIN.bottom + 0.01, Math.min(inZ0, inZ1), Math.max(inZ0, inZ1), mats.trim, UV_TRIM);
    // outer sill
    const outZ0 = isFront ? HALF_D - 0.01 : -HALF_D - 0.15;
    const outZ1 = isFront ? HALF_D + 0.15 : -HALF_D + 0.01;
    boxRange(groups.windows, `${label}OuterSill`, cx - WIN.halfW - 0.24, cx + WIN.halfW + 0.24, WIN.bottom - 0.18, WIN.bottom + 0.01, Math.min(outZ0, outZ1), Math.max(outZ0, outZ1), mats.trim, UV_TRIM);
    // exterior hood mould
    const hood = archRingShape(WIN.halfW + 0.01, WIN.spring, WIN.rise, WIN.bottom + 0.02, 0.26, WIN.bottom - 0.03);
    const hoodGeo = extrudeShape(hood, 0.09);
    hoodGeo.translate(cx, 0, isFront ? HALF_D - 0.05 : -HALF_D - 0.04);
    addMesh(groups.windows, `${label}HoodMould`, hoodGeo, mats.trim, UV_TRIM);
    return glass;
  }

  WIN.centers.forEach((cx, index) => buildWindow(cx, true, index + 1));
  BACK_WIN_CENTERS.forEach((cx, index) => buildWindow(cx, false, index + 1));

  function circlePoints(cx, cy, radius, seg) {
    const count = seg || 24;
    const points = [];
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
    }
    return points;
  }

  // oculus (stair window)
  (function buildOculus() {
    const ring = new THREE.Shape();
    const outer = circlePoints(OCULUS.x, OCULUS.y, OCULUS.r + 0.12, 32);
    outer.forEach((point, index) => {
      if (index === 0) ring.moveTo(point[0], point[1]);
      else ring.lineTo(point[0], point[1]);
    });
    ring.closePath();
    ring.holes.push(pathFromPoints(circlePoints(OCULUS.x, OCULUS.y, OCULUS.r + 0.004, 32)));
    const ringGeo = extrudeShape(ring, 0.10);
    ringGeo.translate(0, 0, -HALF_D - 0.06);
    addMesh(groups.windows, 'StairOculusRing', ringGeo, mats.trim, UV_TRIM);
    const disc = new THREE.CylinderGeometry(OCULUS.r, OCULUS.r, glassDepth, 24, 1);
    disc.rotateX(Math.PI / 2);
    disc.translate(OCULUS.x, OCULUS.y, -wallCenterZ);
    addMesh(groups.windows, 'StairOculusGlass', disc, mats.glass);
  })();

  // ---------------------------------------------------------------- entrance
  (function buildEntrance() {
    const ringShape = archRingShape(0.96, 1.55, 1.10, -0.02, 0.30, -0.10);
    const ringGeo = extrudeShape(ringShape, 0.13);
    ringGeo.rotateY(Math.PI / 2);
    ringGeo.translate(HALF_L - 0.04, 0, 0);
    addMesh(groups.entrance, 'EntranceArchSurround', ringGeo, mats.trim, UV_TRIM);

    boxRange(groups.entrance, 'EntranceKeystone', HALF_L - 0.03, HALF_L + 0.18, 2.50, 2.98, -0.17, 0.17, mats.trim, UV_TRIM);
    boxRange(groups.entrance, 'EntranceThreshold', HALF_L - 0.02, HALF_L + 0.56, -0.06, 0.02, -1.06, 1.06, mats.trim, UV_TRIM);

    // slate pent roof over the door
    const roofX0 = HALF_L;
    const roofY0 = 3.46;
    const roofX1 = HALF_L + 0.86;
    const roofY1 = 3.02;
    const roofLength = Math.sqrt(0.86 * 0.86 + 0.44 * 0.44);
    const roofAngle = Math.atan2(roofY1 - roofY0, roofX1 - roofX0);
    const roofGeo = new THREE.BoxGeometry(roofLength + 0.06, 0.09, 2.76);
    roofGeo.rotateZ(roofAngle);
    roofGeo.translate((roofX0 + roofX1) / 2, (roofY0 + roofY1) / 2, 0);
    addMesh(groups.entrance, 'EntrancePentRoof', roofGeo, mats.slate, UV_SLATE);

    boxRange(groups.entrance, 'PorchWallPlate', HALF_L - 0.06, HALF_L + 0.10, roofY0 - 0.08, roofY0 + 0.02, -1.40, 1.40, mats.trim, UV_TRIM);
    boxRange(groups.entrance, 'PorchEaveFascia', roofX1 - 0.02, roofX1 + 0.06, roofY1 - 0.14, roofY1 + 0.02, -1.40, 1.40, mats.oak, UV_WOOD);
    [-1.10, 1.10].forEach((cz, index) => {
      boxRange(groups.entrance, `PorchBracket${index + 1}`, HALF_L - 0.02, HALF_L + 0.26, 3.06, 3.40, cz - 0.11, cz + 0.11, mats.trim, UV_TRIM);
    });
  })();

  // ---------------------------------------------------------------- stairs
  (function buildFlights() {
    const zA0 = FLIGHT_A_Z0;
    const zA1 = FLIGHT_A_Z1;
    const zB0 = FLIGHT_B_Z0;
    const zB1 = FLIGHT_B_Z1;

    boxRange(groups.stairs, 'StairLanding', STAIR_X_LANDING, STAIR_X_END, 0.0, LANDING_Y, zB0, zA1, mats.step, UV_TRIM);
    boxRange(groups.stairs, 'StairLandingNosing', STAIR_X_END - 0.06, STAIR_X_END + 0.02, LANDING_Y - 0.05, LANDING_Y, zB0, zA1, mats.trim, UV_TRIM);

    for (let i = 0; i < 11; i += 1) {
      const x1 = STAIR_X_TOP - i * STEP_RUN;
      const x0 = x1 - STEP_RUN;
      const top = (i + 1) * STEP_RISE;
      boxRange(groups.stairs, `StairA${i + 1}`, x0, x1, 0.0, top, zA0, zA1, mats.step, UV_TRIM);
      boxRange(groups.stairs, `StairANosing${i + 1}`, x0 - 0.02, x0 + 0.06, top - 0.05, top, zA0, zA1, mats.trim, UV_TRIM);
    }

    for (let i = 0; i < 11; i += 1) {
      const x0 = STAIR_X_END + i * STEP_RUN;
      const x1 = x0 + STEP_RUN;
      const top = LANDING_Y + (i + 1) * STEP_RISE;
      boxRange(groups.stairs, `StairB${i + 1}`, x0, x1, 0.0, top, zB0, zB1, mats.step, UV_TRIM);
      boxRange(groups.stairs, `StairBNosing${i + 1}`, x1 - 0.06, x1 + 0.02, top - 0.05, top, zB0, zB1, mats.trim, UV_TRIM);
    }

    // masonry spine rising with the upper flight, guards both flights
    for (let i = 0; i < 11; i += 1) {
      const x0 = STAIR_X_END + i * STEP_RUN;
      const x1 = x0 + STEP_RUN;
      const top = LANDING_Y + (i + 1) * STEP_RISE + 0.90;
      boxRange(groups.stairs, `StairSpine${i + 1}`, x0, x1, 0.0, top, zB1, zA0, mats.trim, UV_TRIM);
    }

    // sloped guard on the open side of flight A (facing the hall)
    slopedPanel(groups.stairs, 'StairAGuard', STAIR_X_END, LANDING_Y, STAIR_X_TOP, 0.15, zA1 - 0.15, zA1 - 0.01, 0.86, mats.trim, UV_TRIM);
    slopedPanel(groups.stairs, 'StairAGuardCoping', STAIR_X_END, LANDING_Y + 0.86, STAIR_X_TOP, 1.01, zA1 - 0.20, zA1 + 0.04, 0.10, mats.trim, UV_TRIM);

    boxRange(groups.stairs, 'StairAGuardPostLow', STAIR_X_TOP - 0.13, STAIR_X_TOP + 0.13, 0.0, 1.22, zA1 - 0.20, zA1 + 0.04, mats.trim, UV_TRIM);
    boxRange(groups.stairs, 'StairAGuardPostHigh', STAIR_X_END - 0.13, STAIR_X_END + 0.13, 0.0, LANDING_Y + 1.00, zA1 - 0.20, zA1 + 0.04, mats.trim, UV_TRIM);

    boxRange(groups.stairs, 'LandingGuard', STAIR_X_LANDING, STAIR_X_END - 0.02, LANDING_Y, LANDING_Y + 0.88, zA1 - 0.15, zA1 - 0.01, mats.trim, UV_TRIM);
    boxRange(groups.stairs, 'LandingGuardCoping', STAIR_X_LANDING, STAIR_X_END - 0.02, LANDING_Y + 0.88, LANDING_Y + 0.98, zA1 - 0.20, zA1 + 0.04, mats.trim, UV_TRIM);
  })();

  (function buildWellParapets() {
    const y0 = DECK_Y;
    const y1 = DECK_Y + 0.90;
    boxRange(groups.deck, 'WellParapetFront', WELL_X0, WELL_X1, y0, y1, WELL_Z1, WELL_Z1 + 0.16, mats.trim, UV_TRIM);
    boxRange(groups.deck, 'WellParapetFrontCoping', WELL_X0 - 0.02, WELL_X1 + 0.02, y1, y1 + 0.10, WELL_Z1 - 0.05, WELL_Z1 + 0.21, mats.trim, UV_TRIM);
    boxRange(groups.deck, 'WellParapetEast', WELL_X1, WELL_X1 + 0.16, y0, y1, FLIGHT_B_Z1, WELL_Z1 + 0.16, mats.trim, UV_TRIM);
    boxRange(groups.deck, 'WellParapetEastCoping', WELL_X1 - 0.21, WELL_X1 + 0.02, y1, y1 + 0.10, FLIGHT_B_Z1 - 0.02, WELL_Z1 + 0.21, mats.trim, UV_TRIM);
  })();

  // ---------------------------------------------------------------- ceiling fixtures
  (function buildChandelier() {
    const cx = 2.4;
    const cy = 2.52;
    const ringGeo = new THREE.TorusGeometry(0.52, 0.035, 8, 32);
    ringGeo.rotateX(Math.PI / 2);
    ringGeo.translate(cx, cy, 0);
    addMesh(groups.fittings, 'ChandelierRing', ringGeo, mats.iron);
    for (let i = 0; i < 3; i += 1) {
      const angle = (i / 3) * Math.PI * 2;
      const chain = new THREE.CylinderGeometry(0.014, 0.014, CEIL_Y - cy, 6, 1);
      chain.translate(cx + Math.cos(angle) * 0.34, (CEIL_Y + cy) / 2, Math.sin(angle) * 0.34);
      addMesh(groups.fittings, `ChandelierChain${i + 1}`, chain, mats.iron);
    }
    cylinder(groups.fittings, 'ChandelierHub', 0.10, 0.10, 0.14, cx, cy + 0.10, 0, mats.iron, 14);
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      const px = cx + Math.cos(angle) * 0.52;
      const pz = Math.sin(angle) * 0.52;
      cylinder(groups.fittings, `ChandelierCup${i + 1}`, 0.075, 0.05, 0.07, px, cy + 0.06, pz, mats.iron, 10);
      cylinder(groups.fittings, `ChandelierCandle${i + 1}`, 0.035, 0.038, 0.18, px, cy + 0.19, pz, mats.wax, 8);
      const flame = new THREE.SphereGeometry(0.035, 8, 8);
      flame.scale(0.75, 1.5, 0.75);
      flame.translate(px, cy + 0.32, pz);
      addMesh(groups.fittings, `ChandelierFlame${i + 1}`, flame, mats.flame);
    }
  })();

  function buildWallSconce(name, x, y, z, dx, dz) {
    const group = new THREE.Group();
    group.name = name;
    groups.fittings.add(group);
    boxCentered(group, `${name}Backplate`, 0.13, 0.46, 0.13, x, y, z, mats.iron);
    const arm = new THREE.CylinderGeometry(0.022, 0.022, 0.34, 6, 1);
    if (Math.abs(dx) > 0.5) arm.rotateZ(-Math.PI / 2 * Math.sign(dx));
    else arm.rotateX(Math.PI / 2 * Math.sign(dz));
    arm.translate(x + dx * 0.18, y - 0.06, z + dz * 0.18);
    addMesh(group, `${name}Arm`, arm, mats.iron);
    cylinder(group, `${name}Cup`, 0.085, 0.055, 0.08, x + dx * 0.34, y + 0.03, z + dz * 0.34, mats.iron, 10);
    cylinder(group, `${name}Candle`, 0.04, 0.044, 0.22, x + dx * 0.34, y + 0.15, z + dz * 0.34, mats.wax, 8);
    const flame = new THREE.SphereGeometry(0.04, 8, 8);
    flame.scale(0.7, 1.5, 0.7);
    flame.translate(x + dx * 0.34, y + 0.31, z + dz * 0.34);
    addMesh(group, `${name}Flame`, flame, mats.flame);
    return group;
  }

  buildWallSconce('SconceEntranceLeft', HALF_L + 0.02, 2.05, -1.60, 1, 0);
  buildWallSconce('SconceEntranceRight', HALF_L + 0.02, 2.05, 1.60, 1, 0);
  buildWallSconce('SconceHallFrontA', -1.9, 2.10, INNER_Z - 0.02, 0, -1);
  buildWallSconce('SconceHallFrontB', 3.6, 2.10, INNER_Z - 0.02, 0, -1);
  buildWallSconce('SconceHallBack', 3.0, 2.10, -INNER_Z + 0.02, 0, 1);
  buildWallSconce('SconceLanding', -INNER_X + 0.02, 2.62, 0.60, 1, 0);

  function buildBanner(name, x, yTop, z, dirZ, width, height) {
    const group = new THREE.Group();
    group.name = name;
    groups.fittings.add(group);
    const zc = z + dirZ * 0.07;
    const top = yTop;
    const geo = new THREE.BoxGeometry(width, height, 0.035);
    geo.translate(x, top - height / 2, zc);
    const mesh = new THREE.Mesh(geo, mats.banner);
    mesh.name = `${name}Cloth`;
    group.add(mesh);
    const rod = new THREE.CylinderGeometry(0.028, 0.028, width + 0.26, 8, 1);
    rod.rotateZ(Math.PI / 2);
    rod.translate(x, top + 0.06, zc);
    addMesh(group, `${name}Rod`, rod, mats.iron);
    [-1, 1].forEach((s, index) => {
      const finial = new THREE.SphereGeometry(0.055, 8, 8);
      finial.translate(x + s * (width / 2 + 0.15), top + 0.06, zc);
      addMesh(group, `${name}Finial${index + 1}`, finial, mats.gold);
    });
    [-1, 1].forEach((s, index) => {
      const bx = x + s * (width / 2 - 0.10);
      boxRange(group, `${name}Bracket${index + 1}`, bx - 0.03, bx + 0.03, top + 0.02, top + 0.10, Math.min(z, zc), Math.max(z, zc), mats.iron);
    });
    return group;
  }

  buildBanner('BannerFacadeWest', -5.55, 3.12, HALF_D, 1, 0.62, 1.50);
  buildBanner('BannerFacadeEast', 5.55, 3.12, HALF_D, 1, 0.62, 1.50);
  buildBanner('BannerHallFront', 1.05, 3.04, INNER_Z, -1, 0.66, 1.42);
  buildBanner('BannerHallBack', -0.2, 3.00, -INNER_Z, 1, 0.66, 1.42);

  // ---------------------------------------------------------------- furniture
  const furniture = new THREE.Group();
  furniture.name = 'HallFurniture';
  groups.fittings.add(furniture);

  function buildLeg(name, cx, cz, radius, height, material) {
    cylinder(furniture, name, radius * 0.82, radius, height, cx, height / 2, cz, material, 12, UV_WOOD);
    cylinder(furniture, `${name}Foot`, radius * 1.25, radius * 1.25, 0.05, cx, 0.025, cz, material, 12, UV_WOOD);
    cylinder(furniture, `${name}Collar`, radius * 1.35, radius * 1.35, 0.05, cx, height * 0.68, cz, material, 12, UV_WOOD);
  }

  (function buildTable() {
    const cx = 2.45;
    const cz = 0.15;
    const topY = 0.80;
    const lenX = 3.00;
    const depZ = 0.90;
    const plankZ = depZ / 3;
    for (let i = 0; i < 3; i += 1) {
      const z0 = cz - depZ / 2 + i * plankZ + 0.012;
      const z1 = z0 + plankZ - 0.024;
      boxRange(furniture, `TablePlank${i + 1}`, cx - lenX / 2, cx + lenX / 2, topY - 0.06, topY, z0, z1, mats.oak, UV_WOOD);
    }
    boxRange(furniture, 'TableApronLongA', cx - lenX / 2 + 0.14, cx + lenX / 2 - 0.14, 0.58, 0.74, cz + depZ / 2 - 0.09, cz + depZ / 2 - 0.01, mats.oakDark, UV_WOOD);
    boxRange(furniture, 'TableApronLongB', cx - lenX / 2 + 0.14, cx + lenX / 2 - 0.14, 0.58, 0.74, cz - depZ / 2 + 0.01, cz - depZ / 2 + 0.09, mats.oakDark, UV_WOOD);
    boxRange(furniture, 'TableApronShortA', cx + lenX / 2 - 0.09, cx + lenX / 2 - 0.01, 0.58, 0.74, cz - depZ / 2 + 0.09, cz + depZ / 2 - 0.09, mats.oakDark, UV_WOOD);
    boxRange(furniture, 'TableApronShortB', cx - lenX / 2 + 0.01, cx - lenX / 2 + 0.09, 0.58, 0.74, cz - depZ / 2 + 0.09, cz + depZ / 2 - 0.09, mats.oakDark, UV_WOOD);
    boxRange(furniture, 'TableStretcher', cx - lenX / 2 + 0.18, cx + lenX / 2 - 0.18, 0.20, 0.27, cz - 0.035, cz + 0.035, mats.oakDark, UV_WOOD);
    const legX = [cx - lenX / 2 + 0.20, cx + lenX / 2 - 0.20];
    const legZ = [cz - depZ / 2 + 0.18, cz + depZ / 2 - 0.18];
    let legIndex = 0;
    legZ.forEach((lz) => {
      legX.forEach((lx) => {
        legIndex += 1;
        buildLeg(`TableLeg${legIndex}`, lx, lz, 0.062, 0.58, mats.oakDark);
      });
    });
  })();

  function buildBench(name, cx, cz, lenX, dirSign) {
    boxRange(furniture, `${name}Seat`, cx - lenX / 2, cx + lenX / 2, 0.40, 0.46, cz - 0.16, cz + 0.16, mats.oak, UV_WOOD);
    boxRange(furniture, `${name}Rail`, cx - lenX / 2 + 0.08, cx + lenX / 2 - 0.08, 0.30, 0.40, cz - 0.10, cz + 0.10, mats.oakDark, UV_WOOD);
    [-1, 1].forEach((s, index) => {
      const lx = cx + s * (lenX / 2 - 0.22);
      boxRange(furniture, `${name}LegBoard${index + 1}`, lx - 0.05, lx + 0.05, 0.0, 0.40, cz - 0.14, cz + 0.14, mats.oakDark, UV_WOOD);
      boxRange(furniture, `${name}FootBoard${index + 1}`, lx - 0.09, lx + 0.09, 0.0, 0.05, cz - 0.24, cz + 0.24, mats.oakDark, UV_WOOD);
    });
    if (dirSign < 0) {
      // benches are symmetric; sign kept for readable call sites
    }
    return name;
  }

  buildBench('BenchFront', 2.45, 0.15 + 0.86, 2.40, 1);
  buildBench('BenchBack', 2.45, 0.15 - 0.86, 2.40, -1);

  function buildStool(name, cx, cz) {
    const size = 0.36;
    boxRange(furniture, `${name}Seat`, cx - size / 2, cx + size / 2, 0.40, 0.46, cz - size / 2, cz + size / 2, mats.oak, UV_WOOD);
    [1, -1].forEach((sx, i) => {
      [1, -1].forEach((sz, j) => {
        boxRange(furniture, `${name}Leg${i * 2 + j + 1}`, cx + sx * (size / 2 - 0.05) - 0.03, cx + sx * (size / 2 - 0.05) + 0.03, 0.0, 0.40, cz + sz * (size / 2 - 0.05) - 0.03, cz + sz * (size / 2 - 0.05) + 0.03, mats.oakDark, UV_WOOD);
      });
    });
    boxRange(furniture, `${name}Stretcher`, cx - size / 2 + 0.05, cx + size / 2 - 0.05, 0.14, 0.19, cz - 0.025, cz + 0.025, mats.oakDark, UV_WOOD);
  }

  buildStool('StoolEast', 4.30, -1.05);
  buildStool('StoolWest', 0.70, 1.05);

  (function buildRug() {
    const geo = new THREE.BoxGeometry(3.40, 0.012, 2.10);
    geo.translate(2.45, 0.008, 0.15);
    const mesh = new THREE.Mesh(geo, mats.rug);
    mesh.name = 'HallRug';
    furniture.add(mesh);
  })();

  (function buildTableProps() {
    const topY = 0.80;
    const cups = [[1.70, 0.02], [2.95, -0.16], [3.75, 0.24]];
    cups.forEach((pos, index) => {
      cylinder(furniture, `TableCup${index + 1}`, 0.045, 0.038, 0.09, pos[0], topY + 0.045, 0.15 + pos[1], mats.oakDark, 10);
    });
    cylinder(furniture, 'TableJug', 0.055, 0.085, 0.22, 3.25, topY + 0.11, 0.42, mats.ceramic, 14);
    cylinder(furniture, 'TableJugNeck', 0.045, 0.055, 0.06, 3.25, topY + 0.25, 0.42, mats.ceramic, 14);

    // three-candle table stand
    cylinder(furniture, 'CandelabrumBase', 0.12, 0.14, 0.035, 1.95, topY + 0.018, 0.52, mats.iron, 14);
    cylinder(furniture, 'CandelabrumStem', 0.022, 0.028, 0.26, 1.95, topY + 0.16, 0.52, mats.iron, 8);
    [-0.11, 0, 0.11].forEach((dx, index) => {
      cylinder(furniture, `CandelabrumCup${index + 1}`, 0.045, 0.028, 0.05, 1.95 + dx, topY + 0.31, 0.52, mats.iron, 8);
      cylinder(furniture, `CandelabrumCandle${index + 1}`, 0.022, 0.024, 0.16, 1.95 + dx, topY + 0.41, 0.52, mats.wax, 8);
      const flame = new THREE.SphereGeometry(0.026, 8, 8);
      flame.scale(0.7, 1.6, 0.7);
      flame.translate(1.95 + dx, topY + 0.51, 0.52);
      addMesh(furniture, `CandelabrumFlame${index + 1}`, flame, mats.flame);
    });

    const scroll = new THREE.CylinderGeometry(0.035, 0.035, 0.46, 8, 1);
    scroll.rotateZ(Math.PI / 2);
    scroll.translate(2.55, topY + 0.04, -0.30);
    addMesh(furniture, 'TableScroll', scroll, mats.wax);
  })();

  (function buildCabinet() {
    const x0 = 1.60;
    const x1 = 2.80;
    const zWall = INNER_Z;
    const z0 = zWall - 0.53;
    const z1 = zWall - 0.03;
    boxRange(furniture, 'CabinetBody', x0, x1, 0.12, 0.92, z0 + 0.02, z1, mats.oakDark, UV_WOOD);
    boxRange(furniture, 'CabinetTop', x0 - 0.04, x1 + 0.04, 0.92, 0.97, z0 - 0.02, z1 + 0.02, mats.oak, UV_WOOD);
    boxRange(furniture, 'CabinetBase', x0 - 0.02, x1 + 0.02, 0.0, 0.12, z0, z1 + 0.01, mats.oakDark, UV_WOOD);
    const mid = (x0 + x1) / 2;
    boxRange(furniture, 'CabinetDoorLeft', x0 + 0.02, mid - 0.012, 0.14, 0.90, z0 - 0.03, z0 + 0.02, mats.oak, UV_WOOD);
    boxRange(furniture, 'CabinetDoorRight', mid + 0.012, x1 - 0.02, 0.14, 0.90, z0 - 0.03, z0 + 0.02, mats.oak, UV_WOOD);
    [-0.06, 0.06].forEach((dx, index) => {
      boxRange(furniture, `CabinetHandle${index + 1}`, mid + dx - 0.012, mid + dx + 0.012, 0.50, 0.56, z0 - 0.055, z0 - 0.025, mats.iron);
    });
    cylinder(furniture, 'CabinetJar', 0.09, 0.11, 0.24, x0 + 0.34, 1.09, z0 + 0.24, mats.ceramic, 14);
    cylinder(furniture, 'CabinetBowl', 0.14, 0.09, 0.09, x0 + 0.88, 1.015, z0 + 0.22, mats.ceramic, 16);
  })();

  (function buildBarrel(name, cx, cz, radius, height) {
    cylinder(furniture, `${name}Body`, radius * 0.92, radius * 0.92, height, cx, height / 2, cz, mats.oakDark, 18, UV_WOOD);
    cylinder(furniture, `${name}Belly`, radius, radius, height * 0.56, cx, height / 2, cz, mats.oakDark, 18, UV_WOOD);
    [-0.26, 0.26].forEach((dy, index) => {
      cylinder(furniture, `${name}Hoop${index + 1}`, radius * 0.98, radius * 0.98, 0.05, cx, height / 2 + dy * height, cz, mats.iron, 18);
    });
    cylinder(furniture, `${name}Lid`, radius * 0.86, radius * 0.86, 0.04, cx, height + 0.02, cz, mats.oak, 18, UV_WOOD);
  })('BarrelA', 5.78, -2.28, 0.29, 0.78);
  (function buildBarrelB() {
    const cx = 5.02;
    const cz = -2.26;
    const radius = 0.27;
    const height = 0.72;
    cylinder(furniture, 'BarrelBBody', radius * 0.92, radius * 0.92, height, cx, height / 2, cz, mats.oakDark, 18, UV_WOOD);
    cylinder(furniture, 'BarrelBBelly', radius, radius, height * 0.56, cx, height / 2, cz, mats.oakDark, 18, UV_WOOD);
    [-0.26, 0.26].forEach((dy, index) => {
      cylinder(furniture, `BarrelBHoop${index + 1}`, radius * 0.98, radius * 0.98, 0.05, cx, height / 2 + dy * height, cz, mats.iron, 18);
    });
  })();
  cylinder(furniture, 'BarrelJug', 0.07, 0.09, 0.2, 5.78, 0.9, -2.28, mats.ceramic, 14);

  (function buildCrates() {
    function crate(name, cx, cy, cz, size) {
      boxRange(furniture, `${name}Body`, cx - size / 2, cx + size / 2, cy, cy + size, cz - size / 2, cz + size / 2, mats.oak, UV_WOOD);
      const edges = [
        [-1, -1], [-1, 1], [1, -1], [1, 1],
      ];
      edges.forEach((edge, index) => {
        const ex = cx + edge[0] * (size / 2 - 0.02);
        const ez = cz + edge[1] * (size / 2 - 0.02);
        boxRange(furniture, `${name}Batten${index + 1}`, ex - 0.03, ex + 0.03, cy, cy + size, ez - 0.03, ez + 0.03, mats.oakDark, UV_WOOD);
      });
      boxRange(furniture, `${name}LidRail`, cx - size / 2, cx + size / 2, cy + size - 0.06, cy + size, cz - size / 2 - 0.02, cz - size / 2 + 0.03, mats.oakDark, UV_WOOD);
    }
    crate('CrateA', 5.62, 0.0, -1.72, 0.56);
    crate('CrateB', 5.60, 0.56, -1.74, 0.40);
    crate('CrateDeck', 0.05, DECK_Y, 1.86, 0.50);
  })();

  (function buildChest() {
    const cx = 4.95;
    const cz = 2.30;
    const x0 = cx - 0.45;
    const x1 = cx + 0.45;
    const z0 = cz - 0.25;
    const z1 = cz + 0.25;
    boxRange(furniture, 'ChestBody', x0, x1, 0.10, 0.48, z0, z1, mats.oakDark, UV_WOOD);
    boxRange(furniture, 'ChestLid', x0 - 0.03, x1 + 0.03, 0.48, 0.56, z0 - 0.03, z1 + 0.03, mats.oak, UV_WOOD);
    boxRange(furniture, 'ChestLidFall', x0 - 0.03, x1 + 0.03, 0.44, 0.50, z0 - 0.03, z0 - 0.01, mats.oak, UV_WOOD);
    [-0.26, 0.26].forEach((dx, index) => {
      boxRange(furniture, `ChestBand${index + 1}`, cx + dx - 0.035, cx + dx + 0.035, 0.08, 0.50, z0 - 0.02, z1 + 0.02, mats.iron);
    });
    boxRange(furniture, 'ChestLock', cx - 0.06, cx + 0.06, 0.40, 0.48, z0 - 0.06, z0 - 0.02, mats.gold);
  })();

  (function buildFirewood() {
    const cx = -0.55;
    const cz = -2.26;
    for (let i = 0; i < 4; i += 1) {
      const log = new THREE.CylinderGeometry(0.075, 0.075, 0.72, 8, 1);
      log.rotateX(Math.PI / 2);
      log.translate(cx, 0.08 + i * 0.13, cz + (i % 2 === 0 ? -0.03 : 0.05));
      addMesh(furniture, `FirewoodLog${i + 1}`, log, mats.oakDark);
    }
    boxRange(furniture, 'FirewoodStack', cx - 0.40, cx + 0.40, 0.0, 0.06, cz - 0.14, cz + 0.14, mats.oakDark, UV_WOOD);
  })();

  (function buildBrazier() {
    const cx = 3.40;
    const cz = 2.06;
    const y0 = DECK_Y;
    cylinder(furniture, 'BrazierBowl', 0.32, 0.19, 0.26, cx, y0 + 0.30, cz, mats.iron, 16);
    cylinder(furniture, 'BrazierRim', 0.34, 0.34, 0.05, cx, y0 + 0.44, cz, mats.iron, 16);
    for (let i = 0; i < 3; i += 1) {
      const angle = (i / 3) * Math.PI * 2 + 0.4;
      boxRange(furniture, `BrazierLeg${i + 1}`, cx + Math.cos(angle) * 0.22 - 0.03, cx + Math.cos(angle) * 0.22 + 0.03, y0, y0 + 0.20, cz + Math.sin(angle) * 0.22 - 0.03, cz + Math.sin(angle) * 0.22 + 0.03, mats.iron);
    }
    [-0.10, 0.0, 0.10].forEach((dx, index) => {
      const coal = new THREE.SphereGeometry(0.055, 8, 8);
      coal.scale(1.1, 0.7, 1.1);
      coal.translate(cx + dx, y0 + 0.45, cz + (index % 2 === 0 ? -0.05 : 0.06));
      addMesh(furniture, `BrazierCoal${index + 1}`, coal, mats.flame);
    });
  })();

  model.traverse((node) => {
    if (node.isMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
      node.frustumCulled = true;
    }
  });
};

