// Temporary experiment: test jumpHeight property controlling Jump().
const h = require('./helpers.js');
const out = {};
const gy = h.terrainY(0, -4);
h.setPlayerPosition(0, gy + 0.1, -4);
for (let i = 0; i < 2; i++) await awaitFrames(1);
const a = h.actor();
out.originalJumpHeight = a.jumpHeight;
out.originalSpeed = a.speed;

a.jumpHeight = 1.2;
await awaitFrames(1);
out.afterSet = a.jumpHeight;

const before = h.readState();
a.Jump();
const trace = [];
for (let i = 0; i < 15; i++) {
  const s = h.readState();
  trace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded });
  await awaitFrames(1);
}
const end = h.readState();
const peak = trace.reduce((m, s) => Math.max(m, s.y), -99);
out.result = {
  beforeY: before.pos.y,
  peakY: h.round(peak, 3),
  rise: h.round(peak - before.pos.y, 3),
  airborneFrames: trace.filter((s) => !s.g).length,
  landed: end.grounded,
  endY: end.pos.y,
  trace,
};
a.jumpHeight = out.originalJumpHeight;
await awaitFrames(1);
out.restored = a.jumpHeight;
return out;
