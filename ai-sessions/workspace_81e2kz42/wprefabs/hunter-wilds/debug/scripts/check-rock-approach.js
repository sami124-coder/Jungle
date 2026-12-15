const h = require('./helpers.js');
h.resetBindingCache();

// The player already stands near the rock base; sample the hunter landing/approaching it.
const before = await h.readHunterFlat();
const r = await h.sampleHunter(40);
const transitions = [];
for (let i = 1; i < r.series.length; i++) {
  if (r.series[i].state !== r.series[i - 1].state) transitions.push({ f: r.series[i].frame, from: r.series[i - 1].state, to: r.series[i].state, y: +r.series[i].pos.y.toFixed(2) });
}
return {
  before: { pos: before.pos, state: before.state, anim: before.anim, groundY: before.groundY },
  states: [...new Set(r.series.map(s => s.state))],
  anims: [...new Set(r.series.map(s => s.anim))],
  transitions,
  maxDy: r.maxVerticalDelta, maxYaw: r.maxYawDelta,
  trace: r.series.filter((s, i) => i % 2 === 0).map(s => ({ f: s.frame, st: s.state, an: s.anim, x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2), gy: s.groundY, distToPlayer: +Math.hypot(s.pos.x - s.player.x, s.pos.z - s.player.z).toFixed(2) })),
  end: r.series[r.series.length - 1],
};
