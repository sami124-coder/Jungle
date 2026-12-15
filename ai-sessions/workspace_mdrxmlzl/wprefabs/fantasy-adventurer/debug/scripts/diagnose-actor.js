// 诊断：本地 Actor 状态、状态枚举、Player 组件与跳跃相关字段
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
const go = actor.gameObject;

const stateEnum = {};
try {
  const t = CS.ActorStateType;
  for (const k of ['Moveing', 'Swimming', 'Seated', 'Dead', 'None', 'Flying', 'LossOfControl']) {
    try { stateEnum[k] = t[k]; } catch (e) { stateEnum[k] = 'err'; }
  }
} catch (e) { stateEnum.err = String(e); }

const flags = {
  state: String(actor.GetState()),
  canMove: actor.CanMove(),
  isSitting: actor.IsSitting(),
  isSwimming: actor.IsSwimming(),
  isFlying: actor.IsFlying(),
  canFly: actor.CanFly(),
  isGrounded: actor.IsGrounded(),
  velocity: h.v3(actor.velocity),
  jumpHeight: actor.jumpHeight,
  gravityScale: actor.gravityScale,
  disableActorCollider: actor.disableActorCollider,
  allowPushByOtherActor: actor.allowPushByOtherActor,
  gameplayState: (() => { try { return actor.GetStateEnabled ? String(actor.GetStateEnabled(CS.ActorStateType.Moveing)) : 'no-api'; } catch (e) { return 'err:' + e; } })(),
};

const ms = go.GetComponents(puer.$typeof(UE.MonoBehaviour));
const comps = [];
for (let i = 0; i < ms.Length; i++) {
  const c = ms.get_Item(i);
  if (c == null) continue;
  let tn = 'unknown';
  try { tn = c.GetType().Name; } catch (e) { tn = 'err'; }
  const entry = { type: tn, enabled: c.enabled };
  try {
    const fs = c.GetType().GetFields();
    if (fs.Length > 0) entry.fields = [];
    for (let j = 0; j < fs.Length; j++) {
      const f = fs.get_Item(j);
      let val = null;
      try { const v = f.GetValue(c); val = (typeof v === 'number' || typeof v === 'boolean') ? v : String(v); } catch (e) { val = 'err'; }
      entry.fields.push({ n: f.Name, v: val });
    }
  } catch (e) { entry.fieldErr = String(e); }
  comps.push(entry);
}

const colliders = go.GetComponentsInChildren(puer.$typeof(UE.Collider), true);
const cols = [];
for (let i = 0; i < colliders.Length; i++) {
  const c = colliders.get_Item(i);
  cols.push({ type: c.GetType().Name, enabled: c.enabled, isTrigger: c.isTrigger, bounds: { min: h.v3(c.bounds.min), max: h.v3(c.bounds.max) }, go: c.gameObject.name });
}

return { stateEnum, flags, components: comps, colliders: cols };
