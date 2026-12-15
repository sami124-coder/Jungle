const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
const wolf = h.getWolf();
const T = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
const comp = wolf.GetComponent(T);
CS.UnityEngine.Time.timeScale = 1;
let callResult = null;
try {
  callResult = comp.Play('Defeat', false);
} catch (e) {
  callResult = { error: String(e) };
}
const samples = [];
for (let i = 0; i < 15; i++) {
  const pose = h.readPose();
  samples.push({
    i,
    frame: CS.UnityEngine.Time.frameCount,
    time: Math.round(CS.UnityEngine.Time.time * 10000) / 10000,
    state: await h.readHostState(hostKey),
    pelvisY: pose.found ? pose.bones.pelvis.pos.y : null,
    chestX: pose.found ? pose.bones.chest.localEuler.x : null,
  });
  await awaitFrames(1);
}
CS.UnityEngine.Time.timeScale = 0;
return { callResult: callResult === undefined ? 'undefined' : callResult, playArity: comp.Play.length, samples };
