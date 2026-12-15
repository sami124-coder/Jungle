const BASE = "hamlet-ugc/aigc_editor/dev/unity/MS4wLjABAAAAFsaWD-DWc-U43koc5uWToO3HSS9GFbsH5ug5UTVCo3TvgSKGQQVQcjBcp3rn10xi/";
const q = (deg) => { const r = deg * Math.PI / 360; return { x: 0, y: Math.sin(r), z: 0, w: Math.cos(r) }; };

const root = await scene.nodes.create({ name: "月泉花园", parent: null });
const modules = await scene.nodes.create({ name: "模块摆放", parent: root });

const place = async (name, x, y, z, rotDeg, scale, uri) => {
  const node = await scene.nodes.create({ name, parent: modules });
  await scene.transforms.set({
    nodes: [node],
    space: "local",
    scope: "node-only",
    value: {
      position: { x, y, z },
      rotation: q(rotDeg),
      scale: { x: scale, y: scale, z: scale }
    }
  });
  const inst = await scene.assets.instantiateModel({ resource: uri, parent: node, name });
  return { node, model: inst.root };
};

const pavilion = await place("月亭", 0, 1.25, 11.9, 0, 0.72, BASE + "ne0966weskz003y1.glb");
const treeLeft = await place("白花树_左", -6.5, 0, 8.4, 0, 1, BASE + "vkxgyiyr6jmbcter.glb");
const treeRight = await place("白花树_右", 6.5, 0, 8.4, 0, 1, BASE + "vkxgyiyr6jmbcter.glb");

const archUri = BASE + "s189p437n2m6zrtl.glb";
const archDefs = [
  ["花拱廊_01", 9.10, 4.83, 62],
  ["花拱廊_02", 9.99, -2.49, 104],
  ["花拱廊_03", 5.76, -8.54, 146],
  ["花拱廊_04", -9.10, 4.83, -62],
  ["花拱廊_05", -9.99, -2.49, -104],
  ["花拱廊_06", -5.76, -8.54, -146]
];
const arches = [];
for (const [name, x, z, rot] of archDefs) {
  arches.push(await place(name, x, 0, z, rot, 1, archUri));
}

return {
  root,
  modules,
  pavilion: pavilion.model,
  treeLeft: treeLeft.model,
  treeRight: treeRight.model,
  arches: arches.map((a) => a.model)
};
