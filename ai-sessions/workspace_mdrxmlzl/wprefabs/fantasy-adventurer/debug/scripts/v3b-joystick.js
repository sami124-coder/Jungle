// 检查点 3b：真实摇杆轻推/满推的 Walk/Run（采样与拖拽全程重叠）
const h = require('./v-helpers.js');
const UE = h.UE;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(2);

const cx = 198.6 / UE.Screen.width;
const cy = 1 - 129.9 / UE.Screen.height;
const px = 1 / UE.Screen.height;

async function stickCase(offsetPx, frames, steps) {
  const samples = [];
  async function observe() {
    for (let i = 0; i < frames; i++) {
      const s = await h.readState(binding.bindingKey);
      samples.push({ f: s.frame, t: s.time, clip: s.lua.clip, mag: s.lua.moveMag == null ? null : +s.lua.moveMag.toFixed(3), speed: s.actor.speed, x: s.actor.pos.x, z: s.actor.pos.z });
      await awaitFrames(1);
    }
  }
  async function drag() {
    await input.mouse([{ type: 'drag', x: cx, y: cy, toX: cx, toY: cy - offsetPx * px, durationMs: 400, steps, button: 'left' }]);
  }
  await Promise.all([observe(), drag()]);
  await awaitFrames(4);

  const perFrame = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    const dt = b.t - a.t;
    if (dt <= 0) continue;
    perFrame.push({ clip: b.clip, mag: b.mag, speed: +(Math.hypot(b.x - a.x, b.z - a.z) / dt).toFixed(3) });
  }
  const walkFrames = perFrame.filter(s => s.clip === 'Walk');
  const runFrames = perFrame.filter(s => s.clip === 'Run');
  const clips = [];
  for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
  return {
    offsetPx,
    clipSequence: clips,
    magRange: [Math.min(...samples.map(s => s.mag ?? 0)), Math.max(...samples.map(s => s.mag ?? 0))],
    speedFieldRange: [Math.min(...samples.map(s => s.speed)), Math.max(...samples.map(s => s.speed))],
    walk: { frames: walkFrames.length, speed: walkFrames.length ? h.median(walkFrames.map(s => s.speed)) : null },
    run: { frames: runFrames.length, speed: runFrames.length ? h.median(runFrames.map(s => s.speed)) : null },
    samples: samples.map(s => ({ f: s.f, clip: s.clip, mag: s.mag, speed: s.speed })),
    perFrame,
  };
}

const light = await stickCase(30, 12, 3);
await awaitFrames(4);
const full = await stickCase(160, 12, 3);
await awaitFrames(4);

const end = await h.readState(binding.bindingKey);
return { joystickCenter: { cx: +cx.toFixed(3), cy: +cy.toFixed(3) }, light, full, end: { clip: end.lua.clip, mag: end.lua.moveMag, speed: end.actor.speed } };
