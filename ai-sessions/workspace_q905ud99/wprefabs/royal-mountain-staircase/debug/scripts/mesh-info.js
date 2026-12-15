const H = require('./helpers.js');
const UE = H.UE;
const root = UE.GameObject.Find('previewGameRoot');
const cols = root.GetComponentsInChildren(puer.$typeof(UE.MeshCollider));
const out = [];
for (let i = 0; i < cols.Length; i++) {
  const mc = cols.get_Item(i);
  const m = mc.sharedMesh;
  const t = mc.transform;
  const bb = m.bounds;
  const v = m.vertices;
  const isArr = Array.isArray(v);
  const len = isArr ? v.length : v.Length;
  const v0 = isArr ? v[0] : v.get_Item(0);
  const v1 = isArr ? v[Math.floor(len / 2)] : v.get_Item(Math.floor(len / 2));
  out.push({
    obj: mc.gameObject.name,
    localBounds: { center: { x: H.round3(bb.center.x), y: H.round3(bb.center.y), z: H.round3(bb.center.z) }, size: { x: H.round3(bb.size.x), y: H.round3(bb.size.y), z: H.round3(bb.size.z) } },
    tPos: { x: H.round3(t.position.x), y: H.round3(t.position.y), z: H.round3(t.position.z) },
    tScale: { x: H.round3(t.lossyScale.x), y: H.round3(t.lossyScale.y), z: H.round3(t.lossyScale.z) },
    isArr,
    v0: { x: H.round3(v0.x), y: H.round3(v0.y), z: H.round3(v0.z) },
    vMid: { x: H.round3(v1.x), y: H.round3(v1.y), z: H.round3(v1.z) }
  });
}
return { out };
