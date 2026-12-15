// Diagnostic: can SetRealMoveVelocity produce vertical motion (platform jump fallback)?
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();

const before = h.readState();
actor.SetRealMoveVelocity(new UE.Vector3(0, 3, 0));
const samples = [];
for (let i = 0; i < 12; i++) {
  samples.push(h.readState());
  await awaitFrames(1);
}
return {
  before,
  ys: samples.map((s) => +s.actor.y.toFixed(3)),
  velocitiesY: samples.map((s) => s.velocity ? s.velocity.y : null),
  grounded: samples.map((s) => s.grounded),
  clips: Array.from(new Set(samples.map((s) => s.clip))),
  finalY: +samples[samples.length - 1].actor.y.toFixed(3),
};
