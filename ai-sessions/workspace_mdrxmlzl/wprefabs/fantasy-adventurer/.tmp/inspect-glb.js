const fs = require('fs');
const path = process.argv[2];
const buf = fs.readFileSync(path);
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
console.log('scene', gltf.scene, 'scenes', JSON.stringify(gltf.scenes));
console.log('nodes', JSON.stringify(gltf.nodes, null, 1).slice(0, 2000));
console.log('meshes', gltf.meshes.length);
gltf.meshes.forEach((m, i) => {
  m.primitives.forEach((p, j) => {
    const a = gltf.accessors[p.attributes.POSITION];
    console.log(`mesh${i} prim${j} mode=${p.mode} posAcc=${p.attributes.POSITION} count=${a.count} type=${a.type} comp=${a.componentType} min=${JSON.stringify(a.min)} max=${JSON.stringify(a.max)} sparse=${!!a.sparse}`);
    console.log('  attrs', Object.keys(p.attributes).join(','), 'material', p.material);
  });
});
console.log('accessors', gltf.accessors.length, 'bufferViews', gltf.bufferViews.length, 'buffers', gltf.buffers);
console.log('extensionsUsed', gltf.extensionsUsed);
