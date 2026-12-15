const fs = require('fs');
const buf = fs.readFileSync(process.argv[2]);
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
const bin = buf.slice(20 + jsonLen + 8);
function acc(i) {
  const a = gltf.accessors[i], bv = gltf.bufferViews[a.bufferView];
  const cs = 4, n = 3, stride = bv.byteStride || cs * n, off = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const out = [];
  for (let k = 0; k < a.count; k++) out.push([bin.readFloatLE(off + k * stride), bin.readFloatLE(off + k * stride + 4), bin.readFloatLE(off + k * stride + 8)]);
  return out;
}
const V = acc(gltf.meshes[0].primitives[0].attributes.POSITION);
function stats(filter) {
  const s = V.filter(filter);
  if (!s.length) return null;
  const mean = (i) => s.reduce((t, v) => t + v[i], 0) / s.length;
  const rng = (i) => [Math.min(...s.map(v => v[i])), Math.max(...s.map(v => v[i]))].map(v => v.toFixed(3));
  return { n: s.length, x: mean(0).toFixed(3), z: mean(2).toFixed(3), xr: rng(0), zr: rng(2) };
}
console.log('== RIGHT arm (x>0.22), y 0.6..1.45 ==');
for (let y = 0.6; y < 1.45; y += 0.05) {
  const s = stats(v => v[0] > 0.22 && v[1] >= y && v[1] < y + 0.05);
  if (s) console.log(`y ${y.toFixed(2)} n=${s.n} mean=(${s.x},${s.z}) x[${s.xr}] z[${s.zr}]`);
}
console.log('\n== LEFT arm (x<-0.22), y 0.6..1.45 ==');
for (let y = 0.6; y < 1.45; y += 0.05) {
  const s = stats(v => v[0] < -0.22 && v[1] >= y && v[1] < y + 0.05);
  if (s) console.log(`y ${y.toFixed(2)} n=${s.n} mean=(${s.x},${s.z}) x[${s.xr}] z[${s.zr}]`);
}
console.log('\n== legs: right x>0.02 body lower ==');
for (let y = 0.1; y < 0.95; y += 0.05) {
  const s = stats(v => v[0] > 0.015 && v[1] >= y && v[1] < y + 0.05);
  if (s) console.log(`y ${y.toFixed(2)} n=${s.n} meanX=${s.x} z=[${s.zr}] x=[${s.xr}]`);
}
console.log('\n== legs: left x<-0.02 body lower ==');
for (let y = 0.1; y < 0.95; y += 0.05) {
  const s = stats(v => v[0] < -0.015 && v[1] >= y && v[1] < y + 0.05);
  if (s) console.log(`y ${y.toFixed(2)} n=${s.n} meanX=${s.x} z=[${s.zr}] x=[${s.xr}]`);
}
console.log('\n== torso depth by height (|x|<0.2) ==');
for (let y = 0.9; y < 1.55; y += 0.05) {
  const s = stats(v => Math.abs(v[0]) < 0.2 && v[1] >= y && v[1] < y + 0.05);
  if (s) console.log(`y ${y.toFixed(2)} n=${s.n} z=[${s.zr}] x=[${s.xr}]`);
}
console.log('\n== head (y>1.55) ==');
for (let y = 1.55; y < 1.9; y += 0.03) {
  const s = stats(v => v[1] >= y && v[1] < y + 0.03);
  if (s) console.log(`y ${y.toFixed(2)} n=${s.n} x=[${s.xr}] z=[${s.zr}]`);
}
