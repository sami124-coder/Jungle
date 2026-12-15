const H = require('./helpers.js');
const { UE } = H;

const created = [];
function makeStep(name, top, zFront, useMesh) {
  const go = UE.GameObject.CreatePrimitive(UE.PrimitiveType.Cube);
  go.name = name;
  go.transform.localScale = new UE.Vector3(1.5, top, 0.28);
  go.transform.position = new UE.Vector3(6, top / 2, zFront - 0.14);
  if (useMesh) {
    const box = go.GetComponent(puer.$typeof(UE.BoxCollider));
    const shared = box != null ? null : null;
    const meshFilter = go.GetComponent(puer.$typeof(UE.MeshFilter));
    const mesh = meshFilter.sharedMesh;
    UE.Object.Destroy(box);
    const mc = go.AddComponent(puer.$typeof(UE.MeshCollider));
    mc.sharedMesh = mesh;
  }
  created.push(go);
  return go;
}

const results = [];
try {
  // 6 mesh-collider steps, same dimensions as the real stairs
  for (let i = 0; i < 6; i++) {
    const top = 0.0555 * (i + 1);
    makeStep('tmp_mstep_' + i, top, 4.64 - 0.28 * i, true);
  }
  await awaitFrames(5);
  await H.teleport(6, 0.05, 5.2);
  const meshWalk = await H.walkTo(6, 3.2, { maxFrames: 140, speed: 0.3, stallFrames: 25 });
  results.push({ case: 'mesh-stairs-0.0555-riser', walk: meshWalk });
} finally {
  for (const go of created) if (go != null) UE.Object.Destroy(go);
  H.getActor().StopMove();
}
await awaitFrames(3);
return { results, finalPos: H.readPos() };
