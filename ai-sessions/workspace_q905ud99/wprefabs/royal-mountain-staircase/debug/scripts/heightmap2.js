const H = require('./helpers.js');
const { UE } = H;
const mask = ~(1 << 8);

const step = 0.2;
const x0 = -3.2, x1 = 3.2, z0 = -3.6, z1 = 5.0;
const heights = [];
for (let z = z1; z >= z0; z -= step) {
  const row = [];
  for (let x = x0; x <= x1; x += step) {
    const hits = UE.Physics.RaycastAll(new UE.Vector3(x, 10, z), new UE.Vector3(0, -1, 0), 12, mask);
    let best = null;
    for (let i = 0; i < hits.Length; i++) {
      const hh = hits.get_Item(i);
      if (hh.collider.gameObject.name.startsWith('Preview')) continue;
      if (best == null || hh.point.y > best) best = hh.point.y;
    }
    row.push(best);
  }
  heights.push({ z: H.round3(z), row });
}
const band = (y) => {
  if (y == null) return '.';
  if (y > 4.5) return 'R';
  const i = Math.min(17, Math.floor(y / 0.25));
  return 'abcdefghijklmnopqr'[i];
};
const rows = heights.map((r) => ({ z: r.z, line: r.row.map(band).join('') }));
// Also report vertical profile of the walkway region at x=1.93 with 0.5 z spacing
const col = [];
for (let z = 5.0; z >= -2.0; z -= 0.5) {
  const idx = heights.find((r) => Math.abs(r.z - H.round3(z)) < 0.01);
  col.push({ z: H.round3(z), y: idx ? H.round3(idx.row[Math.round((1.93 - x0) / step)]) : null });
}
return { legend: 'a=0-.25 b=.25-.5 c=.5-.75 d=.75-1 e=1-1.25 f=1.25-1.5 g=1.5-1.75 h=1.75-2 i=2-2.25 j=2.25-2.5 k=2.5-2.75 l=2.75-3 m=3-3.25 n=3.25-3.5 o=3.5-3.75 p=3.75-4 q=4-4.25 r=4.25-4.5 R>4.5 .=none', rows, xOfColumn: (i) => -3.2 + i * 0.2, walkwayProfileX193: col };
