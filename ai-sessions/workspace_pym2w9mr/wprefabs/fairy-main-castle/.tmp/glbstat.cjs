const fs = require('fs');
const buf = fs.readFileSync('wprefabs/fairy-main-castle/assets/models/model-main-castle/package/model.glb');
const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
let tris = 0, verts = 0;
const perMesh = [];
(json.meshes||[]).forEach((m) => {
  m.primitives.forEach((p) => {
    const posAcc = json.accessors[p.attributes.POSITION];
    const idxAcc = p.indices !== undefined ? json.accessors[p.indices] : null;
    verts += posAcc.count;
    const t = idxAcc ? idxAcc.count / 3 : posAcc.count / 3;
    tris += t;
    perMesh.push({ name: m.name, v: posAcc.count, t });
  });
});
console.log('nodes', (json.nodes||[]).length, 'meshes', (json.meshes||[]).length, 'verts', verts, 'tris', tris);
perMesh.sort((a,b)=>b.v-a.v).slice(0,25).forEach(x=>console.log(x.name, 'v='+x.v, 't='+x.t));
