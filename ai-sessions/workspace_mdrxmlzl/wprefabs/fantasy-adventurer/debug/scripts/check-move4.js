// 复测（碰撞体修复后）：W/D 移动方向、模型转向、走跑切换、相机跟随
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
if (actor == null) return { ok: false, reason: 'local-actor-missing' };

function snap() {
  const a = actor.position;
  const go = h.findModel();
  const m = go.transform.position;
  let camYaw = null; try { camYaw = +CS.DouyinCameraService.GetYaw().toFixed(1); } catch (e) { camYaw = 'err'; }
  const cp = UE.Camera.main.transform.position;
  return {
    f: UE.Time.frameCount,
    x: +a.x.toFixed(3), z: +a.z.toFixed(3),
    modelX: +m.x.toFixed(3), modelY: +m.y.toFixed(3), modelZ: +m.z.toFixed(3),
    modelYaw: +go.transform.eulerAngles.y.toFixed(1),
    speed: +actor.speed.toFixed(2), rotY: +actor.rotation.eulerAngles.y.toFixed(1),
    camYaw, camDist: +Math.hypot(cp.x - a.x, cp.z - a.z).toFixed(2),
    grounded: actor.IsGrounded(),
  };
}
const luaNow = async () => (await h.readAll(binding.bindingKey)).lua;
function analyze(samples) {
  const deltas = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    const dx = b.x - a.x, dz = b.z - a.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.001) {
      const moveYaw = Math.atan2(dx, dz) * 180 / Math.PI;
      let fe = b.modelYaw - moveYaw;
      while (fe > 180) fe -= 360;
      while (fe < -180) fe += 360;
      deltas.push({ f: b.f, moveYaw: +moveYaw.toFixed(1), modelYaw: b.modelYaw, facingError: +fe.toFixed(1), step: +d.toFixed(3), camYaw: b.camYaw, speed: b.speed, offY: +(b.modelY - a.modelY).toFixed(3) });
    }
  }
  return deltas;
}

const out = [];

async function keyStep(name, key, frames) {
  const before = { s: snap(), lua: await luaNow() };
  const samples = [];
  async function observe() {
    for (let i = 0; i < frames; i++) { samples.push(snap()); await awaitFrames(1); }
  }
  async function send() {
    await input.keyboard([{ type: 'down', key }]);
    try { await awaitFrames(frames - 2); } finally { await input.keyboard([{ type: 'up', key }]); }
  }
  await Promise.all([observe(), send()]);
  const duringLua = await luaNow();
  await awaitFrames(3);
  const after = { s: snap(), lua: await luaNow() };
  out.push({ name, before, samples, after, during: { clip: duringLua.currentClip, moveMag: duringLua.moveMag }, deltas: analyze(samples),
    net: { dx: +(after.s.x - before.s.x).toFixed(3), dz: +(after.s.z - before.s.z).toFixed(3) },
    clips: [before.lua.currentClip, duringLua.currentClip, after.lua.currentClip] });
}

await keyStep('W', 'w', 12);
await keyStep('D', 'd', 12);

// 轻推摇杆（Walk）
{
  const before = { s: snap(), lua: await luaNow() };
  const samples = [];
  let mid = null;
  async function observe() {
    for (let i = 0; i < 14; i++) {
      samples.push(snap());
      if (i === 6) mid = await luaNow();
      await awaitFrames(1);
    }
  }
  async function send() {
    try {
      for (let i = 0; i < 14; i++) { actor.MoveContinuously(new UE.Vector2(0, 0.3)); await awaitFrames(1); }
    } finally { actor.StopMove(); }
  }
  await Promise.all([observe(), send()]);
  await awaitFrames(3);
  const after = { s: snap(), lua: await luaNow() };
  out.push({ name: 'walk', before, samples, after, during: { clip: mid && mid.currentClip, moveMag: mid && mid.moveMag }, deltas: analyze(samples),
    net: { dx: +(after.s.x - before.s.x).toFixed(3), dz: +(after.s.z - before.s.z).toFixed(3) }, clips: [before.lua.currentClip, mid && mid.currentClip, after.lua.currentClip] });
}

await awaitFrames(4);
return { out, end: { s: snap(), lua: await luaNow() } };
