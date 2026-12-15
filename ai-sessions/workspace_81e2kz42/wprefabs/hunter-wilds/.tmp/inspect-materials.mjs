import fs from 'node:fs';
const j = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const root = j.nodeTransformDatas.find(n => n.effects && n.effects.effectData);
const ed = root.effects.effectData;
console.log('textures:', ed.textures.map((t, i) => `${i} ref=${t.textureRefId}`).join(' | '));
console.log('meshes:', JSON.stringify(ed.meshes));
for (const m of ed.materials) {
  const p = m.properties || {};
  console.log('mat', m.material, 'blend', m.renderState.blend, 'color', JSON.stringify(p.base && p.base.color), 'strength', p.base && p.base.strength,
    'tex', p.base && p.base.texture && p.base.texture.texture, 'tex2', p.base2 && p.base2.texture && p.base2.texture.texture,
    'mask', p.mask && p.mask.texture && p.mask.texture.texture,
    'diss', p.dissolve && p.dissolve.strength, 'fresnel', p.fresnel && p.fresnel.strength,
    'softAmount', p.modelSoftEdge && p.modelSoftEdge.amount,
    'features', JSON.stringify(m.features));
}
for (const n of j.nodeTransformDatas) {
  const ps = n.effects && n.effects.particleSystemData;
  if (!ps) continue;
  console.log(n.basic.nodeName, '-> mat', ps.renderer && ps.renderer.material, 'mode', ps.renderer && ps.renderMode);
}
