// Force a new spawn cycle (new clones get the temporary probe build), then walk into one.
const H = require('./helpers.js');
const UE = H.UE;
const actor = H.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };
const binds = await H.resolveBindings();

await lua.eval(binds.host, 'ForceSpawnCycle(); return true');
await awaitFrames(30);

function clones() {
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

const list = clones();
const ap = H.actorPos(actor);
let target = null, best = 1e9;
for (const c of list) {
  const d = Math.hypot(c.pos.x - ap.x, c.pos.z - ap.z);
  if (d < best) { best = d; target = c; }
}
if (target == null) return { ok: false, reason: 'no-clones' };

// prepared approach point ~1.3m away from the clone along the direction from player
const dx = target.pos.x - ap.x, dz = target.pos.z - ap.z;
const len = Math.hypot(dx, dz) || 1;
const startPoint = { x: target.pos.x - dx / len * 1.3, z: target.pos.z - dz / len * 1.3 };
actor.Teleport(new UE.Vector3(startPoint.x, 0.05, startPoint.z));
await awaitFrames(15);
const afterTeleport = H.actorPos(actor);

const before = { actor: afterTeleport, host: await H.hostState(binds.host), ui: H.readUi(), target, cloneCount: list.length };
const samples = [];
const move = await H.walkTo(actor, { x: target.pos.x, z: target.pos.z }, { stopDistance: 0.08, speedScale: 0.4, maxSteps: 40, frameStep: 2, samples });
const after = {
  actor: H.actorPos(actor),
  host: await H.hostState(binds.host),
  ui: H.readUi(),
  cloneCount: clones().length,
  cloneStillExists: clones().some((c) => c.id === target.id),
};

return { before, move, after };
