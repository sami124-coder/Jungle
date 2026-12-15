const H = require('./helpers.js');

const results = [];
// Stand on the first steps and try to walk up the A flight (no entrance transition).
const starts = [
  { x: 1.93, y: 0.4, z: 4.55 },
  { x: 1.93, y: 0.8, z: 3.2 },
  { x: 1.93, y: 1.4, z: 2.2 }
];
for (const s of starts) {
  const p0 = await H.teleport(s.x, s.y, s.z);
  await awaitFrames(10);
  const settled = H.readPos();
  const walk = await H.walkTo(1.93, 1.1, { maxFrames: 200, speed: 0.3, stallFrames: 25 });
  results.push({ start: H.safe(s), spawnedAt: { x: H.round3(p0.x), y: H.round3(p0.y), z: H.round3(p0.z) }, settled: { x: H.round3(settled.x), y: H.round3(settled.y), z: H.round3(settled.z) }, walk });
  H.getActor().StopMove();
}
return { results };
