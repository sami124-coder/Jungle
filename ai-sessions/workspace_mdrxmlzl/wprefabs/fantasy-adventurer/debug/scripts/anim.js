// 动画测量公共模块：绑定、骨骼快照、步幅/滑移/前倾/摆臂/背包分离分析
const h = require('./helpers.js');
const UE = CS.UnityEngine;

const BONE_NAMES = [
  'Hips', 'Spine', 'Chest', 'Backpack', 'Neck', 'Head',
  'Shoulder.R', 'UpperArm.R', 'LowerArm.R', 'Hand.R',
  'Shoulder.L', 'UpperArm.L', 'LowerArm.L', 'Hand.L',
  'UpperLeg.R', 'LowerLeg.R', 'Foot.R', 'Toe.R',
  'UpperLeg.L', 'LowerLeg.L', 'Foot.L', 'Toe.L',
];

function model() { return h.findModel(); }

function bonesMap(modelGo) {
  const sks = modelGo.GetComponentsInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true);
  const sk = sks.get_Item(0);
  const map = {};
  for (let i = 0; i < sk.bones.Length; i++) {
    const b = sk.bones.get_Item(i);
    map[b.name] = b;
  }
  return { sk, map };
}

function p3(t) {
  const p = t.position;
  return { x: p.x, y: p.y, z: p.z };
}

function leanDeg(chest) {
  // 躯干前倾：Chest.forward 向下偏转为正
  const f = chest.forward;
  const len = Math.hypot(f.x, f.y, f.z) || 1;
  return -Math.asin(Math.max(-1, Math.min(1, f.y / len))) * 180 / Math.PI;
}

function createSnapshotter(bindingKey, modelGo) {
  const { map } = bonesMap(modelGo);
  return async function snap() {
    const l = await h.readLuaState(bindingKey);
    const pick = k => (l[k] && l[k].found ? l[k].value : null);
    const actor = CS.DouyinActorService.GetLocalActor();
    const a = actor.position;
    const m = modelGo.transform.position;
    const bt = n => (map[n] ? p3(map[n]) : null);
    return {
      f: UE.Time.frameCount,
      t: +UE.Time.time.toFixed(4),
      a: { x: a.x, y: a.y, z: a.z },
      m: { x: m.x, y: m.y, z: m.z },
      modelYaw: +modelGo.transform.eulerAngles.y.toFixed(2),
      actorYaw: +actor.rotation.eulerAngles.y.toFixed(2),
      hipsYaw: +map['Hips'].eulerAngles.y.toFixed(2),
      chestYaw: +map['Chest'].eulerAngles.y.toFixed(2),
      headYaw: +map['Head'].eulerAngles.y.toFixed(2),
      grounded: actor.IsGrounded(),
      speed: +actor.speed.toFixed(4),
      clip: pick('currentClip'),
      mag: pick('moveMag'),
      jumping: pick('jumping'),
      jumpOffset: pick('jumpOffset'),
      landTimer: pick('landTimer'),
      luaYaw: pick('modelYaw'),
      lean: +leanDeg(map['Chest']).toFixed(2),
      hips: bt('Hips'), chest: bt('Chest'), backpack: bt('Backpack'),
      footL: bt('Foot.L'), footR: bt('Foot.R'), toeL: bt('Toe.L'), toeR: bt('Toe.R'),
      handR: bt('Hand.R'), handL: bt('Hand.L'),
      shR: bt('Shoulder.R'), shL: bt('Shoulder.L'),
    };
  };
}

function avg(a) { return a.length ? a.reduce((s, v) => s + v, 0) / a.length : null; }
function median(a) {
  if (!a.length) return null;
  const b = a.slice().sort((x, y) => x - y);
  const mid = Math.floor(b.length / 2);
  return b.length % 2 ? b[mid] : (b[mid - 1] + b[mid]) / 2;
}
function r4(x) { return x == null ? null : Math.round(x * 10000) / 10000; }

// 步态分析：
// - 支撑脚 = 相邻帧世界水平位移更小的脚（贴地的那只），避免摆动腿在低位时被误判
// - plantedWorld = 支撑脚世界水平位移/帧（滑移绝对量）
// - naturalSpeed = -dot(支撑脚相对身体位移, 前进方向)/dt，理想贴地时等于身体速度
// - 两脚都离地（toe 高于地面阈值）判为腾空相
function analyzeGait(samples, opts = {}) {
  const groups = opts.clip ? samples.filter(s => s.clip === opts.clip) : samples;
  const groundY = opts.groundY != null ? opts.groundY : 0.002;
  const rows = [];
  for (let i = 1; i < groups.length; i++) {
    const p = groups[i - 1], c = groups[i];
    const dt = c.t - p.t;
    if (!(dt > 0)) continue;
    const bx = c.a.x - p.a.x, bz = c.a.z - p.a.z;
    const bodyStep = Math.hypot(bx, bz);
    if (bodyStep < 1e-6) continue;
    const fwd = { x: bx / bodyStep, z: bz / bodyStep };
    const dL = Math.hypot(c.footL.x - p.footL.x, c.footL.z - p.footL.z);
    const dR = Math.hypot(c.footR.x - p.footR.x, c.footR.z - p.footR.z);
    const supIsL = dL <= dR;
    const supP = supIsL ? p.footL : p.footR;
    const supC = supIsL ? c.footL : c.footR;
    const swC = supIsL ? c.footR : c.footL;
    const swP = supIsL ? p.footR : p.footL;
    const supWorld = supIsL ? dL : dR;
    const relMove = (supC.x - supP.x) * fwd.x + (supC.z - supP.z) * fwd.z;
    const naturalSpeed = -relMove / dt;
    const relL = ((c.footL.x - p.footL.x) * fwd.x + (c.footL.z - p.footL.z) * fwd.z);
    const relR = ((c.footR.x - p.footR.x) * fwd.x + (c.footR.z - p.footR.z) * fwd.z);
    const bestNatural = Math.max(-relL / dt, -relR / dt);
    const swingLift = swC.y - supC.y;
    const toeMinY = Math.min(c.toeL.y, c.toeR.y);
    const dToeL = Math.hypot(c.toeL.x - p.toeL.x, c.toeL.z - p.toeL.z);
    const dToeR = Math.hypot(c.toeR.x - p.toeR.x, c.toeR.z - p.toeR.z);
    // 接触脚按更低的脚尖判断；再取该脚脚尖的世界位移，避免摆动脚被误选
    const contactIsL = c.toeL.y <= c.toeR.y;
    const toeSlide = contactIsL ? dToeL : dToeR;
    rows.push({
      f: c.f, dt: +dt.toFixed(4), bodyStep, supWorld, naturalSpeed, bestNatural,
      slideRatio: supWorld / bodyStep, planted: supWorld < bodyStep * 0.5,
      support: supIsL ? 'L' : 'R', swingLift, supY: supC.y, swY: swC.y,
      toeMin: toeMinY, toeSlide, toeRatio: toeSlide / bodyStep, toePlanted: toeSlide < bodyStep * 0.5,
      flight: toeMinY - groundY > 0.04, clip: c.clip, speed: c.speed,
    });
  }
  const plantedRows = rows.filter(r => r.planted);
  const toePlantedRows = rows.filter(r => r.toePlanted);
  const stanceRows = rows.filter(r => r.slideRatio < 0.5);
  return {
    frames: rows.length,
    bodySpeedMeasured: r4(avg(rows.map(r => r.bodyStep / r.dt))),
    luaSpeedAvg: r4(avg(rows.map(r => r.speed))),
    supWorldMedian: r4(median(rows.map(r => r.supWorld))),
    supWorldAvg: r4(avg(rows.map(r => r.supWorld))),
    supWorldMax: r4(Math.max(...rows.map(r => r.supWorld))),
    slideRatioMedian: r4(median(rows.map(r => r.slideRatio))),
    plantedRatio: r4(plantedRows.length / Math.max(1, rows.length)),
    toeSlideMedian: r4(median(rows.map(r => r.toeSlide))),
    toeSlideAvg: r4(avg(rows.map(r => r.toeSlide))),
    toeRatioMedian: r4(median(rows.map(r => r.toeRatio))),
    toePlantedRatio: r4(toePlantedRows.length / Math.max(1, rows.length)),
    naturalSpeedMedian: r4(median(rows.map(r => r.naturalSpeed))),
    naturalSpeedAvg: r4(avg(rows.map(r => r.naturalSpeed))),
    bestNaturalMedian: r4(median(rows.map(r => r.bestNatural))),
    bestNaturalAvg: r4(avg(rows.map(r => r.bestNatural))),
    stanceNaturalMedian: stanceRows.length ? r4(median(stanceRows.map(r => r.bestNatural))) : null,
    stanceNaturalAvg: stanceRows.length ? r4(avg(stanceRows.map(r => r.bestNatural))) : null,
    swingLiftMax: r4(Math.max(...rows.map(r => r.swingLift))),
    swingLiftMedian: r4(median(rows.map(r => r.swingLift))),
    supportYMin: r4(Math.min(...rows.map(r => r.supY))),
    supportYMax: r4(Math.max(...rows.map(r => r.supY))),
    toeMin: r4(Math.min(...rows.map(r => r.toeMin))),
    toeMaxOfMin: r4(Math.max(...rows.map(r => r.toeMin))),
    flightRatio: r4(rows.filter(r => r.flight).length / Math.max(1, rows.length)),
    rows,
  };
}

// 前后方向幅度（相对身体）：脚/手在移动方向上的行程
function foreAft(samples, key, clip) {
  const arr = (clip ? samples.filter(s => s.clip === clip) : samples)
    .map(s => {
      const b = s[key];
      const dx = b.x - s.a.x, dz = b.z - s.a.z;
      return s.modelYaw != null ? (dx * Math.sin(s.modelYaw * Math.PI / 180) + dz * Math.cos(s.modelYaw * Math.PI / 180)) : dz;
    });
  if (!arr.length) return null;
  return { min: r4(Math.min(...arr)), max: r4(Math.max(...arr)), span: r4(Math.max(...arr) - Math.min(...arr)) };
}

function backpackOffset(samples, clip) {
  const arr = (clip ? samples.filter(s => s.clip === clip) : samples).map(s => {
    const dx = s.backpack.x - s.chest.x, dy = s.backpack.y - s.chest.y, dz = s.backpack.z - s.chest.z;
    return Math.hypot(dx, dy, dz);
  });
  if (!arr.length) return null;
  return { min: r4(Math.min(...arr)), max: r4(Math.max(...arr)), span: r4(Math.max(...arr) - Math.min(...arr)), avg: r4(avg(arr)) };
}

function chestY(samples, clip) {
  const arr = (clip ? samples.filter(s => s.clip === clip) : samples).map(s => s.chest.y - s.a.y);
  return arr.length ? { min: r4(Math.min(...arr)), max: r4(Math.max(...arr)), span: r4(Math.max(...arr) - Math.min(...arr)) } : null;
}

function leanStats(samples, clip) {
  const arr = (clip ? samples.filter(s => s.clip === clip) : samples).map(s => s.lean);
  return arr.length ? { min: r4(Math.min(...arr)), max: r4(Math.max(...arr)), avg: r4(avg(arr)) } : null;
}

// 摇杆：检查脚手位置来自上一轮结论，屏幕 960x640，摇杆中心 (198.6, 510.1)
const STICK = { x: 198.6, y: 510.1, radiusPx: 160 };
function stickNorm(offsetPx, dir = 'up') {
  const dx = dir === 'left' ? -offsetPx : dir === 'right' ? offsetPx : 0;
  const dy = dir === 'up' ? -offsetPx : dir === 'down' ? offsetPx : 0;
  return { x: (STICK.x + dx) / UE.Screen.width, y: 1 - (STICK.y + dy) / UE.Screen.height };
}

async function holdStick(offsetPx, dir, frames, onSample) {
  const c = { x: STICK.x / UE.Screen.width, y: 1 - STICK.y / UE.Screen.height };
  const t = stickNorm(offsetPx, dir);
  await input.mouse([{ type: 'down', x: c.x, y: c.y, button: 'left' }]);
  await awaitFrames(1);
  await input.mouse([{ type: 'move', x: t.x, y: t.y, button: 'left', durationMs: 120 }]);
  try {
    for (let i = 0; i < frames; i++) {
      if (onSample) await onSample(i);
      await awaitFrames(1);
    }
  } finally {
    await input.mouse([{ type: 'up', x: t.x, y: t.y, button: 'left' }]);
  }
}

module.exports = {
  ...h, UE, BONE_NAMES, model, bonesMap, p3, createSnapshotter, analyzeGait,
  foreAft, backpackOffset, chestY, leanStats, avg, median, r4, STICK, stickNorm, holdStick,
};
