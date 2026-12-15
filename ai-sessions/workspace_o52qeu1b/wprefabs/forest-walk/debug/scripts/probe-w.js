const h = require('./helpers.js');
const before = h.readState();
const samples = [];
const observe = async () => { for (let i = 0; i < 40; i++) { samples.push(h.readState()); await awaitFrames(1); } };
await Promise.all([observe(), input.keyboard([{ type: 'down', key: 'W' }, { type: 'wait', durationMs: 400 }, { type: 'up', key: 'W' }])]);
const after = h.readState();
return {
  camera: h.cameraInfo(),
  before,
  after,
  disp: h.displacement(before, after),
  speeds: [...new Set(samples.map((s) => s.speed))],
  trace: samples.slice(0, 14).map((s) => ({ f: s.frame, x: s.pos.x, z: s.pos.z, g: s.grounded })),
};
