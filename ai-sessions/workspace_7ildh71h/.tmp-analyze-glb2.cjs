const fs = require('fs');
const p = 'wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb';
const b = fs.readFileSync(p);
const jsonLen = b.readUInt32LE(12);
const json = JSON.parse(b.slice(20, 20 + jsonLen).toString('utf8'));
let totalV=0,totalI=0;
const rows=[];
(json.meshes||[]).forEach((m,mi)=>{
  m.primitives.forEach((pr,pi)=>{
    const pos=json.accessors[pr.attributes.POSITION];
    const idx=pr.indices!==undefined?json.accessors[pr.indices].count:0;
    totalV+=pos.count; totalI+=idx;
    rows.push({mi,pi,verts:pos.count,tris:idx/3,mat:pr.material});
  });
});
console.log('total verts', totalV, 'total indices', totalI, 'tris', totalI/3);
rows.sort((a,b)=>b.verts-a.verts);
console.log(rows.slice(0,15));
