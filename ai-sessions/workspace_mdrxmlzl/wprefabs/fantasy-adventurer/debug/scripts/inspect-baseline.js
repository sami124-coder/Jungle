// 开局/环境基线检查：本地 Actor、模型变换与包围盒、动画组件状态、原生形象可见性
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(20);

function vec(v) { return v ? { x: v.x, y: v.y, z: v.z } : null; }

function findByName(name) {
  return UE.GameObject.Find(name);
}

function rendererBounds(root) {
  const rs = root.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
  let activeCount = 0;
  let min = null, max = null;
  const names = [];
  for (let i = 0; i < rs.Length; i++) {
    const r = rs.get_Item(i);
    if (r == null) continue;
    names.push(r.gameObject.name + ":" + (r.enabled ? "on" : "off") + ":" + (r.gameObject.activeInHierarchy ? "active" : "inactive"));
    if (!r.enabled || !r.gameObject.activeInHierarchy) continue;
    activeCount++;
    const b = r.bounds;
    const bmin = b.min, bmax = b.max;
    if (min == null) { min = { x: bmin.x, y: bmin.y, z: bmin.z }; max = { x: bmax.x, y: bmax.y, z: bmax.z }; }
    else {
      min.x = Math.min(min.x, bmin.x); min.y = Math.min(min.y, bmin.y); min.z = Math.min(min.z, bmin.z);
      max.x = Math.max(max.x, bmax.x); max.y = Math.max(max.y, bmax.y); max.z = Math.max(max.z, bmax.z);
    }
  }
  return { activeCount, min, max, names };
}

const go = findByName("冒险家角色");
let model = null;
if (go != null) {
  const tr = go.transform;
  const rb = rendererBounds(go);
  let animators = [];
  try {
    const ugcType = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
    const ugc = go.GetComponent(ugcType);
    if (ugc != null) {
      const props = {};
      try { props.enabled = ugc.enabled; } catch (e) { props.enabled = String(e); }
      try { props.hasController = ugc.Controller != null; } catch (e) { props.hasController = String(e); }
      props.type = "UGCAnimator";
      animators.push(props);
    }
  } catch (e) { animators.push({ type: "ugc-error", err: String(e) }); }
  try {
    const anim = go.GetComponent(puer.$typeof(UE.Animator));
    if (anim != null) animators.push({ type: "Animator", enabled: anim.enabled, hasController: anim.runtimeAnimatorController != null });
  } catch (e) { animators.push({ type: "animator-error", err: String(e) }); }
  model = {
    name: go.name,
    active: go.activeInHierarchy,
    position: vec(tr.position),
    rotation: vec(tr.rotation.eulerAngles),
    scale: vec(tr.lossyScale),
    bounds: rb,
    animators,
  };
}

// 原生形象：记录 actor GameObject 下渲染器状态
let nativeAvatar = null;
if (actor != null) {
  nativeAvatar = { position: vec(actor.position), rotation: vec(actor.rotation.eulerAngles), isLocal: actor.isLocal, grounded: actor.IsGrounded(), velocity: vec(actor.velocity), speed: actor.speed, jumpHeight: actor.jumpHeight, gravityScale: actor.gravityScale };
  try {
    const goA = actor.gameObject;
    nativeAvatar.goName = goA.name;
    const rb = rendererBounds(goA);
    nativeAvatar.renderers = rb;
  } catch (e) { nativeAvatar.goErr = String(e); }
}

return { frame: UE.Time.frameCount, time: UE.Time.time, actor: nativeAvatar, model };
