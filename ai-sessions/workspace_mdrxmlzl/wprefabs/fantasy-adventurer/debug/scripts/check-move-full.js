// 检查点2/4：WASD 与轻推(Walk)移动、相机朝向一致、模型按实际位移转向、走跑切换、相机跟随
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(4);

function snap() {
  const a = actor.position;
  const go = h.findModel();
  const m = go.transform;
  const mp = m.position;
  const cam = UE.Camera.main;
  const cp = cam.transform.position;
  return {
    f: UE.Time.frameCount,
    t: +UE.Time.time.toFixed(2),
    actor: { x: +a.x.toFixed(3), y: +a.y.toFixed(3), z: +a.z.toFixed(3), rotY: +actor.rotation.eulerAngles.y.toFixed(1) },
    model: { x: +mp.x.toFixed(3), y: +mp.y.toFixed(3), z: +mp.z.toFixed(3), yaw: +m.eulerAngles.y.toFixed(1) },
    modelOffset: { x: +(mp.x - a.x).toFixed(4), y: +(mp.y - a.y).toFixed(4), z: +(mp.z - a.z).toFixed(4) },
    cam: { x: +cp.x.toFixed(2), y: +cp.y.toFixed(2), z: +cp.z.toFixed(2), yaw: +cam.transform.eulerAngles.y.toFixed(1), dist: +Math.hypot(cp.x - a.x, cp.z - a.z).toFixed(2) },
    camYawService: (() => { try { return +CS.DouyinCameraService.GetYaw().toFixed(1); } catch (e) { return 'err'; } })(),
    speed: +actor.speed.toFixed(2),
    grounded: actor.IsGrounded(),
  };
}

const luaOf = async () => (await h.readAll(binding.bindingKey)).lua;

const steps = [];

async function runStep(label, key, frames) {
  const before = { world: snap(), lua: await luaOf() };
  const samples = [];
  async function observe() {
    for (let i = 0; i < frames; i++) {
      samples.push({ ...snap(), lua: await luaOf() });
      await awaitFrames(1);
    }
  }
  async function send() {
    await input.keyboard([{ type: 'down', key }]);
    try { await awaitFrames(frames); } finally { await input.keyboard([{ type: 'up', key }]); }
  }
  await Promise.all([observe(), send()]);
  await awaitFrames(4);
  const after = { world: snap(), lua: await luaOf() };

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
      deltas.push({ f: b.f, moveYaw: +moveYaw.toFixed(1), modelYaw: b.model.yaw, facingError: +fe.toFixed(1), step: +d.toFixed(4) });
    }
  }
  const clips = [];
  for (const s of samples) if (s.lua.currentClip && (clips.length === 0 || clips[clips.length - 1] !== s.lua.currentClip)) clips.push(s.lua.currentClip);
  const total = { dx: +(after.world.actor.x - before.world.actor.x).toFixed(3), dz: +(after.world.actor.z - before.world.actor.z).toFixed(3) };
  total.dist = +Math.hypot(total.dx, total.dz).toFixed(3);
  steps.push({ label, before, samples: samples.map(s => ({ f: s.f, t: s.t, actor: s.actor, model: s.model, off: s.modelOffset, camDist: s.cam.dist, speed: s.speed, clip: s.lua.currentClip, moveMag: s.lua.moveMag })), after, clips, total, deltas });
}

// 1) 键盘 W（满推 = 奔跑）
await runStep('W-run', 'w', 22);

// 2) 键盘 D（满推 = 奔跑，应与相机右方向一致）
await runStep('D-run', 'd', 22);

// 3) 轻推摇杆 Walk：MoveContinuously 世界 +Z 强度 0.3（相当于摇杆轻推）
async function walkStep() {
  const before = { world: snap(), lua: await luaOf() };
  const samples = [];
  async function observe() {
    for (let i = 0; i < 26; i++) {
      samples.push({ ...snap(), lua: await luaOf() });
      await awaitFrames(1);
    }
  }
  async function send() {
    try {
      for (let i = 0; i < 26; i++) {
        actor.MoveContinuously(new UE.Vector2(0, 0.3));
        await awaitFrames(1);
      }
    } finally { actor.StopMove(); }
  }
  await Promise.all([observe(), send()]);
  await awaitFrames(5);
  const after = { world: snap(), lua: await luaOf() };
  const clips = [];
  for (const s of samples) if (s.lua.currentClip && (clips.length === 0 || clips[clips.length - 1] !== s.lua.currentClip)) clips.push(s.lua.currentClip);
  steps.push({
    label: 'soft-push-walk', before, after, clips,
    total: { dx: +(after.world.actor.x - before.world.actor.x).toFixed(3), dz: +(after.world.actor.z - before.world.actor.z).toFixed(3) },
    samples: samples.map(s => ({ f: s.f, actor: s.actor, modelYaw: s.model.yaw, camDist: s.cam.dist, speed: s.speed, clip: s.lua.currentClip, moveMag: s.lua.moveMag })),
  });
}
await walkStep();

// 4) 静止恢复
await awaitFrames(10);
const end = { world: snap(), lua: await luaOf() };

return { steps, end, cameraInit: { yaw: steps[0].before.world.camYawService, dist: steps[0].before.world.cam.dist } };
