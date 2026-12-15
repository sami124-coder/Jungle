// The Hunter çš„æœ¬åœ°éª¨éª¼åŠ¨ä½œï¼šå¾…æœºã€è¡Œèµ°ã€å¥”è·‘ã€å†²åˆºã€é£žè¡Œã€æ‚¬åœã€ä¿¯å†²ã€è½åœ°ä¸Žè¿‘æˆ˜æŒ¥å‡»ã€‚
// æ¯ä¸ªåŠ¨ä½œç›´æŽ¥é©±åŠ¨å·²ç»‘å®šéª¨æž¶çš„å…³èŠ‚ï¼Œarchive æ—¶æŒ‰ fps é‡‡æ ·å†™å…¥ GLB æ›²çº¿ã€‚
const THREE = require('three');

module.exports = (root, runtime) => {
  const ROT = [
    'root.x', 'spine_01.x', 'spine_02.x', 'spine_03.x', 'neck.x', 'head.x',
    'arm_stretch.l', 'forearm_stretch.l', 'hand.l',
    'arm_stretch.r', 'forearm_stretch.r', 'hand.r',
    'thigh_stretch.l', 'leg_stretch.l', 'foot.l',
    'thigh_stretch.r', 'leg_stretch.r', 'foot.r',
    'wing_01.L', 'wing_02.L', 'wing_01.R', 'wing_02.R'
  ];
  const bones = {};
  const restQ = {};
  const restP = {};
  const missing = [];
  for (const name of ROT) {
    const bone = runtime.boneByName(name);
    if (!bone) {
      missing.push(name);
      continue;
    }
    bones[name] = bone;
    restQ[name] = bone.quaternion.clone();
    restP[name] = bone.position.clone();
  }
  if (missing.length > 0) {
    throw new Error('ç¼ºå°‘åŠ¨ä½œæ‰€éœ€éª¨éª¼: ' + missing.join(', '));
  }
  const rootBone = bones['root.x'];

  const AX = new THREE.Vector3(1, 0, 0);
  const AY = new THREE.Vector3(0, 1, 0);
  const AZ = new THREE.Vector3(0, 0, 1);
  const qx = new THREE.Quaternion();
  const qy = new THREE.Quaternion();
  const qz = new THREE.Quaternion();

  function rot(name, x, y, z) {
    const bone = bones[name];
    qx.setFromAxisAngle(AX, x || 0);
    qy.setFromAxisAngle(AY, y || 0);
    qz.setFromAxisAngle(AZ, z || 0);
    bone.quaternion.copy(restQ[name]).multiply(qx).multiply(qy).multiply(qz);
  }

  function resetAll() {
    for (const name of ROT) {
      bones[name].quaternion.copy(restQ[name]);
    }
    rootBone.position.copy(restP['root.x']);
  }

  // åŸºç¡€å§¿æ€ï¼šåŒè‡‚è‡ªç„¶ä¸‹åž‚ã€å³æ‰‹æ¡ä½é•¿æŸ„æ­¦å™¨ä½¿å…¶æŽ¥è¿‘ç«–ç›´ã€‚
  function base(armDrop) {
    const drop = armDrop === undefined ? 1.25 : armDrop;
    rot('arm_stretch.l', -drop, 0, 0);
    rot('arm_stretch.r', -drop, 0, 0);
    rot('forearm_stretch.l', -0.32, 0, 0);
    rot('forearm_stretch.r', -0.32, 0, 0);
    rot('hand.l', 0.10, 0, 0);
    rot('hand.r', drop * 0.32 + 0.40, 0, 0);
    rot('wing_01.L', -0.05, 0, 0);
    rot('wing_01.R', -0.05, 0, 0);
    rot('wing_02.L', 0.04, 0, 0);
    rot('wing_02.R', 0.04, 0, 0);
  }

  const TAU = Math.PI * 2;
  const walkPhase = (t, d) => TAU * (t / d);

  runtime.animations.register({
    root,
    targets: [
      { node: rootBone, channels: ['position', 'quaternion'] },
      { node: bones['spine_01.x'], channels: ['quaternion'] },
      { node: bones['spine_02.x'], channels: ['quaternion'] },
      { node: bones['spine_03.x'], channels: ['quaternion'] },
      { node: bones['neck.x'], channels: ['quaternion'] },
      { node: bones['head.x'], channels: ['quaternion'] },
      { node: bones['arm_stretch.l'], channels: ['quaternion'] },
      { node: bones['forearm_stretch.l'], channels: ['quaternion'] },
      { node: bones['hand.l'], channels: ['quaternion'] },
      { node: bones['arm_stretch.r'], channels: ['quaternion'] },
      { node: bones['forearm_stretch.r'], channels: ['quaternion'] },
      { node: bones['hand.r'], channels: ['quaternion'] },
      { node: bones['thigh_stretch.l'], channels: ['quaternion'] },
      { node: bones['leg_stretch.l'], channels: ['quaternion'] },
      { node: bones['foot.l'], channels: ['quaternion'] },
      { node: bones['thigh_stretch.r'], channels: ['quaternion'] },
      { node: bones['leg_stretch.r'], channels: ['quaternion'] },
      { node: bones['foot.r'], channels: ['quaternion'] },
      { node: bones['wing_01.L'], channels: ['quaternion'] },
      { node: bones['wing_02.L'], channels: ['quaternion'] },
      { node: bones['wing_01.R'], channels: ['quaternion'] },
      { node: bones['wing_02.R'], channels: ['quaternion'] }
    ],
    actions: [
      {
        // å¾…æœºï¼šè½»å¾®å‘¼å¸ã€ç¿…è†€ç¼“æ…¢èµ·ä¼ï¼Œå³æ‰‹é•¿æŸ„æ­¦å™¨æ‹„åœ°ã€‚
        name: 'Idle', duration: 2.8, fps: 30,
        sampleAt(t) {
          resetAll();
          base();
          const w = Math.sin(walkPhase(t, 2.8));
          rot('spine_02.x', 0.02 * w, 0, 0);
          rot('head.x', -0.025 * w, 0.02 * w, 0);
          rot('arm_stretch.l', -1.25 + 0.03 * w, 0, 0);
          rot('arm_stretch.r', -1.25 + 0.015 * w, 0, 0);
          rot('wing_01.L', -0.05 + 0.09 * w, 0, 0.05);
          rot('wing_01.R', -0.05 + 0.09 * w, 0, -0.05);
          rot('wing_02.L', 0.04 + 0.10 * Math.sin(walkPhase(t, 2.8) - 0.5), 0, 0);
          rot('wing_02.R', 0.04 + 0.10 * Math.sin(walkPhase(t, 2.8) - 0.5), 0, 0);
          rot('thigh_stretch.l', -0.02, 0, 0);
          rot('thigh_stretch.r', -0.02, 0, 0);
          rot('leg_stretch.l', 0.05, 0, 0);
          rot('leg_stretch.r', 0.05, 0, 0);
        }
      },
      {
        // è¡Œèµ°ï¼šå¯¹ä¾§æ‘†è…¿ã€æ‘†è‡‚ï¼Œèº¯å¹²è½»å¾®æ‰­è½¬ï¼Œä¸¤æ¬¡èµ·ä¼ã€‚
        name: 'Walk', duration: 1.0, fps: 30,
        sampleAt(t) {
          resetAll();
          base();
          const p = walkPhase(t, 1.0);
          const s = Math.sin(p);
          const c = Math.cos(p);
          const kneeL = 0.12 + 0.55 * Math.max(0, -s);
          const kneeR = 0.12 + 0.55 * Math.max(0, s);
          rot('thigh_stretch.l', -0.42 * s, 0, 0);
          rot('thigh_stretch.r', 0.42 * s, 0, 0);
          rot('leg_stretch.l', kneeL, 0, 0);
          rot('leg_stretch.r', kneeR, 0, 0);
          rot('foot.l', -0.16 * s, 0, 0);
          rot('foot.r', 0.16 * s, 0, 0);
          rot('arm_stretch.l', -1.25 - 0.26 * s, 0, 0);
          rot('arm_stretch.r', -1.25 + 0.10 * s, 0, 0);
          rot('forearm_stretch.l', -0.36 + 0.10 * s, 0, 0);
          rot('forearm_stretch.r', -0.32 - 0.04 * s, 0, 0);
          rot('hand.r', 0.85, 0, 0);
          rot('spine_01.x', 0.04, 0.06 * s, 0);
          rot('spine_02.x', 0.02, 0.04 * s, 0);
          rot('head.x', -0.03, -0.05 * s, 0);
          rot('wing_01.L', -0.02 + 0.10 * c, 0, 0.08);
          rot('wing_01.R', -0.02 + 0.10 * c, 0, -0.08);
          rot('wing_02.L', 0.06 + 0.08 * c, 0, 0);
          rot('wing_02.R', 0.06 + 0.08 * c, 0, 0);
          rootBone.position.copy(restP['root.x']);
          rootBone.position.y = rootBone.position.y + 0.035 * Math.abs(c);
        }
      },
      {
        // å¥”è·‘ï¼šå¤§å¹…æ‘†è…¿ã€å‰å€¾ã€æ‰‹è‡‚èŠ‚å¥æ›´å¿«ï¼Œç¿…è†€ç•¥å‘åŽæ”¶ã€‚
        name: 'Run', duration: 0.72, fps: 30,
        sampleAt(t) {
          resetAll();
          base();
          const p = walkPhase(t, 0.72);
          const s = Math.sin(p);
          const c = Math.cos(p);
          const kneeL = 0.25 + 0.85 * Math.max(0, -s);
          const kneeR = 0.25 + 0.85 * Math.max(0, s);
          rot('thigh_stretch.l', -0.72 * s, 0, 0);
          rot('thigh_stretch.r', 0.72 * s, 0, 0);
          rot('leg_stretch.l', kneeL, 0, 0);
          rot('leg_stretch.r', kneeR, 0, 0);
          rot('foot.l', -0.22 * s, 0, 0);
          rot('foot.r', 0.22 * s, 0, 0);
          rot('arm_stretch.l', -1.05 - 0.42 * s, 0, 0);
          rot('arm_stretch.r', -1.18 + 0.16 * s, 0, 0);
          rot('forearm_stretch.l', -0.75, 0, 0);
          rot('forearm_stretch.r', -0.40, 0, 0);
          rot('hand.r', 0.82, 0, 0);
          rot('spine_01.x', 0.20, 0.09 * s, 0);
          rot('spine_02.x', 0.06, 0.06 * s, 0);
          rot('head.x', -0.16, -0.07 * s, 0);
          rot('wing_01.L', 0.05 + 0.14 * c, 0, 0.30);
          rot('wing_01.R', 0.05 + 0.14 * c, 0, -0.30);
          rot('wing_02.L', 0.10 + 0.10 * c, 0, 0.10);
          rot('wing_02.R', 0.10 + 0.10 * c, 0, -0.10);
          rootBone.position.copy(restP['root.x']);
          rootBone.position.y = rootBone.position.y + 0.06 * Math.abs(c);
        }
      },
      {
        // å†²åˆºï¼šæ›´å¤§æ­¥å¹…ä¸Žèº«ä½“å‰å€¾ï¼ŒæŽ¥è¿‘é£žè¡Œå‰çš„è“„åŠ›å§¿æ€ã€‚
        name: 'Sprint', duration: 0.56, fps: 30,
        sampleAt(t) {
          resetAll();
          base();
          const p = walkPhase(t, 0.56);
          const s = Math.sin(p);
          const c = Math.cos(p);
          const kneeL = 0.35 + 1.05 * Math.max(0, -s);
          const kneeR = 0.35 + 1.05 * Math.max(0, s);
          rot('thigh_stretch.l', -0.95 * s, 0, 0);
          rot('thigh_stretch.r', 0.95 * s, 0, 0);
          rot('leg_stretch.l', kneeL, 0, 0);
          rot('leg_stretch.r', kneeR, 0, 0);
          rot('foot.l', -0.28 * s, 0, 0);
          rot('foot.r', 0.28 * s, 0, 0);
          rot('arm_stretch.l', -0.85 - 0.55 * s, 0, 0);
          rot('arm_stretch.r', -1.10 + 0.20 * s, 0, 0);
          rot('forearm_stretch.l', -0.95, 0, 0);
          rot('forearm_stretch.r', -0.50, 0, 0);
          rot('hand.r', 0.80, 0, 0);
          rot('spine_01.x', 0.32, 0.11 * s, 0);
          rot('spine_02.x', 0.10, 0.08 * s, 0);
          rot('head.x', -0.26, -0.08 * s, 0);
          rot('wing_01.L', 0.12 + 0.18 * c, 0, 0.55);
          rot('wing_01.R', 0.12 + 0.18 * c, 0, -0.55);
          rot('wing_02.L', 0.16 + 0.12 * c, 0, 0.22);
          rot('wing_02.R', 0.16 + 0.12 * c, 0, -0.22);
          rootBone.position.copy(restP['root.x']);
          rootBone.position.y = rootBone.position.y + 0.085 * Math.abs(c);
        }
      },
      {
        // é£žè¡Œï¼šèº«ä½“å‰å€¾æŽ¥è¿‘æ°´å¹³ï¼ŒåŒè…¿åŽæ‘†ï¼Œç¿…è†€å¤§å¹…æ‰‡åŠ¨ã€‚
        name: 'Fly', duration: 1.1, fps: 30,
        sampleAt(t) {
          resetAll();
          base(0.95);
          const p = walkPhase(t, 1.1);
          const flap = Math.sin(p);
          rot('root.x', 1.05 + 0.05 * flap, 0, 0);
          rot('thigh_stretch.l', 0.35, 0, 0);
          rot('thigh_stretch.r', 0.35, 0, 0);
          rot('leg_stretch.l', 0.45, 0, 0);
          rot('leg_stretch.r', 0.45, 0, 0);
          rot('foot.l', -0.3, 0, 0);
          rot('foot.r', -0.3, 0, 0);
          rot('arm_stretch.l', -0.55, 0, 0);
          rot('arm_stretch.r', -0.75, 0, 0);
          rot('forearm_stretch.l', -0.55, 0, 0);
          rot('forearm_stretch.r', -0.45, 0, 0);
          rot('hand.r', 0.60, 0, 0);
          rot('spine_01.x', -0.10, 0, 0);
          rot('spine_02.x', -0.08, 0, 0);
          rot('head.x', -0.55, 0, 0);
          rot('wing_01.L', 0.30 * flap, 0, 0);
          rot('wing_01.R', 0.30 * flap, 0, 0);
          rot('wing_02.L', 0.34 * Math.sin(p - 0.6), 0, 0);
          rot('wing_02.R', 0.34 * Math.sin(p - 0.6), 0, 0);
          rootBone.position.copy(restP['root.x']);
          rootBone.position.y = rootBone.position.y + 0.08 * flap;
        }
      },
      {
        // æ‚¬åœï¼šèº«ä½“æŽ¥è¿‘ç›´ç«‹ï¼ŒåŒè…¿è‡ªç„¶ä¸‹åž‚ï¼Œç¿…è†€ç¼“æ…¢å¤§å¹…æ‰‡åŠ¨ã€‚
        name: 'Hover', duration: 1.8, fps: 30,
        sampleAt(t) {
          resetAll();
          base(1.05);
          const p = walkPhase(t, 1.8);
          const s = Math.sin(p);
          rot('root.x', 0.24 + 0.04 * s, 0, 0);
          rot('thigh_stretch.l', -0.20, 0, 0);
          rot('thigh_stretch.r', -0.22, 0, 0);
          rot('leg_stretch.l', 0.55, 0, 0);
          rot('leg_stretch.r', 0.50, 0, 0);
          rot('foot.l', 0.18, 0, 0);
          rot('foot.r', 0.18, 0, 0);
          rot('arm_stretch.l', -0.95 + 0.05 * s, 0, 0);
          rot('arm_stretch.r', -1.05 + 0.03 * s, 0, 0);
          rot('forearm_stretch.l', -0.45, 0, 0);
          rot('forearm_stretch.r', -0.35, 0, 0);
          rot('hand.r', 0.72, 0, 0);
          rot('head.x', -0.12, 0.04 * s, 0);
          rot('wing_01.L', 0.25 + 0.42 * s, 0, 0.10);
          rot('wing_01.R', 0.25 + 0.42 * s, 0, -0.10);
          rot('wing_02.L', 0.18 + 0.36 * Math.sin(p - 0.7), 0, 0);
          rot('wing_02.R', 0.18 + 0.36 * Math.sin(p - 0.7), 0, 0);
          rootBone.position.copy(restP['root.x']);
          rootBone.position.y = rootBone.position.y + 0.07 * s;
        }
      },
      {
        // ä¿¯å†²ï¼šèº«ä½“å‡ ä¹Žåž‚ç›´å‘ä¸‹ï¼ŒåŒè‡‚å‰ä¼¸ï¼Œç¿…è†€åŽæ”¶ã€‚
        name: 'Dive', duration: 0.9, fps: 30,
        sampleAt(t) {
          resetAll();
          base(0.85);
          const k = Math.sin(Math.PI * Math.min(1, Math.max(0, t / 0.9)));
          rot('root.x', 0.95 + 0.55 * k, 0, 0);
          rot('thigh_stretch.l', 0.55, 0, 0);
          rot('thigh_stretch.r', 0.52, 0, 0);
          rot('leg_stretch.l', 0.20, 0, 0);
          rot('leg_stretch.r', 0.22, 0, 0);
          rot('foot.l', -0.35, 0, 0);
          rot('foot.r', -0.35, 0, 0);
          rot('arm_stretch.l', -0.30, 0, 0);
          rot('arm_stretch.r', -0.55, 0, 0);
          rot('forearm_stretch.l', -0.25, 0, 0);
          rot('forearm_stretch.r', -0.35, 0, 0);
          rot('hand.r', 0.45, 0, 0);
          rot('head.x', -0.30 - 0.25 * k, 0, 0);
          rot('wing_01.L', -0.20, 0, 0.85 + 0.25 * k);
          rot('wing_01.R', -0.20, 0, -0.85 - 0.25 * k);
          rot('wing_02.L', -0.10, 0, 0.35);
          rot('wing_02.R', -0.10, 0, -0.35);
        }
      },
      {
        // è½åœ°ï¼šå±ˆè†ç¼“å†²åŽé‡æ–°ç«™ç›´ã€‚
        name: 'Land', duration: 0.8, fps: 30,
        sampleAt(t) {
          resetAll();
          const k = Math.sin(Math.PI * Math.min(1, Math.max(0, t / 0.8)));
          base(1.05 - 0.35 * k);
          rot('thigh_stretch.l', -0.35 * k, 0, 0);
          rot('thigh_stretch.r', -0.33 * k, 0, 0);
          rot('leg_stretch.l', 0.85 * k + 0.06, 0, 0);
          rot('leg_stretch.r', 0.82 * k + 0.06, 0, 0);
          rot('foot.l', 0.20 * k, 0, 0);
          rot('foot.r', 0.20 * k, 0, 0);
          rot('spine_01.x', 0.30 * k, 0, 0);
          rot('head.x', -0.20 * k, 0, 0);
          rot('arm_stretch.l', -1.05 - 0.25 * k, 0, 0);
          rot('arm_stretch.r', -1.10 - 0.10 * k, 0, 0);
          rot('wing_01.L', 0.45 * k, 0, 0.25 * k);
          rot('wing_01.R', 0.45 * k, 0, -0.25 * k);
          rot('wing_02.L', 0.30 * k, 0, 0);
          rot('wing_02.R', 0.30 * k, 0, 0);
          rootBone.position.copy(restP['root.x']);
          rootBone.position.y = rootBone.position.y - 0.22 * k;
        }
      },
      {
        // è¿‘æˆ˜æŒ¥å‡»ï¼š0-0.3s æŠ¬èµ·æ­¦å™¨è“„åŠ›ï¼Œ0.3-0.55s æ¨ªå‘åŠˆä¸‹ï¼Œä¹‹åŽå›žåˆ°åŸºç¡€å§¿æ€ã€‚
        name: 'Attack', duration: 1.0, fps: 30,
        sampleAt(t) {
          resetAll();
          base(1.15);
          const t0 = 0.30;
          const t1 = 0.58;
          let wind = 0;
          let strike = 0;
          if (t <= t0) {
            wind = Math.sin(Math.PI * 0.5 * (t / t0));
          } else if (t <= t1) {
            wind = 1 - (t - t0) / (t1 - t0);
            strike = (t - t0) / (t1 - t0);
          } else {
            strike = 1 - (t - t1) / (1 - t1);
          }
          const twist = -0.42 * wind + 0.55 * strike;
          rot('spine_01.x', 0.10 * wind, twist, 0);
          rot('spine_02.x', -0.06 * wind, twist * 0.8, 0);
          rot('head.x', -0.05, -twist * 0.5, 0);
          rot('arm_stretch.r', -1.55 - 0.85 * wind + 0.55 * strike, 0, 0.15 * wind);
          rot('forearm_stretch.r', -0.30 - 0.55 * wind + 0.25 * strike, 0, 0);
          rot('hand.r', 0.80 + 0.35 * wind - 0.35 * strike, 0, 0);
          rot('arm_stretch.l', -1.15 + 0.35 * wind - 0.30 * strike, 0, 0);
          rot('forearm_stretch.l', -0.45 - 0.25 * wind, 0, 0);
          rot('thigh_stretch.l', -0.18 * wind - 0.12 * strike, 0, 0);
          rot('thigh_stretch.r', 0.12 * wind, 0, 0);
          rot('leg_stretch.l', 0.18 + 0.30 * strike, 0, 0);
          rot('leg_stretch.r', 0.15, 0, 0);
          rot('wing_01.L', 0.18 + 0.40 * wind, 0, 0.25 * wind + 0.35 * strike);
          rot('wing_01.R', 0.18 + 0.40 * wind, 0, -0.25 * wind - 0.35 * strike);
          rot('wing_02.L', 0.10 + 0.20 * wind, 0, 0);
          rot('wing_02.R', 0.10 + 0.20 * wind, 0, 0);
          rootBone.position.copy(restP['root.x']);
          rootBone.position.y = rootBone.position.y - 0.05 * strike;
        }
      }
    ]
  });
};

