const H = require('./helpers.js');

// Descending branch: from the A platform stairs top down to the ground.
const p0 = await H.teleport(1.93, 1.6, 1.15);
await awaitFrames(5);
const start = H.readPos();
const leg = await H.walkTo(1.93, 5.4, { maxFrames: 28, speed: 0.35, stallFrames: 10, tolerance: 0.3 });
const p = H.readPos();
H.getActor().StopMove();
return {
  start: { x: H.round3(start.x), y: H.round3(start.y), z: H.round3(start.z) },
  leg,
  final: { x: H.round3(p.x), y: H.round3(p.y), z: H.round3(p.z) }
};
