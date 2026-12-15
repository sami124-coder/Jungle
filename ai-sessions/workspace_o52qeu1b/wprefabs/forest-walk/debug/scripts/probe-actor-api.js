// Introspect Actor API and rigidbody settings relevant to jump/movement/collision.
const h = require('./helpers.js');
const UE = h.UE;
const a = h.actor();
const out = {};

function names(objs, pattern) {
  const re = new RegExp(pattern, 'i');
  const set = [];
  for (let i = 0; i < objs.Length; i++) {
    const n = objs.get_Item(i).Name;
    if (re.test(n) && set.indexOf(n) < 0) set.push(n);
  }
  return set.sort();
}

const t = a.GetType();
out.actorType = t.FullName;
out.methods = names(t.GetMethods(), 'jump|ground|slope|step|move|speed|collid|fall|gravity');
out.properties = names(t.GetProperties(), 'jump|ground|slope|step|move|speed|collid|fall|gravity|height|radius');

const rb = a.gameObject.GetComponent(puer.$typeof(UE.Rigidbody));
if (rb != null) {
  out.rigidbody = {
    mass: h.round(rb.mass, 3),
    drag: h.round(rb.drag, 3),
    angularDrag: h.round(rb.angularDrag, 3),
    useGravity: rb.useGravity,
    isKinematic: rb.isKinematic,
    interpolation: rb.interpolation,
    collisionDetectionMode: rb.collisionDetectionMode,
    constraints: rb.constraints,
    velocity: { x: h.round(rb.velocity.x, 3), y: h.round(rb.velocity.y, 3), z: h.round(rb.velocity.z, 3) },
    position: { x: h.round(rb.position.x, 3), y: h.round(rb.position.y, 3), z: h.round(rb.position.z, 3) },
  };
}
const cap = a.gameObject.GetComponent(puer.$typeof(UE.CapsuleCollider));
if (cap != null) {
  out.capsule = {
    enabled: cap.enabled,
    isTrigger: cap.isTrigger,
    material: cap.sharedMaterial == null ? null : {
      name: cap.sharedMaterial.name,
      dynamicFriction: h.round(cap.sharedMaterial.dynamicFriction, 3),
      staticFriction: h.round(cap.sharedMaterial.staticFriction, 3),
      frictionCombine: cap.sharedMaterial.frictionCombine,
      bounciness: h.round(cap.sharedMaterial.bounciness, 3),
    },
    contactOffset: h.round(cap.contactOffset, 4),
  };
}
out.physics = {
  fixedDeltaTime: h.round(UE.Time.fixedDeltaTime, 4),
  timeScale: h.round(UE.Time.timeScale, 3),
  defaultContactOffset: h.round(UE.Physics.defaultContactOffset, 4),
  defaultSolverIterations: UE.Physics.defaultSolverIterations,
  bounceThreshold: h.round(UE.Physics.bounceThreshold, 3),
  queriesHitTriggers: UE.Physics.queriesHitTriggers,
};
out.layers = [];
for (let i = 0; i < 32; i++) {
  const name = UE.LayerMask.LayerToName(i);
  if (name) out.layers.push({ i, name });
}
out.actorLayer = a.gameObject.layer;

// Node/collider based jump tuning that might be read by host
try { out.documentSettings = { moveMaxSpeed: CS.DocumentSettings ? 'available' : 'none' }; } catch (e) { out.documentSettings = { error: String(e) }; }
return out;
