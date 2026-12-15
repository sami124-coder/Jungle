const fs = require('fs');
const p = 'wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb';
const b = fs.readFileSync(p);
const jsonLen = b.readUInt32LE(12);
const json = JSON.parse(b.slice(20, 20 + jsonLen).toString('utf8'));
const stats = {};
(json.meshes||[]).forEach(m=>m.primitives.forEach(pr=>{
  const pos=json.accessors[pr.attributes.POSITION];
  const idx=pr.indices!==undefined?json.accessors[pr.indices].count:0;
  const k = pr.material;
  stats[k]=stats[k]||{verts:0,tris:0};
  stats[k].verts+=pos.count; stats[k].tris+=idx/3;
}));
(json.materials||[]).forEach((m,i)=>{
  const s=stats[i]||{verts:0,tris:0};
  console.log(i, JSON.stringify(m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorFactor), 'metal', m.pbrMetallicRoughness&&m.pbrMetallicRoughness.metallicFactor, 'rough', m.pbrMetallicRoughness&&m.pbrMetallicRoughness.roughnessFactor, 'emissive', JSON.stringify(m.emissiveFactor), 'verts', s.verts, 'tris', s.tris);
});
