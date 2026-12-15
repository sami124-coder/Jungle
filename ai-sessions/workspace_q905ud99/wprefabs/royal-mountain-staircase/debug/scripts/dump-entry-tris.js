const H = require('./helpers.js');
const UE = H.UE;
const root = UE.GameObject.Find('previewGameRoot');
const cols = root.GetComponentsInChildren(puer.$typeof(UE.MeshCollider));
const box = { x0: 1.5, x1: 2.3, z0: 4.15, z1: 4.75, y0: -0.05, y1: 0.45 };
const out = [];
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
    const inside = (p) => p.x >= box.x0 && p.x <= box.x1 && p.z >= box.z0 && p.z <= box.z1 && p.y >= box.y0 && p.y <= box.y1;
    if (!inside(a) && !inside(b) && !inside(c)) continue;
    out.push({
      obj: mc.gameObject.name, t,
      a: { x: H.round3(a.x), y: H.round3(a.y), z: H.round3(a.z) },
      b: { x: H.round3(b.x), y: H.round3(b.y), z: H.round3(b.z) },
      c: { x: H.round3(c.x), y: H.round3(c.y), z: H.round3(c.z) }
    });
    if (out.length > 60) break;
  }
  if (out.length > 60) break;
}
return { box, count: out.length, tris: out };
