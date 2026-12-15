// Head-on contact tests against trunk and boulder; observe stop/slide distance over extra frames.
const h = require('./helpers.js');
const UE = h.UE;

// Test-only: disable editor preview floor so real terrain is used.
const pcs = UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider));
for (let i = 0; i < pcs.Length; i++) {
  const c = pcs.get_Item(i);
  if (/PreviewFloor.*|^Cube/.test(c.transform.name)) c.enabled = false;
}
UE.Physics.SyncTransforms();

const cols = UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider));
const solids = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  const n = c.transform.name;
  if (n === 'Terrain' || /Player|PreviewFloor|^Cube/.test(n) || !c.enabled) continue;
  if (!/MeshCollider|BoxCollider/.test(c.GetType().Name)) continue;
  const b = c.bounds;
  solids.push({ name: n, x: b.center.x, z: b.center.z, radius: Math.max(b.size.x, b.size.z) / 2 });
}
function nearestSolid(x, z) {
  let best = null;
  for (const s of solids) {
    const d = Math.hypot(s.x - x, s.z - z) - s.radius;
    if (best === null || d < best.d) best = { name: s.name, d: d, cx: s.x, cz: s.z, r: s.radius };
  }
  return best;
}

async function approach(label, start, target, frames, scale) {
  const gy = h.terrainY(start.x, start.z);
  h.setPlayerPosition(start.x, gy + 0.12, start.z);
  for (let i = 0; i < 2; i++) await awaitFrames(1);
  const a = h.actor();
  const trace = [];
  try {
    for (let i = 0; i < frames; i++) {
      const p = a.position;
      const dx = target.x - p.x;
      const dz = target.z - p.z;
      const dist = Math.hypot(dx, dz);
      a.MoveContinuously(new UE.Vector2((dx / dist) * scale, (dz / dist) * scale));
      const ns = nearestSolid(p.x, p.z);
      trace.push({ f: UE.Time.frameCount, x: h.round(p.x, 3), y: h.round(p.y, 3), z: h.round(p.z, 3), dist: h.round(dist, 3), nearest: ns ? ns.name : null, clearance: ns ? h.round(ns.d, 3) : null });
      await awaitFrames(1);
    }
  } finally {
    a.StopMove();
  }
  // settle a couple frames without input
  const settle = [];
  for (let i = 0; i < 2; i++) { await awaitFrames(1); const s = h.readState(); settle.push({ x: s.pos.x, y: s.pos.y, z: s.pos.z }); }
  const minClear = trace.reduce((m, s) => (s.clearance === null ? m : Math.min(m, s.clearance)), Infinity);
  return { label, start, target, trace, minClearance: h.round(minClear, 3), settle, end: h.posOf(a) };
}

const out = {};
out.tree = await approach('Birch_1 trunk', { x: 15.56, z: -23.4 }, { x: 15.56, z: -27.43 }, 14, 0.5);
out.rock = await approach('Rock_2 boulder', { x: 10.2, z: -1.8 }, { x: 10.2, z: -5.84 }, 14, 0.5);
return out;
