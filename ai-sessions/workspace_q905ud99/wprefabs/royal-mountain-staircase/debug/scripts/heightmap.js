const H = require('./helpers.js');
const { UE } = H;
const mask = ~(1 << 8);

// Height map of the topmost non-preview collider surface, coarse ASCII.
const step = 0.2;
const x0 = -3.2, x1 = 3.2, z0 = -4.4, z1 = 5.2;
const rows = [];
for (let z = z1; z >= z0; z -= step) {
  let line = '';
  for (let x = x0; x <= x1; x += step) {
    const hits = UE.Physics.RaycastAll(new UE.Vector3(x, 10, z), new UE.Vector3(0, -1, 0), 12, mask);
    let best = null;
    for (let i = 0; i < hits.Length; i++) {
      const hh = hits.get_Item(i);
      if (hh.collider.gameObject.name.startsWith('Preview')) continue;
      if (best == null || hh.point.y > best) best = hh.point.y;
    }
    if (best == null) { line += '.'; continue; }
    const d = Math.round(best * 10);
    line += d >= 36 ? '#' : d >= 30 ? '9' : String(Math.max(0, d) % 10);
  }
  rows.push({ z: H.round3(z), line });
}
return { legend: '.#=no model, digit = surface height in dm (mod 10), # >= 3.6m', rows };
