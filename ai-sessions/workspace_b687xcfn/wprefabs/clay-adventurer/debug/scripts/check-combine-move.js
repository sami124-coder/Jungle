// Diagnostic: does combining keyboard input with MoveContinuously change displacement?
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();

async function segment(label, extraMag) {
  const startState = h.readState();
  const s = [];
  for (let i = 0; i < 6; i++) {
    if (extraMag > 0) {
      const v = actor.velocity;
      const len = Math.hypot(v.x, v.z);
      if (len > 0.01) actor.MoveContinuously(new UE.Vector2((v.x / len) * extraMag, (v.z / len) * extraMag));
    }
    s.push(h.readState());
    await awaitFrames(1);
  }
  const a = s[1], b = s[s.length - 1];
  return {
    label, extraMag,
    perFrame: +(h.distXZ(a.actor, b.actor) / Math.max(1, b.frame - a.frame)).toFixed(4),
    frames: b.frame - a.frame,
    clip: s[3].clip,
    velocity: s[3].velocity,
  };
}

const out = {};
await input.keyboard([{ type: 'down', key: 'w' }]);
await awaitFrames(5);
out.base = await segment('base', 0);
out.extra05 = await segment('extra0.5', 0.5);
out.extra2 = await segment('extra2', 2.0);
await input.keyboard([{ type: 'up', key: 'w' }]);
actor.StopMove();
await awaitFrames(3);
return out;
