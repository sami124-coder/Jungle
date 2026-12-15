const BASE = "hamlet-ugc/aigc_editor/dev/unity/MS4wLjABAAAAFsaWD-DWc-U43koc5uWToO3HSS9GFbsH5ug5UTVCo3TvgSKGQQVQcjBcp3rn10xi/";
const q = (deg) => { const r = deg * Math.PI / 360; return { x: 0, y: Math.sin(r), z: 0, w: Math.cos(r) }; };
const modules = "n2";

const place = async (name, x, y, z, rotDeg, uri) => {
  const node = await scene.nodes.create({ name, parent: modules });
  await scene.transforms.set({
    nodes: [node],
    space: "local",
    scope: "node-only",
    value: { position: { x, y, z }, rotation: q(rotDeg), scale: { x: 1, y: 1, z: 1 } }
  });
  const inst = await scene.assets.instantiateModel({ resource: uri, parent: node, name });
  return inst.root;
};

const clusterUri = BASE + "o5ib6rh0ua3oh3vc.glb";
const clusterDefs = [
  ["地面晶簇_01", 9.70, -5.60, 120],
  ["地面晶簇_02", -9.70, -5.60, -120],
  ["地面晶簇_03", 5.60, -9.70, 150],
  ["地面晶簇_04", -5.60, -9.70, -150]
];
const clusters = [];
for (const [name, x, z, rot] of clusterDefs) {
  clusters.push(await place(name, x, 0, z, rot, clusterUri));
}

const shardUri = BASE + "7hc0jn9ue2owsd2r.glb";
const shardDefs = [
  ["浮空小晶_01", 1.60, 1.10, 2.77, 0],
  ["浮空小晶_02", 3.20, 1.40, 0.00, 37],
  ["浮空小晶_03", 1.60, 1.00, -2.77, 74],
  ["浮空小晶_04", -1.60, 1.50, -2.77, 111],
  ["浮空小晶_05", -3.20, 1.20, 0.00, 148],
  ["浮空小晶_06", -1.60, 1.05, 2.77, 185]
];
const shards = [];
for (const [name, x, y, z, rot] of shardDefs) {
  shards.push(await place(name, x, y, z, rot, shardUri));
}

const greatCrystal = await place("浮空巨晶", 0, 3.4, 0, 0, BASE + "9jo4uht770q13vlr.glb");

return { clusters, shards, greatCrystal };
