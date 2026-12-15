// 检查点 3c/6：位移法测 Walk/Run 速度；跳跃 0.55m 与 Jump/Fall/Land/Idle；W→A/W→D 转向
const h = require('./v-helpers.js');
const UE = h.UE;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(3);

function frameSpeeds(samples) {
  const out = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    const dt = b.t - a.t;
    if (dt <= 0) continue;
    out.push({ clip: b.clip, speed: +(Math.hypot(b.x - a.x, b.z - a.z) / dt).toFixed(3), dt: +dt.toFixed(3) });
  }
  return out;
}

async function holdAndSample(keys, frames, prepare) {
  const samples = [];
  async function observe() {
    for (let i = 0; i < frames; i++) {
      const s = await h.readState(binding.bindingKey);
      samples.push({ f: s.frame, t: s.time, clip: s.lua.clip, mag: s.lua.moveMag, speedField: s.actor.speed, x: s.actor.pos.x, z: s.actor.pos.z });
      await awaitFrames(1);
    }
  }
  async function drive() {
    for (const k of keys) await input.keyboard([{ type: 'down', key: k }]);
    try {
      if (prepare) await prepare();
      await awaitFrames(frames);
    } finally {
      for (const k of [...keys].reverse()) { try { await input.keyboard([{ type: 'up', key: k }]); } catch (e) { } }
    }
  }
  await Promise.all([observe(), drive()]);
  await awaitFrames(3);
  return samples;
}

// A. Run 位移速度（W 满推）
const runSamples = await holdAndSample(['w'], 8);
const runSpeeds = frameSpeeds(runSamples).filter(s => s.clip === 'Run');
await awaitFrames(3);

// B. Walk 位移速度：临时 RunThreshold=5 隔离 Walk，结束恢复 0.75
const before = await h.readState(binding.bindingKey);
const setOk = await lua.eval(binding.bindingKey, `RunThreshold = 5 return RunThreshold`);
const walkSamples = await holdAndSample(['w'], 10);
const walkSpeeds = frameSpeeds(walkSamples).filter(s => s.clip === 'Walk');
const walkClipSeq = [];
for (const s of walkSamples) if (s.clip && (walkClipSeq.length === 0 || walkClipSeq[walkClipSeq.length - 1] !== s.clip)) walkClipSeq.push(s.clip);
const walkMag = Math.max(...walkSamples.map(s => s.mag ?? 0));
const restoreOk = await lua.eval(binding.bindingKey, `RunThreshold = 0.75 return RunThreshold`);
await awaitFrames(3);

// C. 跳跃（空地与空中二段跳）
const jumpSamples = [];
async function observeJump(frames) {
  for (let i = 0; i < frames; i++) {
    const s = await h.readState(binding.bindingKey);
    const model = h.findModel();
    jumpSamples.push({
      f: s.frame, t: s.time, clip: s.lua.clip, jumping: s.lua.jumping,
      jumpOffset: s.lua.jumpOffset, offY: +(model.transform.position.y - s.actor.pos.y).toFixed(3),
      grounded: s.actor.grounded, landTimer: s.lua.landTimer,
    });
    await awaitFrames(1);
  }
}
async function driveJump() {
  await input.keyboard([{ type: 'press', key: 'Space' }]);
  await awaitFrames(3);
  await input.keyboard([{ type: 'press', key: 'Space' }]);
  await awaitFrames(9);
}
await Promise.all([observeJump(14), driveJump()]);
await awaitFrames(6);
const jumpClips = [];
for (const s of jumpSamples) if (s.clip && (jumpClips.length === 0 || jumpClips[jumpClips.length - 1] !== s.clip)) jumpClips.push(s.clip);
const jumpEnd = await h.readState(binding.bindingKey);

// D. 转向：W 直行后按 A，再按 D
const turnSamples = [];
async function observeTurn(frames) {
  for (let i = 0; i < frames; i++) {
    const s = await h.readState(binding.bindingKey);
    turnSamples.push({ f: s.frame, t: s.time, clip: s.lua.clip, turnTimer: s.lua.turnTimer, mag: s.lua.moveMag, modelYaw: s.model ? s.model.yaw : null });
    await awaitFrames(1);
  }
}
async function driveTurn() {
  const held = [];
  const down = async (k) => { await input.keyboard([{ type: 'down', key: k }]); held.push(k); };
  const up = async (k) => { const i = held.indexOf(k); if (i >= 0) { await input.keyboard([{ type: 'up', key: k }]); held.splice(i, 1); } };
  try {
    await down('w');
    await awaitFrames(5);
    await down('a');
    await awaitFrames(8);
    await up('a');
    await awaitFrames(4);
    await down('d');
    await awaitFrames(8);
    await up('d');
    await awaitFrames(4);
  } finally {
    for (const k of [...held].reverse()) { try { await up(k); } catch (e) { } }
  }
}
await Promise.all([observeTurn(32), driveTurn()]);
await awaitFrames(4);
const turnClips = [];
for (const s of turnSamples) if (s.clip && (turnClips.length === 0 || turnClips[turnClips.length - 1] !== s.clip)) turnClips.push(s.clip);
const end = await h.readState(binding.bindingKey);

return {
  run: { clipSequence: (() => { const c = []; for (const s of runSamples) if (s.clip && (c.length === 0 || c[c.length - 1] !== s.clip)) c.push(s.clip); return c; })(), speeds: runSpeeds.map(s => s.speed), medianSpeed: h.median(runSpeeds.map(s => s.speed)), speedField: Math.max(...runSamples.map(s => s.speedField)) },
  walk: { isolation: { beforeThreshold: before.lua.params.RunThreshold, setResult: setOk, restoreResult: restoreOk }, clipSequence: walkClipSeq, mag: walkMag, speeds: walkSpeeds.map(s => s.speed), medianSpeed: h.median(walkSpeeds.map(s => s.speed)), speedField: Math.max(...walkSamples.map(s => s.speedField)) },
  jump: { clipSequence: jumpClips, maxOffY: Math.max(...jumpSamples.map(s => s.offY)), minOffY: Math.min(...jumpSamples.map(s => s.offY)), samples: jumpSamples, end: { clip: jumpEnd.lua.clip, grounded: jumpEnd.actor.grounded, jumpOffset: jumpEnd.lua.jumpOffset, offY: +(h.findModel().transform.position.y - jumpEnd.actor.pos.y).toFixed(3) } },
  turn: { clipSequence: turnClips, samples: turnSamples.map(s => ({ f: s.f, clip: s.clip, turnTimer: s.turnTimer, mag: s.mag, modelYaw: s.modelYaw })) },
  end: { clip: end.lua.clip, mag: end.lua.moveMag, pos: end.actor.pos, threshold: end.lua.params.RunThreshold },
};
