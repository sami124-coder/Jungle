import fs from "node:fs";
const p = "wprefabs/hunter-wilds/assets/maps/map-hunter-wilds/package/map.glb";
const buf = fs.readFileSync(p);
const magic = buf.toString("ascii",0,4);
const version = buf.readUInt32LE(4);
const total = buf.readUInt32LE(8);
const jsonLen = buf.readUInt32LE(12);
const jsonType = buf.toString("ascii",16,20);
const json = JSON.parse(buf.toString("utf8",20,20+jsonLen));
console.log("magic",magic,"version",version,"bytes",total,"jsonType",jsonType);
console.log("nodes",json.nodes?.length,"meshes",json.meshes?.length,"materials",json.materials?.length,"images",json.images?.length,"textures",json.textures?.length);
for (const n of json.nodes ?? []) {
  console.log("node", JSON.stringify(n.name), "mesh", n.mesh, "extras", JSON.stringify(n.extras ?? null));
}
for (const [i,m] of (json.meshes ?? []).entries()) {
  console.log("mesh",i,JSON.stringify(m.name),"prims",m.primitives.length);
}
console.log("extensionsUsed", JSON.stringify(json.extensionsUsed ?? []));
