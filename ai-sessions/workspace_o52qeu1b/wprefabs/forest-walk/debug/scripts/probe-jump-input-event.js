// Check whether Space reaches the official jump input events and whether that triggers a jump.
const h = require('./helpers.js');
const out = {};
const gy = h.terrainY(0, -4);
h.setPlayerPosition(0, gy + 0.12, -4);
for (let i = 0; i < 2; i++) await awaitFrames(1);
const a = h.actor();

const events = { start: 0, perform: 0, cancel: 0, jump: 0, fall: 0 };
const s1 = () => { events.start++; };
const s2 = () => { events.perform++; };
const s3 = () => { events.cancel++; };
const j1 = () => { events.jump++; };
const f1 = () => { events.fall++; };
try {
  CS.DouyinInputService.onJumpInputStart.AddListener(s1);
  CS.DouyinInputService.onJumpInputPerform.AddListener(s2);
  CS.DouyinInputService.onJumpInputCancel.AddListener(s3);
  a.onJump.AddListener(j1);
  a.onFallingGround.AddListener(f1);
} catch (e) { out.bindError = String(e && e.message ? e.message : e); }

const before = h.readState();
const trace = [];
await input.keyboard([{ type: 'down', key: 'Space' }]);
for (let i = 0; i < 4; i++) { const s = h.readState(); trace.push({ f: s.frame, y: s.pos.y, g: s.grounded }); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'Space' }]);
for (let i = 0; i < 8; i++) { const s = h.readState(); trace.push({ f: s.frame, y: s.pos.y, g: s.grounded }); await awaitFrames(1); }

try {
  CS.DouyinInputService.onJumpInputStart.RemoveListener(s1);
  CS.DouyinInputService.onJumpInputPerform.RemoveListener(s2);
  CS.DouyinInputService.onJumpInputCancel.RemoveListener(s3);
  a.onJump.RemoveListener(j1);
  a.onFallingGround.RemoveListener(f1);
} catch (e) { out.unbindError = String(e && e.message ? e.message : e); }

const peak = trace.reduce((m, s) => Math.max(m, s.y), -99);
out.events = events;
out.result = { startY: before.pos.y, rise: h.round(peak - before.pos.y, 3), airborne: trace.filter((s) => !s.g).length, trace };
return out;
