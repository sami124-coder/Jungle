// 复测：Space 起跳（本地视觉跳跃）、Jump/Fall/Land 动画与落地
const h = require('./helpers.js');
const binding = await h.getBinding();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(5);
for (let i = 0; i < 4; i++) {
  const l = (await h.readAll(binding.bindingKey)).lua;
  if (l.currentClip === 'Idle' && l.landTimer === 0) break;
  await awaitFrames(1);
}

function snap() {
  const a = actor.position;
  const go = h.findModel();
  const m = go ? go.transform.position : null;
  return {
    f: UE.Time.frameCount, t: +UE.Time.time.toFixed(2),
    actorY: +a.y.toFixed(3),
    modelY: m ? +m.y.toFixed(3) : null,
    modelYaw: go ? +go.transform.eulerAngles.y.toFixed(1) : null,
    grounded: actor.IsGrounded(),
  };
}

const before = { world: snap(), lua: (await h.readAll(binding.bindingKey)).lua };
const samples = [];
async function observe() {
  for (let i = 0; i < 10; i++) {
    const lua = (await h.readAll(binding.bindingKey)).lua;
    samples.push({ ...snap(), lua });
    await awaitFrames(1);
  }
}
async function send() {
  await input.keyboard([{ type: 'press', key: 'Space' }]);
}
await Promise.all([observe(), send()]);
await awaitFrames(2);
const after = { world: snap(), lua: (await h.readAll(binding.bindingKey)).lua };

const clips = [];
for (const s of samples) {
  if (s.lua.currentClip && (clips.length === 0 || clips[clips.length - 1] !== s.lua.currentClip)) clips.push(s.lua.currentClip);
}
let maxOffset = -Infinity, maxModelY = -Infinity;
for (const s of samples) {
  if (typeof s.lua.jumpOffset === 'number') maxOffset = Math.max(maxOffset, s.lua.jumpOffset);
  maxModelY = Math.max(maxModelY, s.modelY);
}
return {
  before, samples: samples.map(s => ({ f: s.f, actorY: s.actorY, modelY: s.modelY, modelYaw: s.modelYaw, grounding: s.grounded, clip: s.lua.currentClip, jumping: s.lua.jumping, jumpOffset: s.lua.jumpOffset, landTimer: s.lua.landTimer, moveMag: s.lua.moveMag })),
  after,
  summary: { clipSequence: clips, maxOffset: +maxOffset.toFixed(3), maxModelY: +maxModelY.toFixed(3), rise: +(maxModelY - before.world.actorY).toFixed(3) },
};
