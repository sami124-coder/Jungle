const h = require('./helpers.js');

// Chase test: player lured near a tree trunk (20,55) so the hunter must path around it.
const before = await h.readHunterFlat();
const start = { x: 18, y: before.player.y + 0.2, z: 57 };
if (!h.safeWorld(start.x, start.y, start.z)) return { aborted: 'unsafe teleport target', start };
const tp = await h.teleportPlayer(start.x, start.y, start.z);
const r = await h.sampleHunter(90);
const states = [...new Set(r.series.map(s => s.state))];
const chases = r.deltas.filter(d => d.state === 'chase' || d.state === 'detect' || d.state === 'attack');
const yGaps = r.series.map(s => ({
  f: s.frame, st: s.state, an: s.anim, y: +s.pos.y.toFixed(3), gy: s.groundY,
  gap: s.groundY == null ? null : +(s.pos.y - s.groundY).toFixed(3),
  foot: Math.min(s.toesL ? s.toesL.y : 999, s.toesR ? s.toesR.y : 999),
  dist: +Math.hypot(s.pos.x - tp.x, s.pos.z - tp.z).toFixed(2),
  toTrunk: +Math.hypot(s.pos.x - 20, s.pos.z - 55).toFixed(2),
}));
const transitions = [];
for (let i = 1; i < r.series.length; i++) {
  if (r.series[i].state !== r.series[i - 1].state) transitions.push({ f: r.series[i].frame, from: r.series[i - 1].state, to: r.series[i].state, anim: r.series[i].anim });
}
return {
  teleport: tp,
  hunterBefore: { pos: before.pos, state: before.state, anim: before.anim },
  frames: r.frames,
  statesSeen: states,
  animsSeen: [...new Set(r.series.map(s => s.anim))],
  transitions,
  chaseStats: {
    n: chases.length,
    dh: h.stats(chases, 'dh'),
    dy: h.stats(chases, 'dy'),
    dyaw: h.stats(chases, 'dyaw'),
    boneDy: h.stats(chases, 'boneDy'),
  },
  maxHorizDelta: r.maxHorizDelta,
  maxVerticalDelta: r.maxVerticalDelta,
  maxYawDelta: r.maxYawDelta,
  worstDy: r.deltas.slice().sort((a, b) => Math.abs(b.dy) - Math.abs(a.dy)).slice(0, 6),
  gaps: yGaps.filter((g, i) => i % 2 === 0),
  trace: r.series.map(s => ({ f: s.frame, st: s.state, an: s.anim, x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2), gy: s.groundY, yaw: +s.euler.y.toFixed(1), blk: s.blockedCount })),
  end: r.series[r.series.length - 1],
};
