// 检查点3：Space 起跳，采样高度/速度/地面状态与动画切换
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
await awaitFrames(4);
const actor = CS.DouyinActorService.GetLocalActor();

const before = await h.readAll(binding.bindingKey);
const samples = [];
async function observe() {
  for (let i = 0; i < 16; i++) {
    const p = actor.position, v = actor.velocity;
    let lua = null;
    if (i % 2 === 0) lua = (await h.readAll(binding.bindingKey)).lua;
    samples.push({
      f: UE.Time.frameCount, t: +UE.Time.time.toFixed(2),
      y: +p.y.toFixed(3), vy: +v.y.toFixed(3),
      grounded: actor.IsGrounded(),
      clip: lua ? lua.currentClip : null,
      jumpTimer: lua ? lua.jumpTimer : null,
      landTimer: lua ? lua.landTimer : null,
      speed: +actor.speed.toFixed(2),
    });
    await awaitFrames(1);
  }
}
async function send() {
  await input.keyboard([{ type: 'press', key: 'Space' }]);
}
await Promise.all([observe(), send()]);
await awaitFrames(2);
const after = await h.readAll(binding.bindingKey);

let maxY = -Infinity, minY = Infinity, sawAir = false, sawDescend = false;
for (const s of samples) {
  maxY = Math.max(maxY, s.y); minY = Math.min(minY, s.y);
  if (!s.grounded) sawAir = true;
  if (s.vy < -0.1) sawDescend = true;
}
const clips = [];
for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
return {
  before: { pos: before.actor.pos, grounded: before.actor.grounded, lua: before.lua },
  samples,
  after: { pos: after.actor.pos, grounded: after.actor.grounded, lua: after.lua },
  summary: { maxY: +maxY.toFixed(3), minY: +minY.toFixed(3), rise: +(maxY - before.actor.pos.y).toFixed(3), sawAir, sawDescend, clipSequence: clips },
};
