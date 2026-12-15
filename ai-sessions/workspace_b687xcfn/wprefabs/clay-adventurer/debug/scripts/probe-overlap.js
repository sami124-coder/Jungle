// One-shot overlap probe: waits a requested wall-clock duration with frames
// running, then reports the platform actor hierarchy and every renderer near
// the player position. Usage: set WAIT_MS via the module constant.
const h = require('./helpers.js');

// 5000 for the early shot, 50000 for the post-avatar-bundle shot.
const WAIT_MS = 45000;

const wait = await h.waitWallMs(WAIT_MS);
const actor = h.getActor();
const state = h.readState();
const model = h.getModel();
let near = [];
let actorInfo = null;
if (actor) {
  actorInfo = h.describeActor(actor);
  const p = actor.position;
  near = h.sceneRenderersNear({ x: p.x, y: p.y, z: p.z }, 3.0);
}
const enabledNear = near.filter((r) => r.enabled && r.activeInHierarchy);

return {
  wait,
  gameTime: h.num(h.UE.Time.time, 2),
  frame: h.UE.Time.frameCount,
  actor: state.actor,
  model: state.model,
  clip: state.clip,
  grounded: state.grounded,
  actorInfo,
  modelRenderers: model
    ? (() => {
        const arr = model.GetComponentsInChildren(puer.$typeof(h.UE.Renderer), true);
        const out = [];
        for (let i = 0; i < arr.Length; i++) {
          const r = typeof arr.get_Item === 'function' ? arr.get_Item(i) : arr[i];
          if (r != null) out.push(h.rendererInfo(r));
        }
        return out;
      })()
    : null,
  nearCount: near.length,
  enabledNearCount: enabledNear.length,
  enabledNear,
  near,
};
