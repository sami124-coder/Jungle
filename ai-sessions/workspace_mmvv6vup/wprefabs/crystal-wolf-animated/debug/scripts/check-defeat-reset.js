// Click Idle after Defeat and verify the model returns to standing Idle.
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
  pelvisY: b && b.pelvis ? b.pelvis.pos.y : null,
  chestY: b && b.chest ? b.chest.pos.y : null,
  headY: b && b.head ? b.head.pos.y : null,
  pawY: b ? {
    frontL: b['front_paw.L'] ? b['front_paw.L'].pos.y : null,
    frontR: b['front_paw.R'] ? b['front_paw.R'].pos.y : null,
    hindL: b['hind_paw.L'] ? b['hind_paw.L'].pos.y : null,
    hindR: b['hind_paw.R'] ? b['hind_paw.R'].pos.y : null,
  } : null,
  timeScale: CS.UnityEngine.Time.timeScale,
};
