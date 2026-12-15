// 检查点2/4：WASD 移动方向/转身、轻推 Walk 与满推 Run、相机跟随
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
if (actor == null) return { ok: false, reason: 'local-actor-missing' };

function snap() {
  const a = actor.position;
  const go = h.findModel();
  const m = go.transform;
  const mp = m.position;
  const cam = UE.Camera.main;
  const cp = cam.transform.position;
  return {
    f: UE.Time.frameCount,
    actor: { x: +a.x.toFixed(3), y: +a.y.toFixed(3), z: +a.z.toFixed(3), rotY: +actor.rotation.eulerAngles.y.toFixed(1) },
    model: { x: +mp.x.toFixed(3), y: +mp.y.toFixed(3), z: +mp.z.toFixed(3), yaw: +m.eulerAngles.y.toFixed(1) },
    offXZ: +Math.hypot(mp.x - a.x, mp.z - a.z).toFixed(4),
    speed: +actor.speed.toFixed(2),
    grounded: actor.IsGrounded(),
    camDist: +Math.hypot(cp.x - a.x, cp.z - a.z).toFixed(2),
    camYaw: +cam.transform.eulerAngles.y.toFixed(1),
  };
}
const luaNow = async () => (await h.readAll(binding.bindingKey)).lua;

function summarize(samples, beforePos, afterPos) {
  const deltas = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    const dx = b.actor.x - a.actor.x, dz = b.actor.z - a.actor.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.001) {
      const moveYaw = Math.atan2(dx, dz) * 180 / Math.PI;
      let fe = b.model.yaw - moveYaw;
      while (fe > 180) fe -= 360;
      while (fe < -180) fe += 360;
      deltas.push({ f: b.f, moveYaw: +moveYaw.toFixed(1), modelYaw: b.model.yaw, facingError: +fe.toFixed(1), step: +d.toFixed(4), speed: b.speed });
    }
  }
  return { deltas, clips: [], total: { dx: +(afterPos.x - beforePos.x).toFixed(3), dz: +(afterPos.z - beforePos.z).toFixed(3) } };
}

const report = [];

// W 满推
{
  const before = { world: snap(), lua: await luaNow() };
  const samples = [];
  async function observe() {
    for (let i = 0; i < 16; i++) {
      samples.push(snap());
      await awaitFrames(1);
    }
  }
  async function send() {
    await input.keyboard([{ type: 'down', key: 'w' }]);
    try { await awaitFrames(14); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
  }
  await Promise.all([observe(), send()]);
  const luaAfter = await luaNow();
  await awaitFrames(4);
  const after = { world: snap(), lua: await luaNow() };
  const s = summarize(samples, before.world.actor, after.world.actor);
  report.push({ label: 'W', before, after, clips: [before.lua.currentClip, luaAfter.currentClip, after.lua.currentClip], deltas: s.deltas, total: s.total, samples });
}

// D 满推
{
  const before = { world: snap(), lua: await luaNow() };
  const samples = [];
  async function observe() {
    for (let i = 0; i < 16; i++) {
      samples.push(snap());
      await awaitFrames(1);
    }
  }
  async function send() {
    await input.keyboard([{ type: 'down', key: 'd' }]);
    try { await awaitFrames(14); } finally { await input.keyboard([{ type: 'up', key: 'd' }]); }
  }
  await Promise.all([observe(), send()]);
  const luaAfter = await luaNow();
  await awaitFrames(4);
  const after = { world: snap(), lua: await luaNow() };
  const s = summarize(samples, before.world.actor, after.world.actor);
  report.push({ label: 'D', before, after, clips: [before.lua.currentClip, luaAfter.currentClip, after.lua.currentClip], deltas: s.deltas, total: s.total, samples });
}

// 轻推摇杆（Walk）：MoveContinuously 世界 +Z 强度 0.3
{
  const before = { world: snap(), lua: await luaNow() };
  const samples = [];
  let midLua = null;
  async function observe() {
    for (let i = 0; i < 18; i++) {
      samples.push(snap());
      if (i === 8) midLua = await luaNow();
      await awaitFrames(1);
    }
  }
  async function send() {
    try {
      for (let i = 0; i < 18; i++) {
        actor.MoveContinuously(new UE.Vector2(0, 0.3));
        await awaitFrames(1);
      }
    } finally { actor.StopMove(); }
  }
  await Promise.all([observe(), send()]);
  await awaitFrames(5);
  const after = { world: snap(), lua: await luaNow() };
  report.push({ label: 'soft-walk', before, after, clips: [before.lua.currentClip, midLua && midLua.currentClip, after.lua.currentClip], midMag: midLua && midLua.moveMag, samples, total: { dx: +(after.world.actor.x - before.world.actor.x).toFixed(3), dz: +(after.world.actor.z - before.world.actor.z).toFixed(3) } });
}

await awaitFrames(6);
return { report, end: { world: snap(), lua: await luaNow() } };
