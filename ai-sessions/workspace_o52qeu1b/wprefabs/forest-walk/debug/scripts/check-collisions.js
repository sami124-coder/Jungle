// Walk toward tree trunk, rock and understory decoration; detect blocking/sliding and collider contacts.
const h = require('./helpers.js');
const UE = h.UE;
const out = {};

const cols = UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider));
const solids = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  const n = c.transform.name;
  if (n === 'Terrain' || /Player|PreviewFloor|^Cube/.test(n)) continue;
  if (!/MeshCollider|BoxCollider/.test(c.GetType().Name)) continue;
  const b = c.bounds;
  solids.push({ name: n, path: h.pathOf(c.transform), x: b.center.x, y: b.center.y, z: b.center.z, radius: Math.max(b.size.x, b.size.z) / 2, bottom: b.min.y, top: b.max.y });
}

function nearestSolid(x, z) {
  let best = null;
  for (const s of solids) {
    const d = Math.hypot(s.x - x, s.z - z) - s.radius;
    if (best === null || d < best.d) best = { name: s.name, path: s.path, d: d, cx: s.x, cz: s.z, r: s.radius };
  }
  return best;
}

function findObj(re) {
  const mfs = UE.Object.FindObjectsOfType(puer.$typeof(UE.MeshFilter));
  for (let i = 0; i < mfs.Length; i++) {
    const mf = mfs.get_Item(i);
    if (re.test(mf.gameObject.name)) return { name: mf.gameObject.name, pos: mf.transform.position };
  }
  return null;
}

async function walkTo(label, start, target, frames) {
  const gy = h.terrainY(start.x, start.z);
  h.setPlayerPosition(start.x, gy + 0.1, start.z);
  for (let i = 0; i < 2; i++) await awaitFrames(1);
  const a = h.actor();
  const before = h.readState();
  const trace = [];
  let stalled = 0;
  let lastMove = Infinity;
  try {
    for (let i = 0; i < frames; i++) {
      const p = a.position;
      const dx = target.x - p.x;
      const dz = target.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.02) a.MoveContinuously(new UE.Vector2((dx / dist) * 0.3, (dz / dist) * 0.3));
      const ns = nearestSolid(p.x, p.z);
      const step = h.round(Math.hypot(p.x - before.pos.x, p.z - before.pos.z), 3);
      if (i > 0 && step < lastMove + 0.02) stalled++; else stalled = 0;
      lastMove = step;
      trace.push({ f: UE.Time.frameCount, x: h.round(p.x, 3), y: h.round(p.y, 3), z: h.round(p.z, 3), dist: h.round(dist, 3), nearest: ns ? ns.name : null, clearance: ns ? h.round(ns.d, 3) : null, g: a.IsGrounded() });
      await awaitFrames(1);
    }
  } finally {
    a.StopMove();
  }
  const after = h.readState();
  return {
    label,
    start,
    target,
    before: before.pos,
    after: after.pos,
    disp: h.displacement(before, after),
    closestApproach: trace.reduce((m, s) => (s.clearance === null ? m : Math.min(m, s.clearance)), Infinity),
    trace,
  };
}

// 1) Tree trunk: Birch_1 at (15.56,-27.43), approach from south along z.
out.tree = await walkTo('tree', { x: 15.56, z: -24.3 }, { x: 15.56, z: -27.43 }, 8);

// 2) Rock_3 at (10.72,-15.77), approach from north.
out.rock = await walkTo('rock', { x: 10.72, z: -12.9 }, { x: 10.72, z: -15.77 }, 8);

// 3) Understory: find a bush near the trail and walk through its center.
const bush = findObj(/^Bush_\d+$/);
out.bushInfo = bush ? { name: bush.name, x: h.round(bush.pos.x, 2), y: h.round(bush.pos.y, 2), z: h.round(bush.pos.z, 2) } : null;
if (bush) {
  out.bush = await walkTo('bush', { x: bush.pos.x, z: bush.pos.z - 2.2 }, { x: bush.pos.x, z: bush.pos.z + 2.2 }, 7);
}

out.solidsCount = solids.length;
return out;
