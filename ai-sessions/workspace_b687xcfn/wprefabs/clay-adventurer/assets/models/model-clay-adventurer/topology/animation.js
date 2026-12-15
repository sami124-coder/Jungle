const THREE = require('three');

// 冒险家角色骨骼动作：Idle / Walk / Run / Jump / Air / Land / Fall
// 坐标系：模型空间 +Z 为角色正面，+Y 为上，+X 为角色左侧。
// 源姿态为标准 T-pose。手臂通过“目标指向 + 肘部铰链”求解，避免欧拉叠加导致手臂外展。
module.exports = (root, runtime) => {
  const bones = [
    'root.x',
    'spine_01.x', 'spine_02.x', 'spine_03.x', 'neck.x', 'head.x',
    'shoulder.l', 'arm_stretch.l', 'forearm_stretch.l', 'hand.l',
    'shoulder.r', 'arm_stretch.r', 'forearm_stretch.r', 'hand.r',
    'thigh_stretch.l', 'leg_stretch.l', 'foot.l', 'toes_01.l',
    'thigh_stretch.r', 'leg_stretch.r', 'foot.r', 'toes_01.r',
  ];

  const nodes = {};
  const restQuat = {};
  const restPos = {};
  const restWorldQuat = {};
  for (const name of bones) {
    const b = runtime.boneByName(name);
    if (!b) throw new Error('缺少骨骼: ' + name);
    nodes[name] = b;
    restQuat[name] = b.quaternion.clone();
    restPos[name] = b.position.clone();
  }
  // 记录源姿态下各骨骼的世界朝向，用于把世界空间的目标方向换算到骨骼局部空间
  for (const name of bones) {
    const stack = [];
    let cur = nodes[name];
    while (cur) {
      stack.push(cur);
      cur = cur.parent;
    }
    const q = new THREE.Quaternion();
    for (let i = stack.length - 1; i >= 0; i--) q.multiply(stack[i].quaternion);
    restWorldQuat[name] = q;
  }

  const UP_AXIS = new THREE.Vector3(0, 1, 0);
  const HINGE_WORLD = new THREE.Vector3(1, 0, 0);

  // 基准站姿：双臂自然下垂、肘部微弯、双膝轻微放松
  // 手臂参数：[下垂角度, 前后摆动(+前), 肘部弯曲]
  const BASE = {
    'root.x': { r: [0, 0, 0], p: [0, 0, 0] },
    'spine_01.x': [0.01, 0, 0],
    'spine_02.x': [0.02, 0, 0],
    'spine_03.x': [0.01, 0, 0],
    'neck.x': [0, 0, 0],
    'head.x': [0, 0, 0],
    'shoulder.l': [0, 0, 0],
    'arm_stretch.l': [1.34, 0.08, 0.28],
    'forearm_stretch.l': [0, 0, 0],
    'hand.l': [0, 0, 0],
    'shoulder.r': [0, 0, 0],
    'arm_stretch.r': [1.34, 0.08, 0.28],
    'forearm_stretch.r': [0, 0, 0],
    'hand.r': [0, 0, 0],
    'thigh_stretch.l': [0, 0, 0],
    'leg_stretch.l': [0.04, 0, 0],
    'foot.l': [0, 0, 0],
    'toes_01.l': [0, 0, 0],
    'thigh_stretch.r': [0, 0, 0],
    'leg_stretch.r': [0.04, 0, 0],
    'foot.r': [0, 0, 0],
    'toes_01.r': [0, 0, 0],
  };

  const copyBase = () => {
    const out = {};
    for (const k of Object.keys(BASE)) {
      out[k] = Array.isArray(BASE[k]) ? BASE[k].slice() : { r: BASE[k].r.slice(), p: BASE[k].p.slice() };
    }
    return out;
  };

  const key = (t, overrides) => {
    const pose = copyBase();
    if (overrides) {
      for (const k of Object.keys(overrides)) {
        if (k === 'root.x') {
          pose['root.x'] = { r: overrides[k].r.slice(), p: (overrides[k].p || [0, 0, 0]).slice() };
        } else {
          pose[k] = overrides[k].slice();
        }
      }
    }
    return { t, pose };
  };

  // 左右镜像：交换左右肢体；数值通道取反 Y/Z，手臂参数直接换边
  const mirror = (overrides) => {
    const out = {};
    for (const k of Object.keys(overrides)) {
      if (k === 'root.x') {
        out[k] = { r: [overrides[k].r[0], -overrides[k].r[1], -overrides[k].r[2]], p: [-overrides[k].p[0], overrides[k].p[1], overrides[k].p[2]] };
        continue;
      }
      const isArm = k.indexOf('arm_stretch') >= 0 || k.indexOf('forearm_stretch') >= 0 || k.indexOf('hand.') >= 0;
      let target = k;
      if (k.endsWith('.l')) target = k.slice(0, -2) + '.r';
      else if (k.endsWith('.r')) target = k.slice(0, -2) + '.l';
      const v = overrides[k];
      out[target] = isArm ? v.slice() : [v[0], -v[1], -v[2]];
    }
    return out;
  };

  // ---- Idle：呼吸、重心微移、头部环视、手臂轻微跟随 ----
  const idleKeys = [
    key(0, {
      'spine_02.x': [0.02, 0.02, 0],
      'spine_03.x': [0.015, 0.015, 0],
      head: [0, 0.03, 0],
      'arm_stretch.l': [1.34, 0.08, 0.29],
      'arm_stretch.r': [1.34, 0.08, 0.29],
      'root.x': { r: [0, 0, 0], p: [0, 0, 0] },
    }),
    key(1.1, {
      'spine_02.x': [-0.005, 0.01, 0.01],
      'spine_03.x': [0.0, 0.0, 0.012],
      head: [-0.02, 0.07, 0.02],
      'arm_stretch.l': [1.32, 0.04, 0.26],
      'arm_stretch.r': [1.32, 0.04, 0.26],
      'root.x': { r: [0, 0, 0], p: [0.008, 0.007, 0] },
    }),
    key(2.2, {
      'spine_02.x': [0.03, -0.02, -0.012],
      'spine_03.x': [0.02, -0.015, -0.01],
      head: [0.02, -0.01, -0.03],
      'arm_stretch.l': [1.36, 0.12, 0.31],
      'arm_stretch.r': [1.36, 0.12, 0.31],
      'root.x': { r: [0, 0, 0], p: [-0.01, 0, 0] },
    }),
    key(3.2, {
      'spine_02.x': [0.012, -0.01, 0.008],
      'spine_03.x': [0.008, -0.008, 0.006],
      head: [-0.01, -0.05, 0.015],
      'arm_stretch.l': [1.33, 0.06, 0.28],
      'arm_stretch.r': [1.33, 0.06, 0.28],
      'root.x': { r: [0, 0, 0], p: [-0.004, 0.004, 0] },
    }),
  ];

  // ---- Walk：1.0 秒一个完整循环 ----
  // 阶段：0 左脚触地 → 0.25 左腿支撑、右腿摆动 → 0.5 右脚触地 → 0.75 右腿支撑、左腿摆动
  const walkContact = {
    'root.x': { r: [0, 0, 0], p: [0.012, -0.025, 0] },
    'spine_01.x': [0.02, 0.03, 0],
    'spine_02.x': [0.05, 0.08, 0],
    'spine_03.x': [0.02, 0.06, 0],
    head: [0, -0.06, 0],
    'thigh_stretch.l': [-0.32, 0, 0],
    'leg_stretch.l': [0.15, 0, 0],
    'foot.l': [0.12, 0, 0],
    'thigh_stretch.r': [0.45, 0, 0],
    'leg_stretch.r': [0.05, 0, 0],
    'foot.r': [0.55, 0, 0],
    'arm_stretch.l': [1.34, -0.3, 0.3],
    'arm_stretch.r': [1.34, 0.34, 0.4],
  };
  const walkPassL = {
    'root.x': { r: [0, 0, 0], p: [0.02, -0.005, 0] },
    'spine_01.x': [0.02, 0, 0],
    'spine_02.x': [0.05, 0, 0],
    'spine_03.x': [0.02, 0, 0],
    head: [0, 0, 0],
    'thigh_stretch.l': [0.06, 0, 0],
    'leg_stretch.l': [0.12, 0, 0],
    'foot.l': [0.15, 0, 0],
    'thigh_stretch.r': [-0.1, 0, 0],
    'leg_stretch.r': [0.75, 0, 0],
    'foot.r': [0.15, 0, 0],
    'arm_stretch.l': [1.34, 0.02, 0.29],
    'arm_stretch.r': [1.34, 0.02, 0.29],
  };
  const walkKeys = [
    key(0, walkContact),
    key(0.25, walkPassL),
    key(0.5, mirror(walkContact)),
    key(0.75, mirror(walkPassL)),
  ];

  // ---- Run：0.72 秒循环，身体前倾、步幅加大、含腾空阶段 ----
  const runContact = {
    'root.x': { r: [0, 0, 0], p: [0.01, -0.06, 0] },
    'spine_01.x': [0.1, 0.06, 0],
    'spine_02.x': [0.22, 0.1, 0],
    'spine_03.x': [0.1, 0.07, 0],
    head: [-0.15, -0.06, 0],
    'thigh_stretch.l': [-0.55, 0, 0],
    'leg_stretch.l': [0.35, 0, 0],
    'foot.l': [0.05, 0, 0],
    'thigh_stretch.r': [0.55, 0, 0],
    'leg_stretch.r': [0.75, 0, 0],
    'foot.r': [0.35, 0, 0],
    'arm_stretch.l': [1.28, -0.55, 1.15],
    'arm_stretch.r': [1.28, 0.6, 1.25],
  };
  const runFlight = {
    'root.x': { r: [0, 0, 0], p: [0.005, 0.055, 0] },
    'spine_01.x': [0.1, 0.02, 0],
    'spine_02.x': [0.22, 0.02, 0],
    'spine_03.x': [0.1, 0.02, 0],
    head: [-0.15, -0.02, 0],
    'thigh_stretch.l': [0.3, 0, 0],
    'leg_stretch.l': [0.85, 0, 0],
    'foot.l': [0.35, 0, 0],
    'thigh_stretch.r': [-0.55, 0, 0],
    'leg_stretch.r': [1.15, 0, 0],
    'foot.r': [0.2, 0, 0],
    'arm_stretch.l': [1.3, -0.1, 1.2],
    'arm_stretch.r': [1.3, 0.15, 1.2],
  };
  const runKeys = [
    key(0, runContact),
    key(0.18, runFlight),
    key(0.36, mirror(runContact)),
    key(0.54, mirror(runFlight)),
  ];

  // ---- Jump：起跳（下蹲蓄力 → 蹬地 → 腾空）。位移由角色控制器提供，动作只负责姿态 ----
  const jumpKeys = [
    key(0, {}),
    key(0.08, {
      'root.x': { r: [0, 0, 0], p: [0, -0.03, 0] },
      'spine_01.x': [0.1, 0, 0],
      'spine_02.x': [0.24, 0, 0],
      'spine_03.x': [0.1, 0, 0],
      head: [-0.16, 0, 0],
      'thigh_stretch.l': [-0.55, 0, 0],
      'leg_stretch.l': [0.95, 0, 0],
      'foot.l': [0.35, 0, 0],
      'thigh_stretch.r': [-0.55, 0, 0],
      'leg_stretch.r': [0.95, 0, 0],
      'foot.r': [0.35, 0, 0],
      'arm_stretch.l': [1.3, -0.4, 0.45],
      'arm_stretch.r': [1.3, -0.4, 0.45],
    }),
    key(0.18, {
      'root.x': { r: [0, 0, 0], p: [0, -0.02, 0] },
      'spine_01.x': [0.02, 0, 0],
      'spine_02.x': [0.04, 0, 0],
      head: [0.02, 0, 0],
      'thigh_stretch.l': [-0.05, 0, 0],
      'leg_stretch.l': [0.05, 0, 0],
      'foot.l': [0.55, 0, 0],
      'thigh_stretch.r': [-0.05, 0, 0],
      'leg_stretch.r': [0.05, 0, 0],
      'foot.r': [0.55, 0, 0],
      'arm_stretch.l': [0.95, 0.5, 0.35],
      'arm_stretch.r': [0.95, 0.5, 0.35],
    }),
    key(0.42, {
      'spine_02.x': [0.1, 0, 0],
      head: [0.08, 0, 0],
      'thigh_stretch.l': [-0.45, 0, 0.06],
      'leg_stretch.l': [0.8, 0, 0],
      'foot.l': [0.3, 0, 0],
      'thigh_stretch.r': [-0.2, 0, -0.06],
      'leg_stretch.r': [0.5, 0, 0],
      'foot.r': [0.3, 0, 0],
      'arm_stretch.l': [1.0, 0.25, 0.8],
      'arm_stretch.r': [1.0, 0.25, 0.8],
    }),
    key(0.62, {
      'spine_02.x': [0.08, 0, 0],
      head: [0, 0, 0],
      'thigh_stretch.l': [-0.35, 0, 0],
      'leg_stretch.l': [0.45, 0, 0],
      'foot.l': [-0.05, 0, 0],
      'thigh_stretch.r': [-0.3, 0, 0],
      'leg_stretch.r': [0.4, 0, 0],
      'foot.r': [0, 0, 0],
      'arm_stretch.l': [1.15, 0.15, 0.6],
      'arm_stretch.r': [1.15, 0.15, 0.6],
    }),
    key(0.95, {}),
  ];

  // ---- Air：腾空循环（走下台阶、坠落时使用），手臂外展保持平衡 ----
  const airKeys = [
    key(0, {
      'spine_02.x': [0.05, 0, 0],
      head: [-0.08, 0, 0],
      'thigh_stretch.l': [-0.3, 0, 0.04],
      'leg_stretch.l': [0.6, 0, 0],
      'foot.l': [0.15, 0, 0],
      'thigh_stretch.r': [0.1, 0, -0.04],
      'leg_stretch.r': [0.4, 0, 0],
      'foot.r': [0.2, 0, 0],
      'arm_stretch.l': [1.05, 0.1, 0.55],
      'arm_stretch.r': [1.05, 0.1, 0.55],
    }),
    key(0.27, {
      'spine_02.x': [0.04, 0.02, 0],
      head: [-0.06, 0.03, 0],
      'thigh_stretch.l': [-0.18, 0, 0.04],
      'leg_stretch.l': [0.45, 0, 0],
      'foot.l': [0.2, 0, 0],
      'thigh_stretch.r': [-0.04, 0, -0.04],
      'leg_stretch.r': [0.55, 0, 0],
      'foot.r': [0.15, 0, 0],
      'arm_stretch.l': [1.0, 0.15, 0.6],
      'arm_stretch.r': [1.0, 0.15, 0.6],
    }),
    key(0.53, {
      'spine_02.x': [0.06, -0.02, 0],
      head: [-0.05, -0.03, 0],
      'thigh_stretch.l': [-0.35, 0, 0.04],
      'leg_stretch.l': [0.65, 0, 0],
      'foot.l': [0.1, 0, 0],
      'thigh_stretch.r': [0.15, 0, -0.04],
      'leg_stretch.r': [0.35, 0, 0],
      'foot.r': [0.25, 0, 0],
      'arm_stretch.l': [1.08, 0.08, 0.52],
      'arm_stretch.r': [1.08, 0.08, 0.52],
    }),
  ];

  // ---- Land：落地缓冲（接触 → 屈膝吸收 → 起身） ----
  const landKeys = [
    key(0, {
      'root.x': { r: [0, 0, 0], p: [0, -0.015, 0] },
      'spine_01.x': [0.08, 0, 0],
      'spine_02.x': [0.2, 0, 0],
      'spine_03.x': [0.08, 0, 0],
      head: [0.1, 0, 0],
      'thigh_stretch.l': [-0.45, 0, 0.04],
      'leg_stretch.l': [0.85, 0, 0],
      'foot.l': [0.2, 0, 0],
      'thigh_stretch.r': [-0.4, 0, -0.04],
      'leg_stretch.r': [0.8, 0, 0],
      'foot.r': [0.2, 0, 0],
      'arm_stretch.l': [1.1, 0.3, 0.6],
      'arm_stretch.r': [1.1, 0.3, 0.6],
    }),
    key(0.12, {
      'root.x': { r: [0, 0, 0], p: [0, -0.045, 0] },
      'spine_01.x': [0.12, 0, 0],
      'spine_02.x': [0.3, 0, 0],
      'spine_03.x': [0.12, 0, 0],
      head: [0.16, 0, 0],
      'thigh_stretch.l': [-0.6, 0, 0.05],
      'leg_stretch.l': [1.05, 0, 0],
      'foot.l': [0.3, 0, 0],
      'thigh_stretch.r': [-0.55, 0, -0.05],
      'leg_stretch.r': [1.0, 0, 0],
      'foot.r': [0.3, 0, 0],
      'arm_stretch.l': [1.18, 0.4, 0.75],
      'arm_stretch.r': [1.18, 0.4, 0.75],
    }),
    key(0.3, {
      'root.x': { r: [0, 0, 0], p: [0, -0.01, 0] },
      'spine_02.x': [0.1, 0, 0],
      'thigh_stretch.l': [-0.2, 0, 0.02],
      'leg_stretch.l': [0.4, 0, 0],
      'foot.l': [0.1, 0, 0],
      'thigh_stretch.r': [-0.18, 0, -0.02],
      'leg_stretch.r': [0.36, 0, 0],
      'foot.r': [0.1, 0, 0],
      'arm_stretch.l': [1.3, 0.15, 0.4],
      'arm_stretch.r': [1.3, 0.15, 0.4],
    }),
    key(0.5, {}),
  ];

  // ---- Fall：失去平衡倒地（受伤/击倒使用） ----
  const fallKeys = [
    key(0, {}),
    key(0.18, {
      'root.x': { r: [-0.18, 0, 0], p: [0, -0.02, 0] },
      'spine_01.x': [-0.04, 0.04, 0],
      'spine_02.x': [-0.08, 0.05, 0],
      head: [-0.1, 0, 0],
      'arm_stretch.l': [0.95, 0.45, 0.4],
      'arm_stretch.r': [0.95, 0.45, 0.4],
      'thigh_stretch.l': [-0.35, 0, 0.05],
      'leg_stretch.l': [0.5, 0, 0],
      'foot.l': [0.15, 0, 0],
      'thigh_stretch.r': [0.15, 0, -0.05],
      'leg_stretch.r': [0.35, 0, 0],
      'foot.r': [0.3, 0, 0],
    }),
    key(0.45, {
      'root.x': { r: [-0.65, 0, 0], p: [0, -0.28, 0.02] },
      'spine_01.x': [-0.08, 0, 0],
      'spine_02.x': [-0.12, 0, 0],
      head: [0.15, 0, 0],
      'arm_stretch.l': [0.75, -0.2, 0.45],
      'arm_stretch.r': [0.75, -0.2, 0.45],
      'thigh_stretch.l': [-0.5, 0, 0.1],
      'leg_stretch.l': [0.75, 0, 0],
      'foot.l': [0.2, 0, 0],
      'thigh_stretch.r': [-0.3, 0, -0.1],
      'leg_stretch.r': [0.6, 0, 0],
      'foot.r': [0.25, 0, 0],
    }),
    key(0.78, {
      'root.x': { r: [-1.2, 0, 0], p: [0, -0.62, 0] },
      'spine_01.x': [0.06, 0, 0],
      'spine_02.x': [0.1, 0, 0],
      head: [0.25, 0, 0],
      'arm_stretch.l': [0.9, 0.1, 0.55],
      'arm_stretch.r': [0.9, 0.1, 0.55],
      'thigh_stretch.l': [-0.35, 0, 0.12],
      'leg_stretch.l': [0.5, 0, 0],
      'foot.l': [0.15, 0, 0],
      'thigh_stretch.r': [-0.2, 0, -0.12],
      'leg_stretch.r': [0.3, 0, 0],
      'foot.r': [0.1, 0, 0],
    }),
    key(0.9, {
      'root.x': { r: [-1.15, 0, 0], p: [0, -0.6, 0] },
      'spine_02.x': [0.08, 0, 0],
      head: [0.2, 0, 0],
      'arm_stretch.l': [0.93, 0.08, 0.6],
      'arm_stretch.r': [0.93, 0.08, 0.6],
      'thigh_stretch.l': [-0.3, 0, 0.1],
      'leg_stretch.l': [0.45, 0, 0],
      'thigh_stretch.r': [-0.16, 0, -0.1],
      'leg_stretch.r': [0.26, 0, 0],
    }),
    key(1.15, {
      'root.x': { r: [-1.18, 0, 0], p: [0, -0.615, 0] },
      'spine_02.x': [0.09, 0, 0],
      head: [0.22, 0, 0],
      'arm_stretch.l': [0.92, 0.09, 0.57],
      'arm_stretch.r': [0.92, 0.09, 0.57],
      'thigh_stretch.l': [-0.32, 0, 0.11],
      'leg_stretch.l': [0.47, 0, 0],
      'thigh_stretch.r': [-0.18, 0, -0.11],
      'leg_stretch.r': [0.28, 0, 0],
    }),
  ];

  // 循环动作在两端补一条首尾哨兵，之后统一按 Catmull-Rom 切线插值
  const buildTrack = (keys, duration, loop) => {
    if (!loop) return keys.slice();
    const last = keys[keys.length - 1];
    const first = keys[0];
    return [{ t: last.t - duration, pose: last.pose }, ...keys, { t: first.t + duration, pose: first.pose }];
  };

  const sampleScalar = (track, duration, loop, t, get) => {
    const time = loop ? ((t % duration) + duration) % duration : Math.max(0, Math.min(duration, t));
    let i = 0;
    while (i < track.length - 2 && time > track[i + 1].t) i++;
    if (i >= track.length - 1) i = track.length - 2;
    const k0 = track[i];
    const k1 = track[i + 1];
    const span = k1.t - k0.t;
    const u = span > 0 ? Math.min(1, Math.max(0, (time - k0.t) / span)) : 0;
    const p0 = get(k0.pose);
    const p1 = get(k1.pose);
    const prev = track[i - 1] || k0;
    const next = track[i + 2] || k1;
    const pPrev = get(prev.pose);
    const pNext = get(next.pose);
    const m0 = k0.t > prev.t ? (p1 - pPrev) / (k1.t - prev.t) : 0;
    const m1 = next.t > k1.t ? (pNext - p0) / (next.t - k0.t) : 0;
    const h00 = 2 * u * u * u - 3 * u * u + 1;
    const h10 = u * u * u - 2 * u * u + u;
    const h01 = -2 * u * u * u + 3 * u * u;
    const h11 = u * u * u - u * u;
    return h00 * p0 + h10 * span * m0 + h01 * p1 + h11 * span * m1;
  };

  const LOOP = { Idle: true, Walk: true, Run: true, Air: true };
  const armNames = ['arm_stretch.l', 'arm_stretch.r'];
  const foreNames = { 'arm_stretch.l': 'forearm_stretch.l', 'arm_stretch.r': 'forearm_stretch.r' };

  // 把世界空间的手臂指向换算为骨骼局部旋转，再叠加肘部铰链
  const applyArm = (side, down, swing, elbow) => {
    const sign = side === 'l' ? 1 : -1;
    const d = new THREE.Vector3(
      sign * Math.cos(down),
      -Math.sin(down) * Math.cos(swing),
      Math.sin(down) * Math.sin(swing)
    ).normalize();
    const armName = 'arm_stretch.' + side;
    const foreName = foreNames[armName];

    const localDir = d.clone().applyQuaternion(restWorldQuat[armName].clone().invert()).normalize();
    const armDelta = new THREE.Quaternion().setFromUnitVectors(UP_AXIS, localDir);
    nodes[armName].quaternion.copy(restQuat[armName]).multiply(armDelta);

    // 肘部铰链：世界 +X 轴换算到当前前臂局部空间，负角为向前弯曲
    const armWorld = restWorldQuat[armName].clone().multiply(armDelta);
    const P = armWorld.multiply(restQuat[foreName]);
    const axisLocal = HINGE_WORLD.clone().applyQuaternion(P.clone().invert()).normalize();
    const foreDelta = new THREE.Quaternion().setFromAxisAngle(axisLocal, -elbow);
    nodes[foreName].quaternion.copy(restQuat[foreName]).multiply(foreDelta);
  };

  const makeSampler = (keys, duration, action) => {
    const loop = !!LOOP[action];
    const track = buildTrack(keys, duration, loop);
    return (t) => {
      for (const name of bones) {
        const node = nodes[name];
        if (name === 'root.x') {
          const pos = [0, 1, 2].map((c) => sampleScalar(track, duration, loop, t, (pose) => pose['root.x'].p[c]));
          const rot = [0, 1, 2].map((c) => sampleScalar(track, duration, loop, t, (pose) => pose['root.x'].r[c]));
          node.position.set(restPos[name].x + pos[0], restPos[name].y + pos[1], restPos[name].z + pos[2]);
          const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'XYZ'));
          node.quaternion.copy(restQuat[name]).multiply(q);
          continue;
        }
        if (armNames.indexOf(name) >= 0) {
          const side = name.endsWith('.l') ? 'l' : 'r';
          const down = sampleScalar(track, duration, loop, t, (pose) => pose[name][0]);
          const swing = sampleScalar(track, duration, loop, t, (pose) => pose[name][1]);
          const elbow = sampleScalar(track, duration, loop, t, (pose) => pose[name][2]);
          applyArm(side, down, swing, elbow);
          continue;
        }
        if (name === 'forearm_stretch.l' || name === 'forearm_stretch.r') continue;
        const rot = [0, 1, 2].map((c) => sampleScalar(track, duration, loop, t, (pose) => pose[name][c]));
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'XYZ'));
        node.quaternion.copy(restQuat[name]).multiply(q);
      }
    };
  };

  const targets = bones.map((name) => ({
    node: nodes[name],
    channels: name === 'root.x' ? ['position', 'quaternion'] : ['quaternion'],
  }));

  runtime.animations.register({
    root,
    targets,
    actions: [
      { name: 'Idle', duration: 4, fps: 30, sampleAt: makeSampler(idleKeys, 4, 'Idle') },
      { name: 'Walk', duration: 1, fps: 30, sampleAt: makeSampler(walkKeys, 1, 'Walk') },
      { name: 'Run', duration: 0.72, fps: 30, sampleAt: makeSampler(runKeys, 0.72, 'Run') },
      { name: 'Jump', duration: 0.95, fps: 30, sampleAt: makeSampler(jumpKeys, 0.95, 'Jump') },
      { name: 'Air', duration: 0.8, fps: 30, sampleAt: makeSampler(airKeys, 0.8, 'Air') },
      { name: 'Land', duration: 0.5, fps: 30, sampleAt: makeSampler(landKeys, 0.5, 'Land') },
      { name: 'Fall', duration: 1.15, fps: 30, sampleAt: makeSampler(fallKeys, 1.15, 'Fall') },
    ],
  });
};
