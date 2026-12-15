// Diagnostic: MoveContinuously displacement under different WalkSpeed values.
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();
const bindingKey = '-976:56539fb2-7948-4938-b3a5-83ae063503b9';

async function setWalk(v) {
  return await lua.eval(bindingKey, 'WalkSpeed = ' + v + '\nreturn WalkSpeed');
}

async function moveTest(label) {
  const s = [];
  actor.MoveContinuously(new UE.Vector2(1, 0));
  for (let i = 0; i < 8; i++) {
    s.push(h.readState());
    await awaitFrames(1);
  }
  actor.StopMove();
  for (let i = 0; i < 2; i++) await awaitFrames(1);
  const a = s[1], b = s[s.length - 1];
  return {
    label,
    speed: s[3].speed,
    planar: s[3].planarSpeed,
    clip: s[3].clip,
    dx: +(b.actor.x - a.actor.x).toFixed(3),
    dz: +(b.actor.z - a.actor.z).toFixed(3),
    frames: b.frame - a.frame,
    time: +(b.time - a.time).toFixed(2),
    perFrame: +(h.distXZ(a.actor, b.actor) / Math.max(1, b.frame - a.frame)).toFixed(4),
  };
}

const out = {};
await setWalk(0.4);
out.low = await moveTest('move@0.4');
await setWalk(1.2);
out.high = await moveTest('move@1.2');
await setWalk(0.62);
return out;
