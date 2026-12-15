// Downhill terrain following and rock-formation collision checks.
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };
const original = { pos: actor.position, rot: actor.rotation };

function probe(x, z) {
  const hits = UE.Physics.RaycastAll(new UE.Vector3(x, 60, z), new UE.Vector3(0, -1, 0), 120, 1);
  let terrain = null; const others = [];
  for (let i = 0; i < hits.Length; i++) {
    const hh = hits.get_Item(i);
    const c = hh.collider;
    if (c.isTrigger || c.gameObject.name === 'PreviewFloor01') continue;
    if (c.gameObject.name === 'terrain') { if (terrain === null || hh.point.y > terrain) terrain = hh.point.y; }
    else others.push({ name: c.gameObject.name, y: +hh.point.y.toFixed(2) });
  }
  return { terrain: terrain === null ? null : +terrain.toFixed(3), others };
}

function read() {
  const p = actor.position;
  let grounded = null; try { grounded = actor.IsGrounded(); } catch (e) {}
  const g = probe(p.x, p.z);
  return {
    f: UE.Time.frameCount,
    x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3),
    grounded, terrain: g.terrain, others: g.others,
    gap: g.terrain === null ? null : +(p.y - g.terrain).toFixed(3),
  };
}

async function run(name, start, dx, dz, frames) {
  actor.StopMove();
  actor.Teleport(new UE.Vector3(start.x, start.y, start.z));
  for (let i = 0; i < 8; i++) await awaitFrames(1);
  const before = read();
  const samples = [];
  let blockedAt = null, maxDh = 0, maxDy = 0, minGap = 999, maxGap = -999;
  try {
    actor.MoveContinuously(new UE.Vector2(dx, dz));
    let prev = before;
    for (let i = 0; i < frames; i++) {
      await awaitFrames(1);
      const cur = read();
      const dh = Math.hypot(cur.x - prev.x, cur.z - prev.z);
      const dy = cur.y - prev.y;
      maxDh = Math.max(maxDh, dh); maxDy = Math.max(maxDy, Math.abs(dy));
      if (cur.gap !== null) { minGap = Math.min(minGap, cur.gap); maxGap = Math.max(maxGap, cur.gap); }
      if (i > 2 && blockedAt === null && dh < 0.01) blockedAt = cur.f;
      samples.push({ ...cur, dh: +dh.toFixed(3), dy: +dy.toFixed(3) });
      prev = cur;
    }
  } finally { actor.StopMove(); }
  for (let i = 0; i < 3; i++) await awaitFrames(1);
  return {
    name, before, end: read(),
    moved: +Math.hypot(read().x - before.x, read().z - before.z).toFixed(2),
    maxDh: +maxDh.toFixed(3), maxDy: +maxDy.toFixed(3),
    gapRange: [+minGap.toFixed(3), +maxGap.toFixed(3)], blockedAt, samples,
  };
}

const results = [];
try {
  results.push(await run('downhill-west', { x: -20, y: 6.2, z: 55 }, 0.25, 0, 24));
  results.push(await run('rock-east', { x: 23, y: 1.2, z: 65 }, 0.25, 0, 24));
} finally {
  actor.StopMove();
  actor.Teleport(original.pos, original.rot);
  for (let i = 0; i < 3; i++) await awaitFrames(1);
}
return { ok: true, restored: read(), results };
