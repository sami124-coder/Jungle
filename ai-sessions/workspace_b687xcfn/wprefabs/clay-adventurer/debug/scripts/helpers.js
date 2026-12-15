// Shared helpers for clay-adventurer runtime checks.
const UE = CS.UnityEngine;

function num(v, digits) {
  if (v == null) return null;
  const n = Number(v);
  if (!isFinite(n)) return String(v);
  return digits == null ? n : +n.toFixed(digits);
}

function vec(v, digits) {
  if (v == null) return null;
  return { x: num(v.x, digits), y: num(v.y, digits), z: num(v.z, digits) };
}

function getActor() {
  return CS.DouyinActorService.GetLocalActor();
}

function getModel() {
  return UE.GameObject.Find('黏土风冒险家');
}

function getAnimator() {
  const model = getModel();
  if (!model) return null;
  return model.GetComponent(puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator));
}

function getHost() {
  const ua = getAnimator();
  return ua ? ua.AnimationHost : null;
}

// Active UGC animation state name. Legacy Animation.clip stays on the default
// clip, so read UGCAnimator.CurrentState instead.
function getClipName() {
  const ua = getAnimator();
  try {
    return ua && ua.CurrentState ? String(ua.CurrentState.Name) : null;
  } catch (e) {
    return null;
  }
}

// Playback multiplier configured/active on the current UGC animation state.
function getStateSpeed() {
  const ua = getAnimator();
  try {
    return ua && ua.CurrentState ? Number(ua.CurrentState.Speed) : null;
  } catch (e) {
    return null;
  }
}

function findBone(name) {
  const model = getModel();
  if (!model) return null;
  const stack = [model.transform];
  let guard = 0;
  while (stack.length && guard++ < 400) {
    const t = stack.pop();
    if (t.name === name) return t;
    for (let i = 0; i < t.childCount; i++) stack.push(t.GetChild(i));
  }
  return null;
}

// World-space locomotion snapshot including both feet/toes for slide analysis.
function readFootState() {
  const actor = getActor();
  const model = getModel();
  const out = {
    frame: UE.Time.frameCount,
    time: num(UE.Time.time, 4),
    actor: actor ? vec(actor.position, 4) : null,
    model: model ? vec(model.transform.position, 4) : null,
    clip: getClipName(),
    stateSpeed: getStateSpeed(),
    actorSpeed: actor ? num(actor.speed, 4) : null,
    grounded: actor ? actor.IsGrounded() : null,
    feet: {},
  };
  for (const name of ['foot.l', 'foot.r', 'toes_01.l', 'toes_01.r', 'root.x']) {
    const t = findBone(name);
    out.feet[name] = t ? vec(t.position, 4) : null;
  }
  return out;
}

function getVelocity() {
  const actor = getActor();
  if (!actor) return null;
  try {
    const v = actor.velocity;
    return { x: num(v.x, 3), y: num(v.y, 3), z: num(v.z, 3) };
  } catch (e) {
    return null;
  }
}

function readState() {
  const actor = getActor();
  const model = getModel();
  const ua = getAnimator();
  const velocity = getVelocity();
  const cam = UE.Camera.main;
  const clip = getClipName();
  let clipTime = null;
  try {
    clipTime = ua && ua.Data ? num(ua.Data.StateEnterTime, 2) : null;
  } catch (e) {}
  return {
    frame: UE.Time.frameCount,
    time: num(UE.Time.time, 2),
    dt: num(UE.Time.deltaTime, 4),
    actor: actor ? vec(actor.position) : null,
    actorYaw: actor ? num(actor.rotation.eulerAngles.y, 1) : null,
    model: model ? vec(model.transform.position) : null,
    modelYaw: model ? num(model.transform.eulerAngles.y, 1) : null,
    modelScale: model ? vec(model.transform.localScale) : null,
    clip: clip,
    clipTime: clipTime,
    velocity: velocity,
    planarSpeed: velocity ? num(Math.hypot(velocity.x, velocity.z), 3) : null,
    speed: actor ? num(actor.speed, 3) : null,
    grounded: actor ? actor.IsGrounded() : null,
    cam: cam ? vec(cam.transform.position) : null,
    camYaw: cam ? num(cam.transform.eulerAngles.y, 1) : null,
  };
}

async function observeFrames(count, interval) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(readState());
    await awaitFrames(interval == null ? 1 : interval);
  }
  return out;
}

// Condense a sample list: keep endpoints, clip changes and every Nth sample.
function condense(samples, every) {
  const step = every == null ? 5 : every;
  const out = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const prev = i > 0 ? samples[i - 1] : null;
    if (i === 0 || i === samples.length - 1 || i % step === 0 || (prev && prev.clip !== s.clip)) {
      out.push(s);
    }
  }
  return out;
}

function distXZ(a, b) {
  if (!a || !b) return null;
  return Math.hypot(a.x - b.x, a.z - b.z);
}

// Puerts C# arrays may expose elements through get_Item instead of [].
function itemAt(arr, i) {
  if (arr == null) return null;
  if (typeof arr.get_Item === 'function') return arr.get_Item(i);
  return arr[i];
}

function pathOf(t) {
  const names = [];
  let cur = t;
  let guard = 0;
  while (cur != null && guard++ < 16) {
    names.push(cur.name);
    cur = cur.parent;
  }
  return names.reverse().join('/');
}

function rendererInfo(r) {
  const info = {
    path: pathOf(r.transform),
    type: String(r.GetType().Name),
    enabled: !!r.enabled,
    activeInHierarchy: !!r.gameObject.activeInHierarchy,
    isVisible: null,
    boundsCenter: null,
    boundsSize: null,
  };
  try {
    info.isVisible = !!r.isVisible;
  } catch (e) {}
  try {
    const b = r.bounds;
    info.boundsCenter = vec(b.center, 3);
    info.boundsSize = vec(b.size, 3);
  } catch (e) {}
  return info;
}

// All renderers under the platform actor GameObject, including disabled /
// inactive children. This is where a late-loaded built-in avatar would live.
function describeActor(actor) {
  if (!actor) return null;
  const go = actor.gameObject;
  const tr = go.transform;
  const childNames = [];
  for (let i = 0; i < tr.childCount; i++) {
    childNames.push(tr.GetChild(i).name);
  }
  let renderers = [];
  try {
    const arr = go.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
    for (let i = 0; i < arr.Length; i++) {
      const r = itemAt(arr, i);
      if (r == null) continue;
      renderers.push(rendererInfo(r));
    }
  } catch (e) {
    renderers = [{ error: String(e) }];
  }
  let colliders = [];
  try {
    const arr = go.GetComponentsInChildren(puer.$typeof(UE.Collider), true);
    for (let i = 0; i < arr.Length; i++) {
      const c = itemAt(arr, i);
      if (c == null) continue;
      colliders.push({
        path: pathOf(c.transform),
        type: String(c.GetType().Name),
        enabled: !!c.enabled,
      });
    }
  } catch (e) {}
  return {
    instanceId: go.GetInstanceID(),
    name: go.name,
    path: pathOf(tr),
    activeSelf: !!go.activeSelf,
    activeInHierarchy: !!go.activeInHierarchy,
    position: vec(tr.position, 3),
    childCount: tr.childCount,
    children: childNames,
    renderers,
    colliders,
  };
}

// Active-scene renderers whose bounds centre is near the given world position.
// Reveals a second avatar that is not parented under the platform actor.
function sceneRenderersNear(pos, radius) {
  if (!pos) return [];
  const out = [];
  try {
    const arr = UE.Object.FindObjectsOfType(puer.$typeof(UE.Renderer));
    for (let i = 0; i < arr.Length; i++) {
      const r = itemAt(arr, i);
      if (r == null) continue;
      const info = rendererInfo(r);
      const c = info.boundsCenter;
      if (c == null) continue;
      const d = Math.hypot(c.x - pos.x, c.y - pos.y, c.z - pos.z);
      if (d <= radius) {
        info.distance = num(d, 3);
        out.push(info);
      }
    }
  } catch (e) {
    out.push({ error: String(e) });
  }
  return out;
}

async function waitWallMs(ms) {
  const start = Date.now();
  let frames = 0;
  while (Date.now() - start < ms) {
    await awaitFrames(1);
    frames++;
  }
  return { wallMs: Date.now() - start, frames };
}

module.exports = {
  UE,
  num,
  vec,
  getActor,
  getModel,
  getAnimator,
  getHost,
  getClipName,
  getStateSpeed,
  findBone,
  readFootState,
  getVelocity,
  readState,
  observeFrames,
  condense,
  distXZ,
  pathOf,
  rendererInfo,
  describeActor,
  sceneRenderersNear,
  waitWallMs,
};
