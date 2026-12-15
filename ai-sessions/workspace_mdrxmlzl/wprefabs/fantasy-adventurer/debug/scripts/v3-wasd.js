// 检查点 3：WASD 四向真实按键 + 摇杆轻推/满推的 Walk/Run 阈值、速度与动画
const h = require('./v-helpers.js');
const UE = h.UE;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
if (actor == null) return { ok: false, reason: 'actor-missing' };
await awaitFrames(2);

function dirName(dx, dz) {
  const a = Math.atan2(dx, dz) * 180 / Math.PI;
  const names = [[0, 'N'], [90, 'E'], [180, 'S'], [-180, 'S'], [-90, 'W']];
  let best = null;
  for (const [deg, n] of names) {
    const d = Math.abs(Math.atan2(Math.sin((a - deg) * Math.PI / 180), Math.cos((a - deg) * Math.PI / 180))) * 180 / Math.PI;
    if (best == null || d < best.d) best = { d, n };
  }
  return { deg: +a.toFixed(1), nearest: best.n, err: +best.d.toFixed(1) };
}

async function keyCase(key, frames) {
  const before = await h.readState(binding.bindingKey);
  const samples = [];
  const startTime = UE.Time.time;
  const startPos = { x: actor.position.x, z: actor.position.z };
  async function observe() {
    for (let i = 0; i < frames; i++) {
      const s = await h.readState(binding.bindingKey);
      samples.push({ f: s.frame, t: s.time, clip: s.lua.clip, mag: s.lua.moveMag, speed: s.actor.speed, camYaw: s.camera.yaw, x: s.actor.pos.x, z: s.actor.pos.z });
      await awaitFrames(1);
    }
  }
  async function press() {
    await input.keyboard([{ type: 'down', key }]);
    try { await awaitFrames(frames); } finally { try { await input.keyboard([{ type: 'up', key }]); } catch (e) { } }
  }
  await Promise.all([observe(), press()]);
  await awaitFrames(3);
  const end = await h.readState(binding.bindingKey);
  const dx = end.actor.pos.x - startPos.x;
  const dz = end.actor.pos.z - startPos.z;
  const dt = Math.max(0.001, UE.Time.time - startTime);
  const camYaw = before.camera.yaw;
  let camExpected = null;
  if (typeof camYaw === 'number') {
    const map = { w: 0, d: 90, s: 180, a: -90 };
    camExpected = +(camYaw + map[key]).toFixed(1);
  }
  const dir = dirName(dx, dz);
  const clips = [];
  for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
  return {
    key,
    camYaw,
    net: { dx: +dx.toFixed(3), dz: +dz.toFixed(3), dist: +Math.hypot(dx, dz).toFixed(3), speed: +(Math.hypot(dx, dz) / dt).toFixed(3) },
    dir,
    camExpectedYaw: camExpected,
    camErr: camExpected == null ? null : +Math.abs(((dir.deg - camExpected + 540) % 360) - 180).toFixed(1),
    clipSequence: clips,
    maxSpeedField: Math.max(...samples.map(s => s.speed)),
    magRange: [Math.min(...samples.map(s => s.mag ?? 0)), Math.max(...samples.map(s => s.mag ?? 0))],
    samples: samples.map(s => ({ f: s.f, clip: s.clip, mag: s.mag, speed: s.speed, camYaw: s.camYaw })),
    endClip: end.lua.clip,
  };
}

const results = {};
for (const key of ['w', 'd', 's', 'a']) {
  results[key] = await keyCase(key, 6);
  await awaitFrames(4);
}

// 摇杆：轻推 30px 应 Walk(0.8)，满推 160px 应 Run(1.65)
const cx = 198.6 / UE.Screen.width;
const cy = 1 - 129.9 / UE.Screen.height;
const px = 1 / UE.Screen.height;

async function stickCase(offsetPx, frames, dragMs) {
  const before = await h.readState(binding.bindingKey);
  const samples = [];
  const startPos = { x: actor.position.x, z: actor.position.z };
  const startTime = UE.Time.time;
  async function observe() {
    for (let i = 0; i < frames; i++) {
      const s = await h.readState(binding.bindingKey);
      samples.push({ f: s.frame, t: s.time, clip: s.lua.clip, mag: s.lua.moveMag, speed: s.actor.speed });
      await awaitFrames(1);
    }
  }
  async function drag() {
    await input.mouse([{ type: 'drag', x: cx, y: cy, toX: cx, toY: cy - offsetPx * px, durationMs: dragMs, steps: 30, button: 'left' }]);
  }
  await Promise.all([observe(), drag()]);
  await awaitFrames(4);
  const end = await h.readState(binding.bindingKey);
  const dt = Math.max(0.001, UE.Time.time - startTime);
  const d = Math.hypot(end.actor.pos.x - startPos.x, end.actor.pos.z - startPos.z);
  const clips = [];
  for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
  return {
    offsetPx,
    beforeMoveMag: before.lua.moveMag,
    magRange: [Math.min(...samples.map(s => s.mag ?? 0)), Math.max(...samples.map(s => s.mag ?? 0))],
    clipSequence: clips,
    speedFieldRange: [Math.min(...samples.map(s => s.speed)), Math.max(...samples.map(s => s.speed))],
    net: { dist: +d.toFixed(3), speed: +(d / dt).toFixed(3) },
    endClip: end.lua.clip,
    endMag: end.lua.moveMag,
  };
}

const light = await stickCase(30, 10, 2500);
await awaitFrames(3);
const full = await stickCase(160, 10, 2500);
await awaitFrames(4);

return { keys: results, joystick: { light, full }, params: (await h.readState(binding.bindingKey)).lua.params };
