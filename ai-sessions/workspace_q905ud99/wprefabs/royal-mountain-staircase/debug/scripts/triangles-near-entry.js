const H = require('./helpers.js');
const { UE } = H;

function arrLen(a) { return Array.isArray(a) ? a.length : a.Length; }
function arrGet(a, i) { return Array.isArray(a) ? a[i] : a.get_Item(i); }

const root = UE.GameObject.Find('previewGameRoot');
const colliders = root.GetComponentsInChildren(puer.$typeof(UE.MeshCollider));
const report = [];
for (let ci = 0; ci < colliders.Length; ci++) {
  const mc = colliders.get_Item(ci);
  const mesh = mc.sharedMesh;
  if (mesh == null) { report.push({ obj: mc.gameObject.name, mesh: null }); continue; }
  const verts = mesh.vertices;
  const tris = mesh.triangles;
  const nv = arrLen(verts);
  const nt = arrLen(tris) / 3;
  const tr = mc.transform;
  const out = [];
  let candidates = 0;
  const hitBox = { x0: 1.65, x1: 2.2, z0: 4.35, z1: 4.9, y0: -0.3, y1: 1.2 };
  for (let t = 0; t < nt; t++) {
    const i0 = arrGet(tris, t * 3), i1 = arrGet(tris, t * 3 + 1), i2 = arrGet(tris, t * 3 + 2);
    const a = tr.TransformPoint(arrGet(verts, i0));
    const b = tr.TransformPoint(arrGet(verts, i1));
    const c = tr.TransformPoint(arrGet(verts, i2));
    const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3, cz = (a.z + b.z + c.z) / 3;
    if (cx < hitBox.x0 || cx > hitBox.x1 || cz < hitBox.z0 || cz > hitBox.z1 || cy < hitBox.y0 || cy > hitBox.y1) continue;
    candidates++;
    // normal
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
    const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    if (out.length < 60) out.push({
      c: { x: H.round3(cx), y: H.round3(cy), z: H.round3(cz) },
      n: { x: Math.round(nx / len * 100) / 100, y: Math.round(ny / len * 100) / 100, z: Math.round(nz / len * 100) / 100 },
      area: Math.round(len / 2 * 100000) / 100000
    });
  }
  report.push({ obj: mc.gameObject.name, verts: nv, tris: nt, candidates, sample: out });
}
return { box: { x: [1.65, 2.2], z: [4.35, 4.9], y: [-0.3, 1.2] }, report };
