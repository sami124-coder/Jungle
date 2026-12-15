// Verify Defeat reaches/holds its final downed pose, then Idle resets it.
const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
CS.UnityEngine.Time.timeScale = 1;
const click = h.clickButtonByName('defeatBtn');
const start = { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time };
await awaitFrames(10);
const a = { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time, pose: h.readPose(), bounds: h.readMeshBounds() };
await awaitFrames(10);
const b = { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time, pose: h.readPose(), bounds: h.readMeshBounds() };
function diff(pa, pb) {
  if (!pa.found || !pb.found) return null;
  let max = 0;
  const keys = Object.keys(pa.bones);
  for (const k of keys) {
    if (!pa.bones[k] || !pb.bones[k]) continue;
    const d = Math.abs(pa.bones[k].pos.x - pb.bones[k].pos.x) + Math.abs(pa.bones[k].pos.y - pb.bones[k].pos.y) + Math.abs(pa.bones[k].pos.z - pb.bones[k].pos.z);
    if (d > max) max = d;
  }
  return Math.round(max * 10000) / 10000;
}
const holdDiff = diff(a.pose, b.pose);
CS.UnityEngine.Time.timeScale = 0;
return {
  clickOk: click.ok,
  start,
  after2s: { state: a.state, status: a.status, frame: a.frame, time: a.time, boundsMinY: a.bounds.found ? a.bounds.min.y : null, chestEuler: a.pose.found ? a.pose.bones.chest.localEuler : null },
  after4s: { state: b.state, status: b.status, frame: b.frame, time: b.time, boundsMinY: b.bounds.found ? b.bounds.min.y : null, chestEuler: b.pose.found ? b.pose.bones.chest.localEuler : null },
  holdDiff,
  holdsDefeat: a.state === 'Defeat' && b.state === 'Defeat',
  statusDefeat: a.status.text === '当前动作：Defeat' && b.status.text === '当前动作：Defeat',
  frozen: true,
  timeScale: CS.UnityEngine.Time.timeScale,
};
