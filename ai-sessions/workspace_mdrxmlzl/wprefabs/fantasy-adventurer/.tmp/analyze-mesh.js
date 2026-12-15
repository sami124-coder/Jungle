// è¯»å– GLB ç½‘æ ¼é¡¶ç‚¹ï¼Œè¾“å‡ºæ•´ä½“å°ºå¯¸ä¸Žåˆ†å±‚æˆªé¢ï¼Œè¾…åŠ©ç¡®å®šäººå½¢å…³èŠ‚ä½ç½®
const fs = require('fs');
const path = process.argv[2];
const buf = fs.readFileSync(path);
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
const binStart = 20 + jsonLen + 8;
const bin = buf.slice(binStart);

function accessorData(idx) {
  const acc = gltf.accessors[idx];
  const bv = gltf.bufferViews[acc.bufferView];
  const compSize = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[acc.componentType];
  const numComp = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type];
  const stride = bv.byteStride || compSize * numComp;
  const offset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const out = [];
  for (let i = 0; i < acc.count; i++) {
    const row = [];
    for (let c = 0; c < numComp; c++) {
      const p = offset + i * stride + c * compSize;
      row.push(acc.componentType === 5126 ? bin.readFloatLE(p) : bin.readUInt16LE(p));
    }
    out.push(row);
  }
  return out;
}

function mul(a, b) {
  const r = new Array(16).fill(0);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[i * 4 + k] * b[k * 4 + j];
  return r;
}
function trs(n) {
  let m = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  if (n.matrix) return n.matrix;
  const t = n.translation || [0,0,0], r = n.rotation || [0,0,0,1], s = n.scale || [1,1,1];
  const [x,y,z,w] = r;
  const rm = [
    1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w), 0,
    2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w), 0,
    2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y), 0,
    0,0,0,1
  ];
  const sm = [s[0],0,0,0, 0,s[1],0,0, 0,0,s[2],0, 0,0,0,1];
  const tm = [1,0,0,t[0], 0,1,0,t[1], 0,0,1,t[2], 0,0,0,1];
  return mul(tm, mul(rm, sm));
}
function apply(m, v) {
  return [
    m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],
    m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],
    m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14],
  ];
}

const verts = [];
const scene = gltf.scenes[gltf.scene ?? 0];
const stack = scene.nodes.map(i => ({ i, m: [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1] }));
while (stack.length) {
  const { i, m } = stack.pop();
  const node = gltf.nodes[i];
  const world = mul(m, trs(node));
  if (node.mesh !== undefined) {
    for (const prim of gltf.meshes[node.mesh].primitives) {
      const pos = accessorData(prim.attributes.POSITION);
      for (const p of pos) verts.push(apply(world, p));
    }
  }
  for (const c of node.children || []) stack.push({ i: c, m: world });
}

let min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
for (const v of verts) for (let k=0;k<3;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k]);}
console.log('æ€»é¡¶ç‚¹', verts.length);
console.log('åŒ…å›´ç›’ min', min.map(v=>v.toFixed(3)), 'max', max.map(v=>v.toFixed(3)));
console.log('å°ºå¯¸', [0,1,2].map(k=>(max[k]-min[k]).toFixed(3)));
console.log('\né«˜åº¦ | é¡¶ç‚¹æ•° | XèŒƒå›´ | ZèŒƒå›´ | è¯´æ˜Ž');
const step = 0.05;
for (let y = min[1]; y < max[1]; y += step) {
  const slice = verts.filter(v => v[1] >= y && v[1] < y + step);
  if (!slice.length) continue;
  const xs = slice.map(v=>v[0]), zs = slice.map(v=>v[2]);
  console.log(`${y.toFixed(2)}-${(y+step).toFixed(2)} | ${String(slice.length).padStart(5)} | ${Math.min(...xs).toFixed(3)}..${Math.max(...xs).toFixed(3)} | ${Math.min(...zs).toFixed(3)}..${Math.max(...zs).toFixed(3)}`);
}
console.log('\nè¿‘è„šéƒ¨Y<0.35çš„å·¦å³ç°‡ï¼ˆx>0 / x<0ï¼‰');
for (const y of [0.05,0.1,0.2,0.3]) {
  const slice = verts.filter(v=>v[1]>=y-0.02&&v[1]<y+0.02);
  const L = slice.filter(v=>v[0]>0.02), R = slice.filter(v=>v[0]<-0.02);
  const avg = (a,i)=>a.length? (a.reduce((s,v)=>s+v[i],0)/a.length).toFixed(3):'-';
  console.log(`y=${y} å·¦Xå‡å€¼ ${avg(L,0)} å³Xå‡å€¼ ${avg(R,0)} å·¦Zå‡å€¼ ${avg(L,2)} å³Zå‡å€¼ ${avg(R,2)}`);
}
