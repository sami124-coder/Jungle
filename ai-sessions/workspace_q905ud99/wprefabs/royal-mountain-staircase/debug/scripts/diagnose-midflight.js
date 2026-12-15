const H = require('./helpers.js');
const { UE } = H;
const mask = ~(1 << 8);

function capsulePoints(x, y, z) {
  const r = 0.16, h = 0.9;
  return {
    bottom: new UE.Vector3(x, y + r, z),
    top: new UE.Vector3(x, y + h - r, z)
  };
}

function forwardCast(x, y, z, dz, lift) {
  const r = 0.16, h = 0.9;
  const bottom = new UE.Vector3(x, y + lift + r, z);
  const top = new UE.Vector3(x, y + lift + h - r, z);
  const hits = UE.Physics.CapsuleCastAll(bottom, top, r, new UE.Vector3(0, 0, dz), 0.3, mask);
  const arr = [];
  for (let i = 0; i < hits.Length; i++) {
    const hh = hits.get_Item(i);
    if (hh.collider.gameObject.name.startsWith('Player')) continue;
    arr.push({ obj: hh.collider.gameObject.name, dist: H.round3(hh.distance), point: { x: H.round3(hh.point.x), y: H.round3(hh.point.y), z: H.round3(hh.point.z) }, normal: { x: H.round3(hh.normal.x), y: H.round3(hh.normal.y), z: H.round3(hh.normal.z) }, pen: hh.distance === 0 });
  }
  return arr;
}

function overlap(x, y, z) {
  const p = capsulePoints(x, y, z);
  const cols = UE.Physics.OverlapCapsule(p.bottom, p.top, 0.16, mask);
  const arr = [];
  for (let i = 0; i < cols.Length; i++) {
    const n = cols.get_Item(i).gameObject.name;
    if (n.startsWith('Player')) continue;
    arr.push(n);
  }
  return arr;
}

// Put the player mid-flight on the A stairs, then test movement in 3 directions.
const p0 = await H.teleport(1.93, 0.8, 3.2);
await awaitFrames(10);
const stand = H.readPos();
const g = H.groundAt(stand.x, stand.z);
const probe = {
  stand: { x: H.round3(stand.x), y: H.round3(stand.y), z: H.round3(stand.z) },
  ground: g ? { y: H.round3(g.y), obj: g.obj, normalY: H.round3(g.normalY) } : null,
  castUp: forwardCast(stand.x, stand.y, stand.z, -1, 0.05),
  overlap: overlap(stand.x, stand.y, stand.z)
};

const moves = [];
for (const mv of [{ name: 'up(-Z)', x: 0, z: -0.3, target: [1.93, 1.1] }, { name: 'side(+X)', x: 0.3, z: 0, target: [2.7, 3.2] }, { name: 'down(+Z)', x: 0, z: 0.3, target: [1.93, 4.4] }]) {
  const a = H.getActor();
  await H.teleport(1.93, 0.8, 3.2);
  await awaitFrames(8);
  const start = H.readPos();
  const samples = [];
  try {
    for (let i = 0; i < 30; i++) {
      const p = H.readPos();
      if (i % 2 === 0) samples.push({ f: UE.Time.frameCount, x: H.round3(p.x), y: H.round3(p.y), z: H.round3(p.z), g: H.grounded() });
      a.MoveContinuously(new UE.Vector2(mv.x, mv.z));
      await awaitFrames(1);
    }
  } finally {
    a.StopMove();
  }
  const end = H.readPos();
  moves.push({ move: mv.name, start: { x: H.round3(start.x), y: H.round3(start.y), z: H.round3(start.z) }, end: { x: H.round3(end.x), y: H.round3(end.y), z: H.round3(end.z) }, samples });
}
return { probe, moves };
