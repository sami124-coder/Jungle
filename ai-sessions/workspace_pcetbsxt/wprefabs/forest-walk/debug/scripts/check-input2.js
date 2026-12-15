const h = require('./helpers.js');
const out = {};
const dirNames = { W: 'W', S: 'S', A: 'A', D: 'D' };

async function keyAcross(key, holdFrames, extra) {
  const before = h.readState();
  const trace = [];
  const actions = [{ type: 'down', key }];
  if (extra) actions.push({ type: 'down', key: extra });
  const send = async () => {
    await input.keyboard(actions);
    for (let i = 0; i < holdFrames; i++) await awaitFrames(1);
    const ups = [];
    if (extra) ups.push({ type: 'up', key: extra });
    ups.push({ type: 'up', key });
    await input.keyboard(ups);
  };
  const observe = async () => {
    for (let i = 0; i < holdFrames + 6; i++) {
      const s = h.readState();
      trace.push({ f: s.frame, x: s.pos.x, y: s.pos.y, z: s.pos.z, g: s.grounded, sp: s.speed });
      await awaitFrames(1);
    }
  };
  await Promise.all([observe(), send()]);
  await awaitFrames(2);
  const after = h.readState();
  return { before: before.pos, after: after.pos, disp: h.displacement(before, after), trace };
}

// reset to spawn clearing
const gy0 = h.terrainY(0, -4);
h.setPlayerPosition(0, gy0 + 0.05, -4);
await awaitFrames(5);
out.start = h.readState();

const dirs = {};
for (const key of ['W', 'S', 'A', 'D']) {
  dirs[key] = await keyAcross(key, 5);
  // return to spawn clearing for an independent direction reading
  h.setPlayerPosition(0, h.terrainY(0, -4) + 0.05, -4);
  await awaitFrames(4);
}
out.directions = dirs;
out.afterDirs = h.readState();

// jump held across frames
const jumpStart = h.readState();
const jumpTrace = [];
const sendJump = async () => {
  await input.keyboard([{ type: 'down', key: 'Space' }]);
  await awaitFrames(3);
  await input.keyboard([{ type: 'up', key: 'Space' }]);
};
const observeJump = async () => {
  for (let i = 0; i < 40; i++) {
    const s = h.readState();
    jumpTrace.push({ f: s.frame, y: s.pos.y, g: s.grounded });
    await awaitFrames(1);
  }
};
await Promise.all([observeJump(), sendJump()]);
const peak = jumpTrace.reduce((m, s) => Math.max(m, s.y), -99);
out.jump = {
  startY: jumpStart.pos.y,
  peakY: h.round(peak, 3),
  rise: h.round(peak - jumpStart.pos.y, 3),
  airborne: jumpTrace.filter((s) => !s.g).length,
  landed: jumpTrace[jumpTrace.length - 1].g,
  trace: jumpTrace.filter((s, i) => i % 2 === 0),
};
out.end = h.readState();
return out;
