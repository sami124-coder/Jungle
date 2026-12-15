// Diagnostic: is the visual model's MeshCollider blocking the player's jump?
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();
const model = h.getModel();
const cols = model.GetComponentsInChildren(puer.$typeof(UE.Collider));
const info = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  info.push({ type: String(c.GetType().Name), trigger: c.isTrigger, enabled: c.enabled, minY: +c.bounds.min.y.toFixed(3), maxY: +c.bounds.max.y.toFixed(3) });
}

for (let i = 0; i < cols.Length; i++) cols.get_Item(i).enabled = false;
await awaitFrames(2);
actor.Jump();
const samples = [];
for (let i = 0; i < 14; i++) {
  samples.push(h.readState());
  await awaitFrames(1);
}
const result = {
  colliders: info,
  ys: samples.map((s) => +s.actor.y.toFixed(3)),
  grounded: samples.map((s) => s.grounded),
  clips: Array.from(new Set(samples.map((s) => s.clip))),
  jumped: samples.some((s) => s.grounded === false || s.actor.y > 0.1),
};
for (let i = 0; i < cols.Length; i++) cols.get_Item(i).enabled = true;
return result;
