const H = require('./helpers.js');
const { UE } = H;

const created = [];
function makeBox(name, size, pos, rotX, rotZ) {
  const go = UE.GameObject.CreatePrimitive(UE.PrimitiveType.Cube);
  go.name = name;
  go.transform.localScale = new UE.Vector3(size.x, size.y, size.z);
  go.transform.position = new UE.Vector3(pos.x, pos.y, pos.z);
  if (rotX || rotZ) go.transform.rotation = UE.Quaternion.Euler(rotX || 0, 0, rotZ || 0);
  created.push(go);
  return go;
}

const results = [];
try {
  // Box-collider stairs: 8 steps, tread 0.28, riser 0.0555, x = 6
  // Step i top surface at y = 0.0555*(i+1), front edge at z = 4.64 - 0.28*i
  for (let i = 0; i < 8; i++) {
    const top = 0.0555 * (i + 1);
    const zFront = 4.64 - 0.28 * i;
    makeBox('tmp_bstep_' + i, { x: 1.5, y: top, z: 0.28 }, { x: 6, y: top / 2, z: zFront - 0.14 });
  }
  await awaitFrames(5);
  await H.teleport(6, 0.05, 5.6);
  const boxStepWalk = await H.walkTo(6, 2.3, { maxFrames: 160, speed: 0.3, stallFrames: 25 });
  results.push({ case: 'box-stairs-0.0555-riser', walk: boxStepWalk });

  // Ascending ramp, 11 degrees, low end at +Z (z=3.6), high end toward -Z
  const ramp = makeBox('tmp_ramp_up', { x: 1.5, y: 0.1, z: 3.0 }, { x: 10, y: 0.28, z: 2.1 });
  ramp.transform.rotation = UE.Quaternion.Euler(11, 0, 0);
  await awaitFrames(5);
  await H.teleport(10, 0.05, 3.9);
  const rampUpWalk = await H.walkTo(10, 0.9, { maxFrames: 160, speed: 0.3, stallFrames: 25 });
  results.push({ case: 'ramp-up-11deg', walk: rampUpWalk });
} finally {
  for (const go of created) if (go != null) UE.Object.Destroy(go);
  H.getActor().StopMove();
}
await awaitFrames(3);
return { results, finalPos: H.readPos() };
