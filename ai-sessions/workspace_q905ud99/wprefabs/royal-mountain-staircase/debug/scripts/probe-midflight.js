const H = require('./helpers.js');
const { UE } = H;
const mask = ~(1 << 8);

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
  const r = 0.16, h = 0.9;
  const cols = UE.Physics.OverlapCapsule(new UE.Vector3(x, y + r, z), new UE.Vector3(x, y + h - r, z), r, mask);
  const arr = [];
  for (let i = 0; i < cols.Length; i++) {
    const n = cols.get_Item(i).gameObject.name;
    if (n.startsWith('Player')) continue;
    arr.push(n);
  }
  return arr;
}

await H.teleport(1.93, 0.8, 3.2);
await awaitFrames(8);
const stand = H.readPos();
const g = H.groundAt(stand.x, stand.z);
const gAhead = H.groundAt(stand.x, stand.z - 0.3);
const gBehind = H.groundAt(stand.x, stand.z + 0.3);
return {
  stand: { x: H.round3(stand.x), y: H.round3(stand.y), z: H.round3(stand.z) },
  ground: g ? { y: H.round3(g.y), obj: g.obj, normalY: H.round3(g.normalY) } : null,
  groundAhead03: gAhead ? { y: H.round3(gAhead.y), normalY: H.round3(gAhead.normalY) } : null,
  groundBehind03: gBehind ? { y: H.round3(gBehind.y), normalY: H.round3(gBehind.normalY) } : null,
  castUp: forwardCast(stand.x, stand.y, stand.z, -1, 0.05),
  overlap: overlap(stand.x, stand.y, stand.z)
};
