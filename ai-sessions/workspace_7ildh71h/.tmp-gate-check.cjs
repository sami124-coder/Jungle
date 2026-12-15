const fs=require('fs');
const p='wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb';
const b=fs.readFileSync(p); const jl=b.readUInt32LE(12);
const j=JSON.parse(b.slice(20,20+jl).toString('utf8'));
const byName={};
(j.nodes||[]).forEach((n,i)=>{ byName[n.name||('node'+i)]=({i,n}); });
function dump(name, depth=0){
  const item=byName[name]; if(!item) { console.log('MISSING', name); return; }
  const {i,n}=item;
  console.log(' '.repeat(depth*2)+`${name} idx=${i} mesh=${n.mesh} t=${JSON.stringify(n.translation)} r=${JSON.stringify(n.rotation)} s=${JSON.stringify(n.scale)} children=${(n.children||[]).length}`);
  (n.children||[]).slice(0,8).forEach(ci=>dumpByName(ci, depth+1));
}
function dumpByName(i, depth){
  const n=j.nodes[i]; console.log(' '.repeat(depth*2)+`${n.name||i} idx=${i} mesh=${n.mesh} t=${JSON.stringify(n.translation)} r=${JSON.stringify(n.rotation)} children=${(n.children||[]).length}`);
  (n.children||[]).slice(0,6).forEach(ci=>dumpByName(ci, depth+1));
}
console.log('root scene nodes:', j.scenes[j.scene||0].nodes.map(i=>j.nodes[i].name));
const gate = (j.nodes||[]).find(n=>n.name==='GateDoors');
if (gate) dump('GateDoors'); else console.log('no GateDoors');
const names=(j.nodes||[]).map(n=>n.name).filter(n=>n&&(n.includes('Pivot')||n.includes('Leaf')||n.includes('Gate')||n.includes('Door')));
console.log('door nodes:', names.slice(0,40));
