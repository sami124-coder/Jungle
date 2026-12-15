// 检查：真实拖拽屏幕摇杆向上，比较移动方向与相机前向
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
await awaitFrames(4); // 相机稳定

const actor = CS.DouyinActorService.GetLocalActor();
const jx = 198.6 / UE.Screen.width;
const jy = 1 - 129.9 / UE.Screen.height;
const ty = jy - 110 / UE.Screen.height;

function snap() {
  const cam = UE.Camera.main;
  const p = actor.position;
  return {
    f: UE.Time.frameCount, p: h.v3(p),
    rotY: +actor.rotation.eulerAngles.y.toFixed(2),
    camYaw: +cam.transform.eulerAngles.y.toFixed(2),
    camFwd: { x: +cam.transform.forward.x.toFixed(3), z: +cam.transform.forward.z.toFixed(3) },
    speed: +actor.speed.toFixed(2),
    grounded: actor.IsGrounded(),
  };
}

const before = snap();
const frames = [];
async function observe() {
  for (let i = 0; i < 10; i++) { frames.push(snap()); await awaitFrames(1); }
}
async function drag() {
  await input.mouse([{ type: 'drag', x: jx, y: jy, toX: jx, toY: ty, button: 'left', durationMs: 2600, steps: 30 }]);
}
await Promise.all([observe(), drag()]);
await awaitFrames(2);
const after = snap();
const luaAfter = await h.readAll(binding.bindingKey);

const moves = [];
for (let i = 1; i < frames.length; i++) {
  const a = frames[i - 1], b = frames[i];
  const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.01) moves.push({ f: b.f, moveYaw: +(Math.atan2(dx, dz) * 180 / Math.PI).toFixed(1), camYaw: b.camYaw, rotY: b.rotY, dist: +d.toFixed(3), speed: b.speed });
}
return { before, frames, after, luaAfter: luaAfter.lua, moves, joyNorm: { x: +jx.toFixed(3), y: +jy.toFixed(3), toY: +ty.toFixed(3) } };
