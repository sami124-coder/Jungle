const H = require('./helpers.js');
const { UE } = H;

function box(name, xRange, zRange, topY, thickness) {
  const w = xRange[1] - xRange[0];
  const d = zRange[1] - zRange[0];
  const go = UE.GameObject.CreatePrimitive(UE.PrimitiveType.Cube);
  go.name = name;
  go.transform.localScale = new UE.Vector3(w, thickness, d);
  go.transform.position = new UE.Vector3((xRange[0] + xRange[1]) / 2, topY - thickness / 2, (zRange[0] + zRange[1]) / 2);
  return go;
}

// A flight treads from the down-facing (visible-top) mesh faces.
const steps = [
  { y: 0.10, z: [4.36, 4.66] },
  { y: 0.22, z: [4.08, 4.38] },
  { y: 0.34, z: [3.80, 4.10] },
  { y: 0.44, z: [3.52, 3.82] },
  { y: 0.56, z: [3.24, 3.54] },
  { y: 0.66, z: [2.96, 3.26] },
  { y: 0.76, z: [2.68, 2.98] },
  { y: 0.88, z: [2.40, 2.70] },
  { y: 1.00, z: [2.12, 2.42] },
  { y: 1.10, z: [1.84, 2.14] },
  { y: 1.22, z: [1.56, 1.86] },
  { y: 1.32, z: [1.28, 1.58] }
];
const made = [];
for (const s of steps) made.push(box('tmp_floorstep', [0.98, 2.86], [s.z[0], s.z[1] + 0.02], s.y + 0.015, 0.2));
made.push(box('tmp_landing', [-1.0, 2.9], [-0.14, 1.32], 1.373 + 0.015, 0.2));
await awaitFrames(3);
const walk = await H.walkTo(1.93, 0.55, { maxFrames: 35, speed: 0.35, stallFrames: 10 });
for (const g of made) UE.Object.Destroy(g);
H.getActor().StopMove();
return { walk };
