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
const idx = readAcc(prim.indices);
const parent = new Array(pos.length).fill(0).map((_, i) => i);
function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
function union(a, b) { a = find(a); b = find(b); if (a !== b) parent[b] = a; }
for (let i = 0; i < idx.length; i += 3) { union(idx[i], idx[i + 1]); union(idx[i], idx[i + 2]); }
const comps = new Map();
for (let i = 0; i < pos.length; i++) { const r = find(i); if (!comps.has(r)) comps.set(r, []); comps.get(r).push(i); }
const ARM = { R: [[0.255,1.20,0.03],[0.278,1.095,0.035],[0.268,0.85,0.08],[0.262,0.71,0.10]], L: [[-0.255,1.20,0.03],[-0.292,1.095,0.032],[-0.3,0.85,0.08],[-0.296,0.70,0.095]] };
function armHits(minx,maxx,miny,maxy,minz,maxz,side){ let h=0; for(const [x,y,z] of ARM[side]){ if(minx-0.02<=x&&x<=maxx+0.02&&miny-0.02<=y&&y<=maxy+0.02&&minz-0.05<=z&&z<=maxz+0.05) h++; } return h; }
const rows = [];
for (const idxs of comps.values()) {
  const xs = idxs.map(i => pos[i][0]), ys = idxs.map(i => pos[i][1]), zs = idxs.map(i => pos[i][2]);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys), minz = Math.min(...zs), maxz = Math.max(...zs);
  const cx = (minx + maxx) / 2;
  let region;
  if (maxy > 1.78 && miny > 1.5 && maxz < 0.05) region = 'backpack';
  else if (miny > 1.45) region = 'head';
  else if (maxy > 1.70 && miny > 1.30 && Math.abs(cx) < 0.18 && minz > -0.12) region = 'head';
  else if ((maxy-miny)>0.05 && armHits(minx,maxx,miny,maxy,minz,maxz,cx>0?'R':'L')>=2) region = cx > 0 ? 'arm.R' : 'arm.L';
  else if (maxy < 1.02) region = 'legs';
  else if (maxz < -0.085 && maxy < 1.66 && miny > 0.85) region = 'backpack';
  else region = 'torso';
  rows.push({ n: idxs.length, region, min: [minx, miny, minz].map(v => +v.toFixed(3)), max: [maxx, maxy, maxz].map(v => +v.toFixed(3)) });
}
for (const reg of ['arm.R', 'arm.L']) {
  console.log('== ' + reg + ' ==');
  rows.filter(r => r.region === reg).sort((a, b) => b.n - a.n).forEach(r => console.log(`n=${r.n} min=(${r.min}) max=(${r.max})`));
}

