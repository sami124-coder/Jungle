const h = require('./helpers.js');
h.resetBindingCache();

const p0 = await h.readPlayer();
const samples = [];
async function observe() {
  for (let i = 0; i < 25; i++) {
    const p = await h.readPlayer();
    samples.push({ f: CS.UnityEngine.Time.frameCount, x: +p.pos.x.toFixed(3), y: +p.pos.y.toFixed(4), z: +p.pos.z.toFixed(3), vy: +p.vel.y.toFixed(3), g: p.grounded });
    await awaitFrames(1);
  }
}
async function move() {
  await awaitFrames(1);
  await input.keyboard([{ type: 'down', key: 'W' }]);
  await awaitFrames(18);
  await input.keyboard([{ type: 'up', key: 'W' }]);
}
await Promise.all([observe(), move()]);
const p1 = await h.readPlayer();
return { before: p0.pos, after: p1.pos, moved: Math.hypot(p1.pos.x - p0.pos.x, p1.pos.z - p0.pos.z), samples };
