// Branch: destroy the adventurer model BEFORE the built-in avatar bundle loads.
// The restored visibility must survive the later avatar load so the player is
// not left invisible after removing the adventurer.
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
if (actor == null || model == null) {
  return { ok: false, reason: 'actor-or-model-missing', actor: !!actor, model: !!model };
}

const early = {
  gameTime: h.num(UE.Time.time, 2),
  roots: childRoots(actor),
  avatar: avatarRenderers(actor),
  modelFound: true,
};

// Wait ~5s of real time with frames running, then remove the adventurer.
const waitEarly = await h.waitWallMs(5000);
early.afterWait = {
  gameTime: h.num(UE.Time.time, 2),
  roots: childRoots(actor),
  avatar: avatarRenderers(actor),
};
UE.Object.Destroy(model);

// Wait across the avatar bundle load window (~30-40s after start).
const waitLate = await h.waitWallMs(42000);
const avatar = avatarRenderers(actor);
return {
  ok: true,
  waitEarly,
  waitLate,
  early,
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
    avatarLoaded: childRoots(actor).some((n) => n.indexOf('Avatar_') === 0),
    avatarVisible: avatar.length > 0 && avatar.every((r) => r.enabled && r.active),
  },
};
