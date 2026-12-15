import fs from 'node:fs';

const base = 'wprefabs/ghost-knight/assets/effects/effect-ghost-flame';
const doc = JSON.parse(fs.readFileSync(`${base}/effect.json`, 'utf8'));
const nodes = doc.nodeTransformDatas;
const mode = process.argv[2] || 'list';

const ps = (n) => n.effects && n.effects.particleSystemData;
const r3 = (v) => Math.round(v * 1000) / 1000;
const keys = (c) => (c && Array.isArray(c.keys) ? c.keys.map((k) => [r3(k.time), r3(k.value)]) : c);
const cur = (c) =>
  c
    ? {
        m: c.mode,
        min: r3(c.min),
        max: r3(c.max),
        mul: r3(c.multiplier),
        maxKeys: keys(c.maxCurve),
        minKeys: c.minCurve && c.minCurve.keys && c.minCurve.keys.some((k) => k.value !== c.minCurve.keys[0].value) ? keys(c.minCurve) : undefined,
      }
    : null;

if (mode === 'list') {
  for (const n of nodes) {
    const b = n.basic;
    const p = ps(n);
    console.log(`${n.id} ${b.nodeName} parent=${b.parentId} active=${b.isActive} pos=${JSON.stringify(b.pos)} scale=${JSON.stringify(b.scale)}${p ? ` root=${p.effectRootId}` : ''}`);
  }
  console.log('--- resourceRefs');
  console.log(JSON.stringify(doc.resourceRefs));
} else if (mode === 'summary') {
  for (const n of nodes) {
    const p = ps(n);
    if (!p) continue;
    console.log(`=== ${n.id} ${n.basic.nodeName}`);
    const m = p.main;
    console.log('  main', JSON.stringify({ duration: m.duration, loop: m.loop, prewarm: m.prewarm, max: m.maxParticles, gravity: m.gravityModifier, simSpace: m.simulationSpace, scaling: m.scalingMode, delay: cur(m.startDelay), life: cur(m.startLifetime), speed: cur(m.startSpeed), sizeX: cur(m.startSizeX), sizeY: cur(m.startSizeY), sizeZ: cur(m.startSizeZ), size3D: m.startSize3D }));
    console.log('  startColor', JSON.stringify(m.startColor));
    console.log('  emission', JSON.stringify({ rate: cur(p.emission.rateOverTime), bursts: p.emission.bursts }));
    console.log('  shape', JSON.stringify(p.shape));
    console.log('  vel', JSON.stringify({ enabled: p.velocityOverLifetime.enabled, space: p.velocityOverLifetime.space, x: cur(p.velocityOverLifetime.x), y: cur(p.velocityOverLifetime.y), z: cur(p.velocityOverLifetime.z) }));
    console.log('  limitVel', JSON.stringify({ enabled: p.limitVelocityOverLifetime.enabled, damp: cur(p.limitVelocityOverLifetime.dampen), speed: cur(p.limitVelocityOverLifetime.limit), drag: cur(p.limitVelocityOverLifetime.drag) }));
    console.log('  force', JSON.stringify({ enabled: p.forceOverLifetime.enabled, space: p.forceOverLifetime.space, x: cur(p.forceOverLifetime.x), y: cur(p.forceOverLifetime.y), z: cur(p.forceOverLifetime.z) }));
    console.log('  colorOverLife', JSON.stringify(p.colorOverLifetime));
    console.log('  sizeOverLife', JSON.stringify(p.sizeOverLifetime));
    console.log('  rotOverLife', JSON.stringify({ enabled: p.rotationOverLifetime.enabled, z: cur(p.rotationOverLifetime.z && p.rotationOverLifetime.z.curve) }));
    console.log('  noise', JSON.stringify(p.noise && { enabled: p.noise.enabled, strength: cur(p.noise.strength), freq: p.noise.frequency, scroll: p.noise.scrollSpeed, octaves: p.noise.octaveCount, quality: p.noise.quality }));
    console.log('  renderer', JSON.stringify(p.renderer));
    console.log('  subEmitters', JSON.stringify(p.subEmitters));
    console.log('  trails', JSON.stringify(p.trails));
    console.log('  texSheet', JSON.stringify(p.textureSheetAnimation));
  }
} else if (mode === 'layer') {
  const id = Number(process.argv[3]);
  const n = nodes.find((x) => x.id === id);
  console.log(JSON.stringify(n, null, 1));
} else if (mode === 'materials') {
  const n = nodes.find((x) => x.effects && x.effects.effectData);
  const ed = n.effects.effectData;
  ed.materials.forEach((m, i) => {
    console.log(
      `${i} blend=${m.renderState.blend} queue=${m.renderState.renderQueue} base=${JSON.stringify(m.properties.base)}`
    );
    console.log(`   base2=${JSON.stringify(m.properties.base2)}`);
    console.log(`   mask=${JSON.stringify(m.properties.mask)} feats=${JSON.stringify(m.features)}`);
    if (m.properties.disturbance1) console.log(`   dist1=${JSON.stringify(m.properties.disturbance1)}`);
  });
  console.log('textures', JSON.stringify(ed.textures));
  console.log('meshes', JSON.stringify(ed.meshes));
} else if (mode === 'compact') {
  for (const n of nodes) {
    const p = ps(n);
    if (!p) continue;
    const m = p.main;
    console.log(
      `${n.id} ${n.basic.nodeName} | rate=${cur(p.emission.rateOverTime).max} life=${JSON.stringify(cur(m.startLifetime))} speed=${JSON.stringify(cur(m.startSpeed))} size=${cur(m.startSizeX).max},${cur(m.startSizeY).max},${cur(m.startSizeZ).max} shape=${p.shape.type} r=${p.shape.radius} ang=${p.shape.angle} rot=${JSON.stringify(p.shape.rotation)} mat=${p.renderer.material} mode=${p.renderer.renderMode} max=${m.maxParticles}`
    );
  }
} else if (mode === 'root') {
  const n = nodes.find((x) => x.effects && x.effects.effectData);
  console.log(JSON.stringify(n.effects.effectData, null, 1));
}
