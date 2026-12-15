// Post-reload WASD direction and Shift speed verification.
const h = require('./helpers.js');
const out = {};
const gy = h.terrainY(0, -4);
const a = h.actor();

async function direction(key) {
  h.setPlayerPosition(0, gy + 0.12, -4);
  for (let i = 0; i < 2; i++) await awaitFrames(1);
  const before = h.readState();
  const trace = [];
  await input.keyboard([{ type: 'down', key }]);
  for (let i = 0; i < 4; i++) { const s = h.readState(); trace.push({ f: s.frame, x: s.pos.x, z: s.pos.z, sp: s.speed, g: s.grounded }); await awaitFrames(1); }
  await input.keyboard([{ type: 'up', key }]);
  await awaitFrames(1);
  const after = h.readState();
  return { key, before: before.pos, after: after.pos, disp: h.displacement(before, after), trace };
}

out.W = await direction('W');
out.S = await direction('S');
out.A = await direction('A');
out.D = await direction('D');

// Shift run from spawn.
h.setPlayerPosition(0, gy + 0.12, -4);
for (let i = 0; i < 2; i++) await awaitFrames(1);
await input.keyboard([{ type: 'down', key: 'W' }]);
const walk = [];
for (let i = 0; i < 3; i++) { const s = h.readState(); walk.push({ f: s.frame, z: s.pos.z, sp: s.speed }); await awaitFrames(1); }
await input.keyboard([{ type: 'down', key: 'Shift' }]);
const run = [];
for (let i = 0; i < 3; i++) { const s = h.readState(); run.push({ f: s.frame, z: s.pos.z, sp: s.speed }); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'Shift' }, { type: 'up', key: 'W' }]);
for (let i = 0; i < 2; i++) await awaitFrames(1);
out.shift = { walk, run, speedAfterRelease: h.readState().speed };
return out;
