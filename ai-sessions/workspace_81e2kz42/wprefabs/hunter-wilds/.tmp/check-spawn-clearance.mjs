import fs from "node:fs";
const p="wprefabs/hunter-wilds/assets/maps/map-hunter-wilds/package/map.glb";
const buf=fs.readFileSync(p);const jsonLen=buf.readUInt32LE(12);const json=JSON.parse(buf.toString("utf8",20,20+jsonLen));
let off=20+jsonLen;const binLen=buf.readUInt32LE(off);const bin=buf.subarray(off+8,off+8+binLen);
const A=json.accessors,B=json.bufferViews;
function rd(i){const a=A[i],bv=B[a.bufferView],base=(bv.byteOffset??0)+(a.byteOffset??0);
 const comps={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
 if(a.componentType===5126){const out=new Float32Array(a.count*comps);const st=bv.byteStride??comps*4;for(let k=0;k<a.count;k++)for(let c=0;c<comps;c++)out[k*comps+c]=bin.readFloatLE(base+k*st+c*4);return out;}
 if(a.componentType===5123){const out=new Uint16Array(a.count);for(let k=0;k<a.count;k++)out[k]=bin.readUInt16LE(base+k*2);return out;}
 if(a.componentType===5125){const out=new Uint32Array(a.count);for(let k=0;k<a.count;k++)out[k]=bin.readUInt32LE(base+k*4);return out;}
 throw new Error("comp "+a.componentType);}
const meshes=json.meshes;
function meshData(mi){const pr=meshes[mi].primitives[0];return {pos:rd(pr.attributes.POSITION),idx:pr.indices!==undefined?rd(pr.indices):null};}
// meshes: 0 terrain, 3 trunks, 6 rocks
const regions=[{name:"terrain",mi:0},{name:"trunks",mi:3},{name:"rocks",mi:6}];
function stats(name,{pos,idx}){
  const count=idx?idx.length:pos.length/3;let near=[];
  let minDist=Infinity, minInfo=null;
  for(let t=0;t<count;t+=3){
    const ids=idx?[idx[t],idx[t+1],idx[t+2]]:[t,t+1,t+2];
    let verts=ids.map(i=>[pos[i*3],pos[i*3+1],pos[i*3+2]]);
    let ymax=-Infinity;for(const v of verts) ymax=Math.max(ymax,v[1]);
    // closest point to origin among triangle vertices (xz)
    for(const v of verts){const d=Math.hypot(v[0],v[2]);if(d<minDist){minDist=d;minInfo=[v[0].toFixed(2),v[1].toFixed(2),v[2].toFixed(2)];}}
    // triangle containing origin in xz
    const [a,b,c]=verts;
    const d0=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
    if(Math.abs(d0)>1e-9){
      const l1=((b[2]-c[2])*(0-c[0])+(c[0]-b[0])*(0-c[2]))/d0;
      const l2=((c[2]-a[2])*(0-c[0])+(a[0]-c[0])*(0-c[2]))/d0;
      const l3=1-l1-l2;
      if(l1>=0&&l2>=0&&l3>=0){const y=l1*a[1]+l2*b[1]+l3*c[1];near.push({y:+y.toFixed(2),tri:verts.map(v=>v.map(x=>+x.toFixed(2)))});}
    }
  }
  near.sort((p,q)=>q.y-p.y);
  console.log(name,"verts",pos.length/3,"minDistXZ",minDist.toFixed(2),"nearestVert",minInfo,"trisContainingOrigin",near.length, near.slice(0,3).map(n=>n.y));
}
for(const r of regions) stats(r.name,meshData(r.mi));
// count triangles whose XZ bbox intersects circle r=1.2 around origin and y in [-1,3]
for(const r of regions.slice(1)){
  const {pos,idx}=meshData(r.mi);const count=idx?idx.length:pos.length/3;let hit=0;let ymax=-Infinity;
  for(let t=0;t<count;t+=3){const ids=idx?[idx[t],idx[t+1],idx[t+2]]:[t,t+1,t+2];
    let inC=false,ym=-Infinity;
    for(const i of ids){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];if(Math.hypot(x,z)<=1.2){inC=true;}ym=Math.max(ym,y);}
    if(inC){hit++;ymax=Math.max(ymax,ym);}}
  console.log(r.name,"trisNearOrigin(1.2m)",hit,"maxY",ymax.toFixed(2));
}
