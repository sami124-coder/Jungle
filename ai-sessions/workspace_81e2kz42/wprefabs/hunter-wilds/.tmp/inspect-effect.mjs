import fs from 'node:fs';

const path = process.argv[2];
const j = JSON.parse(fs.readFileSync(path, 'utf8'));
const short = (v) => {
  if (v == null) return v;
  if (typeof v === 'object') {
    if ('mode' in v) return { mode: v.mode, min: v.min, max: v.max, mult: v.multiplier };
    return v;
  }
  return v;
};
for (const n of j.nodeTransformDatas) {
  const ps = n.effects && n.effects.particleSystemData;
  const ed = n.effects && n.effects.effectData;
  console.log('='.repeat(60));
  console.log(n.id, n.basic.nodeName, 'parent', n.basic.parentId, 'active', n.basic.isActive);
  console.log('pos', JSON.stringify(n.basic.pos), 'scale', JSON.stringify(n.basic.scale));
  if (ed) {
    console.log('effectRoot textures', (ed.textures || []).map((t, i) => i + ':' + (t.textureRefId ?? t.name ?? '?')));
    console.log('meshes', (ed.meshes || []).map((m, i) => i + ':' + (m.meshRefId ?? m.name ?? '?') + '#' + (m.meshIndex ?? 0)));
    console.log('materials', (ed.materials || []).length);
  }
  if (!ps) continue;
  const m = ps.main || {};
  console.log('duration', m.duration, 'loop', m.loop, 'prewarm', m.prewarm, 'sim', m.simulationSpace, 'max', m.maxParticles, 'playAwake', m.playOnAwake);
  console.log('startDelay', JSON.stringify(short(m.startDelay)));
  console.log('startLifetime', JSON.stringify(short(m.startLifetime)));
  console.log('startSpeed', JSON.stringify(short(m.startSpeed)));
  console.log('startSize', JSON.stringify([short(m.startSizeX), short(m.startSizeY), short(m.startSizeZ)]));
  console.log('startColor', JSON.stringify(m.startColor));
  console.log('gravity', JSON.stringify(m.gravityModifier));
  const r = ps.renderer || {};
  console.log('renderer', JSON.stringify({ mode: r.mode, mat: r.material, trailMat: r.trailMaterial, meshes: r.meshes, renderMode: r.renderMode, enabled: r.enabled }));
  console.log('shape', JSON.stringify({ type: ps.shape && ps.shape.shapeType, arc: ps.shape && ps.shape.arc, radius: ps.shape && ps.shape.radius, angle: ps.shape && ps.shape.angle, mesh: ps.shape && ps.shape.mesh }));
  const em = ps.emission || {};
  console.log('emission', JSON.stringify({ enabled: em.enabled, rate: short(em.rateOverTime), dist: short(em.rateOverDistance), bursts: (em.bursts || []).map(b => ({ t: b.time, min: b.minCount, max: b.maxCount, cycles: b.cycles, interval: b.repeatInterval })) }));
  console.log('noise', JSON.stringify({ enabled: ps.noise && ps.noise.enabled, strength: ps.noise && short(ps.noise.strength) }));
  console.log('trails', JSON.stringify({ enabled: ps.trails && ps.trails.enabled, lifetime: ps.trails && short(ps.trails.lifetime) }));
  console.log('tsa', JSON.stringify({ enabled: ps.textureSheetAnimation && ps.textureSheetAnimation.enabled, tiles: ps.textureSheetAnimation && ps.textureSheetAnimation.tiles, rows: ps.textureSheetAnimation && ps.textureSheetAnimation.rows, cols: ps.textureSheetAnimation && ps.textureSheetAnimation.columns }));
  console.log('subEmitters', JSON.stringify(ps.subEmitters));
  console.log('colorOverLifetime', JSON.stringify(ps.colorOverLifetime && ps.colorOverLifetime.enabled));
  console.log('sizeOverLifetime', JSON.stringify({ e: ps.sizeOverLifetime && ps.sizeOverLifetime.enabled, c: ps.sizeOverLifetime && short(ps.sizeOverLifetime.sizeX || ps.sizeOverLifetime.size) }));
}
console.log('resourceRefs', JSON.stringify(j.resourceRefs));
