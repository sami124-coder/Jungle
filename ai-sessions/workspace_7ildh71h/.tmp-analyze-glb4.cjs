const fs = require('fs');
const p = 'wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb';
const b = fs.readFileSync(p);
const jsonLen = b.readUInt32LE(12);
const json = JSON.parse(b.slice(20, 20 + jsonLen).toString('utf8'));
const rows=(json.bufferViews||[]).map((bv,i)=>({i,len:bv.byteLength,stride:bv.byteStride,target:bv.target}));
rows.sort((a,b)=>b.len-a.len);
console.log(rows.slice(0,15));
// per primitive: accessor counts and bufferView ids
(json.meshes||[]).forEach((m,mi)=>{
  const pr=m.primitives[0];
  const pA=json.accessors[pr.attributes.POSITION];
  const nA=json.accessors[pr.attributes.NORMAL];
  const uA=json.accessors[pr.attributes.TEXCOORD_0];
  if(mi<8) console.log(mi, 'pos',pA.count,pA.bufferView, 'nor',nA.count,nA.bufferView,'uv',uA.count,uA.bufferView, 'idx',pr.indices!==undefined?json.accessors[pr.indices].count:0, pr.indices!==undefined?json.accessors[pr.indices].bufferView:null);
});
