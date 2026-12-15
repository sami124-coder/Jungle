// Destroy the adventurer model after the built-in avatar has loaded, then make
// sure the script's OnDestroy restores the avatar and the periodic hide does not
// run again. Take the visual evidence with a screenshot right after this returns.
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

const actor = h.getActor();
const model = h.getModel();
if (actor == null || model == null) {
  return { ok: false, reason: 'actor-or-model-missing', actor: !!actor, model: !!model };
}

const before = {
  avatar: avatarRenderers(actor),
  visibleCount: avatarRenderers(actor).filter((r) => r.enabled && r.active).length,
  speed: h.num(actor.speed, 3),
  actorActive: !!actor.gameObject.activeInHierarchy,
};

UE.Object.Destroy(model);

const rows = [];
for (let i = 0; i < 8; i++) {
  await awaitFrames(1);
  const rs = avatarRenderers(actor);
  rows.push({
    frame: UE.Time.frameCount,
    time: h.num(UE.Time.time, 2),
    modelFound: h.getModel() != null,
    speed: h.num(actor.speed, 3),
    actorActive: !!actor.gameObject.activeInHierarchy,
    visibleCount: rs.filter((r) => r.enabled && r.active).length,
  });
}

const avatar = avatarRenderers(actor);
const sceneNear = h.sceneRenderersNear(
  { x: actor.position.x, y: actor.position.y, z: actor.position.z },
  1.5
);
return {
  ok: true,
  before,
  rows,
  after: {
    avatar,
    visibleCount: avatar.filter((r) => r.enabled && r.active).length,
    modelFound: h.getModel() != null,
    speed: h.num(actor.speed, 3),
    actorActive: !!actor.gameObject.activeInHierarchy,
  },
  sceneNear,
  checks: {
    modelGone: h.getModel() == null,
    avatarRenderersRestored: avatar.length > 0 && avatar.every((r) => r.enabled && r.active),
    speedRestored: Math.abs(actor.speed - before.speed) < 0.001 || Math.abs(actor.speed - 3) < 0.001,
  },
};
