// 检查点2：键盘 W 移动（精简版，逐帧采样世界状态）
const h = require('./helpers.js');
const binding = await h.getBinding();
const before = await h.readAll(binding.bindingKey);

const samples = [];
async function observe() {
  for (let i = 0; i < 14; i++) {
    samples.push(h.readWorld());
    await awaitFrames(1);
  }
}
async function sendInput() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(10); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
}
await Promise.all([observe(), sendInput()]);
await awaitFrames(3);
const after = await h.readAll(binding.bindingKey);

const s0 = before.actor.pos, s1 = after.actor.pos;
const dx = s1.x - s0.x, dz = s1.z - s0.z;
const disp = Math.hypot(dx, dz);
const dir = disp > 0.001 ? { x: +(dx / disp).toFixed(3), z: +(dz / disp).toFixed(3) } : null;
const camYaw = before.camera.yaw;
const camForward = typeof camYaw === 'number' ? { x: +Math.sin(camYaw * Math.PI / 180).toFixed(3), z: +Math.cos(camYaw * Math.PI / 180).toFixed(3) } : null;
const alignment = dir && camForward ? +(dir.x * camForward.x + dir.z * camForward.z).toFixed(3) : null;
const rotYs = samples.map(s => s.actor.rotY);
const speeds = samples.map(s => s.actor.speed);

return {
  ok: true,
  before: { pos: before.actor.pos, rotY: before.actor.rotY, camera: before.camera, modelPos: before.model.pos, lua: before.lua },
  after: { pos: after.actor.pos, rotY: after.actor.rotY, camera: after.camera, modelPos: after.model.pos, modelVsActor: h.round(h.distXZ(after.model.pos, after.actor.pos), 4), lua: after.lua },
  displacement: { dx: h.round(dx, 3), dz: h.round(dz, 3), distance: h.round(disp, 3), dir, camForward, alignment },
  rotationY: { min: Math.min(...rotYs), max: Math.max(...rotYs), distinct: Array.from(new Set(rotYs.map(v => +v.toFixed(1)))) },
  speedRange: { min: Math.min(...speeds), max: Math.max(...speeds) },
  frames: samples.map(s => ({ f: s.frame, t: s.time, p: s.actor.pos, rotY: s.actor.rotY, spd: s.actor.speed, camYaw: s.camera.yaw, grounded: s.actor.grounded })),
};
