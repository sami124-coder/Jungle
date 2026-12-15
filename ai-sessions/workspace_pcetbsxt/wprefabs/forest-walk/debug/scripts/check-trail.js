const h = require('./helpers.js');
const UE = h.UE;

const FROM = 0;   // centerline sample index (0 = south end)
const TO = 110;   // toward north
const SCALE = 0.5;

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
const dir = TO >= FROM ? 1 : -1;
const waypoints = [];
for (let i = FROM; i !== TO + dir; i += 8 * dir) {
  if (i < 0 || i >= center.length) break;
  waypoints.push(center[i]);
}
if (waypoints.length === 0 || Math.hypot(waypoints[waypoints.length - 1].x - center[TO].x, waypoints[waypoints.length - 1].z - center[TO].z) > 0.6) {
  waypoints.push(center[TO]);
}

const startPoint = waypoints[0];
const gy = h.terrainY(startPoint.x, startPoint.z);
h.setPlayerPosition(startPoint.x, gy + 0.15, startPoint.z);
await awaitFrames(8);
const spawnOk = h.readState();

const a = h.actor();
const trace = [];
let failAt = null;
let maxStep = 0;
let maxStepAt = null;
let last = null;
try {
  for (let w = 0; w < waypoints.length; w++) {
    const wp = waypoints[w];
    let stalled = 0;
    let lastDist = Infinity;
    for (let f = 0; f < 60; f++) {
      const p = a.position;
      const dx = wp.x - p.x;
      const dz = wp.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.45) break;
      if (dist < lastDist - 0.05) { lastDist = dist; stalled = 0; } else { stalled++; }
      if (stalled > 14) {
        failAt = { waypointIndex: w, target: { x: h.round(wp.x), z: h.round(wp.z) }, pos: h.posOf(a), remaining: h.round(dist), frame: UE.Time.frameCount };
        break;
      }
      a.MoveContinuously(new UE.Vector2((dx / dist) * SCALE, (dz / dist) * SCALE));
      const s = a.position;
      const row = { f: UE.Time.frameCount, x: h.round(s.x), y: h.round(s.y, 3), z: h.round(s.z), g: a.IsGrounded() };
      if (last) {
        const step = Math.abs(row.y - last.y);
        if (step > maxStep) { maxStep = step; maxStepAt = { from: last, to: row }; }
      }
      last = row;
      trace.push(row);
      await awaitFrames(1);
    }
    if (failAt) break;
  }
} finally {
  a.StopMove();
}
await awaitFrames(3);
const end = h.readState();
const lastWp = waypoints[waypoints.length - 1];
const nearColliders = h.collidersNamed((c) => {
  if (c.transform.name === 'Terrain' || /Player|PreviewFloor|^Cube/.test(c.transform.name)) return false;
  const b = c.bounds;
  return Math.hypot(b.center.x - end.pos.x, b.center.z - end.pos.z) < 3;
}).map((r) => ({ name: r.name, path: r.path, center: r.center, size: r.size }));

return {
  fromIndex: FROM,
  toIndex: TO,
  waypointCount: waypoints.length,
  teleport: { x: h.round(startPoint.x), z: h.round(startPoint.z), y: h.round(gy, 3) },
  spawnState: spawnOk,
  end,
  arrived: !failAt && Math.hypot(lastWp.x - end.pos.x, lastWp.z - end.pos.z) <= 1.2,
  failAt,
  frames: trace.length,
  maxStep: h.round(maxStep, 3),
  maxStepAt,
  groundRange: { min: Math.min(...trace.map((t) => t.y)), max: Math.max(...trace.map((t) => t.y)) },
  nearColliders,
  trace: trace.filter((t, i) => i % 2 === 0 || i === trace.length - 1),
};
