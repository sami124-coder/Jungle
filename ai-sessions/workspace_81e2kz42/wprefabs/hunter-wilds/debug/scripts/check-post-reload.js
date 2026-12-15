const h = require('./helpers.js');
h.resetBindingCache();

// Post-reload verification of the original failing operation and the affected movement paths.
const initial = await h.readHunterFlat();
const patrol = await h.sampleHunter(45);
const player = await h.readPlayer();
const tp = await h.teleportPlayer(Math.max(1, Math.min(254, initial.pos.x)), Math.max(0.3, player.pos.y + 0.2), Math.max(1, Math.min(254, initial.pos.z - 6)));
const chase = await h.sampleHunter(40);

function summarize(r, label) {
  const walk = r.deltas.filter(d => d.state === 'chase' || d.state === 'patrol');
  const gaps = r.series.map(s => (s.groundY == null ? null : +(s.pos.y - s.groundY).toFixed(4)));
  return {
    label,
    states: [...new Set(r.series.map(s => s.state))],
    anims: [...new Set(r.series.map(s => s.anim))],
    maxDy: r.maxVerticalDelta,
    maxHoriz: r.maxHorizDelta,
    maxYaw: r.maxYawDelta,
    maxGroundGap: gaps.filter(g => g != null).reduce((m, g) => Math.max(m, Math.abs(g)), 0),
    firstY: r.series[0].pos.y,
    lastY: r.series[r.series.length - 1].pos.y,
    blockedCounts: [...new Set(r.series.map(s => s.blockedCount))],
    moveStats: { n: walk.length, dh: h.stats(walk, 'dh'), dy: h.stats(walk, 'dy'), dyaw: h.stats(walk, 'dyaw') },
    yTail: r.series.slice(-6).map(s => ({ f: s.frame, st: s.state, an: s.anim, y: +s.pos.y.toFixed(3), gy: s.groundY })),
  };
}

return {
  initial: { pos: initial.pos, state: initial.state, anim: initial.anim, groundY: initial.groundY },
  patrol: summarize(patrol, 'patrol'),
  tp,
  chase: summarize(chase, 'chase'),
  combat: await h.readCombat(),
};
