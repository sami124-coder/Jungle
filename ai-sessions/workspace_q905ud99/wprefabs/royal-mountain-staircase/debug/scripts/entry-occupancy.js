const H = require('./helpers.js');
const UE = H.UE;
const mask = ~(1 << 8);
const rows = [];
for (let y = 0.5; y >= -0.02; y -= 0.02) {
  let line = '';
  for (let z = 4.5; z <= 4.98; z += 0.02) {
    const cols = UE.Physics.OverlapSphere(new UE.Vector3(1.93, y, z), 0.012, mask);
    let solid = false, name = '';
    for (let i = 0; i < cols.Length; i++) {
      const n = cols.get_Item(i).gameObject.name;
      if (n.startsWith('Player') || n.startsWith('Preview')) continue;
      solid = true; name = n.slice(n.length - 2);
    }
    line += solid ? 'X' : '.';
  }
  rows.push({ y: Math.round(y * 100) / 100, line });
}
return { zRange: [4.5, 4.98], rows };
