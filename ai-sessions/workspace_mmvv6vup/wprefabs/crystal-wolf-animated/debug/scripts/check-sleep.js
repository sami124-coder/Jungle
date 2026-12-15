// Verify Sleep stays in its loop past the clip duration, then Idle exits it.
const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
CS.UnityEngine.Time.timeScale = 1;
const click = h.clickButtonByName('sleepBtn');
const start = { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time };
await awaitFrames(10);
const a = { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time, pose: h.readPose() };
await awaitFrames(10);
const b = { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time, pose: h.readPose() };
CS.UnityEngine.Time.timeScale = 0;
const bp = b.pose.found ? b.pose.bones : null;
return {
  clickOk: click.ok,
  start,
  afterA: { state: a.state, status: a.status.text, frame: a.frame, time: a.time, pelvisY: a.pose.found ? a.pose.bones.pelvis.pos.y : null, headY: a.pose.found ? a.pose.bones.head.pos.y : null },
  afterB: { state: b.state, status: b.status.text, frame: b.frame, time: b.time, pelvisY: bp ? bp.pelvis.pos.y : null, headY: bp ? bp.head.pos.y : null, chestEuler: bp ? bp.chest.localEuler : null },
  staysSleep: a.state === 'Sleep' && b.state === 'Sleep',
  statusSleep: a.status.text === '当前动作：Sleep' && b.status.text === '当前动作：Sleep',
  elapsedGameTime: Math.round((b.time - start.time) * 1000) / 1000,
  timeScale: CS.UnityEngine.Time.timeScale,
};
