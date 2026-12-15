const h = require('./helpers.js');

const out = {};
try {
  const gy = h.terrainY(0, -4);
  h.setPlayerPosition(0, gy + 0.05, -4);
  await awaitFrames(6);
  out.spawn = h.readState();
  out.camera = h.cameraInfo();

  async function holdKey(key, ms, frames, extraKey) {
    const before = h.readState();
    const trace = [];
    const actions = [{ type: 'down', key }];
    if (extraKey) actions.push({ type: 'down', key: extraKey });
    actions.push({ type: 'wait', durationMs: ms });
    if (extraKey) actions.push({ type: 'up', key: extraKey });
    actions.push({ type: 'up', key });
    const observe = async () => {
      for (let i = 0; i < frames; i++) {
        const s = h.readState();
        trace.push({ f: s.frame, x: s.pos.x, y: s.pos.y, z: s.pos.z, g: s.grounded, sp: s.speed });
        await awaitFrames(1);
      }
    };
    await Promise.all([observe(), input.keyboard(actions)]);
    await awaitFrames(3);
    const after = h.readState();
    return { before, after, disp: h.displacement(before, after), trace };
  }

  const dirs = {};
  for (const key of ['W', 'S', 'A', 'D']) {
    dirs[key] = await holdKey(key, 1600, 9);
    await awaitFrames(2);
  }
  out.directions = dirs;
  out.afterDirs = h.readState();

  const jumpSamples = [];
  const jumpStart = h.readState();
  const observeJump = async () => {
    for (let i = 0; i < 45; i++) {
      const s = h.readState();
      jumpSamples.push({ f: s.frame, y: s.pos.y, g: s.grounded, x: s.pos.x, z: s.pos.z });
      await awaitFrames(1);
    }
  };
  await Promise.all([observeJump(), input.keyboard([{ type: 'down', key: 'Space' }, { type: 'wait', durationMs: 150 }, { type: 'up', key: 'Space' }])]);
  const peak = jumpSamples.reduce((m, s) => Math.max(m, s.y), -99);
  out.jump = {
    startY: jumpStart.pos.y,
    peakY: h.round(peak, 3),
    rise: h.round(peak - jumpStart.pos.y, 3),
    airborne: jumpSamples.filter((s) => !s.g).length,
    landed: jumpSamples[jumpSamples.length - 1].g,
    endY: jumpSamples[jumpSamples.length - 1].y,
    trace: jumpSamples.filter((s, i) => i % 3 === 0),
  };
  await awaitFrames(4);

  const walk = await holdKey('W', 1400, 7);
  const run = await holdKey('W', 1400, 7, 'Shift');
  function peakSpeed(r) { return r.trace.reduce((m, s) => Math.max(m, s.sp), 0); }
  out.shift = {
    walkDist: walk.disp.horizontal,
    runDist: run.disp.horizontal,
    walkPeakSpeed: h.round(peakSpeed(walk), 3),
    runPeakSpeed: h.round(peakSpeed(run), 3),
    speedAfterRelease: h.readState().speed,
    walkSpeeds: walk.trace.map((t) => t.sp),
    runSpeeds: run.trace.map((t) => t.sp),
  };
} catch (e) {
  out.error = String(e && e.message ? e.message : e);
}
out.end = h.readState();
return out;
