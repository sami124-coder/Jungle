// Hold keys across real game frames; check idle drift, W walking, Shift running.
const h = require('./helpers.js');
const UE = h.UE;
const out = {};

function snap(label) {
  const s = h.readState();
  return { label, f: s.frame, t: s.time, x: s.pos.x, y: s.pos.y, z: s.pos.z, g: s.grounded, sp: s.speed };
}

// 1) Idle drift check (no input) across 8 frames.
const idle = [];
for (let i = 0; i < 8; i++) { idle.push(snap('idle')); await awaitFrames(1); }
out.idle = { samples: idle, disp: { dx: h.round(idle[idle.length - 1].x - idle[0].x, 3), dz: h.round(idle[idle.length - 1].z - idle[0].z, 3) } };

// 2) W held across 10 frames.
const wBefore = h.readState();
await input.keyboard([{ type: 'down', key: 'W' }]);
const wTrace = [];
for (let i = 0; i < 10; i++) { wTrace.push(snap('W')); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'W' }]);
for (let i = 0; i < 3; i++) { wTrace.push(snap('W-release')); await awaitFrames(1); }
const wAfter = h.readState();
out.walk = { before: wBefore.pos, after: wAfter.pos, disp: h.displacement(wBefore, wAfter), trace: wTrace };

// 3) Shift+W held across 10 frames.
const rBefore = h.readState();
await input.keyboard([{ type: 'down', key: 'W' }, { type: 'down', key: 'Shift' }]);
const rTrace = [];
for (let i = 0; i < 10; i++) { rTrace.push(snap('Shift+W')); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'Shift' }, { type: 'up', key: 'W' }]);
for (let i = 0; i < 3; i++) { rTrace.push(snap('run-release')); await awaitFrames(1); }
const rAfter = h.readState();
out.run = {
  before: rBefore.pos,
  after: rAfter.pos,
  disp: h.displacement(rBefore, rAfter),
  speedAfterRelease: h.readState().speed,
  trace: rTrace,
};

return out;
