const h = require('./helpers.js');
const t0 = Date.now();
const start = h.readState();
const samples = [];
const observe = async () => {
  for (let i = 0; i < 30; i++) {
    samples.push({ ...h.readState(), real: Date.now() - t0 });
    await awaitFrames(1);
  }
};
await Promise.all([observe(), input.keyboard([{ type: 'down', key: 'W' }, { type: 'wait', durationMs: 2500 }, { type: 'up', key: 'W' }])]);
const end = h.readState();
return {
  start,
  end,
  disp: h.displacement(start, end),
  realTotal: Date.now() - t0,
  trace: samples.map((s) => ({ f: s.frame, t: s.time, real: s.real, x: s.pos.x, y: s.pos.y, z: s.pos.z })),
};
