const H = require('./helpers.js');
const { UE } = H;

// Collision walkway: top surfaces of the visible treads (measured from the
// model's inverted stair-top faces) + the three landings.
// `top` here is the final box top surface; 1.5 cm above treads, 1 cm above landings.
const BOXES = [
  // A flight: x 0.98..2.86, rises toward -Z
  [0.98, 2.86, 4.36, 4.66, 0.115],
  [0.98, 2.86, 4.08, 4.38, 0.235],
  [0.98, 2.86, 3.80, 4.10, 0.355],
  [0.98, 2.86, 3.52, 3.82, 0.455],
  [0.98, 2.86, 3.24, 3.54, 0.575],
  [0.98, 2.86, 2.96, 3.26, 0.675],
  [0.98, 2.86, 2.68, 2.98, 0.775],
  [0.98, 2.86, 2.40, 2.70, 0.895],
  [0.98, 2.86, 2.12, 2.42, 1.015],
  [0.98, 2.86, 1.84, 2.14, 1.115],
  [0.98, 2.86, 1.56, 1.86, 1.235],
  [0.98, 2.86, 1.28, 1.58, 1.335],
  // B flight: x -0.98..0.92, rises toward +Z
  [-0.98, 0.92, 1.28, 1.58, 1.435],
  [-0.98, 0.92, 1.56, 1.86, 1.555],
  [-0.98, 0.92, 1.84, 2.14, 1.655],
  [-0.98, 0.92, 2.12, 2.42, 1.775],
  [-0.98, 0.92, 2.40, 2.70, 1.895],
  [-0.98, 0.92, 2.68, 2.98, 1.995],
  [-0.98, 0.92, 2.96, 3.26, 2.095],
  // C flight: x -2.88..-0.98, rises toward -Z
  [-2.88, -0.98, 2.96, 3.26, 2.215],
  [-2.88, -0.98, 2.68, 2.98, 2.315],
  [-2.88, -0.98, 2.40, 2.70, 2.435],
  [-2.88, -0.98, 2.12, 2.42, 2.535],
  [-2.88, -0.98, 1.84, 2.14, 2.655],
  [-2.88, -0.98, 1.56, 1.86, 2.775],
  [-2.88, -0.98, 1.28, 1.58, 2.875],
  [-2.88, -0.98, 1.00, 1.30, 2.995],
  [-2.88, -0.98, 0.72, 1.02, 3.095],
  [-2.88, -0.98, 0.44, 0.74, 3.215],
  [-2.88, -0.98, 0.16, 0.46, 3.315],
  // landings
  [-1.00, 2.90, -0.14, 1.32, 1.39],
  [-2.92, 0.94, 3.22, 4.68, 2.17],
  [-2.92, -0.94, -2.44, 0.20, 3.37]
];
const THICK = 0.18;
const created = [];
for (const b of BOXES) {
  const go = UE.GameObject.CreatePrimitive(UE.PrimitiveType.Cube);
  go.name = 'tmp_walkbox';
  go.transform.localScale = new UE.Vector3(b[1] - b[0], THICK, b[3] - b[2] + 0.04);
  go.transform.position = new UE.Vector3((b[0] + b[1]) / 2, b[4] - THICK / 2, (b[2] + b[3]) / 2);
  created.push(go);
}
await awaitFrames(3);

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
await H.teleport(1.93, 0.05, 5.4);
await awaitFrames(6);
for (const wp of waypoints) {
  const leg = await H.walkTo(wp.x, wp.z, { maxFrames: 26, speed: 0.35, stallFrames: 8, tolerance: 0.2 });
  legs.push({ name: wp.name, ended: leg.ended, end: leg.end, remaining: leg.remaining, samples: leg.samples });
  if (leg.ended !== 'reached') break;
}
const finalPos = H.readPos();
for (const g of created) UE.Object.Destroy(g);
H.getActor().StopMove();
return { legs, final: { x: H.round3(finalPos.x), y: H.round3(finalPos.y), z: H.round3(finalPos.z) } };
