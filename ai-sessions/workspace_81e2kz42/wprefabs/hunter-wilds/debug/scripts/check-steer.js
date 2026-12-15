const h = require('./helpers.js');
h.resetBindingCache();

// Obstacle steering: tree trunk at (20,55) between hunter and player.
const before = await h.readHunterFlat();
const combatBefore = await h.readCombat();
const target = { x: 26, y: before.player.y + 0.2, z: 55 };
if (!h.safeWorld(target.x, target.y, target.z)) return { aborted: 'unsafe', target };
const tp = await h.teleportPlayer(target.x, target.y, target.z);
const r = await h.sampleHunter(100);
const combatAfter = await h.readCombat();
const steerDeltas = r.deltas.filter(d => d.state === 'chase' || d.state === 'detect' || d.state === 'attack');
const transitions = [];
for (let i = 1; i < r.series.length; i++) {
  if (r.series[i].state !== r.series[i - 1].state || r.series[i].anim !== r.series[i - 1].anim) {
    transitions.push({ f: r.series[i].frame, state: r.series[i].state, anim: r.series[i].anim });
  }
}
return {
  hunterBefore: { pos: before.pos, state: before.state, anim: before.anim, groundY: before.groundY },
  combatBefore, teleport: tp, combatAfter,
  statesSeen: [...new Set(r.series.map(s => s.state))],
  animsSeen: [...new Set(r.series.map(s => s.anim))],
  blockedCounts: [...new Set(r.series.map(s => s.blockedCount))],
  steerSigns: [...new Set(r.series.map(s => s.steerSign))],
  maxHorizDelta: r.maxHorizDelta,
  maxVerticalDelta: r.maxVerticalDelta,
  maxYawDelta: r.maxYawDelta,
  chase: { n: steerDeltas.length, dh: h.stats(steerDeltas, 'dh'), dy: h.stats(steerDeltas, 'dy'), dyaw: h.stats(steerDeltas, 'dyaw') },
  transitions,
  worstDy: r.deltas.slice().sort((a, b) => Math.abs(b.dy) - Math.abs(a.dy)).slice(0, 5),
  trace: r.series.map(s => ({ f: s.frame, st: s.state, an: s.anim, x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2), gy: s.groundY, yaw: +s.euler.y.toFixed(1), blk: s.blockedCount, sg: s.steerSign, dist: +Math.hypot(s.pos.x - tp.x, s.pos.z - tp.z).toFixed(2) })),
  end: r.series[r.series.length - 1],
};
