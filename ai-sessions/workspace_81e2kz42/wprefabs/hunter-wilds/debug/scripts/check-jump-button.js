const h = require('./helpers.js');
h.resetBindingCache();

// Real mouse click on the platform jump button (bottom-right round button).
const series = [];
async function observe() {
  for (let i = 0; i < 36; i++) {
    const p = await h.readPlayer();
    const hunter = await h.readHunterFlat();
    series.push({
      f: CS.UnityEngine.Time.frameCount,
      py: +p.pos.y.toFixed(4), vy: +p.vel.y.toFixed(3), g: p.grounded,
      px: +p.pos.x.toFixed(2), pz: +p.pos.z.toFixed(2),
      hy: +hunter.pos.y.toFixed(3), hs: hunter.state, ha: hunter.anim,
    });
    await awaitFrames(1);
  }
}
async function clickJump() {
  await awaitFrames(3);
  await input.mouse([{ type: 'click', x: 0.847, y: 0.824, button: 'left' }]);
}
await Promise.all([observe(), clickJump()]);
return {
  maxPy: Math.max(...series.map(s => s.py)),
  minPy: Math.min(...series.map(s => s.py)),
  airborne: series.filter(s => s.g === false).length,
  series,
  hunterStates: [...new Set(series.map(s => s.hs))],
  hunterYRange: [Math.min(...series.map(s => s.hy)), Math.max(...series.map(s => s.hy))],
};
