const h = require('./helpers.js');

// Patrol walk/idle sample: movement smoothness, ground contact, steering behaviour.
const r = await h.sampleHunter(120);
const walk = r.deltas.filter(d => d.state === 'patrol' && d.anim === 'Walk');
const idle = r.deltas.filter(d => d.anim === 'Idle');
const steer = r.series.filter(s => typeof s.blockedCount === 'number' && s.blockedCount > 0);
const groundDelta = r.series.map(s => ({ f: s.frame, dy: +(s.pos.y - (s.groundY == null ? s.pos.y : s.groundY)).toFixed(4), y: +s.pos.y.toFixed(4), gy: s.groundY, footMin: Math.min(s.toesL ? s.toesL.y : 999, s.toesR ? s.toesR.y : 999) }));
return {
  frames: r.frames,
  statesSeen: [...new Set(r.series.map(s => s.state))],
  animsSeen: [...new Set(r.series.map(s => s.anim))],
  walk: { n: walk.length, dh: h.stats(walk, 'dh'), dy: h.stats(walk, 'dy'), dyaw: h.stats(walk, 'dyaw'), boneDy: h.stats(walk, 'boneDy') },
  idle: { n: idle.length, dh: h.stats(idle, 'dh'), dy: h.stats(idle, 'dy'), dyaw: h.stats(idle, 'dyaw'), boneDy: h.stats(idle, 'boneDy') },
  maxHorizDelta: r.maxHorizDelta,
  maxVerticalDelta: r.maxVerticalDelta,
  maxYawDelta: r.maxYawDelta,
  start: r.series[0],
  end: r.series[r.series.length - 1],
  blockedSamples: steer.length,
  blockedCounts: [...new Set(r.series.map(s => s.blockedCount))],
  groundGap: { max: Math.max(...groundDelta.map(g => Math.abs(g.dy))), samples: groundDelta.filter((g, i) => i % 10 === 0) },
  worstDy: r.deltas.slice().sort((a, b) => Math.abs(b.dy) - Math.abs(a.dy)).slice(0, 8),
  worstDh: r.deltas.slice().sort((a, b) => b.dh - a.dh).slice(0, 8),
  trace: r.series.filter((s, i) => i % 4 === 0).map(s => ({ f: s.frame, st: s.state, an: s.anim, x: +s.pos.x.toFixed(3), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(3), gy: s.groundY, yaw: +s.euler.y.toFixed(1), blk: s.blockedCount, steerUntil: s.steerUntil })),
};
