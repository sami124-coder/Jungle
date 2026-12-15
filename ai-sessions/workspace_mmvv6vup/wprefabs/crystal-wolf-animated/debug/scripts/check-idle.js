// Verify initial Idle state and subtle breathing/tail motion.
const h = require('./helpers.js');

const { hostKey } = await h.getBindings();
const start = await h.snapshot(hostKey);
const samples = [];
let loopError = null;
for (let i = 0; i < 20; i++) {
  let step = 'before-snapshot';
  try {
    const s = await h.snapshot(hostKey);
    step = 'after-snapshot';
    const b = s.pose.found ? s.pose.bones : null;
    step = 'after-bones';
    samples.push({
      frame: s.frame,
      time: s.time,
      state: s.hostState,
      status: s.status.found ? s.status.text : null,
      chestY: b && b.chest ? b.chest.localPos.y : null,
      spineX: b && b.chest ? b.chest.localEuler.x : null,
      tail1: b && b['tail_01'] ? b['tail_01'].localEuler.y : null,
      tail4: b && b['tail_04'] ? b['tail_04'].localEuler.y : null,
      tail4z: b && b['tail_04'] ? b['tail_04'].localEuler.z : null,
      headY: b && b.head ? b.head.pos.y : null,
      poseFound: s.pose.found,
      boneNames: b ? Object.keys(b) : [],
    });
  } catch (e) {
    loopError = { index: i, step, error: String(e), stack: e && e.stack ? String(e.stack) : null, last: samples[samples.length - 1] || null };
    break;
  }
  await awaitFrames(3);
}

function stats(key) {
  const values = samples.map(s => s[key]).filter(v => typeof v === 'number');
  if (values.length === 0) return null;
  let min = values[0], max = values[0], sum = 0;
  for (const v of values) { if (v < min) min = v; if (v > max) max = v; sum += v; }
  return { min: Math.round(min * 10000) / 10000, max: Math.round(max * 10000) / 10000, range: Math.round((max - min) * 10000) / 10000, avg: Math.round(sum / values.length * 10000) / 10000 };
}

return {
  start: { frame: start.frame, time: start.time, state: start.hostState, status: start.status },
  end: samples.length > 0 ? { frame: samples[samples.length - 1].frame, time: samples[samples.length - 1].time, state: samples[samples.length - 1].state, status: samples[samples.length - 1].status } : null,
  allIdle: samples.length > 0 && samples.every(s => s.state === 'Idle'),
  allStatusIdle: samples.length > 0 && samples.every(s => s.status === '当前动作：Idle'),
  stats: {
    chestY: stats('chestY'), spineX: stats('spineX'), tail1: stats('tail1'), tail4: stats('tail4'), tail4z: stats('tail4z'), headY: stats('headY'),
  },
  sampleCount: samples.length,
  loopError,
  firstSamples: samples.slice(0, 3),
  lastSamples: samples.slice(-3),
};
