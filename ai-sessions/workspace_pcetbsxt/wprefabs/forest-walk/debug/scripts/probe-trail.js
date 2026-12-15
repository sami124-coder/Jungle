const h = require('./helpers.js');
const UE = h.UE;

// Locate TrailSurface mesh and read its centerline (pairs of edge vertices).
const all = UE.Object.FindObjectsOfType(puer.$typeof(UE.MeshFilter));
let trail = null;
for (let i = 0; i < all.Length; i++) {
  const mf = all.get_Item(i);
  if (mf.gameObject.name === 'TrailSurface') { trail = mf; break; }
}
if (trail == null) return { ok: false, reason: 'TrailSurface mesh missing' };
const mesh = trail.sharedMesh;
const verts = mesh.vertices;
const points = [];
for (let i = 0; i + 1 < verts.Length; i += 2) {
  const a = verts.get_Item(i);
  const b = verts.get_Item(i + 1);
  // vertices are in local space; convert to world
  const wa = trail.transform.TransformPoint(a);
  const wb = trail.transform.TransformPoint(b);
  points.push({
    x: (wa.x + wb.x) / 2,
    y: (wa.y + wb.y) / 2,
    z: (wa.z + wb.z) / 2,
    width: Math.hypot(wa.x - wb.x, wa.z - wb.z),
  });
}
// terrain height under each centerline point
const profile = [];
let maxStep = 0;
let maxStepAt = null;
for (let i = 0; i < points.length; i += 4) {
  const p = points[i];
  const gy = h.terrainY(p.x, p.z);
  profile.push({ i, x: h.round(p.x), z: h.round(p.z), meshY: h.round(p.y, 3), groundY: gy === null ? null : h.round(gy, 3) });
}
for (let i = 1; i < profile.length; i++) {
  const d = Math.abs(profile[i].groundY - profile[i - 1].groundY);
  if (d > maxStep) { maxStep = d; maxStepAt = { from: profile[i - 1], to: profile[i] }; }
}
return {
  ok: true,
  vertexCount: verts.Length,
  samples: points.length,
  widthAvg: h.round(points.reduce((s, p) => s + p.width, 0) / points.length),
  start: { x: h.round(points[0].x), z: h.round(points[0].z) },
  end: { x: h.round(points[points.length - 1].x), z: h.round(points[points.length - 1].z) },
  maxGroundStep: h.round(maxStep, 3),
  maxStepAt,
  profile: profile.filter((p, i) => i % 3 === 0),
};
