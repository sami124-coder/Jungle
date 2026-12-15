import fs from "node:fs";
const p="wprefabs/hunter-wilds/assets/maps/map-hunter-wilds/package/map.glb";
const buf=fs.readFileSync(p);
const jsonLen=buf.readUInt32LE(12);
const json=JSON.parse(buf.toString("utf8",20,20+jsonLen));
let off=20+jsonLen; const binLen=buf.readUInt32LE(off); const binType=buf.toString("ascii",off+4,off+8); const binStart=off+8;
const accessors=json.accessors, views=json.bufferViews, meshes=json.meshes, nodes=json.nodes;
const byName=new Map(nodes.map(n=>[n.name,n]));
function readPos(prim){
  const a=accessors[prim.attributes.POSITION];
  const bv=views[a.bufferView];
  const stride=bv.byteStride??12;
  const base=binStart+(bv.byteOffset??0)+(a.byteOffset??0);
  const out=[];
  for(let i=0;i<a.count;i++){
    const o=base+i*stride;
    out.push([buf.readFloatLE(o),buf.readFloatLE(o+4),buf.readFloatLE(o+8)]);
  }
  return out;
}
for(const name of ["tree-trunks","rock-formations"]){
  const n=byName.get(name); const prim=meshes[n.mesh].primitives[0]; const pos=readPos(prim);
  let minO=Infinity,minP=Infinity,minOy=Infinity,minPy=Infinity,worstO=null,worstP=null,below=0;
  for(const [x,y,z] of pos){
    const dO=Math.hypot(x,z), dP=Math.hypot(x-0,z-55);
    if(dO<minO){minO=dO;minOy=y;worstO=[x,y,z];}
    if(dP<minP){minP=dP;minPy=y;worstP=[x,y,z];}
  }
  console.log(name,"verts",pos.length,"minDistOrigin",minO.toFixed(3),"at",worstO,"minDistPatrol",minP.toFixed(3),"at",worstP);
}
// terrain NaN / height range using accessor min/max
const tn=byName.get("terrain"); const ta=accessors[meshes[tn.mesh].primitives[0].attributes.POSITION];
console.log("terrain accessor count",ta.count,"min",ta.min,"max",ta.max);
