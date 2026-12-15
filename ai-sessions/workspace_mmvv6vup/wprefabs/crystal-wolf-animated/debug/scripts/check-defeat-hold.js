// Keep Defeat running until its pose stops changing, then freeze for a screenshot.
const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
function summary(s) {
  const b = s.pose.found ? s.pose.bones : null;
  return {
    state: s.state,
    status: s.status.text,
    frame: s.frame,
    time: s.time,
    chestEuler: b && b.chest ? b.chest.localEuler : null,
    pelvisY: b && b.pelvis ? b.pelvis.pos.y : null,
    headY: b && b.head ? b.head.pos.y : null,
    tail4Y: b && b['tail_04'] ? b['tail_04'].pos.y : null,
    boundsMinY: s.bounds.found ? s.bounds.min.y : null,
  };
}
function diff(pa, pb) {
  if (!pa.found || !pb.found) return null;
  let max = 0;
  for (const k of Object.keys(pa.bones)) {
    if (!pa.bones[k] || !pb.bones[k]) continue;
    const d = Math.abs(pa.bones[k].pos.x - pb.bones[k].pos.x) + Math.abs(pa.bones[k].pos.y - pb.bones[k].pos.y) + Math.abs(pa.bones[k].pos.z - pb.bones[k].pos.z);
    if (d > max) max = d;
  }
  return Math.round(max * 10000) / 10000;
}
async function snap() {
  return { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time, pose: h.readPose(), bounds: h.readMeshBounds() };
}
CS.UnityEngine.Time.timeScale = 1;
let prev = await snap();
const windows = [];
let stable = false;
for (let w = 0; w < 8; w++) {
  await awaitFrames(8);
  const cur = await snap();
  const d = diff(prev.pose, cur.pose);
  windows.push({ window: w, diff: d, summary: summary(cur) });
  if (d !== null && d < 0.01) { stable = true; prev = cur; break; }
  prev = cur;
}
CS.UnityEngine.Time.timeScale = 0;
return { windows, stable, final: summary(prev), timeScale: CS.UnityEngine.Time.timeScale };
