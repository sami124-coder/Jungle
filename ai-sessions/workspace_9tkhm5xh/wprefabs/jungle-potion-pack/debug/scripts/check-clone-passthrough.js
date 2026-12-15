// Walk straight through the middle of the nearest potion clone; sample the closest approach.
const H = require('./helpers.js');
const UE = H.UE;
const actor = H.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };
const binds = await H.resolveBindings();

function cloneList() {
  const arr = UE.Object.FindObjectsOfType(puer.$typeof(UE.SphereCollider), true);
  const out = [];
  for (let i = 0; i < arr.Length; i++) {
    const c = arr.get_Item(i);
    const go = c.gameObject;
    if (go.transform.parent != null) continue;
    const p = go.transform.position;
    out.push({ name: go.name, id: go.GetInstanceID(), pos: { x: p.x, y: p.y, z: p.z } });
  }
  return out;
}

const ap = H.actorPos(actor);
const list = cloneList();
let target = null, best = 1e9;
for (const c of list) {
  const d = Math.hypot(c.pos.x - ap.x, c.pos.z - ap.z);
  if (d < best) { best = d; target = c; }
}
if (target == null) return { ok: false, reason: 'no-clones' };

const dx = target.pos.x - ap.x, dz = target.pos.z - ap.z;
const len = Math.hypot(dx, dz) || 1;
const ux = dx / len, uz = dz / len;
const startPoint = { x: target.pos.x - ux * 1.4, z: target.pos.z - uz * 1.4 };
const endPoint = { x: target.pos.x + ux * 1.2, z: target.pos.z + uz * 1.2 };
actor.Teleport(new UE.Vector3(startPoint.x, 0.05, startPoint.z));
await awaitFrames(20);

const before = { actor: H.actorPos(actor), host: await H.hostState(binds.host), ui: H.readUi(), target, startPoint, endPoint };

let minD = 1e9;
const samples = [];
for (let i = 0; i < 60; i++) {
  const p = actor.position;
  const d = Math.hypot(target.pos.x - p.x, target.pos.z - p.z);
  if (d < minD) minD = d;
  samples.push({ f: UE.Time.frameCount, d: Math.round(d * 1000) / 1000, pos: { x: p.x, z: p.z } });
  if (d < 0.99) {
    // push through: keep moving along the pass-through direction
    actor.MoveContinuously(new UE.Vector2(ux * 0.35, uz * 0.35));
  } else {
    actor.MoveContinuously(new UE.Vector2(ux * 0.35, uz * 0.35));
  }
  await awaitFrames(1);
  const q = actor.position;
  if (Math.hypot(q.x - endPoint.x, q.z - endPoint.z) < 0.2) break;
}
actor.StopMove();

const after = {
  actor: H.actorPos(actor),
  host: await H.hostState(binds.host),
  ui: H.readUi(),
  cloneCount: cloneList().length,
  cloneStillExists: cloneList().some((c) => c.id === target.id),
};
return { before, minD, after, samples: samples.filter((s) => s.d < 0.8).slice(0, 10) };
