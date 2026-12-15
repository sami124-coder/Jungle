// Compare real per-frame displacement walk vs run after visual collider suppression.
const h = require('./helpers.js');
const rows = [];
async function observe(n, phase) {
  for (let i = 0; i < n; i++) {
    rows.push({ phase, ...h.readState() });
    await awaitFrames(1);
  }
}
await input.keyboard([{ type: 'down', key: 'w' }]);
await observe(4, 'warm');
await observe(8, 'walk');
await input.keyboard([{ type: 'down', key: 'Shift' }]);
await observe(3, 'shiftWarm');
await observe(10, 'run');
await input.keyboard([{ type: 'up', key: 'Shift' }, { type: 'up', key: 'w' }]);
await observe(3, 'stop');

function stats(arr) {
  const ds = [];
  for (let i = 1; i < arr.length; i++) {
    ds.push(h.distXZ(arr[i - 1].actor, arr[i].actor));
  }
  const avg = ds.reduce((a, b) => a + b, 0) / ds.length;
  return {
    frames: arr.length,
    avgPerFrame: +avg.toFixed(4),
    speed: Array.from(new Set(arr.map((r) => r.speed))),
    planar: Array.from(new Set(arr.map((r) => r.planarSpeed))),
    clips: Array.from(new Set(arr.map((r) => r.clip))),
  };
}
return {
  walk: stats(rows.filter((r) => r.phase === 'walk')),
  run: stats(rows.filter((r) => r.phase === 'run')),
  walkRows: rows.filter((r) => r.phase === 'walk').map((r) => ({ f: r.frame, x: +r.actor.x.toFixed(3), z: +r.actor.z.toFixed(3), speed: r.speed })),
  runRows: rows.filter((r) => r.phase === 'run').map((r) => ({ f: r.frame, x: +r.actor.x.toFixed(3), z: +r.actor.z.toFixed(3), speed: r.speed })),
};
