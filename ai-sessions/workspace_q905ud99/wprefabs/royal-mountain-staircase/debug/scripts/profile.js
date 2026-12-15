const UE = CS.UnityEngine;
const PHYS = UE.Physics;
const mask = ~(1 << 8);

function groundAt(x, z, fromY = 8) {
  const origin = new UE.Vector3(x, fromY, z);
  const down = new UE.Vector3(0, -1, 0);
  const hits = PHYS.RaycastAll(origin, down, fromY + 2, mask);
  let best = null;
  for (let i = 0; i < hits.Length; i++) {
    const h = hits.get_Item(i);
    if (h.collider.gameObject.name.startsWith('__optimized')) {
      if (best == null || h.point.y > best.y) best = { y: h.point.y, obj: h.collider.gameObject.name };
    }
  }
  if (best == null) {
    // fall back: any hit
    for (let i = 0; i < hits.Length; i++) {
      const h = hits.get_Item(i);
      if (best == null || h.point.y > best.y) best = { y: h.point.y, obj: h.collider.gameObject.name };
    }
  }
  return best;
}

const profile = {};
for (const x of [-1.92, -1.0, 0.03, 1.0, 1.93, 2.6]) {
  const line = [];
  for (let z = 5.0; z >= -3.2; z -= 0.1) {
    const g = groundAt(x, Math.round(z * 1000) / 1000);
    line.push({ z: Math.round(z * 100) / 100, y: g ? Math.round(g.y * 1000) / 1000 : null });
  }
  profile[String(x)] = line;
}
return { profile };
