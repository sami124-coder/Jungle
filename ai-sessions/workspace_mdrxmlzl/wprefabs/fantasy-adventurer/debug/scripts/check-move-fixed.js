// 复测：W 移动时模型跟随 actor、朝向实际移动方向、Run/Idle 切换、相机跟随
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(2);

function snap() {
  const a = actor.position;
  const go = h.findModel();
  const m = go.transform;
  const cam = UE.Camera.main;
  const mp = m.position;
  const cp = cam.transform.position;
  const dx = mp.x - a.x, dz = mp.z - a.z;
  return {
    f: UE.Time.frameCount,
    actor: { x: +a.x.toFixed(3), y: +a.y.toFixed(3), z: +a.z.toFixed(3), rotY: +actor.rotation.eulerAngles.y.toFixed(1) },
    model: { x: +mp.x.toFixed(3), y: +mp.y.toFixed(3), z: +mp.z.toFixed(3), yaw: +m.eulerAngles.y.toFixed(1) },
    modelOffsetXZ: +Math.hypot(dx, dz).toFixed(4),
    cam: { x: +cp.x.toFixed(2), y: +cp.y.toFixed(2), z: +cp.z.toFixed(2), yaw: +cam.transform.eulerAngles.y.toFixed(1) },
    camDist: +Math.hypot(cp.x - a.x, cp.z - a.z).toFixed(2),
  };
}

const before = { world: snap(), lua: (await h.readAll(binding.bindingKey)).lua };
const samples = [];
const luaLog = [];
async function observe() {
  for (let i = 0; i < 8; i++) {
    samples.push(snap());
    if (i % 2 === 0) luaLog.push((await h.readAll(binding.bindingKey)).lua);
    await awaitFrames(1);
  }
}
async function send() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(6); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
}
await Promise.all([observe(), send()]);
await awaitFrames(3);
const after = { world: snap(), lua: (await h.readAll(binding.bindingKey)).lua };

const moves = [];
for (let i = 1; i < samples.length; i++) {
  const a = samples[i - 1], b = samples[i];
  const dx = b.actor.x - a.actor.x, dz = b.actor.z - a.actor.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.05) {
    const moveYaw = Math.atan2(dx, dz) * 180 / Math.PI;
    let diff = b.model.yaw - moveYaw;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    moves.push({ f: b.f, moveYaw: +moveYaw.toFixed(1), actorYaw: b.actor.rotY, modelYaw: b.model.yaw, facingError: +diff.toFixed(1), modelOffsetY: +(b.model.y - b.actor.y).toFixed(4), camDist: b.camDist });
  }
}
const clips = [];
for (const s of luaLog) if (s.currentClip && (clips.length === 0 || clips[clips.length - 1] !== s.currentClip)) clips.push(s.currentClip);
return {
  before, samples, after,
  moves,
  clips,
  movement: {
    totalDx: +(after.world.actor.x - before.world.actor.x).toFixed(2),
    totalDz: +(after.world.actor.z - before.world.actor.z).toFixed(2),
    modelYawEnd: after.world.model.yaw,
    actorYawEnd: after.world.actor.rotY,
  },
};
