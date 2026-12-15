const H = require('./helpers.js');
const UE = H.UE;
const root = UE.GameObject.Find('previewGameRoot');
const cols = root.GetComponentsInChildren(puer.$typeof(UE.MeshCollider));
const mc = cols.get_Item(0);
const mesh = mc.sharedMesh;
const verts = mesh.vertices;
const tris = mesh.triangles;
const isArrV = Array.isArray(verts);
const isArrT = Array.isArray(tris);
const lenV = isArrV ? verts.length : verts.Length;
const lenT = isArrT ? tris.length : tris.Length;
const tv = [];
for (let i = 0; i < 9; i++) tv.push(isArrT ? tris[i] : tris.get_Item(i));
const sample = [];
for (let t = 0; t < 5; t++) {
  const i0 = isArrT ? tris[t * 3] : tris.get_Item(t * 3);
  const i1 = isArrT ? tris[t * 3 + 1] : tris.get_Item(t * 3 + 1);
  const i2 = isArrT ? tris[t * 3 + 2] : tris.get_Item(t * 3 + 2);
  const a = isArrV ? verts[i0] : verts.get_Item(i0);
  const b = isArrV ? verts[i1] : verts.get_Item(i1);
  const c = isArrV ? verts[i2] : verts.get_Item(i2);
  sample.push({ i0, i1, i2, a: { x: a.x, y: a.y, z: a.z }, b: { x: b.x, y: b.y, z: b.z }, c: { x: c.x, y: c.y, z: c.z } });
}
// centroid range over first 200 triangles
let minY = 999, maxY = -999, minX = 999, maxX = -999, minZ = 999, maxZ = -999;
for (let t = 0; t < 200; t++) {
  const i0 = isArrT ? tris[t * 3] : tris.get_Item(t * 3);
  const a = isArrV ? verts[i0] : verts.get_Item(i0);
  if (!a) continue;
  minY = Math.min(minY, a.y); maxY = Math.max(maxY, a.y);
  minX = Math.min(minX, a.x); maxX = Math.max(maxX, a.x);
  minZ = Math.min(minZ, a.z); maxZ = Math.max(maxZ, a.z);
}
return { isArrV, isArrT, lenV, lenT, tv, sample, range: { minX, maxX, minY, maxY, minZ, maxZ }, trisType: tris ? tris.constructor && tris.constructor.name : null };
