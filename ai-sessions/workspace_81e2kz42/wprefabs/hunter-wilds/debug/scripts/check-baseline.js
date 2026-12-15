const h = require('./helpers.js');

// Baseline reproduction: sample hunter root motion while it patrols.
const r = await h.sampleHunter(150);
const idleIdx = r.series.map((s, i) => (s.state === 'patrol' && s.anim === 'Idle' ? i : -1)).filter(i => i >= 0);
const idleDeltas = [];
for (let i = 1; i < r.series.length; i++) {
  if (r.series[i].state === 'patrol' && r.series[i].anim === 'Idle' && r.series[i - 1].state === 'patrol' && r.series[i - 1].anim === 'Idle') {
    idleDeltas.push(h.diffSample(r.series[i - 1], r.series[i]));
  }
}
const walkDeltas = r.deltas.filter(d => d.state === 'patrol' && d.anim === 'Walk');
function stats(list, key) {
  if (!list.length) return { n: 0 };
  const vals = list.map(d => Math.abs(d[key]));
  vals.sort((a, b) => a - b);
  return { n: vals.length, max: +vals[vals.length - 1].toFixed(4), p90: +vals[Math.floor(vals.length * 0.9)].toFixed(4), median: +vals[Math.floor(vals.length / 2)].toFixed(4) };
}
const first = r.series[0];
const last = r.series[r.series.length - 1];
return {
  framesSampled: r.frames,
  durationSec: r.duration,
  start: { frame: first.frame, time: first.time, pos: first.pos, state: first.state, anim: first.anim, groundY: first.groundY, player: first.player },
  end: { frame: last.frame, time: last.time, pos: last.pos, state: last.state, anim: last.anim, groundY: last.groundY },
  statesSeen: [...new Set(r.states)],
  animsSeen: [...new Set(r.anims)],
  idlePatrolSamples: idleIdx.length,
  idle: { dh: stats(idleDeltas, 'dh'), dy: stats(idleDeltas, 'dy'), dyaw: stats(idleDeltas, 'dyaw'), boneDy: stats(idleDeltas, 'boneDy') },
  walk: { n: walkDeltas.length, dh: stats(walkDeltas, 'dh'), dy: stats(walkDeltas, 'dy'), dyaw: stats(walkDeltas, 'dyaw'), boneDy: stats(walkDeltas, 'boneDy') },
  worstDy: r.deltas.slice().sort((a, b) => Math.abs(b.dy) - Math.abs(a.dy)).slice(0, 6),
  worstDh: r.deltas.slice().sort((a, b) => b.dh - a.dh).slice(0, 6),
  worstYaw: r.deltas.slice().sort((a, b) => Math.abs(b.dyaw) - Math.abs(a.dyaw)).slice(0, 6),
  trace: r.series.filter((s, i) => i % 5 === 0).map(s => ({ f: s.frame, st: s.state, an: s.anim, x: +s.pos.x.toFixed(3), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(3), gy: s.groundY === undefined ? null : +s.groundY.toFixed(3), byaw: +s.euler.y.toFixed(1), blk: s.blockedCount, sg: s.steerSign })),
};
