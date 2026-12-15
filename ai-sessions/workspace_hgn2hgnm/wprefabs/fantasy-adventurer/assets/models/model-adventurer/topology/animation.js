// 冒险者骨骼动作：Idle / 背包开合 / 取绳 / 持绳 / 取药 / 喝药 / 归还
// 全部相对源姿态的局部旋转增量，按 rest * qX * qY * qZ 组合。
const THREE = require('three');

const BONE_NAMES = [
  'shoulder.r', 'shoulder.l',
  'forearm_stretch.r', 'forearm_stretch.l',
  'hand.r', 'hand.l',
  'spine_01.x', 'spine_02.x', 'spine_03.x',
  'neck.x', 'head.x',
];

// 站立基准姿态：手臂自 T-pose 自然放下，肘部微屈
const IDLE = {
  'shoulder.r': [0, 0.22, -0.98],
  'shoulder.l': [0, -0.22, 0.98],
  'forearm_stretch.r': [0, 0, 0.22],
  'forearm_stretch.l': [0, 0, -0.22],
  'hand.r': [0, 0, 0],
  'hand.l': [0, 0, 0],
  'spine_01.x': [0, 0, 0],
  'spine_02.x': [0.02, 0, 0],
  'spine_03.x': [0, 0, 0],
  'neck.x': [0, 0, 0],
  'head.x': [0, 0, 0],
};

function pose(overrides) {
  const out = {};
  for (const key of BONE_NAMES) out[key] = (IDLE[key] || [0, 0, 0]).slice();
  if (overrides) {
    for (const key of Object.keys(overrides)) out[key] = overrides[key].slice();
  }
  return out;
}

// 右手向后伸到背包侧面
const REACH = pose({
  'shoulder.r': [0, -1.25, -0.85],
  'forearm_stretch.r': [0, 0, 1.25],
  'hand.r': [0, 0, 0.15],
  'spine_02.x': [0.03, -0.06, 0],
  'spine_03.x': [0, -0.18, 0],
  'neck.x': [0.05, -0.1, 0],
  'head.x': [0.15, -0.12, 0],
});

// 手在胸前持物
const FRONT_HOLD = pose({
  'shoulder.r': [0, 0.62, -0.62],
  'forearm_stretch.r': [0, 0, 1.95],
  'hand.r': [0, 0, 0.1],
  'spine_03.x': [0, 0.08, 0],
  'head.x': [0.08, 0.05, 0],
});

// 手到嘴边（喝药）
const MOUTH = pose({
  'shoulder.r': [0, 0.72, -0.5],
  'forearm_stretch.r': [0, 0, 2.5],
  'hand.r': [0, -0.35, 0.2],
  'spine_02.x': [0, 0, 0],
  'spine_03.x': [0, 0.05, 0],
  'neck.x': [-0.12, 0, 0],
  'head.x': [-0.28, 0, 0],
});

function smoothstep(u) {
  const t = Math.max(0, Math.min(1, u));
  return t * t * (3 - 2 * t);
}

// 在关键帧之间按角度插值
function sampleKeys(keys, t) {
  if (t <= keys[0].t) return keys[0].pose;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t <= b.t) {
      const u = smoothstep((t - a.t) / Math.max(1e-6, b.t - a.t));
      const out = {};
      for (const key of BONE_NAMES) {
        const va = a.pose[key];
        const vb = b.pose[key];
        out[key] = [va[0] + (vb[0] - va[0]) * u, va[1] + (vb[1] - va[1]) * u, va[2] + (vb[2] - va[2]) * u];
      }
      return out;
    }
  }
  return keys[keys.length - 1].pose;
}

module.exports = (root, runtime) => {
  const bones = {};
  const rest = {};
  for (const name of BONE_NAMES) {
    bones[name] = runtime.boneByName(name);
    rest[name] = bones[name].quaternion.clone();
  }

  const qx = new THREE.Quaternion();
  const qy = new THREE.Quaternion();
  const qz = new THREE.Quaternion();
  const ax = new THREE.Vector3(1, 0, 0);
  const ay = new THREE.Vector3(0, 1, 0);
  const az = new THREE.Vector3(0, 0, 1);
  const delta = new THREE.Quaternion();

  function applyPose(p) {
    for (const name of BONE_NAMES) {
      const e = p[name];
      qx.setFromAxisAngle(ax, e[0]);
      qy.setFromAxisAngle(ay, e[1]);
      qz.setFromAxisAngle(az, e[2]);
      delta.copy(qx).multiply(qy).multiply(qz);
      bones[name].quaternion.copy(rest[name]).multiply(delta);
    }
  }

  const keys = (list) => list.map((item) => ({ t: item[0], pose: item[1] }));
  const idleKeys = keys([[0, IDLE], [2.4, IDLE]]);
  const reachKeys = keys([[0, IDLE], [0.55, REACH], [1.2, REACH]]);
  const holdKeys = keys([[0, FRONT_HOLD], [1.2, FRONT_HOLD]]);

  runtime.animations.register({
    root,
    targets: BONE_NAMES.map((name) => ({ node: bones[name], channels: ['quaternion'] })),
    actions: [
      {
        name: 'Idle',
        duration: 2.4,
        fps: 30,
        sampleAt(t) {
          applyPose(sampleKeys(idleKeys, t));
          // 呼吸与轻微重心起伏，首尾一致
          const breath = Math.sin((Math.PI * 2 * t) / 2.4);
          const sway = Math.sin((Math.PI * 2 * t) / 2.4);
          const s2 = sampleKeys(idleKeys, t)['spine_02.x'].slice();
          const alive = {
            ...sampleKeys(idleKeys, t),
            'spine_02.x': [s2[0] + 0.018 * breath, s2[1], s2[2]],
            'head.x': [0.012 * breath, 0.02 * sway, 0],
            'shoulder.r': [0, 0.22, -0.98 + 0.015 * breath],
            'shoulder.l': [0, -0.22, 0.98 - 0.015 * breath],
          };
          applyPose(alive);
        },
      },
      {
        name: 'BackpackOpen',
        duration: 1.2,
        fps: 30,
        sampleAt(t) {
          applyPose(sampleKeys(reachKeys, t));
        },
      },
      {
        name: 'BackpackClose',
        duration: 0.9,
        fps: 30,
        sampleAt(t) {
          applyPose(sampleKeys(keys([[0, REACH], [0.9, IDLE]]), t));
        },
      },
      {
        name: 'TakeRope',
        duration: 1.5,
        fps: 30,
        sampleAt(t) {
          applyPose(sampleKeys(keys([[0, REACH], [0.3, REACH], [1.05, FRONT_HOLD], [1.5, FRONT_HOLD]]), t));
        },
      },
      {
        name: 'HoldRope',
        duration: 1.2,
        fps: 30,
        sampleAt(t) {
          applyPose(sampleKeys(holdKeys, t));
          const w = Math.sin((Math.PI * 2 * t) / 1.2);
          applyPose({
            ...FRONT_HOLD,
            'shoulder.r': [0, 0.62 + 0.02 * w, -0.62],
            'forearm_stretch.r': [0, 0, 1.95 + 0.03 * w],
            'spine_02.x': [0.02, 0.01 * w, 0],
          });
        },
      },
      {
        name: 'TakeMedicine',
        duration: 1.3,
        fps: 30,
        sampleAt(t) {
          applyPose(sampleKeys(keys([[0, REACH], [0.3, REACH], [1.0, FRONT_HOLD], [1.3, FRONT_HOLD]]), t));
        },
      },
      {
        name: 'DrinkMedicine',
        duration: 1.7,
        fps: 30,
        sampleAt(t) {
          applyPose(sampleKeys(keys([[0, FRONT_HOLD], [0.5, MOUTH], [1.1, MOUTH], [1.7, FRONT_HOLD]]), t));
        },
      },
      {
        name: 'ReturnItem',
        duration: 1.0,
        fps: 30,
        sampleAt(t) {
          applyPose(sampleKeys(keys([[0, FRONT_HOLD], [0.6, REACH], [1.0, IDLE]]), t));
        },
      },
    ],
  });
};
