const h = require('./helpers.js');
const UE = h.UE;
const out = { start: h.readState() };

async function moveAndSample(dir, frames, label) {
  const a = h.actor();
  const before = h.readState();
  const trace = [];
  try {
    for (let i = 0; i < frames; i++) {
      a.MoveContinuously(new UE.Vector2(dir.x, dir.z));
      const s = h.readState();
      trace.push({ f: s.frame, x: s.pos.x, y: s.pos.y, z: s.pos.z, g: s.grounded });
      await awaitFrames(1);
    }
  } finally {
    a.StopMove();
  }
  await awaitFrames(2);
  const after = h.readState();
  out[label] = { before: before.pos, after: after.pos, disp: h.displacement(before, after), trace };
}

await moveAndSample({ x: 1, z: 0 }, 6, 'actuatorXpos');
await moveAndSample({ x: 0, z: 1 }, 6, 'actuatorZpos');
await moveAndSample({ x: -1, z: 0 }, 6, 'actuatorXneg');

// Hold W down across the entire observation window, release only at the end.
const before = h.readState();
const trace = [];
const events = [];
const observe = async () => {
  for (let i = 0; i < 22; i++) {
    const s = h.readState();
    trace.push({ f: s.frame, x: s.pos.x, y: s.pos.y, z: s.pos.z, g: s.grounded });
    await awaitFrames(1);
  }
};
const press = async () => {
  await input.keyboard([{ type: 'down', key: 'W' }]);
  events.push('down');
  await awaitFrames(14);
  await input.keyboard([{ type: 'up', key: 'W' }]);
  events.push('up');
};
await Promise.all([observe(), press()]);
await awaitFrames(3);
out.heldW = { before: before.pos, after: h.readState().pos, events, trace, disp: h.displacement(before, h.readState()) };
out.end = h.readState();
return out;
