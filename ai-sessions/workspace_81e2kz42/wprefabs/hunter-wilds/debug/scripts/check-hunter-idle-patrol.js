const h = require('./helpers.js');
const r = await h.sampleHunter(60);
const first = r.series[0];
const last = r.series[r.series.length - 1];
const idle = [];
const walk = [];
for (let i = 1; i < r.series.length; i++) {
  const d = h.diffSample(r.series[i - 1], r.series[i]);
  if (d.state === 'patrol' && d.anim === 'Idle') idle.push(d);
  if (d.state === 'patrol' && d.anim === 'Walk') walk.push(d);
}
const st = (list, key) => {
  const v = list.map(d => Math.abs(d[key] || 0)).sort((a, b) => a - b);
  return v.length ? { n: v.length, max: +v[v.length - 1].toFixed(4), median: +v[Math.floor(v.length / 2)].toFixed(4) } : { n: 0 };
};
return {
  frames: r.frames,
  start: { f: first.frame, st: first.state, an: first.anim, pos: first.pos, gy: first.groundY, player: first.player, grounded: first.playerGrounded },
  end: { f: last.frame, st: last.state, an: last.anim, pos: last.pos, gy: last.groundY },
  states: [...new Set(r.series.map(s => s.state))],
  anims: [...new Set(r.series.map(s => s.anim))],
  maxDy: r.maxVerticalDelta,
  maxH: r.maxHorizDelta,
  maxYaw: r.maxYawDelta,
  idle: { n: idle.length, dh: st(idle, 'dh'), dy: st(idle, 'dy'), dyaw: st(idle, 'dyaw') },
  walk: { n: walk.length, dh: st(walk, 'dh'), dy: st(walk, 'dy'), dyaw: st(walk, 'dyaw') },
  trace: r.series.filter((s, i) => i % 5 === 0).map(s => ({ f: s.frame, st: s.state, an: s.anim, x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2), gy: s.groundY, gap: +(s.pos.y - (s.groundY || 0)).toFixed(3) })),
};
