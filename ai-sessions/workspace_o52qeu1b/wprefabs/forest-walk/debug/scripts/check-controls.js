// Real keyboard controls check: WASD, Shift run, Space jump.
const h = require('./helpers.js');
const UE = h.UE;
const out = {};

async function holdDir(key, frames, extraKey) {
  const before = h.readState();
  const trace = [];
  await input.keyboard([{ type: 'down', key }]);
  if (extraKey) await input.keyboard([{ type: 'down', key: extraKey }]);
  let peakSpeed = 0;
  for (let i = 0; i < frames; i++) {
    const s = h.readState();
    peakSpeed = Math.max(peakSpeed, s.speed);
    trace.push({ f: s.frame, t: s.time, x: s.pos.x, y: s.pos.y, z: s.pos.z, g: s.grounded, sp: s.speed });
    await awaitFrames(1);
  }
  if (extraKey) await input.keyboard([{ type: 'up', key: extraKey }]);
  await input.keyboard([{ type: 'up', key }]);
  for (let i = 0; i < 4; i++) await awaitFrames(1);
  const after = h.readState();
  return { before, after, disp: h.displacement(before, after), peakSpeed: h.round(peakSpeed, 3), trace };
}

out.start = h.readState();
out.startCamera = h.cameraInfo();

out.W = await holdDir('W', 26);
out.S = await holdDir('S', 26);
out.A = await holdDir('A', 26);
out.D = await holdDir('D', 26);

// Jump in place.
const jumpStart = h.readState();
const jumpTrace = [];
await input.keyboard([{ type: 'down', key: 'Space' }]);
for (let i = 0; i < 50; i++) {
  const s = h.readState();
  jumpTrace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded });
  await awaitFrames(1);
}
await input.keyboard([{ type: 'up', key: 'Space' }]);
for (let i = 0; i < 6; i++) await awaitFrames(1);
const jumpEnd = h.readState();
const peak = jumpTrace.reduce((m, s) => Math.max(m, s.y), -99);
out.jump = {
  startY: jumpStart.pos.y,
  peakY: h.round(peak, 3),
  rise: h.round(peak - jumpStart.pos.y, 3),
  airborneFrames: jumpTrace.filter((s) => !s.g).length,
  landed: jumpEnd.grounded,
  endY: jumpEnd.pos.y,
  trace: jumpTrace.filter((s, i) => i % 3 === 0),
};

// Walk vs run over the same number of frames from this spot.
const walk = await holdDir('W', 24);
const run = await holdDir('W', 24, 'Shift');
out.shift = {
  walkDist: walk.disp.horizontal,
  runDist: run.disp.horizontal,
  walkPeakSpeed: walk.peakSpeed,
  runPeakSpeed: run.peakSpeed,
  speedAfterRelease: h.readState().speed,
};

out.end = h.readState();
return out;
