const H = require('./helpers.js');
const UE = H.UE;
const root = UE.GameObject.Find('previewGameRoot');
const cols = root.GetComponentsInChildren(puer.$typeof(UE.MeshCollider));

const groups = {};
for (let ci = 0; ci < cols.Length; ci++) {
  const mc = cols.get_Item(ci);
  const mesh = mc.sharedMesh;
  const verts = mesh.vertices;
  const tris = mesh.triangles;
  const nt = tris.Length / 3;
  for (let t = 0; t < nt; t++) {
    const a = verts.get_Item(tris.get_Item(t * 3));
    const b = verts.get_Item(tris.get_Item(t * 3 + 1));
    const c = verts.get_Item(tris.get_Item(t * 3 + 2));
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
    const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-6) continue;
    if (ny / len < 0.85) continue;
    const area = len / 2;
    if (area < 0.005) continue;
    const cy = (a.y + b.y + c.y) / 3;
    if (cy < -0.05 || cy > 3.7) continue;
    const cx = (a.x + b.x + c.x) / 3, cz = (a.z + b.z + c.z) / 3;
    if (cx < 0.6 || cx > 3.2 || cz < -1.0 || cz > 5.0) continue;
    const key = mc.gameObject.name + '|' + (Math.round(cy * 20) / 20).toFixed(2);
    if (!groups[key]) groups[key] = { obj: mc.gameObject.name, y: Math.round(cy * 20) / 20, count: 0, area: 0, minX: 99, maxX: -99, minZ: 99, maxZ: -99, nyMin: 1 };
    const g = groups[key];
    g.count++;
    g.area += area;
    for (const p of [a, b, c]) {
      g.minX = Math.min(g.minX, p.x); g.maxX = Math.max(g.maxX, p.x);
      g.minZ = Math.min(g.minZ, p.z); g.maxZ = Math.max(g.maxZ, p.z);
    }
    g.nyMin = Math.min(g.nyMin, Math.round((ny / len) * 100) / 100);
  }
}
const list = Object.values(groups).map((g) => ({
  obj: g.obj, y: g.y, count: g.count, area: Math.round(g.area * 100) / 100,
  x: [Math.round(g.minX * 100) / 100, Math.round(g.maxX * 100) / 100],
  z: [Math.round(g.minZ * 100) / 100, Math.round(g.maxZ * 100) / 100], nyMin: g.nyMin
})).sort((p, q) => q.area - p.area);
return { total: list.length, top: list.slice(0, 45) };
