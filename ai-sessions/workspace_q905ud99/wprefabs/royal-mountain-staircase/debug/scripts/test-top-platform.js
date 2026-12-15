const H = require('./helpers.js');
const { UE } = H;

const LIFT = 0.015, THICK = 0.18;
const created = [];
function addBox(xr, zr, top, lift) {
  const go = UE.GameObject.CreatePrimitive(UE.PrimitiveType.Cube);
  go.name = 'tmp_walkbox';
  go.transform.localScale = new UE.Vector3(xr[1] - xr[0], THICK, zr[1] - zr[0]);
  go.transform.position = new UE.Vector3((xr[0] + xr[1]) / 2, top + lift - THICK / 2, (zr[0] + zr[1]) / 2);
  created.push(go);
}
// last two C treads + top platform (raised above the model's inverted top face)
addBox([-2.88, -0.98], [0.44, 0.74], 3.20, LIFT);
addBox([-2.88, -0.98], [0.16, 0.46], 3.30, LIFT);
addBox([-2.92, -0.94], [-2.44, 0.20], 3.36, 0.01);
await awaitFrames(3);

const p0 = await H.teleport(-1.93, 3.45, 0.9);
await awaitFrames(6);
const walk = await H.walkTo(-1.93, -1.2, { maxFrames: 22, speed: 0.35, stallFrames: 8, tolerance: 0.2 });
const p = H.readPos();
for (const g of created) UE.Object.Destroy(g);
H.getActor().StopMove();
return { p0: { x: H.round3(p0.x), y: H.round3(p0.y), z: H.round3(p0.z) }, walk, final: { x: H.round3(p.x), y: H.round3(p.y), z: H.round3(p.z) } };
