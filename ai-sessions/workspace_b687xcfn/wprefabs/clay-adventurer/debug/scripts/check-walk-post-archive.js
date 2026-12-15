// Short post-archive walk check: W down shows Walk and displacement, release
// returns to Idle. Supplements the combined smoke where 4-frame sampling caught
// the walk segment late.
const h = require('./helpers.js');
const rows = [];
for (let i = 0; i < 2; i++) {
  rows.push({ phase: 'pre', ...h.readState() });
  await awaitFrames(1);
}
await input.keyboard([{ type: 'down', key: 'w' }]);
for (let i = 0; i < 6; i++) {
  rows.push({ phase: 'w', ...h.readState() });
  await awaitFrames(1);
}
await input.keyboard([{ type: 'up', key: 'w' }]);
for (let i = 0; i < 4; i++) {
  rows.push({ phase: 'up', ...h.readState() });
  await awaitFrames(1);
}
const walk = rows.filter((r) => r.phase === 'w');
const stop = rows.filter((r) => r.phase === 'up');
return {
  walkClips: Array.from(new Set(walk.map((r) => r.clip))),
  walkTravel: +h.distXZ(walk[0].actor, walk[walk.length - 1].actor).toFixed(3),
  walkModelGap: +Math.max(...walk.map((r) => h.distXZ(r.actor, r.model))).toFixed(4),
  stopClips: Array.from(new Set(stop.map((r) => r.clip))),
  endedIdle: stop[stop.length - 1].clip === 'Idle',
  actor: stop[stop.length - 1].actor,
  model: stop[stop.length - 1].model,
  rows: rows.map((r) => ({
    phase: r.phase,
    frame: r.frame,
    clip: r.clip,
    speed: r.speed,
    actor: r.actor,
  })),
};
