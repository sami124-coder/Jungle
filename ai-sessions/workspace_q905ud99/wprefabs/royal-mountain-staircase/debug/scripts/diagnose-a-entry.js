const H = require('./helpers.js');
const { UE } = H;
const mask = ~(1 << 8);

function capsuleCastInfo(x, z, dirZ) {
  const r = 0.16;
  const h = 0.9;
  // Player capsule: center y = 0.45 (relative to foot), height 0.9 => two sphere centers
  const bottom = new UE.Vector3(x, 0.45 - (h / 2 - r) - 0.0, z);
  const top = new UE.Vector3(x, 0.45 + (h / 2 - r), z);
  const dir = new UE.Vector3(0, 0, dirZ);
  const hits = UE.Physics.CapsuleCastAll(bottom, top, r, dir, 0.35, mask);
  const arr = [];
  for (let i = 0; i < hits.Length; i++) {
    const hh = hits.get_Item(i);
    arr.push({
      obj: hh.collider.gameObject.name,
      type: hh.collider.GetType().Name,
      dist: H.round3(hh.distance),
      point: { x: H.round3(hh.point.x), y: H.round3(hh.point.y), z: H.round3(hh.point.z) },
      normal: { x: H.round3(hh.normal.x), y: H.round3(hh.normal.y), z: H.round3(hh.normal.z) },
      startPen: hh.distance === 0
    });
  }
  return arr;
}

function overlapAt(x, y, z) {
  const r = 0.16;
  const h = 0.9;
  const bottom = new UE.Vector3(x, y + (r), z);
  const top = new UE.Vector3(x, y + h - r, z);
  const cols = UE.Physics.OverlapCapsule(bottom, top, r, mask);
  const arr = [];
  for (let i = 0; i < cols.Length; i++) arr.push(cols.get_Item(i).gameObject.name);
  return arr;
}

const trials = [];
for (const x of [1.4, 1.93, 2.4]) {
  await H.teleport(x, 0.05, 5.2);
  const w = await H.walkTo(x, 3.5, { maxFrames: 60, speed: 0.3, stallFrames: 20 });
  const p = H.readPos();
  await H.getActor().StopMove();
  trials.push({
    x,
    walk: { ended: w.ended, start: w.start, end: w.end, samples: w.samples.slice(-4) },
    castFwdNegZ: capsuleCastInfo(p.x, p.z, -1),
    overlap: overlapAt(p.x, p.y, p.z)
  });
}
H.getActor().StopMove();
return { trials, finalPos: H.readPos() };
