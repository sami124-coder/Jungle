const THREE = require('three');

// å¥‡å¹»å†’é™©å®¶éª¨éª¼åŠ¨ä½œ v3ï¼šIdle / Walk / Run / Sprint / Jump / Fall / Land / TurnL / TurnR
// ç»‘å®šå§¿æ€å·²æŠŠä¸Šè‡‚å¤–å±•ã€å‰è‡‚å‰å±ˆå†™å…¥è’™çš®ï¼Œæœ¬æ–‡ä»¶åªå åŠ ç›¸å¯¹å¢žé‡ã€‚
// èƒŒåŒ…ã€ä¸¤ä¾§æŒ‚ä»¶ä¸ŽèƒŒéƒ¨æ­¦å™¨å„æœ‰ç‹¬ç«‹éª¨éª¼ï¼ŒæŒ‰æ­¥å­/è½åœ°åšæ»žåŽæ‘†åŠ¨ã€‚
module.exports = (root, runtime) => {
  const NAMES = [
    'Hips', 'Spine', 'Chest', 'Neck', 'Head', 'Backpack',
    'Gear.R', 'Gear.L', 'Sword',
    'Shoulder.R', 'UpperArm.R', 'LowerArm.R', 'Hand.R',
    'Shoulder.L', 'UpperArm.L', 'LowerArm.L', 'Hand.L',
    'UpperLeg.R', 'LowerLeg.R', 'Foot.R', 'Toe.R',
    'UpperLeg.L', 'LowerLeg.L', 'Foot.L', 'Toe.L',
  ];

  const rig = {};
  for (const name of NAMES) {
    const bone = runtime.boneByName(name);
    if (!bone) throw new Error('ç¼ºå°‘éª¨éª¼ ' + name);
    rig[name] = { bone, rest: bone.quaternion.clone(), restPos: bone.position.clone() };
  }

  const X = new THREE.Vector3(1, 0, 0);
  const Y = new THREE.Vector3(0, 1, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const qTmp = new THREE.Quaternion();
  const offset = new THREE.Vector3();

  // å±€éƒ¨ X è¿‘ä¼¼æ¨¡åž‹å·¦å³è½´ï¼š+X ä½¿è‚¢ä½“/æŒ‚ä»¶å‘åŽæ‘†ï¼Œ-X å‘å‰æ‘†ã€‚
  // å³è‡‚å±€éƒ¨ -Z ä¸ºå¤–å±•ï¼Œå·¦è‡‚ +Z ä¸ºå¤–å±•ï¼ˆç»‘å®šå§¿æ€å·²å¤–å±• 5.2Â°ï¼‰ã€‚
  function R(name, ax, ay, az) {
    const item = rig[name];
    qTmp.copy(item.rest);
    if (ax) qTmp.multiply(new THREE.Quaternion().setFromAxisAngle(X, ax));
    if (ay) qTmp.multiply(new THREE.Quaternion().setFromAxisAngle(Y, ay));
    if (az) qTmp.multiply(new THREE.Quaternion().setFromAxisAngle(Z, az));
    item.bone.quaternion.copy(qTmp);
  }

  function resetAll() {
    for (const name of NAMES) {
      rig[name].bone.quaternion.copy(rig[name].rest);
      if (name === 'Backpack') {
        rig[name].bone.position.copy(rig[name].restPos);
      }
    }
    rig.Hips.bone.position.copy(rig.Hips.restPos);
  }

  function hipOffsetY(dy) {
    offset.set(0, dy, 0);
    offset.applyQuaternion(rig.Hips.rest);
    rig.Hips.bone.position.copy(rig.Hips.restPos).add(offset);
  }

  // Backpack çš„çˆ¶çº§æ˜¯ Chestï¼ŒChest å±€éƒ¨ Y æœä¸Šï¼Œå› æ­¤ç›´æŽ¥æ²¿ Y å¹³ç§»å³å¯åšä¸Šä¸‹èµ·ä¼
  function packBob(dy) {
    offset.set(0, dy, 0);
    rig.Backpack.bone.position.copy(rig.Backpack.restPos).add(offset);
  }

  function clamp01(x) {
    return Math.max(0, Math.min(1, x));
  }

  function smooth(x) {
    const t = clamp01(x);
    return t * t * (3 - 2 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  const targets = NAMES.map((name) => {
    if (name === 'Hips' || name === 'Backpack') return { node: rig[name].bone, channels: ['quaternion', 'position'] };
    return { node: rig[name].bone, channels: ['quaternion'] };
  });

  // ---------------------------------------------------------------- Idle
  // å‘¼å¸ + é‡å¿ƒè½»å¾®å·¦å³è½¬ç§»ï¼›èƒŒåŒ…/æŒ‚ä»¶ä¿ç•™æžå°çš„ä½™æ‘†ï¼Œçœ‹èµ·æ¥å·²ç»ç¨³å®š
  function idle(t) {
    resetAll();
    const breath = Math.sin((2 * Math.PI * t) / 4);
    const sway = Math.sin((Math.PI * t) / 4);
    R('Hips', 0.006 * breath, 0.012 * sway, 0.012 * sway);
    R('Spine', 0.008 * breath, 0.006 * sway, 0);
    R('Chest', 0.014 * breath, 0.012 * sway, -0.006 * sway);
    R('Neck', -0.006 * breath, 0.02 * sway, 0);
    R('Head', -0.012 * breath, 0.035 * Math.sin((Math.PI * t) / 4 + 0.6), 0.006 * sway);
    R('Shoulder.R', 0, 0, -0.015 * breath);
    R('Shoulder.L', 0, 0, 0.015 * breath);
    R('UpperArm.R', 0.02 * breath, 0, -0.030);
    R('UpperArm.L', 0.02 * breath, 0, 0.030);
    R('LowerArm.R', 0.12 + 0.02 * breath, 0, 0);
    R('LowerArm.L', 0.12 + 0.02 * breath, 0, 0);
    R('UpperLeg.R', 0.02 * breath, 0, 0.01);
    R('UpperLeg.L', 0.02 * breath, 0, -0.01);
    R('LowerLeg.R', 0.04, 0, 0);
    R('LowerLeg.L', 0.04, 0, 0);

    R('Backpack', 0.008 * Math.sin((2 * Math.PI * t) / 4 - 0.7), 0.010 * Math.sin((Math.PI * t) / 4 - 0.5), 0.006 * sway);
    R('Gear.R', 0.010 * Math.sin((Math.PI * t) / 4 - 0.9), 0, -0.015 - 0.010 * Math.sin((Math.PI * t) / 4 - 0.7));
    R('Gear.L', 0.010 * Math.sin((Math.PI * t) / 4 - 0.9), 0, 0.015 + 0.010 * Math.sin((Math.PI * t) / 4 - 0.7));
    R('Sword', 0.006 * Math.sin((2 * Math.PI * t) / 4 - 0.9), 0, -0.004 * sway);

    hipOffsetY(0.004 * breath);
    packBob(0.003 * breath);
  }

  // ---------------------------------------------------------------- Walk
  // 1.0s ä¸€ä¸ªå®Œæ•´æ­¥æ€ï¼šå‰è„šè·Ÿç€åœ° -> æ”¯æ’‘ -> åŽè„šè¶¾ç¦»åœ° -> æ‘†åŠ¨
  function walk(t) {
    resetAll();
    const w = (2 * Math.PI * t) / 1.0;
    const s = Math.sin(w);
    const c = Math.cos(w);

    const thighR = -0.42 * s;
    const thighL = 0.42 * s;
    const kneeR = 0.10 + 0.48 * Math.max(0, Math.sin(w + 2.3));
    const kneeL = 0.10 + 0.48 * Math.max(0, Math.sin(w + Math.PI + 2.3));
    const toeOffR = Math.max(0, Math.sin(w - 2.4));
    const toeOffL = Math.max(0, Math.sin(w + Math.PI - 2.4));
    const footR = -(thighR + kneeR) * 0.55 - 0.10 * Math.max(0, -s) + 0.24 * toeOffR;
    const footL = -(thighL + kneeL) * 0.55 - 0.10 * Math.max(0, s) + 0.24 * toeOffL;

    R('UpperLeg.R', thighR, 0, 0.02);
    R('UpperLeg.L', thighL, 0, -0.02);
    R('LowerLeg.R', kneeR, 0, 0);
    R('LowerLeg.L', kneeL, 0, 0);
    R('Foot.R', footR, 0, 0);
    R('Foot.L', footL, 0, 0);
    R('Toe.R', -0.30 * toeOffR, 0, 0);
    R('Toe.L', -0.30 * toeOffL, 0, 0);

    R('Hips', 0.01, -0.10 * s, 0.03 * c);
    R('Spine', 0.02, 0.06 * s, -0.015 * c);
    R('Chest', 0.04 + 0.015 * Math.cos(2 * w), 0.12 * s, -0.02 * c);
    R('Neck', -0.01, -0.04 * s, 0);
    R('Head', -0.02, -0.05 * s, 0.01 * c);

    R('Shoulder.R', 0.02 * s, 0, 0.02);
    R('Shoulder.L', -0.02 * s, 0, -0.02);
    R('UpperArm.R', 0.32 * s, 0, -0.045);
    R('UpperArm.L', -0.32 * s, 0, 0.045);
    R('LowerArm.R', 0.30 + 0.14 * Math.max(0, -s), 0, 0);
    R('LowerArm.L', 0.30 + 0.14 * Math.max(0, s), 0, 0);
    R('Hand.R', 0.06 * s, 0, 0);
    R('Hand.L', -0.06 * s, 0, 0);

    // èƒŒåŒ…ï¼šåŠæ­¥æ»žåŽçš„å·¦å³æ‘† + åŒé¢‘é¢ ç°¸ï¼›æŒ‚ä»¶åœ¨åŒ…ä¸Šå†æ»žåŽä¸€ç‚¹
    R('Backpack', 0.018 * Math.cos(2 * w - 0.6), -0.030 * s, 0.016 * c);
    R('Gear.R', 0.030 * Math.sin(w - 0.55), 0, -0.020 - 0.025 * Math.sin(w - 0.75));
    R('Gear.L', 0.030 * Math.sin(w - 0.55), 0, 0.020 + 0.025 * Math.sin(w - 0.75));
    R('Sword', 0.012 * Math.sin(w - 0.6), 0, -0.010 * Math.sin(w - 0.45));

    // æŒ‰æ”¯æ’‘è…¿çš„å®žé™…é•¿åº¦è¡¥å¿é«‹éƒ¨é«˜åº¦ï¼Œé¿å…æ‘†åŠ¨è…¿æŠ¬èµ·æ—¶æ”¯æ’‘è„šç¦»åœ°/æ»‘åŠ¨
    const legR = 0.425 * Math.cos(thighR) + 0.37 * Math.cos(thighR + kneeR);
    const legL = 0.425 * Math.cos(thighL) + 0.37 * Math.cos(thighL + kneeL);
    const restLen = 0.425 + 0.37 * Math.cos(0.10);
    hipOffsetY((Math.max(legR, legL) - restLen) * 0.9);
    packBob(0.006 * Math.sin(2 * w - 0.6));
  }

  // ---------------------------------------------------------------- Run
  // 0.62s æ­¥æ€ï¼Œèº«ä½“å‰å€¾ã€æ‘†è‡‚æ›´å¤§ã€è…¾ç©ºç›¸æ›´æ˜Žæ˜¾
  function run(t) {
    resetAll();
    const w = (2 * Math.PI * t) / 0.62;
    const s = Math.sin(w);
    const c = Math.cos(w);

    const thighR = -0.86 * s;
    const thighL = 0.86 * s;
    const kneeR = 0.20 + 1.05 * Math.max(0, Math.sin(w + 2.1));
    const kneeL = 0.20 + 1.05 * Math.max(0, Math.sin(w + Math.PI + 2.1));
    const toeOffR = Math.max(0, Math.sin(w - 2.5));
    const toeOffL = Math.max(0, Math.sin(w + Math.PI - 2.5));
    const footR = -(thighR + kneeR) * 0.5 - 0.16 * Math.max(0, -s) + 0.30 * toeOffR;
    const footL = -(thighL + kneeL) * 0.5 - 0.16 * Math.max(0, s) + 0.30 * toeOffL;

    R('UpperLeg.R', thighR, 0, 0.03);
    R('UpperLeg.L', thighL, 0, -0.03);
    R('LowerLeg.R', kneeR, 0, 0);
    R('LowerLeg.L', kneeL, 0, 0);
    R('Foot.R', footR, 0, 0);
    R('Foot.L', footL, 0, 0);
    R('Toe.R', -0.35 * toeOffR, 0, 0);
    R('Toe.L', -0.35 * toeOffL, 0, 0);

    R('Hips', 0.055, -0.14 * s, 0.04 * c);
    R('Spine', 0.07, 0.09 * s, -0.02 * c);
    const chestX = 0.145 + 0.018 * Math.cos(2 * w);
    R('Chest', chestX, 0.18 * s, -0.03 * c);
    R('Neck', -0.08, -0.06 * s, 0);
    R('Head', -0.10, -0.06 * s, 0.015 * c);

    R('Shoulder.R', 0.04 * s, 0, 0.03);
    R('Shoulder.L', -0.04 * s, 0, -0.03);
    R('UpperArm.R', 0.46 * s, 0, -0.065);
    R('UpperArm.L', -0.46 * s, 0, 0.065);
    R('LowerArm.R', 0.92 + 0.16 * Math.max(0, -s), 0, 0);
    R('LowerArm.L', 0.92 + 0.16 * Math.max(0, s), 0, 0);
    R('Hand.R', 0.10 * s, 0, 0);
    R('Hand.L', -0.10 * s, 0, 0);

    // èƒŒåŒ…è·Ÿéšè…°éƒ¨ã€ä¿ç•™æ»žåŽï¼›æŒ‚ä»¶ä¸Žå‰‘å†æ™šåŠæ‹
    const packFollowX = -1.10 * (chestX - 0.07);
    R('Backpack', packFollowX + 0.030 * Math.cos(2 * w - 0.5), -0.042 * s, 0.024 * c);
    R('Gear.R', 0.035 * Math.sin(w - 0.6), 0, -0.040 - 0.025 * Math.sin(w - 0.85));
    R('Gear.L', 0.035 * Math.sin(w - 0.6), 0, 0.040 + 0.025 * Math.sin(w - 0.85));
    R('Sword', 0.018 * Math.sin(w - 0.65), 0, -0.014 * Math.sin(w - 0.5));

    // æ”¯æ’‘è…¿é•¿åº¦è¡¥å¿ + è…¾ç©ºç›¸é¢å¤–æŠ¬å‡
    const legR = 0.425 * Math.cos(thighR) + 0.37 * Math.cos(thighR + kneeR);
    const legL = 0.425 * Math.cos(thighL) + 0.37 * Math.cos(thighL + kneeL);
    const restLen = 0.425 + 0.37 * Math.cos(0.18);
    const flight = Math.max(0, Math.min(1, (Math.min(kneeR, kneeL) - 0.55) / 0.5));
    hipOffsetY((Math.max(legR, legL) - restLen) * 0.85 + 0.045 * flight);
    packBob(0.012 * Math.sin(2 * w - 0.5));
  }

  // ---------------------------------------------------------------- Sprint
  // 0.50s å†²åˆºæ­¥æ€ï¼šæ›´å¤§å‰å€¾ã€æ›´å¤§æ‘†è‡‚/æ‘†è…¿ã€æ›´å¼ºèƒŒåŒ…ä¸ŽæŒ‚ä»¶æƒ¯æ€§
  function sprint(t) {
    resetAll();
    const w = (2 * Math.PI * t) / 0.50;
    const s = Math.sin(w);
    const c = Math.cos(w);

    const thighR = -0.96 * s;
    const thighL = 0.96 * s;
    const kneeR = 0.22 + 1.12 * Math.max(0, Math.sin(w + 2.05));
    const kneeL = 0.22 + 1.12 * Math.max(0, Math.sin(w + Math.PI + 2.05));
    const toeOffR = Math.max(0, Math.sin(w - 2.5));
    const toeOffL = Math.max(0, Math.sin(w + Math.PI - 2.5));
    const footR = -(thighR + kneeR) * 0.48 - 0.18 * Math.max(0, -s) + 0.32 * toeOffR;
    const footL = -(thighL + kneeL) * 0.48 - 0.18 * Math.max(0, s) + 0.32 * toeOffL;

    R('UpperLeg.R', thighR, 0, 0.035);
    R('UpperLeg.L', thighL, 0, -0.035);
    R('LowerLeg.R', kneeR, 0, 0);
    R('LowerLeg.L', kneeL, 0, 0);
    R('Foot.R', footR, 0, 0);
    R('Foot.L', footL, 0, 0);
    R('Toe.R', -0.38 * toeOffR, 0, 0);
    R('Toe.L', -0.38 * toeOffL, 0, 0);

    R('Hips', 0.055, -0.16 * s, 0.045 * c);
    R('Spine', 0.075, 0.10 * s, -0.025 * c);
    const chestX = 0.185 + 0.022 * Math.cos(2 * w);
    R('Chest', chestX, 0.20 * s, -0.035 * c);
    R('Neck', -0.11, -0.07 * s, 0);
    R('Head', -0.13, -0.07 * s, 0.018 * c);

    R('Shoulder.R', 0.05 * s, 0, 0.035);
    R('Shoulder.L', -0.05 * s, 0, -0.035);
    R('UpperArm.R', 0.60 * s, 0, -0.080);
    R('UpperArm.L', -0.60 * s, 0, 0.080);
    R('LowerArm.R', 1.04 + 0.18 * Math.max(0, -s), 0, 0);
    R('LowerArm.L', 1.04 + 0.18 * Math.max(0, s), 0, 0);
    R('Hand.R', 0.12 * s, 0, 0);
    R('Hand.L', -0.12 * s, 0, 0);

    const packFollowX = -1.10 * (chestX - 0.07);
    R('Backpack', packFollowX + 0.045 * Math.cos(2 * w - 0.5), -0.055 * s, 0.030 * c);
    R('Gear.R', 0.050 * Math.sin(w - 0.6), 0, -0.050 - 0.030 * Math.sin(w - 0.85));
    R('Gear.L', 0.050 * Math.sin(w - 0.6), 0, 0.050 + 0.030 * Math.sin(w - 0.85));
    R('Sword', 0.024 * Math.sin(w - 0.65), 0, -0.018 * Math.sin(w - 0.5));

    const legR = 0.425 * Math.cos(thighR) + 0.37 * Math.cos(thighR + kneeR);
    const legL = 0.425 * Math.cos(thighL) + 0.37 * Math.cos(thighL + kneeL);
    const restLen = 0.425 + 0.37 * Math.cos(0.22);
    const flight = Math.max(0, Math.min(1, (Math.min(kneeR, kneeL) - 0.60) / 0.5));
    hipOffsetY((Math.max(legR, legL) - restLen) * 0.85 + 0.050 * flight);
    packBob(0.018 * Math.sin(2 * w - 0.5));
  }

  // ---------------------------------------------------------------- Jump
  // é¢„è¹² -> è¹¬ä¼¸ -> ç©ºä¸­æ”¶è…¿ï¼›èƒŒåŒ…ä¸‹åŽ‹åŽä¸Šæµ®ï¼ŒæŒ‚ä»¶æ»žåŽæ‘†åŠ¨
  function jump(t) {
    resetAll();
    const crouch = smooth(t / 0.12);
    const extend = smooth((t - 0.12) / 0.14);
    const tuck = smooth((t - 0.26) / 0.29);

    const hip = lerp(lerp(-0.11 * crouch, 0.05, extend), 0.0, tuck);
    const thigh = lerp(lerp(-0.45 * crouch, -0.06, extend), -0.58, tuck);
    const knee = lerp(lerp(0.95 * crouch, 0.10, extend), 0.72, tuck);
    const foot = lerp(lerp(-0.35 * crouch, 0.12, extend), 0.05, tuck);
    const arm = lerp(lerp(0.60 * crouch, -1.20, extend), -0.85, tuck);
    const elbow = lerp(lerp(0.40 * crouch, 0.18, extend), 0.55, tuck);
    const chest = lerp(lerp(0.22 * crouch, -0.06, extend), 0.02, tuck);

    R('UpperLeg.R', thigh, 0, 0.03);
    R('UpperLeg.L', thigh, 0, -0.03);
    R('LowerLeg.R', knee, 0, 0);
    R('LowerLeg.L', knee, 0, 0);
    R('Foot.R', foot, 0, 0);
    R('Foot.L', foot, 0, 0);
    R('Toe.R', -0.2 * crouch, 0, 0);
    R('Toe.L', -0.2 * crouch, 0, 0);
    R('UpperArm.R', arm, 0, -0.10);
    R('UpperArm.L', arm, 0, 0.10);
    R('LowerArm.R', elbow, 0, 0);
    R('LowerArm.L', elbow, 0, 0);
    R('Chest', chest, 0, 0);
    R('Spine', chest * 0.5, 0, 0);
    R('Hips', chest * 0.25, 0, 0);
    R('Head', -chest * 0.6, 0, 0);

    const packLift = -0.06 * crouch + 0.05 * extend + 0.03 * tuck;
    R('Backpack', -0.05 * crouch + 0.04 * extend + 0.03 * tuck, 0, 0);
    R('Gear.R', 0.08 * crouch - 0.05 * tuck, 0, -0.030 - 0.030 * tuck);
    R('Gear.L', 0.08 * crouch - 0.05 * tuck, 0, 0.030 + 0.030 * tuck);
    R('Sword', 0.020 * crouch + 0.012 * tuck, 0, 0);
    hipOffsetY(hip);
    packBob(packLift * 0.5);
  }

  // ---------------------------------------------------------------- Fall
  // ä¸‹è½ï¼šåŒè‡‚å¤–å±•ã€åŒè…¿ä¸å¯¹ç§°æ”¶æ”¾ï¼ŒèƒŒåŒ…ä¸ŽæŒ‚ä»¶ä¸Šé£˜
  function fall(t) {
    resetAll();
    const w = (2 * Math.PI * t) / 0.8;
    const s = Math.sin(w);
    R('UpperLeg.R', -0.38 + 0.09 * s, 0, 0.12);
    R('UpperLeg.L', -0.20 - 0.09 * s, 0, -0.12);
    R('LowerLeg.R', 0.62, 0, 0);
    R('LowerLeg.L', 0.40, 0, 0);
    R('Foot.R', 0.18, 0, 0);
    R('Foot.L', 0.12, 0, 0);
    R('UpperArm.R', -0.55 + 0.06 * s, 0, -0.45);
    R('UpperArm.L', -0.55 - 0.06 * s, 0, 0.45);
    R('LowerArm.R', 0.50, 0, 0);
    R('LowerArm.L', 0.50, 0, 0);
    R('Chest', 0.05, 0.05 * s, 0);
    R('Spine', 0.02, 0.03 * s, 0);
    R('Head', -0.12, 0.02 * s, 0);

    R('Backpack', 0.05 + 0.012 * s, 0.018 * s, 0.012 * s);
    R('Gear.R', -0.02 + 0.020 * s, 0, -0.050 - 0.020 * s);
    R('Gear.L', -0.02 + 0.020 * s, 0, 0.050 + 0.020 * s);
    R('Sword', 0.020 + 0.008 * s, 0, -0.006 * s);

    hipOffsetY(0.008 * Math.sin(w));
    packBob(0.010 + 0.004 * s);
  }

  // ---------------------------------------------------------------- Land
  // å†²å‡» -> æ·±è¹²ç¼“å†² -> å›žç¨³ï¼ŒèƒŒåŒ…ä¸ŽæŒ‚ä»¶äºŒæ¬¡å›žå¼¹
  function land(t) {
    resetAll();
    const impact = smooth(t / 0.10);
    const recover = smooth((t - 0.12) / 0.36);
    const crouch = impact * (1 - recover);
    const settle = (1 - recover) * Math.sin((t / 0.5) * Math.PI * 2.5) * 0.4;

    R('UpperLeg.R', -0.52 * crouch, 0, 0.05);
    R('UpperLeg.L', -0.52 * crouch, 0, -0.05);
    R('LowerLeg.R', 1.02 * crouch, 0, 0);
    R('LowerLeg.L', 1.02 * crouch, 0, 0);
    R('Foot.R', -0.34 * crouch, 0, 0);
    R('Foot.L', -0.34 * crouch, 0, 0);
    R('Toe.R', -0.1 * crouch, 0, 0);
    R('Toe.L', -0.1 * crouch, 0, 0);
    R('UpperArm.R', -0.50 * crouch, 0, -0.20 * crouch);
    R('UpperArm.L', -0.50 * crouch, 0, 0.20 * crouch);
    R('LowerArm.R', 0.40 * crouch, 0, 0);
    R('LowerArm.L', 0.40 * crouch, 0, 0);
    R('Chest', 0.26 * crouch, 0, 0);
    R('Spine', 0.12 * crouch, 0, 0);
    R('Head', -0.14 * crouch, 0, 0);

    R('Backpack', -0.055 * crouch + 0.030 * settle, 0.012 * settle, 0);
    R('Gear.R', 0.075 * crouch + 0.030 * settle, 0, -0.030 - 0.025 * crouch);
    R('Gear.L', 0.075 * crouch + 0.030 * settle, 0, 0.030 + 0.025 * crouch);
    R('Sword', 0.018 * crouch + 0.008 * settle, 0, 0);

    hipOffsetY(-0.12 * crouch);
    packBob(-0.016 * crouch + 0.008 * settle);
  }

  // ---------------------------------------------------------------- Turn
  // è½¬å‘æ—¶çš„å°æ­¥äº¤å‰ä¸Žèº¯å¹²å…ˆè½¬ã€èƒŒåŒ…ä¸ŽæŒ‚ä»¶æ»žåŽï¼›dir=+1 å·¦è½¬ï¼Œ-1 å³è½¬
  function turn(t, dir) {
    resetAll();
    const u = clamp01(t / 0.45);
    const env = Math.sin(Math.PI * u);
    const lead = Math.sin(Math.PI * u) * dir;

    R('Hips', 0.03 * env, 0.20 * lead, 0.05 * lead);
    R('Spine', 0.02 * env, 0.08 * lead, -0.03 * lead);
    R('Chest', 0.05 * env, 0.16 * lead, -0.04 * lead);
    R('Neck', 0, 0.05 * lead, 0);
    R('Head', -0.02 * env, 0.10 * lead, 0.02 * lead);

    // å¤–ä¾§è…¿è¿ˆæ­¥ï¼Œå†…ä¾§è…¿æ”¯æ’‘
    R('UpperLeg.R', -0.30 * env * (dir > 0 ? 1 : 0.3), 0, 0.05 * dir);
    R('UpperLeg.L', -0.30 * env * (dir < 0 ? 1 : 0.3), 0, -0.05 * dir);
    R('LowerLeg.R', 0.45 * env * (dir > 0 ? 1 : 0.35), 0, 0);
    R('LowerLeg.L', 0.45 * env * (dir < 0 ? 1 : 0.35), 0, 0);
    R('Foot.R', -0.20 * env * (dir > 0 ? 1 : 0.35), 0, 0);
    R('Foot.L', -0.20 * env * (dir < 0 ? 1 : 0.35), 0, 0);

    R('UpperArm.R', 0.18 * env * dir, 0, -0.060);
    R('UpperArm.L', -0.18 * env * dir, 0, 0.060);
    R('LowerArm.R', 0.30, 0, 0);
    R('LowerArm.L', 0.30, 0, 0);
    R('Backpack', 0.018 * env, -0.055 * lead, -0.030 * lead);
    R('Gear.R', 0.03 * env, 0, -0.02 - 0.045 * lead);
    R('Gear.L', 0.03 * env, 0, 0.02 + 0.045 * lead);
    R('Sword', 0.012 * env, 0, -0.012 * lead);
    hipOffsetY(-0.02 * env);
    packBob(-0.004 * env);
  }

  runtime.animations.register({
    root,
    targets,
    actions: [
      { name: 'Idle', duration: 4, fps: 30, sampleAt: idle },
      { name: 'Walk', duration: 1.0, fps: 30, sampleAt: walk },
      { name: 'Run', duration: 0.62, fps: 30, sampleAt: run },
      { name: 'Sprint', duration: 0.50, fps: 30, sampleAt: sprint },
      { name: 'Jump', duration: 0.55, fps: 30, sampleAt: jump },
      { name: 'Fall', duration: 0.8, fps: 30, sampleAt: fall },
      { name: 'Land', duration: 0.5, fps: 30, sampleAt: land },
      { name: 'TurnL', duration: 0.45, fps: 30, sampleAt: (t) => turn(t, 1) },
      { name: 'TurnR', duration: 0.45, fps: 30, sampleAt: (t) => turn(t, -1) },
    ],
  });
};
