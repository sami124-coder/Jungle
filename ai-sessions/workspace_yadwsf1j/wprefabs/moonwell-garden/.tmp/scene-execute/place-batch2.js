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

const lanternUri = BASE + "1qpusct1fze042ic.glb";
const lanternDefs = [
  ["金灯笼_环01", 4.10, 0, 8.79, 205],
  ["金灯笼_环02", -4.10, 0, 8.79, 155],
  ["金灯笼_环03", 9.12, 0, 3.32, 250],
  ["金灯笼_环04", -9.12, 0, 3.32, 110],
  ["金灯笼_环05", 8.79, 0, -4.10, 295],
  ["金灯笼_环06", -8.79, 0, -4.10, 65],
  ["金灯笼_环07", 3.32, 0, -9.12, 340],
  ["金灯笼_环08", -3.32, 0, -9.12, 20],
  ["金灯笼_梯01", 1.95, 0, 8.5, -90],
  ["金灯笼_梯02", -1.95, 0, 8.5, 90],
  ["金灯笼_南01", 1.95, 0, -11.0, -90],
  ["金灯笼_南02", -1.95, 0, -11.0, 90],
  ["金灯笼_亭01", 2.85, 1.25, 12.6, -90],
  ["金灯笼_亭02", -2.85, 1.25, 12.6, 90]
];
const lanterns = [];
for (const [name, x, y, z, rot] of lanternDefs) {
  lanterns.push(await place(name, x, y, z, rot, lanternUri));
}

const benchUri = BASE + "xk5xtvdnqhmnuo0c.glb";
const benchDefs = [
  ["石长椅_01", 8.39, 0.29, 268],
  ["石长椅_02", -8.39, 0.29, 92],
  ["石长椅_03", 6.24, -5.62, 312],
  ["石长椅_04", -6.24, -5.62, 48]
];
const benches = [];
for (const [name, x, z, rot] of benchDefs) {
  benches.push(await place(name, x, 0, z, rot, benchUri));
}

return { lanterns, benches };
