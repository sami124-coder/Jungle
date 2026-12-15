const H = require('./helpers.js');

// Natural approach from the spawn area around the rock base to the stair foot.
const spawn = await H.teleport(0.0, 0.05, -4.0);
await awaitFrames(6);
const legs = [];
const waypoints = [
  { name: 'right-side', x: 4.6, z: -2.0 },
  { name: 'front', x: 4.6, z: 6.2 },
  { name: 'stair-foot', x: 1.93, z: 5.6 }
];
for (const wp of waypoints) {
  const leg = await H.walkTo(wp.x, wp.z, { maxFrames: 30, speed: 0.35, stallFrames: 10, tolerance: 0.25 });
  legs.push({ name: wp.name, ended: leg.ended, end: leg.end, remaining: leg.remaining });
  if (leg.ended !== 'reached') break;
}
const p = H.readPos();
H.getActor().StopMove();
return { spawn: { x: H.round3(spawn.x), y: H.round3(spawn.y), z: H.round3(spawn.z) }, legs, final: { x: H.round3(p.x), y: H.round3(p.y), z: H.round3(p.z) } };
