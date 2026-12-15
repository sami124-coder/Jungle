// Shift run / release walk / release W without a false Run frame.
const h = require('./helpers.js');
const rows = [];
async function observe(n, phase) {
  for (let i = 0; i < n; i++) {
    rows.push({ phase, ...h.readState() });
    await awaitFrames(1);
  }
}
const seq = [];
function mark(clip, phase) {
  if (!seq.length || seq[seq.length - 1].clip !== clip) seq.push({ clip, phase });
}

await input.keyboard([{ type: 'down', key: 'w' }]);
await observe(8, 'walk');
await input.keyboard([{ type: 'down', key: 'Shift' }]);
await observe(6, 'run');
await input.keyboard([{ type: 'up', key: 'Shift' }]);
await observe(6, 'walk2');
await input.keyboard([{ type: 'up', key: 'w' }]);
await observe(10, 'stop');

for (const r of rows) mark(r.clip, r.phase);
const stop = rows.filter((r) => r.phase === 'stop');
const walk = rows.filter((r) => r.phase === 'walk');
const run = rows.filter((r) => r.phase === 'run');
return {
  seq,
  walkSpeeds: Array.from(new Set(walk.map((r) => r.speed))),
  runSpeeds: Array.from(new Set(run.map((r) => r.speed))),
  stopClips: Array.from(new Set(stop.map((r) => r.clip))),
  falseRunOnRelease: stop.some((r) => r.clip === 'Run'),
  finalClip: rows[rows.length - 1].clip,
  rows: rows.filter((r, i) => i === 0 || r.clip !== rows[i - 1].clip || i % 3 === 0 || i === rows.length - 1),
};
