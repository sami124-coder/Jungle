// Find test candidates: understory away from solids, narrow tree gap, root tree, moderate uphill ramp.
const h = require('./helpers.js');
const UE = h.UE;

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

const mfs = UE.Object.FindObjectsOfType(puer.$typeof(UE.MeshFilter));
const deco = { fern: [], grass: [], bush: [] };
const trunks = [];
for (let i = 0; i < mfs.Length; i++) {
  const mf = mfs.get_Item(i);
  const n = mf.gameObject.name;
  const p = mf.transform.position;
  if (/^Fern_\d+$/.test(n)) deco.fern.push({ name: n, x: p.x, z: p.z });
  if (/^Grass_\d+$/.test(n)) deco.grass.push({ name: n, x: p.x, z: p.z });
  if (/^Bush_\d+$/.test(n)) deco.bush.push({ name: n, x: p.x, z: p.z });
  if (n === 'Trunk') trunks.push({ x: p.x, z: p.z });
}

function nearestSolidClear(x, z) {
  let best = Infinity;
  for (const s of solids) {
    const d = Math.hypot(s.x - x, s.z - z) - s.radius;
    if (d < best) best = d;
  }
  return best;
}
function pickFrom(list) {
  const scored = list.map((d) => ({ name: d.name, x: h.round(d.x, 2), z: h.round(d.z, 2), clear: h.round(nearestSolidClear(d.x, d.z), 2) }))
    .filter((d) => d.clear > 2.5 && Math.hypot(d.x, d.z) < 32)
    .sort((a, b) => b.clear - a.clear);
  return scored[0] || null;
}
const out = { understory: { fern: pickFrom(deco.fern), grass: pickFrom(deco.grass), bush: pickFrom(deco.bush) }, counts: { fern: deco.fern.length, grass: deco.grass.length, bush: deco.bush.length } };

// Narrowest passable gap between two trunks in the central area.
let pair = null;
for (let i = 0; i < trunks.length; i++) {
  for (let j = i + 1; j < trunks.length; j++) {
    const a = trunks[i], b = trunks[j];
    const midR = Math.hypot((a.x + b.x) / 2, (a.z + b.z) / 2);
    if (midR > 30) continue;
    const gap = Math.hypot(a.x - b.x, a.z - b.z) - 0.55; // approx diam sum of trunk surfaces
    if (gap < 0.6 || gap > 1.6) continue;
    if (pair === null || gap < pair.gap) pair = { a: { x: h.round(a.x, 2), z: h.round(a.z, 2) }, b: { x: h.round(b.x, 2), z: h.round(b.z, 2) }, gap: h.round(gap, 2), mid: { x: h.round((a.x + b.x) / 2, 2), z: h.round((a.z + b.z) / 2, 2) } };
  }
}
out.narrowGap = pair;

// Root tree with flat-ish surroundings: Broadleaf_5 / Pine_2 area near origin.
out.rootTree = { name: 'Broadleaf_5', x: -12.2, z: -4.38 };

// Moderate uphill ramp: sample terrain gradient on a grid, pick 18-30 degrees inside radius 30.
const mfsTerrain = mfs;
let terrainMf = null;
for (let i = 0; i < mfsTerrain.Length; i++) if (mfsTerrain.get_Item(i).gameObject.name === 'Terrain') terrainMf = mfsTerrain.get_Item(i);
const mesh = terrainMf.sharedMesh;
const v = mesh.vertices;
const tris = mesh.triangles;
const cand = [];
for (let i = 0; i + 2 < tris.Length; i += 3) {
  const p0 = terrainMf.transform.TransformPoint(v.get_Item(tris.get_Item(i)));
  const p1 = terrainMf.transform.TransformPoint(v.get_Item(tris.get_Item(i + 1)));
  const p2 = terrainMf.transform.TransformPoint(v.get_Item(tris.get_Item(i + 2)));
  const cx = (p0.x + p1.x + p2.x) / 3, cz = (p0.z + p1.z + p2.z) / 3, cy = (p0.y + p1.y + p2.y) / 3;
  if (Math.hypot(cx, cz) > 28) continue;
  const ux = p1.x - p0.x, uy = p1.y - p0.y, uz = p1.z - p0.z;
  const wx = p2.x - p0.x, wy = p2.y - p0.y, wz = p2.z - p0.z;
  let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
  const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (len < 1e-9) continue;
  ny = Math.abs(ny / len);
  const angle = Math.acos(Math.min(1, ny)) * 180 / Math.PI;
  if (angle < 12 || angle > 30) continue;
  // downhill direction in xz = projection of -normal
  const dhx = -nx / len, dhz = -nz / len;
  const dl = Math.hypot(dhx, dhz);
  if (dl < 1e-6) continue;
  const clear = nearestSolidClear(cx, cz);
  if (clear < 1.5) continue;
  cand.push({ x: h.round(cx, 2), y: h.round(cy, 2), z: h.round(cz, 2), angle: h.round(angle, 1), upX: h.round(-dhx / dl, 2), upZ: h.round(-dhz / dl, 2), clear: h.round(clear, 2) });
}
out.ramps = cand.sort((a, b) => b.clear - a.clear).slice(0, 8);
return out;
