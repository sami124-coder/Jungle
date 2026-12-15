import fs from "node:fs";
const p = "wprefabs/hunter-wilds/assets/maps/map-hunter-wilds/package/map.glb";
const buf = fs.readFileSync(p);
const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.toString("utf8",20,20+jsonLen));
const nodes = json.nodes ?? [];
const meshes = json.meshes ?? [];
const accessors = json.accessors ?? [];
function mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
function trs(n){
  if(n.matrix) return n.matrix;
  const t=n.translation??[0,0,0], q=n.rotation??[0,0,0,1], s=n.scale??[1,1,1];
  const [x,y,z,w]=q; const x2=x+x,y2=y+y,z2=z+z; const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2;
  return [(1-(yy+zz))*s[0],(xy+wz)*s[0],(xz-wy)*s[0],0,(xy-wz)*s[1],(1-(xx+zz))*s[1],(yz+wx)*s[1],0,(xz+wy)*s[2],(yz-wx)*s[2],(1-(xx+yy))*s[2],0,t[0],t[1],t[2],1];
}
function xf(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];}
const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
function walk(i,parent){
  const n=nodes[i]; const m=mul(parent,trs(n));
  if(n.mesh!==undefined){ for(const prim of meshes[n.mesh].primitives){ const a=accessors[prim.attributes.POSITION]; if(!a?.min) continue; for(const cx of [a.min[0],a.max[0]])for(const cy of [a.min[1],a.max[1]])for(const cz of [a.min[2],a.max[2]]){const p=xf(m,[cx,cy,cz]);for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k]);}}}}
  for(const c of n.children??[]) walk(c,m);
}
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
for(const s of json.scenes[json.scene??0].nodes) walk(s,I);
console.log("bounds min",min.map(v=>v.toFixed(3)),"max",max.map(v=>v.toFixed(3)));
console.log("size",max.map((v,i)=>(v-min[i]).toFixed(3)));
function dump(i,d){const n=nodes[i];console.log(" ".repeat(d)+JSON.stringify(n.name),"T",JSON.stringify(n.translation??null),"R",JSON.stringify(n.rotation??null),"S",JSON.stringify(n.scale??null),"M",n.matrix?"matrix":"");for(const c of n.children??[]) dump(c,d+2);}
for(const s of json.scenes[json.scene??0].nodes) dump(s,0);
