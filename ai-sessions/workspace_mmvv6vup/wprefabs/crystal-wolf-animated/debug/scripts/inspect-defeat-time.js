const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
const wolf = h.getWolf();
const T = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
const comp = wolf.GetComponent(T);
CS.UnityEngine.Time.timeScale = 1;
h.clickButtonByName('defeatBtn');
const samples = [];
for (let i = 0; i < 15; i++) {
  const state = await h.readHostState(hostKey);
  const pose = h.readPose();
  samples.push({
    i,
    frame: CS.UnityEngine.Time.frameCount,
    time: Math.round(CS.UnityEngine.Time.time * 10000) / 10000,
    dt: Math.round(CS.UnityEngine.Time.deltaTime * 10000) / 10000,
    state,
    norm: (() => { try { return comp.GetLayerNormalizedTime(0); } catch (e) { return 'err'; } })(),
    currentName: (() => { try { return comp.CurrentState == null ? null : comp.CurrentState.Name; } catch (e) { return 'err'; } })(),
    pelvisY: pose.found ? pose.bones.pelvis.pos.y : null,
    chestX: pose.found ? pose.bones.chest.localEuler.x : null,
  });
  await awaitFrames(1);
}
CS.UnityEngine.Time.timeScale = 0;
return { samples, timeScale: CS.UnityEngine.Time.timeScale };
