// 检查点 2+5：Idle/Walk/Run/Sprint 下的前臂-躯干/背包间距，背包起伏、挂件与剑的独立摆动
const h = require('./v-helpers.js');
const UE = h.UE;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(2);

const BONES = ['Hips', 'Chest', 'Backpack', 'Gear.R', 'Gear.L', 'Sword', 'LowerArm.R', 'LowerArm.L', 'Hand.R', 'Hand.L'];

function qAngle(a, b) {
  if (!a || !b) return null;
  let dot = Math.abs(a.qx * b.qx + a.qy * b.qy + a.qz * b.qz + a.qw * b.qw);
  if (dot > 1) dot = 1;
  return +(2 * Math.acos(dot) * 180 / Math.PI).toFixed(2);
}

function wdist(a, b) {
  if (!a || !b) return null;
  return +Math.hypot(a.wx - b.wx, a.wy - b.wy, a.wz - b.wz).toFixed(4);
}

async function phase(name, keys, frames, opts) {
  const samples = [];
  const clearances = [];
  const held = [];
  const down = async (k) => { await input.keyboard([{ type: 'down', key: k }]); held.push(k); };
  const up = async (k) => { const i = held.indexOf(k); if (i >= 0) { await input.keyboard([{ type: 'up', key: k }]); held.splice(i, 1); } };
  async function observe() {
    for (let i = 0; i < frames; i++) {
      const s = await h.readState(binding.bindingKey);
      const bones = h.boneSnapshot(BONES);
      const rec = { f: s.frame, t: +s.time.toFixed(3), clip: s.lua.clip, mag: s.lua.moveMag, speed: s.actor.speed, bones };
      samples.push(rec);
      if (opts && opts.clearanceAt && opts.clearanceAt.includes(i)) {
        clearances.push({ frame: s.frame, clip: s.lua.clip, report: h.clearanceForearm(700) });
      }
      await awaitFrames(1);
    }
  }
  async function drive() {
    try {
      for (const k of keys) await down(k);
      await awaitFrames(frames);
    } finally {
      for (const k of [...held].reverse()) { try { await up(k); } catch (e) { } }
    }
  }
  await Promise.all([observe(), drive()]);
  await awaitFrames(5);

  const base = samples[0] && samples[0].bones;
  const angleRange = (bone) => {
    const vals = samples.map(s => qAngle(base[bone], s.bones[bone])).filter(v => v != null);
    return vals.length ? { min: Math.min(...vals), max: Math.max(...vals) } : null;
  };
  const packY = samples.map(s => s.bones.Backpack ? s.bones.Backpack.ly : null).filter(v => v != null);
  const swordToPack = samples.map(s => wdist(s.bones.Sword, s.bones.Backpack)).filter(v => v != null);
  const gearRToPack = samples.map(s => wdist(s.bones['Gear.R'], s.bones.Backpack)).filter(v => v != null);
  const gearLToPack = samples.map(s => wdist(s.bones['Gear.L'], s.bones.Backpack)).filter(v => v != null);
  const clips = [];
  for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
  const range = (arr) => arr.length ? { min: +Math.min(...arr).toFixed(4), max: +Math.max(...arr).toFixed(4) } : null;

  return {
    name,
    clipSequence: clips,
    frameCount: samples.length,
    boneCount: base ? base.boneCount : null,
    backpackLocalY: range(packY),
    rotDelta: { backpack: angleRange('Backpack'), gearR: angleRange('Gear.R'), gearL: angleRange('Gear.L'), sword: angleRange('Sword'), chest: angleRange('Chest') },
    dist: { swordToPack: range(swordToPack), gearRToPack: range(gearRToPack), gearLToPack: range(gearLToPack) },
    clearances: clearances.map(c => ({ frame: c.frame, clip: c.clip, armR: c.report.foreR_torso, armL: c.report.foreL_torso, armRpack: c.report.foreR_pack, armLpack: c.report.foreL_pack, swordTorso: c.report.sword_torso, swordPack: c.report.sword_pack })),
    samples: samples.map(s => ({ f: s.f, clip: s.clip, backpackY: s.bones.Backpack ? s.bones.Backpack.ly : null, gearRY: s.bones['Gear.R'] ? s.bones['Gear.R'].ex : null })).slice(0, 6),
  };
}

const prevScale = UE.Time.timeScale;
UE.Time.timeScale = 0.1;
await awaitFrames(2);

const idle = await phase('Idle', [], 12, { clearanceAt: [3, 9] });

// Walk：临时把 RunThreshold 提到 5（结束后恢复 0.75）
await lua.eval(binding.bindingKey, `RunThreshold = 5`);
const walk = await phase('Walk', ['w'], 14, { clearanceAt: [3, 9] });
await lua.eval(binding.bindingKey, `RunThreshold = 0.75`);

const run = await phase('Run', ['w'], 14, { clearanceAt: [3, 9] });
const sprint = await phase('Sprint', ['w', 'q'], 14, { clearanceAt: [3, 9] });

UE.Time.timeScale = prevScale;
await awaitFrames(4);

const end = await h.readState(binding.bindingKey);
return {
  timeScale: { before: prevScale, restored: UE.Time.timeScale },
  idle, walk, run, sprint,
  end: { clip: end.lua.clip, pos: end.actor.pos, speed: end.actor.speed, threshold: end.lua.params.RunThreshold, sprintHeld: end.lua.sprintHeld },
};
