// Check platform jump API and event, independent of keyboard binding.
const h = require('./helpers.js');
const out = {};
const gy = h.terrainY(0, -4);
h.setPlayerPosition(0, gy + 0.1, -4);
for (let i = 0; i < 2; i++) await awaitFrames(1);
const a = h.actor();
out.before = h.readState();
out.api = { jump: typeof a.Jump, onJump: a.onJump != null, onFallingGround: a.onFallingGround != null };

let jumped = 0;
let landed = 0;
const jumpCb = () => { jumped++; };
const fallCb = () => { landed++; };
let bound = false;
try {
  a.onJump.AddListener(jumpCb);
  a.onFallingGround.AddListener(fallCb);
  bound = true;
} catch (e) {
  out.bindError = String(e && e.message ? e.message : e);
}

let callError = null;
try { a.Jump(); } catch (e) { callError = String(e && e.message ? e.message : e); }
out.callError = callError;

const trace = [];
for (let i = 0; i < 15; i++) {
  const s = h.readState();
  trace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded });
  await awaitFrames(1);
}
if (bound) {
  try { a.onJump.RemoveListener(jumpCb); a.onFallingGround.RemoveListener(fallCb); } catch (e) {}
}
const end = h.readState();
const peak = trace.reduce((m, s) => Math.max(m, s.y), -99);
out.result = {
  peakY: h.round(peak, 3),
  rise: h.round(peak - out.before.pos.y, 3),
  jumpedEvents: jumped,
  landedEvents: landed,
  endY: end.pos.y,
  endGrounded: end.grounded,
  trace,
};
return out;
