// 检查 C：W 直行后按 A / 再按 D，验证 TurnL/TurnR 触发、转身平滑与恢复走/跑
const A = require('./anim.js');
const UE = A.UE;
const binding = await A.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
const model = A.model();
const snap = A.createSnapshotter(binding.bindingKey, model);

function deltaAngle(from, to) {
  let d = (to - from) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

await awaitFrames(3);
try { actor.StopMove(); } catch (e) { }
for (let i = 0; i < 12; i++) {
  const s = await snap();
  if (s.clip === 'Idle' && (s.mag == null || s.mag === 0)) break;
  await awaitFrames(1);
}

UE.Time.timeScale = 0.15;
await awaitFrames(2);
const samples = [];
const marks = [];
const record = async (phase) => {
  const s = await snap();
  samples.push({
    phase, f: s.f, clip: s.clip, mag: A.r4(s.mag), speed: A.r4(s.speed),
    modelYaw: s.modelYaw, actorYaw: s.actorYaw,
    hipTwist: A.r4(deltaAngle(s.modelYaw, s.hipsYaw)),
    chestTwist: A.r4(deltaAngle(s.modelYaw, s.chestYaw)),
    footL: A.r4(s.footL.y), footR: A.r4(s.footR.y),
  });
};

await input.keyboard([{ type: 'down', key: 'w' }]);
for (let i = 0; i < 8; i++) { await record('W'); await awaitFrames(1); }
marks.push('pressA@' + UE.Time.frameCount);
await input.keyboard([{ type: 'down', key: 'a' }]);
for (let i = 0; i < 12; i++) { await record('W+A'); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'a' }]);
for (let i = 0; i < 4; i++) { await record('W'); await awaitFrames(1); }
marks.push('pressD@' + UE.Time.frameCount);
await input.keyboard([{ type: 'down', key: 'd' }]);
for (let i = 0; i < 12; i++) { await record('W+D'); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'd' }]);
for (let i = 0; i < 6; i++) { await record('W_end'); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'w' }]);
for (let i = 0; i < 5; i++) { await record('released'); await awaitFrames(1); }
UE.Time.timeScale = 1;
await awaitFrames(3);

const clips = [];
for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
const turnMax = (prefix) => {
  const arr = samples.filter(s => s.phase === prefix);
  return {
    hipTwistMax: arr.length ? A.r4(Math.max(...arr.map(s => Math.abs(s.hipTwist)))) : null,
    chestTwistMax: arr.length ? A.r4(Math.max(...arr.map(s => Math.abs(s.chestTwist)))) : null,
  };
};
return {
  marks, clips, timeScaleAfter: UE.Time.timeScale,
  turnA: turnMax('W+A'), turnD: turnMax('W+D'),
  samples,
};
