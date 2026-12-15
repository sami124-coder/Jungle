return await (async function executeMapAssembly(prepared, scene) {
  const models = [...prepared.input.root ? [] : [prepared.environment], ...prepared.instances.map((item) => item.model)];
  if (models.some((model) => typeof model.uri !== "string" || !model.uri.trim()))
    throw new Error("Map assembly requires published environment and model URIs");
  await scene.context.assertRevision(prepared.revision);
  async function pages(method, args) {
    const items = [];
    let cursor;
    do {
      const page = await method(...args, { limit: 100, ...cursor ? { cursor } : {} });
      items.push(...page.items);
      cursor = page.nextCursor;
    } while (cursor);
    return items;
  }
  async function nodes(root2, hasComponent) {
    const items = [];
    let cursor;
    do {
      const page = await scene.nodes.query(
        { subtree: root2, hasComponent },
        { fields: ["handle"], limit: 100, ...cursor ? { cursor } : {} }
      );
      items.push(...page.items);
      cursor = page.nextCursor;
    } while (cursor);
    return items;
  }
  async function mark(node, role, placement) {
    const present = node.componentTypes.includes("editorOnlyData");
    let editor = {};
    if (present) {
      const row = (await scene.components.get({ nodes: [node.handle], type: "editorOnlyData", fields: ["editorData"] }, { limit: 1 })).items[0];
      if (row.values.editorData)
        editor = JSON.parse(row.values.editorData);
    }
    editor.awcMap = { version: 1, role, ...placement || {} };
    const input = {
      nodes: [node.handle],
      type: "editorOnlyData",
      values: { editorData: JSON.stringify(editor), ...!present ? { isLock: false, isGroupRoot: role === "root" } : {} }
    };
    if (present)
      await scene.components.set(input);
    else
      await scene.components.add(input);
  }
  async function configureEnvironment(root2) {
    const slices = await nodes(root2, "glbSliceData");
    const declarations = prepared.environment.declarations;
    const colliders = new Set((await nodes(root2, "physicsColliderData")).map((row) => row.handle));
    const enabled = [], proxies = [];
    for (let offset = 0; offset < slices.length; offset += 100) {
      const batch = slices.slice(offset, offset + 100);
      const values = await pages(scene.components.get, [
        { nodes: batch.map((row) => row.handle), type: "glbSliceData", fields: ["slicePath"] }
      ]);
      for (const row of values) {
        const declaration = declarations[JSON.stringify(row.values.slicePath)];
        if (declaration?.collision)
          enabled.push(row.node);
        if (declaration?.proxy)
          proxies.push(row.node);
      }
    }
    if (!slices.length && Object.values(declarations).some((item) => item.collision || item.proxy))
      throw new Error("Map with explicit colliders or collision proxies requires Runtime slices");
    if (colliders.size)
      await scene.components.set({
        nodes: [...colliders],
        type: "physicsColliderData",
        values: { enableCollision: false, enableRigidBody: false }
      });
    for (const present of [false, true]) {
      const selected = enabled.filter((handle) => colliders.has(handle) === present);
      if (selected.length) {
        const input = { nodes: selected, type: "physicsColliderData", values: { enableCollision: true, enableRigidBody: false } };
        if (present)
          await scene.components.set(input);
        else
          await scene.components.add(input);
      }
    }
    if (proxies.length) {
      const appearances = new Set((await nodes(root2, "appearanceData")).map((row) => row.handle));
      for (const present of [false, true]) {
        const selected = proxies.filter((handle) => appearances.has(handle) === present);
        if (selected.length) {
          const input = { nodes: selected, type: "appearanceData", values: { transparency: 0, castShadows: false } };
          if (present)
            await scene.components.set(input);
          else
            await scene.components.add(input);
        }
      }
    }
  }
  let root = prepared.input.root;
  let environment = prepared.environmentHandle;
  if (!root) {
    root = await scene.nodes.create({ name: prepared.input.resourceId, parent: prepared.input.parent || null });
    await mark({ handle: root, componentTypes: [] }, "root");
    environment = (await scene.assets.instantiateModel({ resource: prepared.environment.uri, parent: root, name: "Environment" })).root;
    const node = (await scene.nodes.get([environment], { fields: ["handle", "componentTypes"], limit: 1 })).items[0];
    await scene.transforms.set({
      nodes: [environment],
      space: "local",
      scope: "subtree",
      value: node.componentTypes.includes("glbSliceData") ? prepared.environment.sliceTransform : prepared.environment.wholeTransform
    });
    await configureEnvironment(environment);
    await mark(node, "environment");
  }
  const placements = [];
  for (const item of prepared.instances) {
    const placement = await scene.nodes.create({ name: item.instance.id, parent: root });
    await scene.transforms.set({ nodes: [placement], space: "local", scope: "subtree", value: item.transform });
    await mark({ handle: placement, componentTypes: [] }, "placement", { instanceId: item.instance.id, slot: item.instance.slot });
    const model = (await scene.assets.instantiateModel({ resource: item.model.uri, parent: placement, name: "Model" })).root;
    const node = (await scene.nodes.get([model], { fields: ["handle", "componentTypes"], limit: 1 })).items[0];
    await scene.transforms.set({
      nodes: [model],
      space: "local",
      scope: "subtree",
      value: node.componentTypes.includes("glbSliceData") ? item.model.sliceTransform : item.model.wholeTransform
    });
    await mark(node, "model");
    placements.push({ instanceId: item.instance.id, placement, model });
  }
  return { root, environment, placements };
})({"input":{"prefabId":"hunter-wilds","resourceId":"map-hunter-wilds","parent":"n1","bindings":[]},"revision":"ccb763cbb3d19f474cd3163ea29be33a7898faafb06cf194b0202ee5a264ff34","environment":{"path":"assets/maps/map-hunter-wilds/package/map.glb","sliceTransform":{"position":{"x":0,"y":0,"z":0},"rotation":{"x":0,"y":0,"z":0,"w":1},"scale":{"x":1,"y":1,"z":1}},"wholeTransform":{"position":{"x":0,"y":0,"z":0},"rotation":{"x":0,"y":0,"z":0,"w":1},"scale":{"x":1,"y":1,"z":1}},"declarations":{"[0,0,0]":{"collision":true,"proxy":false},"[0,0,1,0]":{"collision":false,"proxy":false},"[0,0,1,1]":{"collision":false,"proxy":false},"[0,0,2]":{"collision":true,"proxy":false},"[0,0,3]":{"collision":false,"proxy":false},"[0,0,4]":{"collision":false,"proxy":false},"[0,0,5]":{"collision":true,"proxy":false},"[0,0,6]":{"collision":false,"proxy":false},"[0,0,7]":{"collision":false,"proxy":false},"[0,0,8]":{"collision":false,"proxy":false}},"uri":"hamlet-ugc/aigc_editor/dev/unity/MS4wLjABAAAAFsaWD-DWc-U43koc5uWToO3HSS9GFbsH5ug5UTVCo3TvgSKGQQVQcjBcp3rn10xi/r916pwrkvdxo56ja.glb"},"instances":[]}, scene);