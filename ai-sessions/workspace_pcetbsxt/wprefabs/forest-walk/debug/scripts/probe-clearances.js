const h = require('./helpers.js');
const UE = h.UE;

function nearestDist(pts, x, z) {
  let best = Infinity;
  let bi = -1;
  for (let i = 0; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - x, pts[i].z - z);
    if (d < best) { best = d; bi = i; }
  }
  return { d: best, i: bi };
}

// centerline from TrailSurface mesh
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

const trunks = h.collidersNamed((c) => c.transform.name === 'Trunk');
const rocks = h.collidersNamed((c) => /^Rock_\d+$/.test(c.transform.name));

const trunkRows = trunks.map((t) => {
  const n = nearestDist(center, t.center.x, t.center.z);
  return { path: t.path, x: h.round(t.center.x), z: h.round(t.center.z), radiusApprox: h.round(t.size.x / 2), trailDist: h.round(n.d, 2), originDist: h.round(Math.hypot(t.center.x, t.center.z), 2) };
});
const rockRows = rocks.map((r) => {
  const n = nearestDist(center, r.center.x, r.center.z);
  return { path: r.path, x: h.round(r.center.x), z: h.round(r.center.z), halfX: h.round(r.size.x / 2), halfZ: h.round(r.size.z / 2), top: h.round(r.center.y + r.size.y / 2), trailDist: h.round(n.d, 2), originDist: h.round(Math.hypot(r.center.x, r.center.z), 2) };
});

// understory decorations (no colliders) for gap tests
const deco = [];
const all = UE.Object.FindObjectsOfType(puer.$typeof(UE.MeshFilter));
for (let i = 0; i < all.Length; i++) {
  const mf = all.get_Item(i);
  const n = mf.gameObject.name;
  if (!/^(Fern|Grass|Bush)_\d+$/.test(n)) continue;
  const p = mf.transform.position;
  deco.push({ name: n, x: h.round(p.x), z: h.round(p.z), collider: mf.gameObject.GetComponent(puer.$typeof(UE.Collider)) != null });
}

return {
  forestNearTrail: trunkRows.filter((t) => t.trailDist < 3.6).sort((a, b) => a.trailDist - b.trailDist),
  forestNearSpawn: trunkRows.filter((t) => t.originDist < 9).sort((a, b) => a.originDist - b.originDist),
  rocksNearTrail: rockRows.filter((r) => r.trailDist < 3.4).sort((a, b) => a.trailDist - b.trailDist),
  rocksNearSpawn: rockRows.filter((r) => r.originDist < 9).sort((a, b) => a.originDist - b.originDist),
  trunkCount: trunkRows.length,
  rockCount: rockRows.length,
  decoCount: deco.length,
  decoWithCollider: deco.filter((d) => d.collider).length,
  decoNearCenter: deco.filter((d) => Math.hypot(d.x, d.z) < 8).slice(0, 20),
  trailStart: center[0],
  trailEnd: center[center.length - 1],
};
