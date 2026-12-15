// 检查点3：Space 起跳、跳跃高度、Jump→Fall→Land→Idle、二段跳与落地
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
if (actor == null) return { ok: false, reason: 'local-actor-missing' };

// 等待回到 Idle 地面状态
for (let i = 0; i < 8; i++) {
  const l = (await h.readAll(binding.bindingKey)).lua;
  if (l.currentClip === 'Idle' && l.jumping !== true && actor.IsGrounded()) break;
  await awaitFrames(1);
}

const model = h.findModel();
function snap(l) {
  const a = actor.position; const m = model.transform.position;
  return {
    f: UE.Time.frameCount, t: +UE.Time.time.toFixed(2),
    actorY: +a.y.toFixed(3), modelY: +m.y.toFixed(3), offY: +(m.y - a.y).toFixed(3),
    grounded: actor.IsGrounded(), velY: +actor.velocity.y.toFixed(2),
    clip: l.currentClip, jumping: l.jumping, jumpOffset: l.jumpOffset, landTimer: l.landTimer,
  };
}

const before = snap((await h.readAll(binding.bindingKey)).lua);
const samples = [];
async function observe() {
  for (let i = 0; i < 12; i++) {
    const l = (await h.readAll(binding.bindingKey)).lua;
    samples.push(snap(l));
    await awaitFrames(1);
  }
}
async function send() {
  await input.keyboard([{ type: 'press', key: 'Space' }]);
  await awaitFrames(1);
  // 空中再次按空格，验证不会二段跳
  await input.keyboard([{ type: 'press', key: 'Space' }]);
}
await Promise.all([observe(), send()]);
const after = snap((await h.readAll(binding.bindingKey)).lua);

const clips = [];
for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
let maxOff = -99, maxModelY = -99, maxActorY = -99, landedFrames = 0, lastOff = null;
for (const s of samples) {
  maxOff = Math.max(maxOff, s.offY);
  maxModelY = Math.max(maxModelY, s.modelY);
  maxActorY = Math.max(maxActorY, s.actorY);
  if (lastOff !== null && lastOff > 0.05 && s.offY <= 0.02) landedFrames++;
  lastOff = s.offY;
}

return { before, samples, after, clips, summary: { maxOff: +maxOff.toFixed(3), maxModelY: +maxModelY.toFixed(3), maxActorY: +maxActorY.toFixed(3), landedFrames, platformJumped: maxActorY - before.actorY > 0.05 } };
