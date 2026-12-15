const fs = require('fs');
const buf = fs.readFileSync('wprefabs/fairy-main-castle/assets/models/model-main-castle/package/model.glb');
const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
const bvs = json.bufferViews.map((b,i)=>({i,off:b.byteOffset||0,len:b.byteLength,target:b.target}));
bvs.sort((a,b)=>b.len-a.len);
console.log(bvs.slice(0,12));
// accessors referencing largest bv
const byBv = {};
(json.accessors||[]).forEach(a=>{ byBv[a.bufferView] = byBv[a.bufferView]||[]; byBv[a.bufferView].push(a); });
bvs.slice(0,6).forEach(b=>{
  const as = byBv[b.i]||[];
  console.log('bv',b.i,'len',b.len,'accessors', as.map(a=>`${a.componentType}/${a.type} count=${a.count} bvLen=${json.bufferViews[a.bufferView].byteLength}`));
});
