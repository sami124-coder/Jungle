// Passage checks: understory plants, root flare zone, narrow tree gap, uphill ramp.
const h = require('./helpers.js');
const UE = h.UE;
const out = {};

// Test-only: editor preview floor must not participate.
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
    if (best === null || d < best.d) best = { name: s.name, d: d };
  }
  return best;
}

async function passage(label, start, end, frames, scale) {
  const gy = h.terrainY(start.x, start.z);
  h.setPlayerPosition(start.x, gy + 0.12, start.z);
  for (let i = 0; i < 2; i++) await awaitFrames(1);
  const a = h.actor();
  const sx = end.x - start.x, sz = end.z - start.z;
  const segLen2 = sx * sx + sz * sz;
  const trace = [];
  let lastT = 0;
  let minStep = Infinity;
  try {
    for (let i = 0; i < frames; i++) {
      const p = a.position;
      const dx = end.x - p.x, dz = end.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.02) a.MoveContinuously(new UE.Vector2((dx / dist) * scale, (dz / dist) * scale));
      const t = ((p.x - start.x) * sx + (p.z - start.z) * sz) / segLen2;
      const g = h.terrainY(p.x, p.z);
      const ns = nearestSolid(p.x, p.z);
      trace.push({ f: UE.Time.frameCount, x: h.round(p.x, 2), y: h.round(p.y, 2), z: h.round(p.z, 2), t: h.round(t, 2), g: a.IsGrounded(), ground: g === null ? null : h.round(g, 2), float: g === null ? null : h.round(p.y - g, 2), near: ns ? ns.name : null, clear: ns ? h.round(ns.d, 2) : null });
      lastT = t;
      await awaitFrames(1);
    }
  } finally { a.StopMove(); }
  await awaitFrames(1);
  const endState = h.readState();
  const tEnd = ((endState.pos.x - start.x) * sx + (endState.pos.z - start.z) * sz) / segLen2;
  return { label, start, end, startGround: h.round(gy, 2), crossed: tEnd >= 0.85, progressT: h.round(tEnd, 2), end: endState.pos, trace };
}

const ferns = { x: -19.36, z: -7.93 };
const grass = { x: -20.49, z: -9.45 };
const bush = { x: 18.88, z: -13.87 };

out.fern = await passage('fern', { x: ferns.x, z: ferns.z - 1.5 }, { x: ferns.x, z: ferns.z + 1.5 }, 8, 0.5);
out.grass = await passage('grass', { x: grass.x, z: grass.z - 1.5 }, { x: grass.x, z: grass.z + 1.5 }, 8, 0.5);
out.bush = await passage('bush', { x: bush.x, z: bush.z - 1.5 }, { x: bush.x, z: bush.z + 1.5 }, 8, 0.5);

// Root flare zone of Broadleaf_5, offset from trunk so the trunk itself is not on the line.
out.root = await passage('root-flare', { x: -11.65, z: -6.3 }, { x: -11.65, z: -2.4 }, 8, 0.5);

// Narrowest real gap between trunks/rocks inside central area.
let bestPair = null;
for (let i = 0; i < solids.length; i++) {
  if (!/Trunk|Rock/.test(solids[i].name)) continue;
  for (let j = i + 1; j < solids.length; j++) {
    if (!/Trunk|Rock/.test(solids[j].name)) continue;
    const a = solids[i], b = solids[j];
    const midR = Math.hypot((a.x + b.x) / 2, (a.z + b.z) / 2);
    if (midR > 28) continue;
    const gap = Math.hypot(a.x - b.x, a.z - b.z) - a.radius - b.radius;
    if (gap < 0.7 || gap > 1.4) continue;
    if (bestPair === null || gap < bestPair.gap) {
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      const dx = b.x - a.x, dz = b.z - a.z;
      const dl = Math.hypot(dx, dz);
      bestPair = { a: a.name, b: b.name, gap: h.round(gap, 2), mid: { x: h.round(mx, 2), z: h.round(mz, 2) }, perp: { x: -dz / dl, z: dx / dl } };
    }
  }
}
out.gapPair = bestPair;
if (bestPair) {
  const p = bestPair.perp;
  out.gap = await passage('tree-gap', { x: bestPair.mid.x - p.x * 1.5, z: bestPair.mid.z - p.z * 1.5 }, { x: bestPair.mid.x + p.x * 1.5, z: bestPair.mid.z + p.z * 1.5 }, 8, 0.5);
}

// Moderate ramp uphill.
const ramp = { x: -5.67, z: 2.17, upX: 0.87, upZ: -0.48 };
out.ramp = await passage('uphill-ramp', { x: ramp.x + ramp.upX * 1.5, z: ramp.z + ramp.upZ * 1.5 }, { x: ramp.x - ramp.upX * 1.5, z: ramp.z - ramp.upZ * 1.5 }, 8, 0.5);
return out;

