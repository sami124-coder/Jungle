// 诊断：jumpHeight 负值 + Jump；以及直接设置竖直速度能否产生真实起跳/重力下落
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();

function s(tag) {
  const p = actor.position, v = actor.velocity;
  return { tag, f: UE.Time.frameCount, y: +p.y.toFixed(3), vy: +v.y.toFixed(3), vx: +v.x.toFixed(2), vz: +v.z.toFixed(2), grounded: actor.IsGrounded() };
}

const out = {};
actor.jumpHeight = -1.5;
out.jumpHeightRead1 = actor.jumpHeight;
actor.Jump();
out.negJumpSamples = [];
for (let i = 0; i < 5; i++) { out.negJumpSamples.push(s('negJump')); await awaitFrames(1); }
out.luaAfterNeg = (await h.readAll(binding.bindingKey)).lua;

actor.jumpHeight = -1;
actor.Jump();
await awaitFrames(2);

// 直接注入竖直速度
out.beforeVelocity = s('beforeVel');
actor.velocity = new UE.Vector3(0, 4.0, 0);
out.velocitySamples = [];
for (let i = 0; i < 12; i++) { out.velocitySamples.push(s('vel')); await awaitFrames(1); }
out.luaAfterVel = (await h.readAll(binding.bindingKey)).lua;
out.afterVelocity = s('afterVel');
return out;
