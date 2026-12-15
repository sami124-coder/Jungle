// 干净开局：相机稳定后按 W，逐帧记录相机前向、位移方向、角色朝向、动画状态
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
await awaitFrames(6); // 相机稳定

function snap() {
  const actor = CS.DouyinActorService.GetLocalActor();
  const cam = UE.Camera.main;
  const go = h.findModel();
  const p = actor.position;
  const fwd = cam.transform.forward;
  const modelYaw = go ? go.transform.eulerAngles.y : null;
  return {
    f: UE.Time.frameCount,
    t: +UE.Time.time.toFixed(2),
    p: h.v3(p),
    rotY: +actor.rotation.eulerAngles.y.toFixed(2),
    modelYaw: modelYaw == null ? null : +modelYaw.toFixed(2),
    camYaw: +cam.transform.eulerAngles.y.toFixed(2),
    camFwd: { x: +fwd.x.toFixed(3), z: +fwd.z.toFixed(3) },
    yawSvc: +CS.DouyinCameraService.GetYaw().toFixed(2),
    grounded: actor.IsGrounded(),
    speed: +actor.speed.toFixed(2),
  };
}

const before = snap();
const luaBefore = await h.readAll(binding.bindingKey);
const frames = [];
async function observe() {
  for (let i = 0; i < 10; i++) { frames.push(snap()); await awaitFrames(1); }
}
async function send() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(7); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
}
await Promise.all([observe(), send()]);
await awaitFrames(2);
const after = snap();
const luaAfter = await h.readAll(binding.bindingKey);

const deltas = [];
for (let i = 1; i < frames.length; i++) {
  const a = frames[i - 1], b = frames[i];
  const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.01) {
    const moveYaw = Math.atan2(dx, dz) * 180 / Math.PI;
    deltas.push({ f: b.f, moveYaw: +moveYaw.toFixed(1), camYaw: b.camYaw, rotY: b.rotY, dist: +d.toFixed(3), speed: b.speed });
  }
}
const totalDx = after.p.x - before.p.x, totalDz = after.p.z - before.p.z;
return {
  before, luaBefore: luaBefore.lua,
  frames,
  after, luaAfter: luaAfter.lua,
  movement: {
    total: { dx: h.round(totalDx, 3), dz: h.round(totalDz, 3), dist: h.round(Math.hypot(totalDx, totalDz), 3) },
    perFrame: deltas,
  },
};
