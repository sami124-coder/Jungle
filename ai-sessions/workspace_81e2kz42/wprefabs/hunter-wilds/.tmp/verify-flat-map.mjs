import fs from "node:fs";
const p="wprefabs/hunter-wilds/assets/maps/map-hunter-wilds/package/map.glb";
const buf=fs.readFileSync(p);const jsonLen=buf.readUInt32LE(12);const json=JSON.parse(buf.toString("utf8",20,20+jsonLen));
let off=20+jsonLen;const binLen=buf.readUInt32LE(off);const bin=buf.subarray(off+8,off+8+binLen);
const A=json.accessors,B=json.bufferViews;
function rd(i){const a=A[i],bv=B[a.bufferView],base=(bv.byteOffset??0)+(a.byteOffset??0);const comps={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
 if(a.componentType===5126){const out=new Float32Array(a.count*comps);const st=bv.byteStride??comps*4;for(let k=0;k<a.count;k++)for(let c=0;c<comps;c++)out[k*comps+c]=bin.readFloatLE(base+k*st+c*4);return out;}
 if(a.componentType===5123){const out=new Uint16Array(a.count);for(let k=0;k<a.count;k++)out[k]=bin.readUInt16LE(base+k*2);return out;}
 if(a.componentType===5125){const out=new Uint32Array(a.count);for(let k=0;k<a.count;k++)out[k]=bin.readUInt32LE(base+k*4);return out;}
 throw new Error("comp");}
const prim=json.meshes[0].primitives[0];const pos=rd(prim.attributes.POSITION);const col=prim.attributes.COLOR_0!==undefined?rd(prim.attributes.COLOR_0):null;const idx=rd(prim.indices);
let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,minY=Infinity,maxY=-Infinity,nonZeroY=0;
for(let i=0;i<pos.length;i+=3){const x=pos[i],y=pos[i+1],z=pos[i+2];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);if(Math.abs(y)>1e-6)nonZeroY++;}
console.log("vertices",pos.length/3,"triangles",idx.length/3,"indices",idx.length);
console.log("bounds x",minX.toFixed(3),maxX.toFixed(3),"y",minY.toFixed(6),maxY.toFixed(6),"z",minZ.toFixed(3),maxZ.toFixed(3));
console.log("nonZeroYVertices",nonZeroY,"hasVertexColors",!!col,"colorComponents",col?col.length/(pos.length/3):0);
console.log("size",(maxX-minX).toFixed(1),"x",(maxZ-minZ).toFixed(1),"m");
