const H = require('./helpers.js');
const UE = H.UE;
const root = UE.GameObject.Find('previewGameRoot');
const cols = root.GetComponentsInChildren(puer.$typeof(UE.MeshCollider));
const map = new Map();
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
    if (len < 1e-9) continue;
    if (ny / len > -0.995) continue;
    const area = len / 2;
    if (area < 0.05) continue;
    const yAvg = (a.y + b.y + c.y) / 3;
    if (yAvg < 0.03 || yAvg > 3.45) continue;
    const xr = [Math.min(a.x, b.x, c.x), Math.max(a.x, b.x, c.x)].map((v) => Math.round(v * 50) / 50);
    const zr = [Math.min(a.z, b.z, c.z), Math.max(a.z, b.z, c.z)].map((v) => Math.round(v * 50) / 50);
    const key = [Math.round(yAvg * 50) / 50, xr[0], xr[1], zr[0], zr[1]].join('|');
    const cur = map.get(key) || { y: Math.round(yAvg * 50) / 50, x: xr, z: zr, area: 0, count: 0 };
    cur.area += area;
    cur.count++;
    map.set(key, cur);
  }
}
const list = [...map.values()].filter((g) => g.area > 0.15).sort((p, q) => p.y - q.y || p.z[0] - q.z[0]);
return { count: list.length, list: list.map((g) => ({ y: g.y, x: g.x, z: g.z, area: Math.round(g.area * 100) / 100 })) };
