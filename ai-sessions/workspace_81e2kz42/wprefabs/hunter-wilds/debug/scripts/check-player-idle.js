// Idle stability sampling for the local player: position, grounding, camera.
const h = require('./helpers.js');

const frames = 60;
const series = [];
for (let i = 0; i < frames; i++) {
  const st = await h.readPlayer();
  series.push({ frame: CS.UnityEngine.Time.frameCount, time: +CS.UnityEngine.Time.time.toFixed(3), ...st });
  await awaitFrames(1);
}
const deltas = [];
let maxDy = 0, maxDh = 0, maxCamDy = 0;
for (let i = 1; i < series.length; i++) {
  const a = series[i - 1], b = series[i];
  const dy = b.pos.y - a.pos.y;
  const dh = Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
  const camDy = (a.camera && b.camera) ? b.camera.y - a.camera.y : 0;
  maxDy = Math.max(maxDy, Math.abs(dy));
  maxDh = Math.max(maxDh, dh);
  maxCamDy = Math.max(maxCamDy, Math.abs(camDy));
  deltas.push({ frame: b.frame, dy: +dy.toFixed(5), dh: +dh.toFixed(5), grounded: b.grounded, y: +b.pos.y.toFixed(4), camDy: +camDy.toFixed(5) });
}
const first = series[0], last = series[series.length - 1];
return {
  frames: series.length,
  first: { frame: first.frame, pos: first.pos, grounded: first.grounded, vel: first.vel },
  last: { frame: last.frame, pos: last.pos, grounded: last.grounded, vel: last.vel },
  groundedCount: series.filter(s => s.grounded === true).length,
  maxDy: +maxDy.toFixed(5),
  maxDh: +maxDh.toFixed(5),
  maxCamDy: +maxCamDy.toFixed(5),
  deltas,
};
