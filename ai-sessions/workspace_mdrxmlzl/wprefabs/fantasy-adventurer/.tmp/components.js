const fs = require('fs');
const buf = fs.readFileSync(process.argv[2]);
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
const bin = buf.slice(20 + jsonLen + 8);
function readAcc(i) {
  const a = gltf.accessors[i], bv = gltf.bufferViews[a.bufferView];
  const compSize = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
  const stride = bv.byteStride || compSize * n;
  const off = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const out = [];
  for (let k = 0; k < a.count; k++) {
    const row = [];
    for (let c = 0; c < n; c++) {
      const p = off + k * stride + c * compSize;
      row.push(a.componentType === 5126 ? bin.readFloatLE(p) : (compSize === 2 ? bin.readUInt16LE(p) : bin.readUInt32LE(p)));
    }
    out.push(n === 1 ? row[0] : row);
  }
  return out;
}
const prim = gltf.meshes[0].primitives[0];
const pos = readAcc(prim.attributes.POSITION);
const idx = prim.indices !== undefined ? readAcc(prim.indices) : null;
const parent = new Array(pos.length).fill(0).map((_, i) => i);
function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
function union(a, b) { a = find(a); b = find(b); if (a !== b) parent[b] = a; }
if (idx) {
  for (let i = 0; i < idx.length; i += 3) { union(idx[i], idx[i + 1]); union(idx[i], idx[i + 2]); }
} else {
  console.log('no indices');
}
const comps = new Map();
for (let i = 0; i < pos.length; i++) {
  const r = find(i);
  if (!comps.has(r)) comps.set(r, []);
  comps.get(r).push(i);
}
const list = [...comps.values()].map((idxs) => {
  const xs = idxs.map(i => pos[i][0]), ys = idxs.map(i => pos[i][1]), zs = idxs.map(i => pos[i][2]);
  const min = [Math.min(...xs), Math.min(...ys), Math.min(...zs)];
  const max = [Math.max(...xs), Math.max(...ys), Math.max(...zs)];
  return { n: idxs.length, min: min.map(v => +v.toFixed(3)), max: max.map(v => +v.toFixed(3)), center: [(min[0]+max[0])/2, (min[1]+max[1])/2, (min[2]+max[2])/2].map(v => +v.toFixed(3)), idxs };
}).sort((a, b) => b.n - a.n);
console.log('components', list.length);
list.slice(0, 40).forEach((c, i) => console.log(`#${i} n=${c.n} min=(${c.min}) max=(${c.max}) center=(${c.center})`));
