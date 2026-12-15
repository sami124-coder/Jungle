// Disable editor-only preview floor, then walk the real terrain along the trail and detect stalls.
const h = require('./helpers.js');
const UE = h.UE;

const out = {};
// Test-only: preview scene is editor scaffolding, not part of the WPrefab package.
const previewCols = UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider));
out.previewDisabled = [];
for (let i = 0; i < previewCols.Length; i++) {
  const c = previewCols.get_Item(i);
  if (!/PreviewFloor.*|^Cube/.test(c.transform.name)) continue;
  out.previewDisabled.push({ name: c.transform.name, wasEnabled: c.enabled });
  c.enabled = false;
}
UE.Physics.SyncTransforms();

const mfs = UE.Object.FindObjectsOfType(puer.$typeof(UE.MeshFilter));
let trail = null;
for (let i = 0; i < mfs.Length; i++) if (mfs.get_Item(i).gameObject.name === 'TrailSurface') trail = mfs.get_Item(i);
const verts = trail.sharedMesh.vertices;
const center = [];
for (let i = 0; i + 1 < verts.Length; i += 2) {
  const a = trail.transform.TransformPoint(verts.get_Item(i));
  const b = trail.transform.TransformPoint(verts.get_Item(i + 1));
  center.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
}

const cols = UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider));
const solids = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  const n = c.transform.name;
  if (n === 'Terrain' || /Player|PreviewFloor|^Cube/.test(n)) continue;
  if (!/MeshCollider|BoxCollider/.test(c.GetType().Name)) continue;
  const b = c.bounds;
  if (!c.enabled) continue;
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

const FROM = 108;
const TO = 0;
const STEP = 3;
const waypoints = [];
const dir = TO >= FROM ? 1 : -1;
for (let i = FROM; i !== TO + dir; i += STEP * dir) {
  if (i < 0 || i >= center.length) break;
  waypoints.push(center[i]);
}
waypoints.push(center[TO]);

const gy = h.terrainY(center[FROM].x, center[FROM].z);
h.setPlayerPosition(center[FROM].x, gy + 0.12, center[FROM].z);
for (let i = 0; i < 3; i++) await awaitFrames(1);
const a = h.actor();
const before = h.readState();
const trace = [];
let stalledFrames = 0;
let stallEvents = [];
let last = a.position;
try {
  for (let w = 0; w < waypoints.length; w++) {
    const wp = waypoints[w];
    let lastDist = Infinity;
    let localStall = 0;
    for (let f = 0; f < 30; f++) {
      const p = a.position;
      const dx = wp.x - p.x;
      const dz = wp.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.5) break;
      if (dist < lastDist - 0.03) { lastDist = dist; localStall = 0; } else localStall++;
      if (localStall > 4) {
        stallEvents.push({ waypoint: w, target: { x: h.round(wp.x), z: h.round(wp.z) }, pos: h.posOf(a), remaining: h.round(dist), frame: UE.Time.frameCount });
        break;
      }
      a.MoveContinuously(new UE.Vector2((dx / dist), (dz / dist)));
      const ns = nearestSolid(p.x, p.z);
      const g = h.terrainY(p.x, p.z);
      trace.push({ f: UE.Time.frameCount, x: h.round(p.x, 2), y: h.round(p.y, 2), z: h.round(p.z, 2), g: a.IsGrounded(), groundY: g === null ? null : h.round(g, 2), float: g === null ? null : h.round(p.y - g, 2), near: ns ? ns.name : null, clear: ns ? h.round(ns.d, 2) : null });
      if (localStall > 3) stalledFrames++;
      await awaitFrames(1);
    }
    if (stallEvents.length) break;
  }
} finally {
  a.StopMove();
}
const after = h.readState();
return {
  from: FROM,
  to: TO,
  waypointCount: waypoints.length,
  start: { x: h.round(center[FROM].x, 2), y: h.round(gy, 2), z: h.round(center[FROM].z, 2) },
  before: before.pos,
  after: after.pos,
  disp: h.displacement(before, after),
  arrived: Math.hypot(after.pos.x - center[TO].x, after.pos.z - center[TO].z) < 1.5,
  stallEvents,
  stalledFrames,
  yRange: trace.length ? { min: Math.min.apply(null, trace.map((t) => t.y)), max: Math.max.apply(null, trace.map((t) => t.y)) } : null,
  floatRange: trace.length ? { min: Math.min.apply(null, trace.map((t) => t.float)), max: Math.max.apply(null, trace.map((t) => t.float)) } : null,
  trace,
};
