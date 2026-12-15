// 诊断：jumpHeight 与 Jump API 是否能让角色起跳
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();

function s(tag) {
  const p = actor.position, v = actor.velocity;
  return { tag, f: UE.Time.frameCount, y: +p.y.toFixed(3), vy: +v.y.toFixed(3), grounded: actor.IsGrounded(), state: String(actor.GetState()), jumpHeight: actor.jumpHeight };
}

const out = { initial: s('initial'), gravityScale: actor.gravityScale, canMove: actor.CanMove() };
actor.jumpHeight = 1.5;
out.afterSet = actor.jumpHeight;
actor.Jump();
out.samples = [];
for (let i = 0; i < 8; i++) { out.samples.push(s('api1.5')); await awaitFrames(1); }
out.luaAfterFirst = (await h.readAll(binding.bindingKey)).lua;

actor.jumpHeight = 3.0;
actor.Jump();
out.samples2 = [];
for (let i = 0; i < 6; i++) { out.samples2.push(s('api3.0')); await awaitFrames(1); }
out.luaAfterSecond = (await h.readAll(binding.bindingKey)).lua;
return out;
