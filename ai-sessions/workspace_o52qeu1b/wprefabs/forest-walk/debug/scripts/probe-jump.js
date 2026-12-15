// Jump check at spawn clearing, Space held across frames.
const h = require('./helpers.js');
const out = {};

const gy = h.terrainY(0, -4);
h.setPlayerPosition(0, gy + 0.1, -4);
for (let i = 0; i < 3; i++) await awaitFrames(1);
out.before = h.readState();

const trace = [];
await input.keyboard([{ type: 'down', key: 'Space' }]);
for (let i = 0; i < 3; i++) { const s = h.readState(); trace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded, phase: 'down' }); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'Space' }]);
for (let i = 0; i < 20; i++) { const s = h.readState(); trace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded, phase: 'air' }); await awaitFrames(1); }
const end = h.readState();
const peak = trace.reduce((m, s) => Math.max(m, s.y), -99);
out.jump = {
  startY: out.before.pos.y,
  peakY: h.round(peak, 3),
  rise: h.round(peak - out.before.pos.y, 3),
  airborneFrames: trace.filter((s) => !s.g).length,
  landed: end.grounded,
  endY: end.pos.y,
  endPos: end.pos,
  trace,
};
return out;
