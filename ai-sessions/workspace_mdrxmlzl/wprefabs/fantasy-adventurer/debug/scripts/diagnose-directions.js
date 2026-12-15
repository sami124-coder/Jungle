// 诊断：四个方向键与 MoveContinuously 的实际世界位移方向、相机世界朝向
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
const BASE = new UE.Vector3(0, 0.0022, 0);

function state() {
  const p = actor.position, c = UE.Camera.main;
  return {
    f: UE.Time.frameCount,
    p: h.v3(p),
    rotY: +actor.rotation.eulerAngles.y.toFixed(2),
    camEulerY: +c.transform.eulerAngles.y.toFixed(2),
    yawSvc: +CS.DouyinCameraService.GetYaw().toFixed(2),
    grounded: actor.IsGrounded(),
  };
}

async function reset() {
  actor.StopMove();
  actor.position = new UE.Vector3(BASE.x, BASE.y, BASE.z);
  actor.rotation = UE.Quaternion.identity;
  await awaitFrames(3);
}

async function testKey(key) {
  await reset();
  const start = state();
  const samples = [];
  await input.keyboard([{ type: 'down', key }]);
  try {
    for (let i = 0; i < 4; i++) { samples.push(state()); await awaitFrames(1); }
  } finally {
    await input.keyboard([{ type: 'up', key }]);
  }
  await awaitFrames(1);
  const end = state();
  const dx = end.p.x - start.p.x, dz = end.p.z - start.p.z;
  const d = Math.hypot(dx, dz);
  return { key, start, end, dir: d > 0.01 ? { x: +(dx / d).toFixed(3), z: +(dz / d).toFixed(3) } : null, distance: +d.toFixed(3), samples };
}

async function testMoveContinuously(vx, vz) {
  await reset();
  const start = state();
  actor.MoveContinuously(new UE.Vector2(vx, vz));
  try {
    for (let i = 0; i < 4; i++) await awaitFrames(1);
  } finally {
    actor.StopMove();
  }
  await awaitFrames(1);
  const end = state();
  const dx = end.p.x - start.p.x, dz = end.p.z - start.p.z;
  const d = Math.hypot(dx, dz);
  return { input: { x: vx, z: vz }, start, end, dir: d > 0.01 ? { x: +(dx / d).toFixed(3), z: +(dz / d).toFixed(3) } : null, distance: +d.toFixed(3) };
}

const results = [];
for (const k of ['w', 'a', 's', 'd']) results.push(await testKey(k));
const mcForward = await testMoveContinuously(0, 1);
const mcRight = await testMoveContinuously(1, 0);
await reset();
return { results, mcForward, mcRight };
