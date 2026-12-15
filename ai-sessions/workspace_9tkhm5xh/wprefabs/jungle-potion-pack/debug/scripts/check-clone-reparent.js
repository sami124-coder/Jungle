// Isolation: reparent a spawned clone under PotionSystemHost and walk through it.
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

// find the clone GameObject
const arr = UE.Object.FindObjectsOfType(puer.$typeof(UE.SphereCollider), true);
let cloneGo = null;
for (let i = 0; i < arr.Length; i++) {
  const go = arr.get_Item(i).gameObject;
  if (go.transform.parent == null && go.GetInstanceID() === target.id) { cloneGo = go; break; }
}
const hostGo = UE.GameObject.Find('previewGameRoot/PotionSystemHost');
cloneGo.transform.SetParent(hostGo.transform, true);
await awaitFrames(10);
const afterParent = { parent: cloneGo.transform.parent == null ? null : cloneGo.transform.parent.name };

const dx = target.pos.x - ap.x, dz = target.pos.z - ap.z;
const len = Math.hypot(dx, dz) || 1;
const ux = dx / len, uz = dz / len;
actor.Teleport(new UE.Vector3(target.pos.x - ux * 1.4, 0.05, target.pos.z - uz * 1.4));
await awaitFrames(20);

const before = { actor: H.actorPos(actor), host: await H.hostState(binds.host), ui: H.readUi(), target, afterParent };
let minD = 1e9;
for (let i = 0; i < 60; i++) {
  const p = actor.position;
  const d = Math.hypot(target.pos.x - p.x, target.pos.z - p.z);
  if (d < minD) minD = d;
  actor.MoveContinuously(new UE.Vector2(ux * 0.35, uz * 0.35));
  await awaitFrames(1);
  const q = actor.position;
  if (Math.hypot(q.x - (target.pos.x + ux * 1.2), q.z - (target.pos.z + uz * 1.2)) < 0.25) break;
}
actor.StopMove();

const after = { actor: H.actorPos(actor), host: await H.hostState(binds.host), ui: H.readUi(), cloneStillExists: cloneGo != null };
return { before, minD, after };
