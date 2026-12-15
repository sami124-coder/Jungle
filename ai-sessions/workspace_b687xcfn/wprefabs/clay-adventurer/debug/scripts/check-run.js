// Checkpoint 3: Shift run while W held, release Shift returns to walk, release W returns to idle.
const h = require('./helpers.js');

const samples = [];
async function observe() {
  const frames = await h.observeFrames(36, 1);
  for (const s of frames) samples.push(s);
}
async function act() {
  await input.keyboard([
    { type: 'down', key: 'w' },
  ]);
  await awaitFrames(6);
  await input.keyboard([{ type: 'down', key: 'Shift' }]);
  await awaitFrames(14);
  await input.keyboard([{ type: 'up', key: 'Shift' }]);
  await awaitFrames(10);
  await input.keyboard([{ type: 'up', key: 'w' }]);
  await awaitFrames(6);
}
await Promise.all([observe(), act()]);

function segments(arr) {
  const out = [];
  for (const s of arr) {
    if (!out.length || out[out.length - 1].clip !== s.clip) out.push({ clip: s.clip, from: s.frame, speed: s.speed, planar: s.planarSpeed });
  }
  return out;
}
function effectiveSpeed(arr, pred) {
  const seg = arr.filter(pred);
  if (seg.length < 3) return null;
  const a = seg[1], b = seg[seg.length - 2];
  const d = h.distXZ(a.actor, b.actor);
  const dt = b.time - a.time;
  return dt > 0 ? +(d / dt).toFixed(3) : null;
}
const sawRun = samples.some((s) => s.clip === 'Run' && s.speed > 1.0);
const sawRunAfterShift = samples.some((s) => s.clip === 'Run' && s.planarSpeed > 1.0);
const end = samples[samples.length - 1];
return {
  checks: {
    runClipSeen: sawRun,
    runSpeedSeen: samples.some((s) => s.speed >= 1.15),
    walkAfterShiftRelease: (() => {
      const lastRun = samples.map((s) => s.clip).lastIndexOf('Run');
      return lastRun >= 0 && samples.slice(lastRun + 1).some((s) => s.clip === 'Walk');
    })(),
    endedIdle: end.clip === 'Idle',
    walkEffectiveSpeed: effectiveSpeed(samples, (s) => s.clip === 'Walk'),
    runEffectiveSpeed: effectiveSpeed(samples, (s) => s.clip === 'Run'),
  },
  segments: segments(samples),
  samples: h.condense(samples, 2),
};
