// 检查点 4：Sprint 进入、速度、松开回落（真实 W+Q 输入）
const h = require('./v-helpers.js');
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(2);

const samples = [];
const timeline = [];
let qUpTime = null;

async function sample(frames, label) {
  for (let i = 0; i < frames; i++) {
    const s = await h.readState(binding.bindingKey);
    samples.push({
      phase: label, f: s.frame, time: s.time, clip: s.lua.clip, sprintHeld: s.lua.sprintHeld,
      moveMag: s.lua.moveMag, isRunning: s.lua.isRunning, speed: s.actor.speed,
      pos: s.actor.pos, grounded: s.actor.grounded,
    });
    timeline.push({ phase: label, t: s.time, clip: s.lua.clip, speed: s.actor.speed });
    await awaitFrames(1);
  }
}

async function drive() {
  let qDown = false;
  try {
    await input.keyboard([{ type: 'down', key: 'w' }]);
    await awaitFrames(4);
    await input.keyboard([{ type: 'down', key: 'q' }]);
    qDown = true;
    await awaitFrames(10);
    await input.keyboard([{ type: 'up', key: 'q' }]);
    qDown = false;
    qUpTime = CS.UnityEngine.Time.time;
    await awaitFrames(14);
  } finally {
    if (qDown) { try { await input.keyboard([{ type: 'up', key: 'q' }]); } catch (e) { } }
    try { await input.keyboard([{ type: 'up', key: 'w' }]); } catch (e) { }
  }
}

await Promise.all([sample(30, 'drive'), drive()]);
await awaitFrames(6);

const end = await h.readState(binding.bindingKey);
const sprintSamples = samples.filter(s => s.phase === 'drive' && s.sprintHeld === true);
const speeds = h.speedFromSamples(samples.map(s => ({ time: s.time, actor: { pos: s.pos } })));
const clips = [];
for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);

// 松开 Q 后：Sprint 结束到 Run 的时间与稳定速度
const afterRelease = qUpTime == null ? [] : samples.filter(s => s.time >= qUpTime - 0.001);
const firstRunAfterRelease = afterRelease.find(s => s.clip === 'Run');
const settleRun = afterRelease.find(s => s.clip === 'Run' && Math.abs(s.speed - 1.65) < 0.05);

return {
  clipSequence: clips,
  sprint: {
    frameCount: sprintSamples.length,
    maxSpeed: Math.max(...sprintSamples.map(s => s.speed)),
    maxMeasured: Math.max(...speeds),
    medianMeasured: h.median(speeds),
    sprintHeldTrue: sprintSamples.length,
  },
  release: {
    qUpTime: qUpTime == null ? null : +qUpTime.toFixed(3),
    firstRunTime: firstRunAfterRelease ? +firstRunAfterRelease.time.toFixed(3) : null,
    firstRunDelay: firstRunAfterRelease && qUpTime != null ? +(firstRunAfterRelease.time - qUpTime).toFixed(3) : null,
    settleRunTime: settleRun ? +settleRun.time.toFixed(3) : null,
    settleDelay: settleRun && qUpTime != null ? +(settleRun.time - qUpTime).toFixed(3) : null,
    samples: afterRelease.map(s => ({ t: +(s.time - qUpTime).toFixed(3), clip: s.clip, speed: s.speed, sprintHeld: s.sprintHeld })),
  },
  end: { clip: end.lua.clip, speed: end.actor.speed, sprintHeld: end.lua.sprintHeld, pos: end.actor.pos, grounded: end.actor.grounded, params: end.lua.params },
};
