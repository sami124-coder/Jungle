// Verify Shift run and jump while running after the script change.
const h = require('./helpers.js');
const out = {};
const gy = h.terrainY(0, -4);
h.setPlayerPosition(0, gy + 0.12, -4);
for (let i = 0; i < 2; i++) await awaitFrames(1);
const a = h.actor();
out.start = h.readState();
out.startSpeed = a.speed;

// Walk forward.
await input.keyboard([{ type: 'down', key: 'W' }]);
const walk = [];
for (let i = 0; i < 4; i++) { const s = h.readState(); walk.push({ f: s.frame, z: s.pos.z, sp: s.speed, g: s.grounded }); await awaitFrames(1); }
out.walk = { sample: walk, speed: a.speed };

// Add Shift.
await input.keyboard([{ type: 'down', key: 'Shift' }]);
const run = [];
for (let i = 0; i < 4; i++) { const s = h.readState(); run.push({ f: s.frame, z: s.pos.z, sp: s.speed, g: s.grounded }); await awaitFrames(1); }
out.run = { sample: run, speed: a.speed };

// Jump while running.
await input.keyboard([{ type: 'down', key: 'Space' }]);
const jump = [];
for (let i = 0; i < 3; i++) { const s = h.readState(); jump.push({ f: s.frame, z: s.pos.z, y: s.pos.y, sp: s.speed, g: s.grounded }); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'Space' }]);
for (let i = 0; i < 5; i++) { const s = h.readState(); jump.push({ f: s.frame, z: s.pos.z, y: s.pos.y, sp: s.speed, g: s.grounded }); await awaitFrames(1); }
out.runJump = { sample: jump, peakY: h.round(jump.reduce((m, s) => Math.max(m, s.y), -99), 3), airborne: jump.filter((s) => !s.g).length };

await input.keyboard([{ type: 'up', key: 'Shift' }, { type: 'up', key: 'W' }]);
for (let i = 0; i < 3; i++) await awaitFrames(1);
out.afterRelease = { speed: a.speed, state: h.readState() };
return out;
