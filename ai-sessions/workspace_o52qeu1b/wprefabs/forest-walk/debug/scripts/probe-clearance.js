// Trail clearance analysis: nearest collider to trail centerline, narrow gaps between solids.
const h = require('./helpers.js');
const UE = h.UE;

const mfs = UE.Object.FindObjectsOfType(puer.$typeof(UE.MeshFilter));
let trail = null;
for (let i = 0; i < mfs.Length; i++) if (mfs.get_Item(i).gameObject.name === 'TrailSurface') trail = mfs.get_Item(i);
const verts = trail.sharedMesh.vertices;
const center = [];
const widths = [];
for (let i = 0; i + 1 < verts.Length; i += 2) {
  const a = trail.transform.TransformPoint(verts.get_Item(i));
  const b = trail.transform.TransformPoint(verts.get_Item(i + 1));
  center.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
  widths.push(Math.hypot(a.x - b.x, a.z - b.z));
}

const cols = UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider));
const solids = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  const n = c.transform.name;
  const type = c.GetType().Name;
  if (n === 'Terrain' || /Player|PreviewFloor|^Cube/.test(n)) continue;
  if (type !== 'MeshCollider') continue;
  const b = c.bounds;
  // 2D bounding radius approximation from world bounds
  const radius = Math.max(b.size.x, b.size.z) / 2;
  solids.push({ name: n, path: h.pathOf(c.transform), x: b.center.x, y: b.center.y, z: b.center.z, rx: b.size.x / 2, rz: b.size.z / 2, radius, top: b.max.y, bottom: b.min.y });
}

function distToTrail(s) {
  let best = Infinity, bi = -1;
  for (let i = 0; i < center.length; i++) {
    const d = Math.hypot(center[i].x - s.x, center[i].z - s.z);
    if (d < best) { best = d; bi = i; }
  }
  return { d: best, i: bi };
}

const near = solids.map((s) => {
  const t = distToTrail(s);
  return Object.assign({}, s, { trailDist: h.round(t.d, 2), trailIndex: t.i, surfaceClear: h.round(t.d - s.radius, 2) });
}).sort((a, b) => a.surfaceClear - b.surfaceClear);

// Sample every centerline point: nearest solid surface distance
const samples = [];
for (let i = 0; i < center.length; i += 4) {
  const p = center[i];
  let best = Infinity, bestName = null;
  for (const s of solids) {
    const d = Math.hypot(s.x - p.x, s.z - p.z) - s.radius;
    if (d < best) { best = d; bestName = s.name; }
  }
  samples.push({ i, x: h.round(p.x, 2), z: h.round(p.z, 2), width: h.round(widths[i], 2), nearest: bestName, clearance: h.round(best, 2) });
}
const tight = samples.filter((s) => s.clearance < 1.2);

// Pairs of solids whose surfaces are very close (impassable or narrow gaps)
const gaps = [];
for (let i = 0; i < solids.length; i++) {
  for (let j = i + 1; j < solids.length; j++) {
    const a = solids[i], b = solids[j];
    const d = Math.hypot(a.x - b.x, a.z - b.z) - a.radius - b.radius;
    if (d < 0.8) gaps.push({ a: a.name, b: b.name, gap: h.round(d, 2), mid: { x: h.round((a.x + b.x) / 2), z: h.round((a.z + b.z) / 2) } });
  }
}

// Same-tree trunk vs rocks overlapping trees? verify trunk collider vertical range vs terrain at base
const trunks = near.filter((s) => s.name === 'Trunk');
let deepest = null;
for (const t of trunks) {
  const gy = h.terrainY(t.x, t.z);
  const sink = gy === null ? null : h.round(t.bottom - gy, 2);
  if (deepest === null || (sink !== null && sink < deepest.sink)) deepest = Object.assign({ name: t.path, x: h.round(t.x), z: h.round(t.z), bottom: h.round(t.bottom, 2), ground: h.round(gy, 2) }, { sink });
}
return {
  trailPoints: center.length,
  widthMin: h.round(Math.min.apply(null, widths), 2),
  widthMax: h.round(Math.max.apply(null, widths), 2),
  nearestSolids: near.slice(0, 30),
  tightSamples: tight.slice(0, 40),
  tightCount: tight.length,
  gaps: gaps.sort((a, b) => a.gap - b.gap).slice(0, 30),
  deepestTrunk: deepest,
};
