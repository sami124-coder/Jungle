const H = require('./helpers.js');
const UE = H.UE;
const root = UE.GameObject.Find('previewGameRoot');
const cols = root.GetComponentsInChildren(puer.$typeof(UE.MeshCollider));
const treads = [];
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
    if (ny / len < 0.995) continue;
    const area = len / 2;
    if (area < 0.01) continue;
    const ys = [a.y, b.y, c.y];
    const yAvg = (a.y + b.y + c.y) / 3;
    if (yAvg < 0.02 || yAvg > 3.45) continue;
    if (Math.max(...ys) - Math.min(...ys) > 0.01) continue;
    treads.push({
      obj: mc.gameObject.name,
      y: Math.round(yAvg * 1000) / 1000,
      x: [Math.round(Math.min(a.x, b.x, c.x) * 100) / 100, Math.round(Math.max(a.x, b.x, c.x) * 100) / 100],
      z: [Math.round(Math.min(a.z, b.z, c.z) * 100) / 100, Math.round(Math.max(a.z, b.z, c.z) * 100) / 100],
      area: Math.round(area * 1000) / 1000
    });
  }
}
treads.sort((p, q) => p.y - q.y || p.z[0] - q.z[0]);
return { count: treads.length, treads };
