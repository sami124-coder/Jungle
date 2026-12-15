const H = require('./helpers.js');

// End-to-end climb using only the prefab's collision (no temporary helpers).
const start = await H.teleport(1.93, 0.05, 5.4);
await awaitFrames(6);
const waypoints = [
  { name: 'A-top', x: 1.93, z: 1.45 },
  { name: 'A-platform', x: 1.93, z: 1.0 },
  { name: 'B-bottom', x: 0.0, z: 1.05 },
  { name: 'B-up', x: 0.0, z: 3.6 },
  { name: 'C-entry', x: -1.93, z: 3.9 },
  { name: 'C-up', x: -1.93, z: 0.35 },
  { name: 'TopPlatform', x: -1.93, z: -1.4 }
];
const legs = [];
for (const wp of waypoints) {
  const leg = await H.walkTo(wp.x, wp.z, { maxFrames: 26, speed: 0.35, stallFrames: 8, tolerance: 0.2 });
  legs.push({ name: wp.name, ended: leg.ended, end: leg.end, remaining: leg.remaining, samples: leg.samples });
  if (leg.ended !== 'reached') break;
}
const p = H.readPos();
const g = H.groundAt(p.x, p.z);
H.getActor().StopMove();
return {
  start: { x: H.round3(start.x), y: H.round3(start.y), z: H.round3(start.z) },
  legs,
  final: { x: H.round3(p.x), y: H.round3(p.y), z: H.round3(p.z) },
  groundUnderPlayer: g ? H.round3(g.y) : null
};
