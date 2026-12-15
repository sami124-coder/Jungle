// Wait for the hunter's patrol idle pause, then verify standing stability.
const h = require('./helpers.js');
let found = false;
let waited = 0;
let prevAnim = null;
for (let i = 0; i < 90; i++) {
  const s = h.flatten(await h.readHunter());
  waited++;
  if (prevAnim !== 'Idle' && s.state === 'patrol' && s.anim === 'Idle') { found = true; break; }
  prevAnim = s.anim;
  await awaitFrames(1);
}
const samples = [];
if (found) {
  for (let i = 0; i < 6; i++) {
    samples.push(h.flatten(await h.readHunter()));
    await awaitFrames(1);
  }
}
let maxDy = 0, maxDh = 0, maxYaw = 0;
for (let i = 1; i < samples.length; i++) {
  const a = samples[i - 1], b = samples[i];
  maxDy = Math.max(maxDy, Math.abs(b.pos.y - a.pos.y));
  maxDh = Math.max(maxDh, Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z));
  let dyaw = b.euler.y - a.euler.y;
  while (dyaw > 180) dyaw -= 360; while (dyaw < -180) dyaw += 360;
  maxYaw = Math.max(maxYaw, Math.abs(dyaw));
}
return {
  found, waitedFrames: waited,
  samples: samples.length,
  maxDy: +maxDy.toFixed(4),
  maxDh: +maxDh.toFixed(4),
  maxYaw: +maxYaw.toFixed(3),
  first: samples[0] ? { f: samples[0].frame, st: samples[0].state, an: samples[0].anim, pos: samples[0].pos, gy: samples[0].groundY } : null,
  last: samples.length ? { f: samples[samples.length - 1].frame, pos: samples[samples.length - 1].pos, gy: samples[samples.length - 1].groundY } : null,
};

