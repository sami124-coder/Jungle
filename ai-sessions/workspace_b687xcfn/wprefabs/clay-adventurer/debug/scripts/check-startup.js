// Checkpoint 1: startup state, visual-only collider disabled, model at player position and grounded.
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const s = h.readState();
const model = h.getModel();
const cols = model.GetComponentsInChildren(puer.$typeof(UE.Collider));
const colliderState = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  colliderState.push({ type: String(c.GetType().Name), enabled: c.enabled, trigger: c.isTrigger });
}
const actor = h.getActor();
const rends = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
const actorRenderers = [];
for (let i = 0; i < rends.Length; i++) {
  const r = rends.get_Item(i);
  actorRenderers.push({ name: String(r.gameObject.name), enabled: r.enabled });
}
const col = actor.gameObject.GetComponent(puer.$typeof(UE.Collider));
return {
  state: s,
  colliders: colliderState,
  actorRenderers,
  groundY: col ? +Number(col.bounds.min.y).toFixed(3) : null,
  modelAtActor: h.distXZ(s.actor, s.model) <= 0.001,
  modelFeetY: +s.model.y.toFixed(4),
  jumpHeight: Number(actor.jumpHeight),
};
