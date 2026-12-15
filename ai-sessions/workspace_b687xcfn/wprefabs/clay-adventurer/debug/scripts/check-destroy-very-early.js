// Branch: remove the adventurer immediately after load (before the platform
// avatar finishes loading), then wait past the avatar load. The late avatar must
// be visible; the removed script must not keep hiding it.
const h = require('./helpers.js');
const UE = h.UE;

function avatarRenderers(actor) {
  const out = [];
  if (!actor) return out;
  const arr = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
  for (let i = 0; i < arr.Length; i++) {
    const r = typeof arr.get_Item === 'function' ? arr.get_Item(i) : arr[i];
    if (r == null) continue;
    out.push({
      path: h.pathOf(r.transform),
      type: String(r.GetType().Name),
      enabled: !!r.enabled,
      active: !!r.gameObject.activeInHierarchy,
      isVisible: (() => {
        try {
          return !!r.isVisible;
        } catch (e) {
          return null;
        }
      })(),
    });
  }
  return out;
}
function childRoots(actor) {
  const out = [];
  if (!actor) return out;
  const tr = actor.gameObject.transform;
  for (let i = 0; i < tr.childCount; i++) out.push(tr.GetChild(i).name);
  return out;
}

const actor = h.getActor();
const model = h.getModel();
const atStart = {
  gameTime: h.num(UE.Time.time, 2),
  actorFound: actor != null,
  modelFound: model != null,
  roots: childRoots(actor),
  avatar: avatarRenderers(actor),
};
if (model != null) UE.Object.Destroy(model);

// Wait well past the (possibly cache-warm) avatar load.
const wait = await h.waitWallMs(12000);
const avatar = avatarRenderers(actor);
return {
  ok: actor != null && model != null,
  atStart,
  wait,
  late: {
    gameTime: h.num(UE.Time.time, 2),
    frame: UE.Time.frameCount,
    roots: childRoots(actor),
    avatar,
    visibleCount: avatar.filter((r) => r.enabled && r.active).length,
    modelFound: h.getModel() != null,
    actorActive: !!actor.gameObject.activeInHierarchy,
    speed: h.num(actor.speed, 3),
  },
  checks: {
    modelGone: h.getModel() == null,
    avatarVisible: avatar.length > 0 && avatar.every((r) => r.enabled && r.active),
    noVanish: avatar.some((r) => r.enabled && r.active),
  },
};
