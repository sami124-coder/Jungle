// 检查 D：真实 Space 起跳，Idle→Jump→Fall→Land→Idle、高度 0.55、落地回地面、二段跳拦截
const A = require('./anim.js');
const UE = A.UE;
const binding = await A.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
const model = A.model();
const snap = A.createSnapshotter(binding.bindingKey, model);

await awaitFrames(3);
try { actor.StopMove(); } catch (e) { }
for (let i = 0; i < 12; i++) {
  const s = await snap();
  if (s.clip === 'Idle' && !s.jumping && actor.IsGrounded()) break;
  await awaitFrames(1);
}

UE.Time.timeScale = 0.1;
await awaitFrames(2);
const samples = [];
const push = async (phase, s) => samples.push({
  phase, f: s.f, clip: s.clip, jumping: s.jumping, jumpOffset: A.r4(s.jumpOffset),
  modelY: A.r4(s.m.y), actorY: A.r4(s.a.y), offY: A.r4(s.m.y - s.a.y),
  grounded: s.grounded, landTimer: s.landTimer == null ? null : A.r4(s.landTimer),
  hipsY: A.r4(s.hips.y - s.a.y),
});
await push('before', await snap());
await input.keyboard([{ type: 'press', key: 'Space' }]);
for (let i = 0; i < 20; i++) { await push('air', await snap()); await awaitFrames(1); }
await input.keyboard([{ type: 'press', key: 'Space' }]);
for (let i = 0; i < 20; i++) { await push('after', await snap()); await awaitFrames(1); }
UE.Time.timeScale = 1;
await awaitFrames(3);

const clips = [];
for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
let maxOff = -99, maxModelY = -99, minOff = 99;
for (const s of samples) {
  maxOff = Math.max(maxOff, s.offY);
  maxModelY = Math.max(maxModelY, s.modelY);
  minOff = Math.min(minOff, s.offY);
}
const last = samples[samples.length - 1];
return {
  clips, timeScaleAfter: UE.Time.timeScale,
  maxOffY: A.r4(maxOff), minOffY: A.r4(minOff), maxModelY: A.r4(maxModelY),
  final: { clip: last.clip, modelY: last.modelY, actorY: last.actorY, grounded: last.grounded, jumpOffset: last.jumpOffset, landTimer: last.landTimer },
  samples,
};
