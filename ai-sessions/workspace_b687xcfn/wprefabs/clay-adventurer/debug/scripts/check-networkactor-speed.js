// Diagnostic: does Net.v2.NetworkActor.Speed drive real movement?
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();
const comps = actor.gameObject.GetComponents(puer.$typeof(UE.Component));
let na = null;
for (let i = 0; i < comps.Length; i++) {
  if (String(comps.get_Item(i).GetType().Name) === 'NetworkActor') na = comps.get_Item(i);
}
if (!na) return { error: 'NetworkActor missing' };

async function segment(speed) {
  na.Speed = speed;
  const s = [];
  for (let i = 0; i < 8; i++) {
    s.push(h.readState());
    await awaitFrames(1);
  }
  const a = s[1], b = s[s.length - 1];
  return {
    naSpeed: Number(na.Speed),
    frames: b.frame - a.frame,
    distance: +h.distXZ(a.actor, b.actor).toFixed(3),
    perFrame: +(h.distXZ(a.actor, b.actor) / Math.max(1, b.frame - a.frame)).toFixed(4),
    reportedActorSpeed: s[3].speed,
    clip: s[3].clip,
  };
}

const out = { initialNaSpeed: Number(na.Speed) };
await input.keyboard([{ type: 'down', key: 'w' }]);
await awaitFrames(3);
out.slow = await segment(0.3);
out.fast = await segment(1.5);
await input.keyboard([{ type: 'up', key: 'w' }]);
await awaitFrames(3);
out.restored = await segment(1.0);
out.finalNaSpeed = Number(na.Speed);
return out;
