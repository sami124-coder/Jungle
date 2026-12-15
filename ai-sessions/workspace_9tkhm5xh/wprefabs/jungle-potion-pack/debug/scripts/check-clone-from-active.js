// Isolation: instantiate a clone from an already-active clone (so the copy starts active),
// then walk through it to see whether trigger dispatch works for runtime copies at all.
const H = require('./helpers.js');
const UE = H.UE;
const actor = H.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };
const binds = await H.resolveBindings();

function rootClones() {
  const arr = UE.Object.FindObjectsOfType(puer.$typeof(UE.SphereCollider), true);
  const out = [];
  for (let i = 0; i < arr.Length; i++) {
    const go = arr.get_Item(i).gameObject;
    if (go.transform.parent == null) out.push(go);
  }
  return out;
}

const src = rootClones()[0];
if (src == null) return { ok: false, reason: 'no-clone-source' };
const ap = H.actorPos(actor);
const spot = { x: ap.x + 1.2, y: 0.35, z: ap.z + 1.2 };
const copy = UE.Object.Instantiate(src, new UE.Vector3(spot.x, spot.y, spot.z), src.transform.rotation);
copy.name = 'ProbePotion(CloneFromActive)';
await awaitFrames(20);
const cp = copy.transform.position;

// approach 1.4m from the -X side, walk through +X
const start = { x: cp.x - 1.4, z: cp.z };
actor.Teleport(new UE.Vector3(start.x, 0.05, start.z));
await awaitFrames(20);

const before = { actor: H.actorPos(actor), host: await H.hostState(binds.host), ui: H.readUi(), copyPos: { x: cp.x, y: cp.y, z: cp.z }, active: copy.activeInHierarchy };
let minD = 1e9;
for (let i = 0; i < 50; i++) {
  const p = actor.position;
  const d = Math.hypot(cp.x - p.x, cp.z - p.z);
  if (d < minD) minD = d;
  actor.MoveContinuously(new UE.Vector2(0.35, 0));
  await awaitFrames(1);
  const q = actor.position;
  if (q.x > cp.x + 1.0) break;
}
actor.StopMove();
const after = { actor: H.actorPos(actor), host: await H.hostState(binds.host), ui: H.readUi(), copyAlive: copy != null };
return { before, minD, after };
