// Check: walk into a spawner-created potion clone (near player spawn) and see if pickup works.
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

// pick a clone near the player spawn area (x within 2, z between -4 and -1)
const clones = cloneList();
let target = null;
for (const c of clones) {
  if (Math.abs(c.pos.x) < 2 && c.pos.z > -4 && c.pos.z < -1) { target = c; break; }
}
if (target == null) target = clones[0];

const before = {
  actor: H.actorPos(actor),
  host: await H.hostState(binds.host),
  ui: H.readUi(),
  target,
  cloneCount: clones.length,
};

const samples = [];
const move = await H.walkTo(actor, { x: target.pos.x, z: target.pos.z }, { stopDistance: 0.05, speedScale: 0.25, maxSteps: 100, frameStep: 1, samples });

const after = {
  actor: H.actorPos(actor),
  host: await H.hostState(binds.host),
  ui: H.readUi(),
  cloneCount: cloneList().length,
  cloneStillExists: cloneList().some((c) => c.id === target.id),
};

return { before, move, after };
