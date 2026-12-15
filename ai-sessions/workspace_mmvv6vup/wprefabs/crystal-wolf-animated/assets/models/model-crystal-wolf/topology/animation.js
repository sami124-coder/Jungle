// 幽紫水晶狼骨骼动作
// 坐标约定：模型空间 +Z 向前、+Y 向上；关节旋转按 rest * qX * qY * qZ 组合。
const THREE = require('three');

module.exports = (root, runtime) => {
  const BONE_NAMES = [
    'pelvis', 'spine_01', 'spine_02', 'chest', 'neck', 'head', 'jaw',
    'ear.L', 'ear.R', 'tail_01', 'tail_02', 'tail_03', 'tail_04',
    'front_upper_leg.L', 'front_lower_leg.L', 'front_paw.L',
    'front_upper_leg.R', 'front_lower_leg.R', 'front_paw.R',
    'hind_upper_leg.L', 'hind_lower_leg.L', 'hind_paw.L',
    'hind_upper_leg.R', 'hind_lower_leg.R', 'hind_paw.R',
  ];

  const bones = {};
  const rest = {};
  const restPos = {};
  for (const name of BONE_NAMES) {
    const b = runtime.boneByName(name);
    bones[name] = b;
    rest[name] = b.quaternion.clone();
    restPos[name] = b.position.clone();
  }
  const pelvis = bones['pelvis'];

  const AX = new THREE.Vector3(1, 0, 0);
  const AY = new THREE.Vector3(0, 1, 0);
  const AZ = new THREE.Vector3(0, 0, 1);
  const QX = new THREE.Quaternion();
  const QY = new THREE.Quaternion();
  const QZ = new THREE.Quaternion();
  const ZERO = [0, 0, 0];

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;

  // 局部脉冲：在 center 附近隆起，边界回到 0
  function pulse(t, center, width) {
    const d = Math.abs(t - center) / width;
    if (d >= 1) return 0;
    return 0.5 + 0.5 * Math.cos(Math.PI * d);
  }

  // 单腿步态：stance 阶段脚向后蹬地，swing 阶段抬腿前摆
  function gaitLeg(phase, stride, knee, pawComp) {
    const s = ((phase % 1) + 1) % 1;
    if (s < 0.55) {
      const u = s / 0.55;
      const upper = -stride + 2 * stride * u;
      const lower = knee * 0.12 * Math.sin(Math.PI * u);
      const paw = -pawComp * (upper + lower);
      return [upper, lower, paw];
    }
    const u = (s - 0.55) / 0.45;
    const e = smooth(u);
    const upper = stride - 2 * stride * e;
    const lower = knee * Math.sin(Math.PI * u);
    const paw = -pawComp * (upper + lower) - 0.35 * Math.sin(Math.PI * u);
    return [upper, lower, paw];
  }

  function applyPose(pose, pelvisOffset) {
    for (const name of BONE_NAMES) {
      const b = bones[name];
      const r = pose[name] || ZERO;
      b.quaternion.copy(rest[name]);
      if (r[0]) {
        QX.setFromAxisAngle(AX, r[0]);
        b.quaternion.multiply(QX);
      }
      if (r[1]) {
        QY.setFromAxisAngle(AY, r[1]);
        b.quaternion.multiply(QY);
      }
      if (r[2]) {
        QZ.setFromAxisAngle(AZ, r[2]);
        b.quaternion.multiply(QZ);
      }
    }
    const p = restPos['pelvis'];
    const o = pelvisOffset || ZERO;
    pelvis.position.set(p.x + o[0], p.y + o[1], p.z + o[2]);
  }

  const targets = BONE_NAMES.map((name) => ({
    node: bones[name],
    channels: name === 'pelvis' ? ['quaternion', 'position'] : ['quaternion'],
  }));

  // ---------------- 姿态生成 ----------------
  function idlePose(t) {
    const T = 3;
    const breath = Math.sin(TAU * t / 1.5);
    const sway = Math.sin(TAU * t / T);
    const look = Math.sin(TAU * t / 3 + 0.6);
    const earFlick = 0.5 * pulse(t, 1.15, 0.22) + 0.42 * pulse(t, 2.55, 0.18);
    const pose = {
      pelvis: [0.012 * breath, 0, 0],
      spine_01: [0.016 * breath, 0, 0.012 * sway],
      spine_02: [0.02 * breath, 0, 0.018 * sway],
      chest: [-0.028 * breath, 0, 0.01 * sway],
      neck: [0.03 + 0.03 * breath, 0, 0.05 * look],
      head: [-0.02 + 0.025 * breath, 0.03 * sway, 0.09 * look],
      jaw: [0.02 + 0.01 * breath, 0, 0],
      'ear.L': [-0.12 * earFlick, 0.10 * earFlick, 0.16 * earFlick],
      'ear.R': [-0.10 * earFlick, -0.08 * earFlick, -0.14 * earFlick],
      tail_01: [0.10 + 0.04 * breath, 0, 0.10 * sway],
      tail_02: [0.12, 0, 0.14 * Math.sin(TAU * t / T - 0.5)],
      tail_03: [0.10, 0, 0.16 * Math.sin(TAU * t / T - 0.9)],
      tail_04: [0.06, 0, 0.14 * Math.sin(TAU * t / T - 1.3)],
    };
    return { pose, offset: [0, 0.006 * breath, 0] };
  }

  function walkPose(t) {
    const T = 1.2;
    const ph = t / T;
    const stride = 0.20;
    const knee = 0.34;
    const lf = gaitLeg(ph + 0.00, stride, knee, 0.55);
    const rh = gaitLeg(ph + 0.25, stride, knee, 0.55);
    const rf = gaitLeg(ph + 0.50, stride, knee, 0.55);
    const lh = gaitLeg(ph + 0.75, stride, knee, 0.55);
    const bob = Math.sin(TAU * ph * 2);
    const sway = Math.sin(TAU * ph);
    return {
      pose: {
        pelvis: [0.01 * bob, 0, 0.012 * sway],
        spine_01: [0.015 * bob, 0, 0.02 * sway],
        spine_02: [0.02 * bob, 0, 0.025 * sway],
        chest: [-0.02 * bob, 0, 0.015 * sway],
        neck: [0.03 + 0.02 * bob, 0, 0.03 * sway],
        head: [-0.03 - 0.02 * bob, 0, -0.02 * sway],
        jaw: [0.02, 0, 0],
        'ear.L': [0.02 * sway, 0, 0.03 * sway],
        'ear.R': [0.02 * sway, 0, 0.03 * sway],
        tail_01: [0.12, 0, 0.10 * Math.sin(TAU * ph)],
        tail_02: [0.14, 0, 0.14 * Math.sin(TAU * ph - 0.4)],
        tail_03: [0.12, 0, 0.16 * Math.sin(TAU * ph - 0.8)],
        tail_04: [0.08, 0, 0.14 * Math.sin(TAU * ph - 1.2)],
        'front_upper_leg.L': [lf[0], 0, 0],
        'front_lower_leg.L': [lf[1], 0, 0],
        'front_paw.L': [lf[2], 0, 0],
        'front_upper_leg.R': [rf[0], 0, 0],
        'front_lower_leg.R': [rf[1], 0, 0],
        'front_paw.R': [rf[2], 0, 0],
        'hind_upper_leg.L': [lh[0], 0, 0],
        'hind_lower_leg.L': [lh[1], 0, 0],
        'hind_paw.L': [lh[2], 0, 0],
        'hind_upper_leg.R': [rh[0], 0, 0],
        'hind_lower_leg.R': [rh[1], 0, 0],
        'hind_paw.R': [rh[2], 0, 0],
      },
      offset: [0, 0.008 * bob, 0],
    };
  }

  function gallopPose(t, T, stride, knee, intensity) {
    const ph = t / T;
    const lf = gaitLeg(ph + 0.50, stride, knee, 0.5);
    const rf = gaitLeg(ph + 0.58, stride, knee, 0.5);
    const lh = gaitLeg(ph + 0.02, stride * 0.95, knee, 0.5);
    const rh = gaitLeg(ph + 0.10, stride * 0.95, knee, 0.5);
    const bob = Math.sin(TAU * ph + 0.6);
    const flex = Math.sin(TAU * ph);
    return {
      pose: {
        pelvis: [0.03 * flex * intensity, 0, 0.02 * Math.sin(TAU * ph)],
        spine_01: [0.05 * flex * intensity, 0, 0.02 * Math.sin(TAU * ph)],
        spine_02: [0.06 * flex * intensity, 0, 0.03 * Math.sin(TAU * ph)],
        chest: [-0.04 * flex * intensity - 0.02, 0, 0.02 * Math.sin(TAU * ph)],
        neck: [0.05 + 0.03 * flex, 0, 0.02 * Math.sin(TAU * ph)],
        head: [-0.06 - 0.03 * flex, 0, -0.02 * Math.sin(TAU * ph)],
        jaw: [0.06 + 0.04 * Math.max(0, bob), 0, 0],
        'ear.L': [0.06, 0, 0.06],
        'ear.R': [0.06, 0, 0.06],
        tail_01: [0.16, 0, 0.10 * Math.sin(TAU * ph - 0.3)],
        tail_02: [0.22, 0, 0.16 * Math.sin(TAU * ph - 0.7)],
        tail_03: [0.18, 0, 0.20 * Math.sin(TAU * ph - 1.1)],
        tail_04: [0.12, 0, 0.18 * Math.sin(TAU * ph - 1.5)],
        'front_upper_leg.L': [lf[0], 0, 0],
        'front_lower_leg.L': [lf[1], 0, 0],
        'front_paw.L': [lf[2], 0, 0],
        'front_upper_leg.R': [rf[0], 0, 0],
        'front_lower_leg.R': [rf[1], 0, 0],
        'front_paw.R': [rf[2], 0, 0],
        'hind_upper_leg.L': [lh[0], 0, 0],
        'hind_lower_leg.L': [lh[1], 0, 0],
        'hind_paw.L': [lh[2], 0, 0],
        'hind_upper_leg.R': [rh[0], 0, 0],
        'hind_lower_leg.R': [rh[1], 0, 0],
        'hind_paw.R': [rh[2], 0, 0],
      },
      offset: [0, 0.02 * bob, 0],
    };
  }

  function lookAroundPose(t) {
    const yaw = t < 1 ? smooth(t / 1) * 0.38
      : t < 1.7 ? 0.38
      : t < 2.3 ? lerp(0.38, -0.38, smooth((t - 1.7) / 0.6))
      : t < 2.7 ? -0.38
      : -0.38 * (1 - smooth((t - 2.7) / 0.3));
    const tilt = 0.05 * Math.sin(TAU * t / 3);
    return {
      pose: {
        pelvis: [0, 0, 0],
        spine_01: [0, 0, 0.02 * yaw],
        spine_02: [0, 0, 0.03 * yaw],
        chest: [0, 0, 0.03 * yaw],
        neck: [0.02, 0, yaw * 0.65],
        head: [-0.03 + tilt, 0.04 * yaw, yaw * 0.75],
        jaw: [0.02, 0, 0],
        'ear.L': [0, 0.10 * yaw, 0.12 * yaw],
        'ear.R': [0, 0.10 * yaw, 0.12 * yaw],
        tail_01: [0.10, 0, 0.08 * yaw],
        tail_02: [0.12, 0, 0.12 * yaw],
        tail_03: [0.10, 0, 0.14 * yaw],
        tail_04: [0.06, 0, 0.12 * yaw],
      },
      offset: [0, 0, 0],
    };
  }

  function howlPose(t) {
    const rise = smooth(t / 0.7) * (1 - smooth((t - 2.4) / 0.6));
    const jawOpen = 0.52 * smooth((t - 0.45) / 0.3) * (1 - smooth((t - 2.2) / 0.5));
    const vibrato = Math.sin(TAU * t * 2.2) * 0.012 * rise;
    return {
      pose: {
        pelvis: [0.05 * rise, 0, 0],
        spine_01: [-0.05 * rise, 0, 0],
        spine_02: [-0.06 * rise, 0, 0],
        chest: [-0.10 * rise, 0, 0],
        neck: [-0.30 * rise + vibrato, 0, 0],
        head: [-0.34 * rise + vibrato, 0, 0.03 * vibrato],
        jaw: [jawOpen, 0, 0],
        'ear.L': [-0.16 * rise, 0.08 * rise, 0.10 * rise],
        'ear.R': [-0.16 * rise, -0.08 * rise, -0.10 * rise],
        tail_01: [0.10 + 0.05 * rise, 0, 0.04 * Math.sin(TAU * t / 1.5)],
        tail_02: [0.12, 0, 0.05 * Math.sin(TAU * t / 1.5 - 0.5)],
        tail_03: [0.08, 0, 0.05 * Math.sin(TAU * t / 1.5 - 1.0)],
        tail_04: [0.04, 0, 0.04 * Math.sin(TAU * t / 1.5 - 1.4)],
      },
      offset: [0, 0.02 * rise, 0],
    };
  }

  function alertPose(t) {
    const e = smooth(t / 0.25) * (1 - smooth((t - 0.8) / 0.2));
    return {
      pose: {
        pelvis: [0.04 * e, 0, 0],
        spine_01: [0.05 * e, 0, 0],
        spine_02: [0.04 * e, 0, 0],
        chest: [-0.03 * e, 0, 0],
        neck: [-0.06 * e, 0, 0],
        head: [-0.10 * e, 0, 0],
        jaw: [0.03 * e, 0, 0],
        'ear.L': [-0.22 * e, 0.10 * e, 0.18 * e],
        'ear.R': [-0.22 * e, -0.10 * e, -0.18 * e],
        tail_01: [0.18 * e, 0, 0],
        tail_02: [0.20 * e, 0, 0],
        tail_03: [0.16 * e, 0, 0],
        tail_04: [0.10 * e, 0, 0],
        'front_upper_leg.L': [-0.10 * e, 0, 0],
        'front_lower_leg.L': [0.14 * e, 0, 0],
        'front_upper_leg.R': [-0.10 * e, 0, 0],
        'front_lower_leg.R': [0.14 * e, 0, 0],
        'hind_upper_leg.L': [-0.12 * e, 0, 0],
        'hind_lower_leg.L': [0.18 * e, 0, 0],
        'hind_upper_leg.R': [-0.12 * e, 0, 0],
        'hind_lower_leg.R': [0.18 * e, 0, 0],
      },
      offset: [0, -0.035 * e, 0],
    };
  }

  function growlPose(t) {
    const e = smooth(t / 0.35) * (1 - smooth((t - 1.5) / 0.45));
    const tremble = Math.sin(TAU * t * 9) * 0.02 * e;
    return {
      pose: {
        pelvis: [0.02 * e, 0, 0],
        spine_01: [0.07 * e, 0, 0],
        spine_02: [0.08 * e, 0, 0],
        chest: [0.06 * e, 0, 0],
        neck: [0.20 * e + tremble, 0, 0],
        head: [-0.02 * e + tremble, 0, 0],
        jaw: [0.20 * e + 0.02 * Math.sin(TAU * t * 7) * e, 0, 0],
        'ear.L': [0.18 * e, 0.10 * e, -0.10 * e],
        'ear.R': [0.18 * e, -0.10 * e, 0.10 * e],
        tail_01: [0.06 * e, 0, 0],
        tail_02: [0.03 * e, 0, 0],
        tail_03: [-0.02 * e, 0, 0],
        tail_04: [-0.04 * e, 0, 0],
        'front_upper_leg.L': [-0.06 * e, 0, 0],
        'front_lower_leg.L': [0.10 * e, 0, 0],
        'front_upper_leg.R': [-0.06 * e, 0, 0],
        'front_lower_leg.R': [0.10 * e, 0, 0],
        'hind_upper_leg.L': [-0.05 * e, 0, 0],
        'hind_lower_leg.L': [0.10 * e, 0, 0],
        'hind_upper_leg.R': [-0.05 * e, 0, 0],
        'hind_lower_leg.R': [0.10 * e, 0, 0],
      },
      offset: [0, -0.02 * e, 0],
    };
  }

  function bitePose(t) {
    // 0-0.18 后仰蓄力；0.18-0.34 前扑；0.34-0.42 咬合；0.42-0.8 回收
    const wind = smooth(t / 0.18) * (1 - smooth((t - 0.18) / 0.1));
    const lunge = smooth((t - 0.18) / 0.16) * (1 - smooth((t - 0.5) / 0.3));
    const snap = smooth((t - 0.34) / 0.06) * (1 - smooth((t - 0.5) / 0.25));
    const jawOpen = 0.5 * wind + 0.45 * lunge * (1 - snap);
    return {
      pose: {
        pelvis: [0.02 * lunge, 0, 0],
        spine_01: [0.04 * lunge - 0.03 * wind, 0, 0],
        spine_02: [0.05 * lunge - 0.04 * wind, 0, 0],
        chest: [0.02 * lunge - 0.05 * wind, 0, 0],
        neck: [0.34 * lunge - 0.26 * wind, 0, 0],
        head: [0.10 * lunge - 0.12 * wind, 0, 0],
        jaw: [jawOpen, 0, 0],
        'ear.L': [-0.14 * (lunge + wind), 0, 0.06 * (lunge + wind)],
        'ear.R': [-0.14 * (lunge + wind), 0, -0.06 * (lunge + wind)],
        tail_01: [0.12, 0, 0.06 * Math.sin(TAU * t / 0.4)],
        tail_02: [0.14, 0, 0.10 * Math.sin(TAU * t / 0.4 - 0.5)],
        tail_03: [0.10, 0, 0.12 * Math.sin(TAU * t / 0.4 - 1.0)],
        tail_04: [0.06, 0, 0.10 * Math.sin(TAU * t / 0.4 - 1.4)],
        'front_upper_leg.L': [-0.10 * lunge, 0, 0],
        'front_lower_leg.L': [0.14 * lunge, 0, 0],
        'front_upper_leg.R': [-0.10 * lunge, 0, 0],
        'front_lower_leg.R': [0.14 * lunge, 0, 0],
        'hind_upper_leg.L': [0.10 * lunge, 0, 0],
        'hind_lower_leg.L': [-0.10 * lunge, 0, 0],
        'hind_upper_leg.R': [0.10 * lunge, 0, 0],
        'hind_lower_leg.R': [-0.10 * lunge, 0, 0],
      },
      offset: [0, -0.02 * lunge, 0],
    };
  }

  function pouncePose(t) {
    const crouch = smooth(t / 0.32) * (1 - smooth((t - 0.34) / 0.12));
    const push = smooth((t - 0.32) / 0.16) * (1 - smooth((t - 0.75) / 0.2));
    const air = smooth((t - 0.45) / 0.12) * (1 - smooth((t - 0.82) / 0.12));
    const land = smooth((t - 0.86) / 0.12) * (1 - smooth((t - 1.05) / 0.15));
    const frontExt = 0.55 * air + 0.30 * push;
    return {
      pose: {
        pelvis: [-0.05 * crouch + 0.12 * push - 0.02 * land, 0, 0],
        spine_01: [-0.10 * crouch + 0.14 * push, 0, 0],
        spine_02: [-0.12 * crouch + 0.10 * push, 0, 0],
        chest: [-0.10 * crouch - 0.10 * push, 0, 0],
        neck: [0.16 * crouch - 0.20 * air + 0.10 * land, 0, 0],
        head: [0.06 * crouch - 0.12 * air + 0.06 * land, 0, 0],
        jaw: [0.30 * crouch + 0.35 * air, 0, 0],
        'ear.L': [-0.15 * air, 0, 0.10 * air],
        'ear.R': [-0.15 * air, 0, -0.10 * air],
        tail_01: [0.10 + 0.16 * air, 0, 0.06 * Math.sin(TAU * t)],
        tail_02: [0.14 + 0.12 * air, 0, 0.08 * Math.sin(TAU * t - 0.5)],
        tail_03: [0.10 + 0.08 * air, 0, 0.10 * Math.sin(TAU * t - 1.0)],
        tail_04: [0.06 + 0.05 * air, 0, 0.08 * Math.sin(TAU * t - 1.4)],
        'front_upper_leg.L': [-0.45 * crouch - frontExt, 0, 0],
        'front_lower_leg.L': [0.70 * crouch + 0.20 * air, 0, 0],
        'front_paw.L': [-0.25 * crouch - 0.15 * air, 0, 0],
        'front_upper_leg.R': [-0.45 * crouch - frontExt, 0, 0],
        'front_lower_leg.R': [0.70 * crouch + 0.20 * air, 0, 0],
        'front_paw.R': [-0.25 * crouch - 0.15 * air, 0, 0],
        'hind_upper_leg.L': [0.42 * crouch + 0.30 * push - 0.15 * land, 0, 0],
        'hind_lower_leg.L': [-0.62 * crouch - 0.45 * push + 0.30 * land, 0, 0],
        'hind_paw.L': [0.20 * crouch + 0.15 * push, 0, 0],
        'hind_upper_leg.R': [0.42 * crouch + 0.30 * push - 0.15 * land, 0, 0],
        'hind_lower_leg.R': [-0.62 * crouch - 0.45 * push + 0.30 * land, 0, 0],
        'hind_paw.R': [0.20 * crouch + 0.15 * push, 0, 0],
      },
      offset: [0, -0.055 * crouch + 0.16 * air - 0.02 * land, 0],
    };
  }

  function jumpPose(t) {
    const prep = smooth(t / 0.22) * (1 - smooth((t - 0.24) / 0.12));
    const take = smooth((t - 0.24) / 0.10) * (1 - smooth((t - 0.42) / 0.10));
    const air = smooth((t - 0.34) / 0.08) * (1 - smooth((t - 0.66) / 0.10));
    const land = smooth((t - 0.68) / 0.10) * (1 - smooth((t - 0.86) / 0.14));
    return {
      pose: {
        pelvis: [-0.04 * prep + 0.10 * take - 0.06 * land, 0, 0],
        spine_01: [-0.08 * prep + 0.12 * take - 0.04 * land, 0, 0],
        spine_02: [-0.10 * prep + 0.10 * take - 0.04 * land, 0, 0],
        chest: [-0.06 * prep - 0.06 * take + 0.04 * land, 0, 0],
        neck: [0.10 * prep - 0.12 * air + 0.08 * land, 0, 0],
        head: [0.04 * prep - 0.08 * air + 0.04 * land, 0, 0],
        jaw: [0.18 * take + 0.22 * air, 0, 0],
        'ear.L': [-0.12 * air, 0, 0.08 * air],
        'ear.R': [-0.12 * air, 0, -0.08 * air],
        tail_01: [0.12 + 0.10 * air, 0, 0.04 * Math.sin(TAU * t)],
        tail_02: [0.14 + 0.08 * air, 0, 0.06 * Math.sin(TAU * t - 0.5)],
        tail_03: [0.10 + 0.06 * air, 0, 0.08 * Math.sin(TAU * t - 1.0)],
        tail_04: [0.06 + 0.04 * air, 0, 0.06 * Math.sin(TAU * t - 1.4)],
        'front_upper_leg.L': [-0.40 * prep - 0.30 * take + 0.15 * air - 0.20 * land, 0, 0],
        'front_lower_leg.L': [0.62 * prep + 0.35 * take + 0.10 * air + 0.30 * land, 0, 0],
        'front_paw.L': [-0.20 * prep + 0.10 * air, 0, 0],
        'front_upper_leg.R': [-0.40 * prep - 0.30 * take + 0.15 * air - 0.20 * land, 0, 0],
        'front_lower_leg.R': [0.62 * prep + 0.35 * take + 0.10 * air + 0.30 * land, 0, 0],
        'front_paw.R': [-0.20 * prep + 0.10 * air, 0, 0],
        'hind_upper_leg.L': [0.40 * prep + 0.35 * take - 0.25 * air - 0.10 * land, 0, 0],
        'hind_lower_leg.L': [-0.60 * prep - 0.55 * take + 0.35 * air + 0.35 * land, 0, 0],
        'hind_paw.L': [0.20 * prep + 0.15 * take, 0, 0],
        'hind_upper_leg.R': [0.40 * prep + 0.35 * take - 0.25 * air - 0.10 * land, 0, 0],
        'hind_lower_leg.R': [-0.60 * prep - 0.55 * take + 0.35 * air + 0.35 * land, 0, 0],
        'hind_paw.R': [0.20 * prep + 0.15 * take, 0, 0],
      },
      offset: [0, -0.05 * prep + 0.24 * air - 0.03 * land, 0],
    };
  }

  function hitPose(t) {
    const hit = smooth(t / 0.06) * (1 - smooth((t - 0.12) / 0.28));
    return {
      pose: {
        pelvis: [0.10 * hit, 0, 0.05 * hit],
        spine_01: [0.14 * hit, 0, 0.06 * hit],
        spine_02: [0.12 * hit, 0, 0.08 * hit],
        chest: [-0.10 * hit, 0, 0.05 * hit],
        neck: [-0.18 * hit, 0, -0.06 * hit],
        head: [-0.12 * hit, 0.10 * hit, -0.05 * hit],
        jaw: [0.24 * hit, 0, 0],
        'ear.L': [0.20 * hit, 0, -0.10 * hit],
        'ear.R': [0.20 * hit, 0, 0.10 * hit],
        tail_01: [0.06, 0, 0.10 * hit],
        tail_02: [0.04, 0, 0.14 * hit],
        tail_03: [0.02, 0, 0.16 * hit],
        tail_04: [0, 0, 0.14 * hit],
        'front_upper_leg.L': [0.14 * hit, 0, 0],
        'front_lower_leg.L': [-0.16 * hit, 0, 0],
        'front_upper_leg.R': [-0.22 * hit, 0, 0],
        'front_lower_leg.R': [0.24 * hit, 0, 0],
        'hind_upper_leg.L': [0.20 * hit, 0, 0],
        'hind_lower_leg.L': [-0.20 * hit, 0, 0],
        'hind_upper_leg.R': [0.16 * hit, 0, 0],
        'hind_lower_leg.R': [-0.14 * hit, 0, 0],
      },
      offset: [0, -0.02 * hit, -0.02 * hit],
    };
  }

  function defeatPose(t) {
    const stagger = smooth(t / 0.35) * (1 - smooth((t - 0.9) / 0.5));
    const fall = smooth((t - 0.75) / 0.7);
    const settle = smooth((t - 1.45) / 0.35);
    return {
      pose: {
        pelvis: [0.10 * stagger - 0.02 * fall, 1.32 * fall, 0.10 * stagger],
        spine_01: [0.14 * stagger - 0.03 * fall, 0.06 * fall, 0.02 * fall],
        spine_02: [0.12 * stagger - 0.04 * fall, 0.06 * fall, 0.02 * fall],
        chest: [-0.14 * stagger + 0.02 * fall, 0.04 * fall, 0],
        neck: [-0.16 * stagger + 0.22 * fall, 0.04 * fall, -0.04 * fall],
        head: [-0.14 * stagger + 0.18 * fall, 0.06 * fall, -0.05 * fall],
        jaw: [0.26 * stagger + 0.08 * fall, 0, 0],
        'ear.L': [0.22 * stagger + 0.14 * fall, 0, -0.10 * fall],
        'ear.R': [0.22 * stagger + 0.14 * fall, 0, 0.10 * fall],
        tail_01: [0.05 * stagger - 0.06 * fall, 0, 0.10 * fall],
        tail_02: [0.02 * stagger - 0.10 * fall, 0, 0.14 * fall],
        tail_03: [-0.02 * stagger - 0.12 * fall, 0, 0.14 * fall],
        tail_04: [-0.04 * stagger - 0.12 * fall, 0, 0.10 * fall],
        'front_upper_leg.L': [0.20 * stagger - 0.30 * fall, 0, 0],
        'front_lower_leg.L': [-0.30 * stagger + 0.55 * fall, 0, 0],
        'front_paw.L': [0.05 * fall, 0, 0],
        'front_upper_leg.R': [0.16 * stagger - 0.10 * fall, 0, 0],
        'front_lower_leg.R': [-0.24 * stagger + 0.35 * fall, 0, 0],
        'front_paw.R': [0.05 * fall, 0, 0],
        'hind_upper_leg.L': [0.30 * stagger - 0.25 * fall, 0, 0],
        'hind_lower_leg.L': [-0.34 * stagger + 0.50 * fall, 0, 0],
        'hind_paw.L': [0.05 * fall, 0, 0],
        'hind_upper_leg.R': [0.26 * stagger - 0.08 * fall, 0, 0],
        'hind_lower_leg.R': [-0.30 * stagger + 0.30 * fall, 0, 0],
        'hind_paw.R': [0.05 * fall, 0, 0],
      },
      offset: [0, -0.26 * fall - 0.01 * settle, 0],
    };
  }

  function sleepPose(t) {
    const breath = Math.sin(TAU * t / 2.5);
    const settle = Math.min(1, t / 0.9);
    return {
      pose: {
        pelvis: [0.01, 1.18 * settle, 0],
        spine_01: [0.03 * breath, 0.04 * settle, 0],
        spine_02: [0.04 * breath, 0.04 * settle, 0],
        chest: [-0.02 * breath, 0.02 * settle, 0],
        neck: [0.10 + 0.02 * breath, 0.02 * settle, 0.18 * settle],
        head: [0.12 + 0.02 * breath, 0.04 * settle, 0.22 * settle],
        jaw: [0.06 + 0.012 * breath, 0, 0],
        'ear.L': [0.14, 0.08, 0.10],
        'ear.R': [0.14, -0.08, -0.10],
        tail_01: [-0.02, 0, 0.20 * settle + 0.03 * Math.sin(TAU * t / 5)],
        tail_02: [-0.04, 0, 0.26 * settle + 0.04 * Math.sin(TAU * t / 5 - 0.4)],
        tail_03: [-0.05, 0, 0.26 * settle + 0.04 * Math.sin(TAU * t / 5 - 0.8)],
        tail_04: [-0.06, 0, 0.22 * settle + 0.03 * Math.sin(TAU * t / 5 - 1.2)],
        'front_upper_leg.L': [-0.30 * settle, 0, 0],
        'front_lower_leg.L': [0.50 * settle, 0, 0],
        'front_paw.L': [-0.10 * settle, 0, 0],
        'front_upper_leg.R': [-0.18 * settle, 0, 0],
        'front_lower_leg.R': [0.36 * settle, 0, 0],
        'front_paw.R': [-0.08 * settle, 0, 0],
        'hind_upper_leg.L': [-0.22 * settle, 0, 0],
        'hind_lower_leg.L': [0.45 * settle, 0, 0],
        'hind_paw.L': [-0.10 * settle, 0, 0],
        'hind_upper_leg.R': [-0.12 * settle, 0, 0],
        'hind_lower_leg.R': [0.30 * settle, 0, 0],
        'hind_paw.R': [-0.08 * settle, 0, 0],
      },
      offset: [0, -0.26 * settle + 0.006 * breath, 0],
    };
  }

  // ---------------- 动作注册 ----------------
  const actions = [
    { name: 'Idle', duration: 3, fps: 30, sampleAt(t) { const r = idlePose(t); applyPose(r.pose, r.offset); } },
    { name: 'Walk', duration: 1.2, fps: 30, sampleAt(t) { const r = walkPose(t); applyPose(r.pose, r.offset); } },
    { name: 'Run', duration: 0.7, fps: 30, sampleAt(t) { const r = gallopPose(t, 0.7, 0.30, 0.62, 1.0); applyPose(r.pose, r.offset); } },
    { name: 'Sprint', duration: 0.5, fps: 30, sampleAt(t) { const r = gallopPose(t, 0.5, 0.40, 0.80, 1.35); applyPose(r.pose, r.offset); } },
    { name: 'LookAround', duration: 3, fps: 30, sampleAt(t) { const r = lookAroundPose(t); applyPose(r.pose, r.offset); } },
    { name: 'Howl', duration: 3, fps: 30, sampleAt(t) { const r = howlPose(t); applyPose(r.pose, r.offset); } },
    { name: 'Alert', duration: 1, fps: 30, sampleAt(t) { const r = alertPose(t); applyPose(r.pose, r.offset); } },
    { name: 'Growl', duration: 2, fps: 30, sampleAt(t) { const r = growlPose(t); applyPose(r.pose, r.offset); } },
    { name: 'Bite', duration: 0.8, fps: 30, sampleAt(t) { const r = bitePose(t); applyPose(r.pose, r.offset); } },
    { name: 'Pounce', duration: 1.2, fps: 30, sampleAt(t) { const r = pouncePose(t); applyPose(r.pose, r.offset); } },
    { name: 'Jump', duration: 1, fps: 30, sampleAt(t) { const r = jumpPose(t); applyPose(r.pose, r.offset); } },
    { name: 'HitReaction', duration: 0.5, fps: 30, sampleAt(t) { const r = hitPose(t); applyPose(r.pose, r.offset); } },
    { name: 'Defeat', duration: 2, fps: 30, sampleAt(t) { const r = defeatPose(t); applyPose(r.pose, r.offset); } },
    { name: 'Sleep', duration: 5, fps: 30, sampleAt(t) { const r = sleepPose(t); applyPose(r.pose, r.offset); } },
  ];

  runtime.animations.register({ root, targets, actions });
};
