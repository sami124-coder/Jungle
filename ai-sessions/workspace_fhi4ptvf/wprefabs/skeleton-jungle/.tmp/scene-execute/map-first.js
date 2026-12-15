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
})({"input":{"prefabId":"skeleton-jungle","resourceId":"map-skeleton-jungle","bindings":[]},"revision":"76117b661576f0ae28bdc21d0ef79059de958fd7346654142fac8a8532a40c4a","environment":{"path":"assets/maps/map-skeleton-jungle/package/map.glb","sliceTransform":{"position":{"x":0,"y":0,"z":0},"rotation":{"x":0,"y":0,"z":0,"w":1},"scale":{"x":1,"y":1,"z":1}},"wholeTransform":{"position":{"x":0,"y":0,"z":0},"rotation":{"x":0,"y":0,"z":0,"w":1},"scale":{"x":1,"y":1,"z":1}},"declarations":{"[0,0]":{"collision":true,"proxy":false},"[0,1]":{"collision":false,"proxy":false},"[0,2]":{"collision":false,"proxy":false},"[0,3]":{"collision":false,"proxy":false},"[0,4]":{"collision":false,"proxy":false},"[0,5,0]":{"collision":true,"proxy":false},"[0,5,1]":{"collision":false,"proxy":false},"[0,5,2]":{"collision":false,"proxy":false},"[0,5,3]":{"collision":false,"proxy":false},"[0,5,4]":{"collision":false,"proxy":false},"[0,5,5]":{"collision":false,"proxy":false},"[0,5,6]":{"collision":false,"proxy":false},"[0,5,7]":{"collision":false,"proxy":false},"[0,6]":{"collision":false,"proxy":false},"[0,7,0]":{"collision":true,"proxy":false},"[0,7,1]":{"collision":false,"proxy":false},"[0,7,2]":{"collision":false,"proxy":false},"[0,7,3]":{"collision":false,"proxy":false},"[0,7,4]":{"collision":false,"proxy":false},"[0,7,5]":{"collision":false,"proxy":false},"[0,7,6]":{"collision":false,"proxy":false},"[0,7,7]":{"collision":false,"proxy":false},"[0,8]":{"collision":false,"proxy":false},"[0,9,0]":{"collision":true,"proxy":false},"[0,9,1]":{"collision":false,"proxy":false},"[0,9,2]":{"collision":false,"proxy":false},"[0,9,3]":{"collision":false,"proxy":false},"[0,9,4]":{"collision":false,"proxy":false},"[0,9,5]":{"collision":false,"proxy":false},"[0,9,6]":{"collision":false,"proxy":false},"[0,9,7]":{"collision":false,"proxy":false},"[0,10]":{"collision":false,"proxy":false},"[0,11,0]":{"collision":true,"proxy":false},"[0,11,1]":{"collision":false,"proxy":false},"[0,11,2]":{"collision":false,"proxy":false},"[0,11,3]":{"collision":false,"proxy":false},"[0,11,4]":{"collision":false,"proxy":false},"[0,11,5]":{"collision":false,"proxy":false},"[0,11,6]":{"collision":false,"proxy":false},"[0,11,7]":{"collision":false,"proxy":false},"[0,12]":{"collision":false,"proxy":false},"[0,13,0]":{"collision":true,"proxy":false},"[0,13,1]":{"collision":false,"proxy":false},"[0,13,2]":{"collision":false,"proxy":false},"[0,13,3]":{"collision":false,"proxy":false},"[0,13,4]":{"collision":false,"proxy":false},"[0,13,5]":{"collision":false,"proxy":false},"[0,13,6]":{"collision":false,"proxy":false},"[0,13,7]":{"collision":false,"proxy":false},"[0,14]":{"collision":false,"proxy":false},"[0,15,0]":{"collision":true,"proxy":false},"[0,15,1]":{"collision":false,"proxy":false},"[0,15,2]":{"collision":false,"proxy":false},"[0,15,3]":{"collision":false,"proxy":false},"[0,15,4]":{"collision":false,"proxy":false},"[0,15,5]":{"collision":false,"proxy":false},"[0,15,6]":{"collision":false,"proxy":false},"[0,15,7]":{"collision":false,"proxy":false},"[0,16]":{"collision":false,"proxy":false},"[0,17,0]":{"collision":true,"proxy":false},"[0,17,1]":{"collision":false,"proxy":false},"[0,17,2]":{"collision":false,"proxy":false},"[0,17,3]":{"collision":false,"proxy":false},"[0,17,4]":{"collision":false,"proxy":false},"[0,17,5]":{"collision":false,"proxy":false},"[0,17,6]":{"collision":false,"proxy":false},"[0,17,7]":{"collision":false,"proxy":false},"[0,18]":{"collision":false,"proxy":false},"[0,19,0]":{"collision":true,"proxy":false},"[0,19,1]":{"collision":false,"proxy":false},"[0,19,2]":{"collision":false,"proxy":false},"[0,19,3]":{"collision":false,"proxy":false},"[0,19,4]":{"collision":false,"proxy":false},"[0,19,5]":{"collision":false,"proxy":false},"[0,20]":{"collision":false,"proxy":false},"[0,21,0]":{"collision":true,"proxy":false},"[0,21,1]":{"collision":false,"proxy":false},"[0,21,2]":{"collision":false,"proxy":false},"[0,21,3]":{"collision":false,"proxy":false},"[0,21,4]":{"collision":false,"proxy":false},"[0,21,5]":{"collision":false,"proxy":false},"[0,22]":{"collision":false,"proxy":false},"[0,23,0]":{"collision":true,"proxy":false},"[0,23,1]":{"collision":true,"proxy":false},"[0,23,2]":{"collision":true,"proxy":false},"[0,23,3]":{"collision":true,"proxy":false},"[0,23,4]":{"collision":true,"proxy":false},"[0,23,5]":{"collision":true,"proxy":false},"[0,23,6]":{"collision":true,"proxy":false},"[0,23,7]":{"collision":true,"proxy":false},"[0,23,8]":{"collision":true,"proxy":false},"[0,23,9]":{"collision":true,"proxy":false},"[0,23,10]":{"collision":true,"proxy":false},"[0,23,11]":{"collision":true,"proxy":false},"[0,23,12]":{"collision":true,"proxy":false},"[0,23,13]":{"collision":false,"proxy":false},"[0,23,14]":{"collision":false,"proxy":false},"[0,23,15]":{"collision":false,"proxy":false},"[0,23,16]":{"collision":false,"proxy":false},"[0,23,17]":{"collision":false,"proxy":false},"[0,23,18]":{"collision":false,"proxy":false},"[0,23,19]":{"collision":false,"proxy":false},"[0,23,20]":{"collision":false,"proxy":false},"[0,23,21]":{"collision":false,"proxy":false},"[0,23,22]":{"collision":false,"proxy":false},"[0,23,23]":{"collision":false,"proxy":false},"[0,23,24]":{"collision":false,"proxy":false},"[0,23,25]":{"collision":false,"proxy":false},"[0,24]":{"collision":false,"proxy":false},"[0,25,0]":{"collision":true,"proxy":false},"[0,25,1]":{"collision":true,"proxy":false},"[0,25,2]":{"collision":true,"proxy":false},"[0,25,3]":{"collision":true,"proxy":false},"[0,25,4]":{"collision":true,"proxy":false},"[0,25,5]":{"collision":true,"proxy":false},"[0,25,6]":{"collision":true,"proxy":false},"[0,25,7]":{"collision":true,"proxy":false},"[0,25,8]":{"collision":true,"proxy":false},"[0,25,9]":{"collision":true,"proxy":false},"[0,25,10]":{"collision":true,"proxy":false},"[0,25,11]":{"collision":true,"proxy":false},"[0,25,12]":{"collision":true,"proxy":false},"[0,25,13]":{"collision":false,"proxy":false},"[0,25,14]":{"collision":false,"proxy":false},"[0,25,15]":{"collision":false,"proxy":false},"[0,25,16]":{"collision":false,"proxy":false},"[0,25,17]":{"collision":false,"proxy":false},"[0,25,18]":{"collision":false,"proxy":false},"[0,25,19]":{"collision":false,"proxy":false},"[0,25,20]":{"collision":false,"proxy":false},"[0,25,21]":{"collision":false,"proxy":false},"[0,25,22]":{"collision":false,"proxy":false},"[0,25,23]":{"collision":false,"proxy":false},"[0,25,24]":{"collision":false,"proxy":false},"[0,25,25]":{"collision":false,"proxy":false},"[0,26]":{"collision":false,"proxy":false},"[0,27,0]":{"collision":true,"proxy":false},"[0,27,1]":{"collision":true,"proxy":false},"[0,27,2]":{"collision":true,"proxy":false},"[0,27,3]":{"collision":true,"proxy":false},"[0,27,4]":{"collision":true,"proxy":false},"[0,27,5]":{"collision":true,"proxy":false},"[0,27,6]":{"collision":true,"proxy":false},"[0,27,7]":{"collision":true,"proxy":false},"[0,27,8]":{"collision":true,"proxy":false},"[0,27,9]":{"collision":true,"proxy":false},"[0,27,10]":{"collision":true,"proxy":false},"[0,27,11]":{"collision":true,"proxy":false},"[0,27,12]":{"collision":true,"proxy":false},"[0,27,13]":{"collision":false,"proxy":false},"[0,27,14]":{"collision":false,"proxy":false},"[0,27,15]":{"collision":false,"proxy":false},"[0,27,16]":{"collision":false,"proxy":false},"[0,27,17]":{"collision":false,"proxy":false},"[0,27,18]":{"collision":false,"proxy":false},"[0,27,19]":{"collision":false,"proxy":false},"[0,27,20]":{"collision":false,"proxy":false},"[0,27,21]":{"collision":false,"proxy":false},"[0,27,22]":{"collision":false,"proxy":false},"[0,27,23]":{"collision":false,"proxy":false},"[0,27,24]":{"collision":false,"proxy":false},"[0,27,25]":{"collision":false,"proxy":false},"[0,28]":{"collision":false,"proxy":false},"[0,29,0]":{"collision":true,"proxy":false},"[0,29,1]":{"collision":true,"proxy":false},"[0,29,2]":{"collision":true,"proxy":false},"[0,29,3]":{"collision":true,"proxy":false},"[0,29,4]":{"collision":true,"proxy":false},"[0,29,5]":{"collision":true,"proxy":false},"[0,29,6]":{"collision":true,"proxy":false},"[0,29,7]":{"collision":true,"proxy":false},"[0,29,8]":{"collision":true,"proxy":false},"[0,29,9]":{"collision":true,"proxy":false},"[0,29,10]":{"collision":true,"proxy":false},"[0,29,11]":{"collision":true,"proxy":false},"[0,29,12]":{"collision":true,"proxy":false},"[0,29,13]":{"collision":true,"proxy":false},"[0,29,14]":{"collision":true,"proxy":false},"[0,29,15]":{"collision":true,"proxy":false},"[0,29,16]":{"collision":true,"proxy":false},"[0,29,17]":{"collision":true,"proxy":false},"[0,29,18]":{"collision":true,"proxy":false},"[0,29,19]":{"collision":true,"proxy":false},"[0,29,20]":{"collision":true,"proxy":false},"[0,29,21]":{"collision":true,"proxy":false},"[0,29,22]":{"collision":true,"proxy":false},"[0,29,23]":{"collision":true,"proxy":false},"[0,29,24]":{"collision":true,"proxy":false},"[0,29,25]":{"collision":true,"proxy":false},"[0,29,26]":{"collision":true,"proxy":false},"[0,29,27]":{"collision":true,"proxy":false},"[0,29,28]":{"collision":true,"proxy":false},"[0,29,29]":{"collision":true,"proxy":false},"[0,29,30]":{"collision":true,"proxy":false},"[0,29,31]":{"collision":true,"proxy":false},"[0,29,32]":{"collision":true,"proxy":false},"[0,29,33]":{"collision":true,"proxy":false},"[0,29,34]":{"collision":true,"proxy":false},"[0,29,35]":{"collision":true,"proxy":false},"[0,29,36]":{"collision":true,"proxy":false},"[0,29,37]":{"collision":true,"proxy":false},"[0,29,38]":{"collision":true,"proxy":false},"[0,29,39]":{"collision":true,"proxy":false},"[0,29,40]":{"collision":true,"proxy":false},"[0,29,41]":{"collision":true,"proxy":false},"[0,29,42]":{"collision":true,"proxy":false},"[0,29,43]":{"collision":true,"proxy":false},"[0,29,44]":{"collision":true,"proxy":false},"[0,29,45]":{"collision":true,"proxy":false},"[0,29,46]":{"collision":true,"proxy":false},"[0,29,47]":{"collision":true,"proxy":false},"[0,29,48]":{"collision":true,"proxy":false},"[0,29,49]":{"collision":true,"proxy":false},"[0,29,50]":{"collision":true,"proxy":false},"[0,29,51]":{"collision":true,"proxy":false},"[0,29,52,0]":{"collision":true,"proxy":false},"[0,29,52,1]":{"collision":true,"proxy":false},"[0,29,52,2]":{"collision":true,"proxy":false},"[0,29,52,3]":{"collision":true,"proxy":false},"[0,29,53,0]":{"collision":true,"proxy":false},"[0,29,53,1]":{"collision":true,"proxy":false},"[0,29,53,2]":{"collision":true,"proxy":false},"[0,29,53,3]":{"collision":true,"proxy":false},"[0,29,54,0]":{"collision":true,"proxy":false},"[0,29,54,1]":{"collision":true,"proxy":false},"[0,29,54,2]":{"collision":true,"proxy":false},"[0,29,54,3]":{"collision":true,"proxy":false},"[0,29,55,0]":{"collision":true,"proxy":false},"[0,29,55,1]":{"collision":true,"proxy":false},"[0,29,55,2]":{"collision":true,"proxy":false},"[0,29,55,3]":{"collision":true,"proxy":false},"[0,29,56]":{"collision":true,"proxy":false},"[0,29,57]":{"collision":true,"proxy":false},"[0,29,58]":{"collision":true,"proxy":false},"[0,29,59]":{"collision":true,"proxy":false},"[0,29,60]":{"collision":true,"proxy":false},"[0,29,61]":{"collision":true,"proxy":false},"[0,29,62]":{"collision":true,"proxy":false},"[0,29,63]":{"collision":true,"proxy":false},"[0,29,64]":{"collision":true,"proxy":false},"[0,29,65]":{"collision":true,"proxy":false},"[0,29,66]":{"collision":true,"proxy":false},"[0,29,67]":{"collision":true,"proxy":false},"[0,30]":{"collision":false,"proxy":false},"[0,31,0]":{"collision":true,"proxy":false},"[0,31,1]":{"collision":true,"proxy":false},"[0,31,2]":{"collision":true,"proxy":false},"[0,31,3]":{"collision":true,"proxy":false},"[0,31,4]":{"collision":true,"proxy":false},"[0,31,5]":{"collision":true,"proxy":false},"[0,31,6]":{"collision":true,"proxy":false},"[0,31,7]":{"collision":true,"proxy":false},"[0,31,8]":{"collision":true,"proxy":false},"[0,31,9]":{"collision":true,"proxy":false},"[0,32]":{"collision":false,"proxy":false},"[0,33,0]":{"collision":true,"proxy":false},"[0,33,1]":{"collision":true,"proxy":false},"[0,33,2]":{"collision":true,"proxy":false},"[0,33,3]":{"collision":true,"proxy":false},"[0,33,4]":{"collision":true,"proxy":false},"[0,33,5]":{"collision":true,"proxy":false},"[0,33,6]":{"collision":true,"proxy":false},"[0,33,7]":{"collision":true,"proxy":false},"[0,33,8]":{"collision":true,"proxy":false},"[0,33,9]":{"collision":true,"proxy":false},"[0,34]":{"collision":false,"proxy":false}},"uri":"hamlet-ugc/aigc_editor/dev/unity/MS4wLjABAAAAFsaWD-DWc-U43koc5uWToO3HSS9GFbsH5ug5UTVCo3TvgSKGQQVQcjBcp3rn10xi/9lhf5paorqis6zaf.glb"},"instances":[]}, scene);