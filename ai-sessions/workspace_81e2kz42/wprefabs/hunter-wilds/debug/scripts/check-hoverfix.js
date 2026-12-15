const h = require('./helpers.js');
h.resetBindingCache();

// Force flight from the hill, then drop the player to the meadow to test the close-range land decision.
const tp1 = await h.teleportPlayer(2, 10, 80);
const up = await h.sampleHunter(14);
const tp2 = await h.teleportPlayer(2, 0.5, 60);
const r = await h.sampleHunter(60);

const transitions = [];
for (let i = 1; i < r.series.length; i++) {
  if (r.series[i].state !== r.series[i - 1].state) transitions.push({ f: r.series[i].frame, from: r.series[i - 1].state, to: r.series[i].state, y: +r.series[i].pos.y.toFixed(2) });
}
const gaps = r.series.map(s => (s.groundY == null ? null : +(s.pos.y - s.groundY).toFixed(3)));
return {
  tp1, tp2,
  upStates: [...new Set(up.series.map(s => s.state))],
  upAnims: [...new Set(up.series.map(s => s.anim))],
  states: [...new Set(r.series.map(s => s.state))],
  anims: [...new Set(r.series.map(s => s.anim))],
  transitions,
  maxDy: r.maxVerticalDelta, maxYaw: r.maxYawDelta,
  maxGroundGap: gaps.filter(g => g != null).reduce((m, g) => Math.max(m, Math.abs(g)), 0),
  trace: r.series.filter((s, i) => i % 2 === 0).map((s, idx) => ({
    f: s.frame, st: s.state, an: s.anim, x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(2), z: +s.pos.z.toFixed(2),
    gy: s.groundY, dist: +Math.hypot(s.pos.x - 2, s.pos.z - 60).toFixed(1),
  })),
  end: r.series[r.series.length - 1],
  combat: await h.readCombat(),
};
