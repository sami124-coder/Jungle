// Test lowering minSlopeAngleLimit to 45: rock contact behavior + terrain slope statistics.
const h = require('./helpers.js');
const UE = h.UE;
const out = {};

const a = h.actor();
out.slope = { before: a.minSlopeAngleLimit };
a.minSlopeAngleLimit = 45;
out.slope.afterSet = a.minSlopeAngleLimit;

// Disable editor preview floor so real terrain is used.
const pcs = UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider));
for (let i = 0; i < pcs.Length; i++) {
  const c = pcs.get_Item(i);
  if (/PreviewFloor.*|^Cube/.test(c.transform.name)) c.enabled = false;
}
UE.Physics.SyncTransforms();

// Terrain slope statistics from the mesh triangles.
const mfs = UE.Object.FindObjectsOfType(puer.$typeof(UE.MeshFilter));
let terrainMf = null;
for (let i = 0; i < mfs.Length; i++) if (mfs.get_Item(i).gameObject.name === 'Terrain') terrainMf = mfs.get_Item(i);
const mesh = terrainMf.sharedMesh;
const v = mesh.vertices;
const tris = mesh.triangles;
let maxAngle = 0;
let over45 = 0;
let over60 = 0;
let total = 0;
const steepSpots = [];
function vert(i) { const p = v.get_Item(i); return terrainMf.transform.TransformPoint(p); }
for (let i = 0; i + 2 < tris.Length; i += 3) {
  const p0 = vert(tris.get_Item(i));
  const p1 = vert(tris.get_Item(i + 1));
  const p2 = vert(tris.get_Item(i + 2));
  const ux = p1.x - p0.x, uy = p1.y - p0.y, uz = p1.z - p0.z;
  const wx = p2.x - p0.x, wy = p2.y - p0.y, wz = p2.z - p0.z;
  let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
  const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (len < 1e-9) continue;
  ny = Math.abs(ny / len);
  const angle = Math.acos(Math.min(1, ny)) * 180 / Math.PI;
  total++;
  if (angle > maxAngle) maxAngle = angle;
  if (angle > 45) over45++;
  if (angle > 60) over60++;
  if (angle > 40 && steepSpots.length < 12) steepSpots.push({ x: h.round((p0.x + p1.x + p2.x) / 3, 1), y: h.round((p0.y + p1.y + p2.y) / 3, 1), z: h.round((p0.z + p1.z + p2.z) / 3, 1), angle: h.round(angle, 1) });
}
out.terrainSlope = { triangles: total, maxAngle: h.round(maxAngle, 2), over45, over60, steepSpots };

// Walk into Rock_2 from the north with the new slope limit.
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

const start = { x: 10.2, z: -1.8 };
const target = { x: 10.2, z: -5.84 };
const gy = h.terrainY(start.x, start.z);
h.setPlayerPosition(start.x, gy + 0.12, start.z);
for (let i = 0; i < 2; i++) await awaitFrames(1);
const trace = [];
try {
  for (let i = 0; i < 14; i++) {
    const p = a.position;
    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const dist = Math.hypot(dx, dz);
    a.MoveContinuously(new UE.Vector2((dx / dist) * 0.5, (dz / dist) * 0.5));
    const ns = nearestSolid(p.x, p.z);
    trace.push({ f: UE.Time.frameCount, x: h.round(p.x, 3), y: h.round(p.y, 3), z: h.round(p.z, 3), g: a.IsGrounded(), near: ns ? ns.name : null, clear: ns ? h.round(ns.d, 3) : null, ground: h.round(h.terrainY(p.x, p.z), 3) });
    await awaitFrames(1);
  }
} finally { a.StopMove(); }
for (let i = 0; i < 2; i++) await awaitFrames(1);
const contact = h.posOf(a);
// Walk back out (north) to confirm escape.
let escapedFrom = h.posOf(a);
try {
  for (let i = 0; i < 6; i++) {
    a.MoveContinuously(new UE.Vector2(0, 0.5));
    await awaitFrames(1);
  }
} finally { a.StopMove(); }
await awaitFrames(2);
out.rock = { start, contact, contactTrace: trace, escapedFrom, escapedTo: h.posOf(a), escaped: h.posOf(a).z > contact.z + 0.5 };
return out;
