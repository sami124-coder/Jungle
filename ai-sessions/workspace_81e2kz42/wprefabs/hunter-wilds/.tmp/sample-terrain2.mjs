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
const mesh=json.meshes[0];const pos=rd(mesh.primitives[0].attributes.POSITION);const idx=rd(mesh.primitives[0].indices);
console.log("pos",pos.length/3,"idx",idx.length,"indicesType",A[mesh.primitives[0].indices].componentType);
function h(x,z){let best=-Infinity;for(let t=0;t<idx.length;t+=3){const i0=idx[t],i1=idx[t+1],i2=idx[t+2];
 const ax=pos[i0*3],ay=pos[i0*3+1],az=pos[i0*3+2],bx=pos[i1*3],by=pos[i1*3+1],bz=pos[i1*3+2],cx=pos[i2*3],cy=pos[i2*3+1],cz=pos[i2*3+2];
 const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)continue;
 const l1=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,l2=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,l3=1-l1-l2;
 if(l1>=-1e-6&&l2>=-1e-6&&l3>=-1e-6){const y=l1*ay+l2*by+l3*cy;if(y>best)best=y;}}
 return best;}
for(const [x,z] of [[0,0],[0,2],[2,0],[-2,0],[0,-2],[0,55],[5,45],[18,57],[10,10],[-10,-10],[30,30],[-30,30],[0,60],[0,-40]]) console.log(`h(${x},${z}) = ${h(x,z).toFixed(3)}`);
let ymin=Infinity,ymax=-Infinity;for(let k=1;k<pos.length;k+=3){ymin=Math.min(ymin,pos[k]);ymax=Math.max(ymax,pos[k]);}
console.log("y range",ymin.toFixed(2),ymax.toFixed(2));
