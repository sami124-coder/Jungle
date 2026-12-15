// Diagnostic: does setting actor.position vertically lift the actor, and does it fall back?
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();

const before = h.readState();
const p = actor.position;
actor.position = new UE.Vector3(p.x, p.y + 1.0, p.z);
const setSamples = [];
for (let i = 0; i < 10; i++) { setSamples.push(h.readState()); await awaitFrames(1); }

const ground = actor.position;
actor.Teleport(new UE.Vector3(ground.x, ground.y + 0.8, ground.z));
const tpSamples = [];
for (let i = 0; i < 10; i++) { tpSamples.push(h.readState()); await awaitFrames(1); }

const fin = actor.position;
return {
  before,
  afterSetY: setSamples.map((s) => +s.actor.y.toFixed(3)),
  afterSetGrounded: setSamples.map((s) => s.grounded),
  afterSetClips: Array.from(new Set(setSamples.map((s) => s.clip))),
  afterTeleportY: tpSamples.map((s) => +s.actor.y.toFixed(3)),
  afterTeleportGrounded: tpSamples.map((s) => s.grounded),
  final: { x: +fin.x.toFixed(2), y: +fin.y.toFixed(3), z: +fin.z.toFixed(2) },
};
