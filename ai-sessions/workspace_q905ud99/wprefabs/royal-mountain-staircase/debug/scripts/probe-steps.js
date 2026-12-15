const H = require('./helpers.js');
const { UE } = H;

function makeBox(name, size, pos, rotX) {
  const go = UE.GameObject.CreatePrimitive(UE.PrimitiveType.Cube);
  go.name = name;
  go.transform.localScale = new UE.Vector3(size.x, size.y, size.z);
  go.transform.position = new UE.Vector3(pos.x, pos.y, pos.z);
  if (rotX) go.transform.rotation = UE.Quaternion.Euler(rotX, 0, 0);
  return go;
}

const created = [];
const results = [];
try {
  // Case 1: 5cm step (like the real stairs' riser) on clear floor
  created.push(makeBox('tmp_step_005', { x: 2, y: 0.05, z: 2 }, { x: 6, y: 0.025, z: 2 }));
  await awaitFrames(5);
  await H.teleport(6, 0.05, 0.2);
  const w1 = await H.walkTo(6, 2.8, { maxFrames: 120, speed: 0.3 });
  results.push({ case: 'step-5cm', walk: w1 });

  // Case 2: 11 degree ramp, top surface rising toward -Z
  const rampY = 0.15;
  const ramp = makeBox('tmp_ramp_11deg', { x: 2, y: 0.1, z: 2.5 }, { x: 10, y: rampY, z: 2 });
  ramp.transform.rotation = UE.Quaternion.Euler(11, 0, 0);
  created.push(ramp);
  await awaitFrames(5);
  await H.teleport(10, 0.05, 0.6);
  const w2 = await H.walkTo(10, 3.2, { maxFrames: 160, speed: 0.3 });
  results.push({ case: 'ramp-11deg', walk: w2 });

  // Case 3: 30cm step
  created.push(makeBox('tmp_step_030', { x: 2, y: 0.3, z: 2 }, { x: 14, y: 0.15, z: 2 }));
  await awaitFrames(5);
  await H.teleport(14, 0.05, 0.2);
  const w3 = await H.walkTo(14, 2.8, { maxFrames: 120, speed: 0.3 });
  results.push({ case: 'step-30cm', walk: w3 });
} finally {
  for (const go of created) {
    if (go != null) UE.Object.Destroy(go);
  }
  H.getActor().StopMove();
}
await awaitFrames(3);
return { results, finalPos: H.readPos() };
