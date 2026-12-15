const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
CS.UnityEngine.Time.timeScale = 1;
const click = h.clickButtonByName('idleBtn');
await awaitFrames(2);
CS.UnityEngine.Time.timeScale = 0;
const pose = h.readPose();
const b = pose.found ? pose.bones : null;
return {
  clickOk: click.ok,
  state: await h.readHostState(hostKey),
  status: h.readStatusText(),
  pelvisY: b ? b.pelvis.pos.y : null,
  headY: b ? b.head.pos.y : null,
  timeScale: CS.UnityEngine.Time.timeScale,
};
