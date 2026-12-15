// Diagnostic: MoveContinuously Vector2 magnitude vs displacement.
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();

async function run(mag) {
  const s = [];
  actor.MoveContinuously(new UE.Vector2(mag, 0));
  for (let i = 0; i < 8; i++) {
    s.push(h.readState());
    await awaitFrames(1);
  }
  actor.StopMove();
  for (let i = 0; i < 2; i++) await awaitFrames(1);
  const a = s[1], b = s[s.length - 1];
  return {
    mag,
    distance: +h.distXZ(a.actor, b.actor).toFixed(3),
    frames: b.frame - a.frame,
    perFrame: +(h.distXZ(a.actor, b.actor) / Math.max(1, b.frame - a.frame)).toFixed(4),
    clip: s[3].clip,
    reportedSpeed: s[3].speed,
  };
}

const out = {};
out.mag025 = await run(0.25);
out.mag1 = await run(1);
out.mag3 = await run(3);
return out;
