// Diagnostic: compare actor.speed property vs SetSpeed for real movement.
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();
const bindingKey = '-976:56539fb2-7948-4938-b3a5-83ae063503b9';

async function setWalk(v) {
  return await lua.eval(bindingKey, 'WalkSpeed = ' + v + '\nreturn WalkSpeed');
}

async function run(label, speed, useSetSpeed) {
  await setWalk(speed);
  for (let i = 0; i < 3; i++) {
    if (useSetSpeed) actor.SetSpeed(speed, 1.0);
    else actor.speed = speed;
    await awaitFrames(1);
  }
  const s = [];
  actor.MoveContinuously(new UE.Vector2(1, 0));
  for (let i = 0; i < 9; i++) {
    if (useSetSpeed) actor.SetSpeed(speed, 1.0);
    s.push(h.readState());
    await awaitFrames(1);
  }
  actor.StopMove();
  for (let i = 0; i < 2; i++) await awaitFrames(1);
  const a = s[2], b = s[s.length - 1];
  return {
    label,
    requested: speed,
    useSetSpeed,
    reportedSpeed: s[4].speed,
    planar: s[4].planarSpeed,
    frames: b.frame - a.frame,
    time: +(b.time - a.time).toFixed(2),
    perFrame: +(h.distXZ(a.actor, b.actor) / Math.max(1, b.frame - a.frame)).toFixed(4),
  };
}

const out = {};
out.propLow = await run('prop@0.4', 0.4, false);
out.setLow = await run('set@0.4', 0.4, true);
out.propHigh = await run('prop@1.2', 1.2, false);
out.setHigh = await run('set@1.2', 1.2, true);
await setWalk(0.62);
return out;
