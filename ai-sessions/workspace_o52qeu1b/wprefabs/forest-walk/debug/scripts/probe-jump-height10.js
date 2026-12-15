// Experiment: can jumpHeight=10 (per API doc sample) enable Jump()?
const h = require('./helpers.js');
const UE = h.UE;
const out = {};
const gy = h.terrainY(0, -4);
h.setPlayerPosition(0, gy + 0.12, -4);
for (let i = 0; i < 2; i++) await awaitFrames(1);
const a = h.actor();
out.before = h.readState();
out.startHeight = a.jumpHeight;
a.jumpHeight = 10;
out.setHeight = a.jumpHeight;
await awaitFrames(1);

let events = 0;
const cb = () => { events++; };
a.onJump.AddListener(cb);
a.Jump();
const trace = [];
for (let i = 0; i < 15; i++) {
  const s = h.readState();
  trace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded });
  await awaitFrames(1);
}
a.onJump.RemoveListener(cb);
const peak = trace.reduce((m, s) => Math.max(m, s.y), -99);
out.result = { rise: h.round(peak - out.before.pos.y, 3), events, airborne: trace.filter((s) => !s.g).length, end: h.posOf(a), endGrounded: a.IsGrounded(), trace };
return out;
