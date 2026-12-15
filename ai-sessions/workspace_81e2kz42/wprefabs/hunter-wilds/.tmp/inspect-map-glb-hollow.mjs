import fs from "node:fs";
const p = "wprefabs/hunter-wilds/assets/maps/map-hunter-wilds/package/map.glb";
const buf = fs.readFileSync(p);
const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.toString("utf8", 20, 20 + jsonLen));
console.log("nodes", json.nodes?.length, "meshes", json.meshes?.length, "materials", json.materials?.length);
for (const n of json.nodes ?? []) {
  console.log("node", JSON.stringify(n.name), "mesh", n.mesh, "children", JSON.stringify(n.children ?? []), "extras", JSON.stringify(n.extras ?? null));
}
for (const [i, m] of (json.meshes ?? []).entries()) {
  console.log("mesh", i, JSON.stringify(m.name), "prims", m.primitives.length, "attrs", JSON.stringify(Object.keys(m.primitives[0].attributes)), "material", m.primitives[0].material);
  const pos = json.accessors[m.primitives[0].attributes.POSITION];
  console.log("  POSITION count", pos.count, "min", JSON.stringify(pos.min), "max", JSON.stringify(pos.max));
}
for (const [i, mat] of (json.materials ?? []).entries()) {
  console.log("material", i, JSON.stringify(mat));
}
console.log("extensionsUsed", JSON.stringify(json.extensionsUsed ?? []));
