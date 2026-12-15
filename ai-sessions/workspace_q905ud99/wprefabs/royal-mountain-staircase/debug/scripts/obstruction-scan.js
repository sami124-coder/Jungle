const H = require('./helpers.js');
const UE = H.UE;
const mask = ~(1 << 8);
const out = [];
for (let z = 4.9; z >= 0.4; z -= 0.1) {
  const zz = Math.round(z * 100) / 100;
  let maxY = null, obj = null, hitZ = null;
  for (let y = 0.02; y <= 1.8; y += 0.02) {
    const hits = UE.Physics.RaycastAll(new UE.Vector3(1.93, y, zz + 0.45), new UE.Vector3(0, 0, -1), 0.5, mask);
    let best = null;
    for (let i = 0; i < hits.Length; i++) {
      const h = hits.get_Item(i);
      const n = h.collider.gameObject.name;
      if (n.startsWith('Player')) continue;
      if (best == null || h.point.z < best.z) best = h;
    }
    if (best != null) { maxY = y; obj = best.collider.gameObject.name; hitZ = best.point.z; }
  }
  const g = H.groundAt(1.93, zz);
  out.push({ z: zz, floor: g ? H.round3(g.y) : null, obstructionTop: maxY == null ? null : Math.round(maxY * 100) / 100, obj, hitZ: hitZ == null ? null : H.round3(hitZ) });
}
return { out };
