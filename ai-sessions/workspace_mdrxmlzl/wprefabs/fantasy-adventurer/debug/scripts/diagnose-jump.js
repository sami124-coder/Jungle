// 诊断：跳跃输入通道（屏幕跳跃按钮 / Space / actor.Jump）与 onJump 事件
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();

await lua.eval(binding.bindingKey, `
_G.__awcJumpLog = {}
_G.__awcJumpL = function()
  table.insert(_G.__awcJumpLog, { ev = 'start', f = CS.UnityEngine.Time.frameCount })
end
if _G.__awcJumpP ~= nil then end
CS.DouyinInputService.onJumpInputStart:AddListener(_G.__awcJumpL)
return true
`);

function snap(tag) {
  const p = actor.position, v = actor.velocity;
  return { tag, f: UE.Time.frameCount, y: +p.y.toFixed(3), vy: +v.y.toFixed(3), grounded: actor.IsGrounded() };
}

async function watch(n) {
  const out = [];
  for (let i = 0; i < n; i++) { out.push(snap('watch')); await awaitFrames(1); }
  return out;
}

const before = snap('before');
const clickSamples = [];
async function clickJump() {
  await input.mouse([{ type: 'click', x: 819.2 / 960, y: 1 - 99.4 / 640, button: 'left' }]);
  for (let i = 0; i < 4; i++) { clickSamples.push(snap('click')); await awaitFrames(1); }
}
await clickJump();

let luaAfterClick = (await h.readAll(binding.bindingKey)).lua;
const spaceSamples = [];
async function pressSpace() {
  await input.keyboard([{ type: 'press', key: 'Space' }]);
  for (let i = 0; i < 4; i++) { spaceSamples.push(snap('space')); await awaitFrames(1); }
}
await pressSpace();
let luaAfterSpace = (await h.readAll(binding.bindingKey)).lua;

const apiSamples = [];
actor.Jump();
for (let i = 0; i < 8; i++) { apiSamples.push(snap('api')); await awaitFrames(1); }
const luaAfterApi = (await h.readAll(binding.bindingKey)).lua;

const log = await lua.eval(binding.bindingKey, `return _G.__awcJumpLog or {}`);
await lua.eval(binding.bindingKey, `
if _G.__awcJumpL ~= nil then CS.DouyinInputService.onJumpInputStart:RemoveListener(_G.__awcJumpL) end
_G.__awcJumpL = nil
return true
`);

return { before, clickSamples, luaAfterClick, spaceSamples, luaAfterSpace, apiSamples, luaAfterApi, jumpInputLog: log, canMove: actor.CanMove() };
