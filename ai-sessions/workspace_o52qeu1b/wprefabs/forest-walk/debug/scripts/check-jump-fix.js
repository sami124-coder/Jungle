// Verify Space jump after hot replace.
const h = require('./helpers.js');
const out = {};
const gy = h.terrainY(0, -4);
h.setPlayerPosition(0, gy + 0.12, -4);
for (let i = 0; i < 2; i++) await awaitFrames(1);
const before = h.readState();
out.before = before;

let jumpEvents = 0;
const a = h.actor();
const cb = () => { jumpEvents++; };
try { a.onJump.AddListener(cb); } catch (e) { out.bindError = String(e && e.message ? e.message : e); }

const trace = [];
await input.keyboard([{ type: 'down', key: 'Space' }]);
for (let i = 0; i < 4; i++) { const s = h.readState(); trace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded, phase: 'held' }); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'Space' }]);
for (let i = 0; i < 10; i++) { const s = h.readState(); trace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded, phase: 'after' }); await awaitFrames(1); }
try { a.onJump.RemoveListener(cb); } catch (e) {}

const peak = trace.reduce((m, s) => Math.max(m, s.y), -99);
out.result = {
  rise: h.round(peak - before.pos.y, 3),
  airborneFrames: trace.filter((s) => !s.g).length,
  landed: h.readState().grounded,
  endY: h.readState().pos.y,
  jumpEvents,
  trace,
};

// Jump again after landing (ensure repeatable).
const before2 = h.readState();
const trace2 = [];
await input.keyboard([{ type: 'down', key: 'Space' }]);
await awaitFrames(2);
await input.keyboard([{ type: 'up', key: 'Space' }]);
for (let i = 0; i < 8; i++) { const s = h.readState(); trace2.push({ f: s.frame, y: s.pos.y, g: s.grounded }); await awaitFrames(1); }
const peak2 = trace2.reduce((m, s) => Math.max(m, s.y), -99);
out.secondJump = { rise: h.round(peak2 - before2.pos.y, 3), airborneFrames: trace2.filter((s) => !s.g).length, endGrounded: h.readState().grounded, trace: trace2 };
return out;
