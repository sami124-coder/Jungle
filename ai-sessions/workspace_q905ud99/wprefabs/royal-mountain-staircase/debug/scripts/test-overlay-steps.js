const H = require('./helpers.js');
const { UE } = H;

// Build tread boxes from the actual topmost surface profile along the A flight.
function profile(x, zFrom, zTo, dz) {
  const pts = [];
  for (let z = zFrom; z >= zTo; z -= dz) {
    const g = H.groundAt(x, Math.round(z * 1000) / 1000);
    pts.push({ z: Math.round(z * 1000) / 1000, y: g ? Math.round(g.y * 1000) / 1000 : null });
  }
  return pts;
}

function buildStepsFromProfile(pts, xMin, xMax, lift) {
  const groups = [];
  for (const p of pts) {
    if (p.y == null) continue;
    const last = groups[groups.length - 1];
    if (last && Math.abs(last.y - p.y) < 0.012) {
      last.zFrom = Math.max(last.zFrom, p.z);
      last.zTo = Math.min(last.zTo, p.z);
    } else {
      groups.push({ y: p.y, zFrom: p.z, zTo: p.z });
    }
  }
  const made = [];
  for (const g of groups) {
    if (g.zFrom - g.zTo < 0.05) continue;
    const top = g.y + lift;
    const zFront = g.zFrom + 0.02;
    const zBack = g.zTo;
    const sizeZ = zFront - zBack;
    if (sizeZ <= 0.03) continue;
    const go = UE.GameObject.CreatePrimitive(UE.PrimitiveType.Cube);
    go.name = 'tmp_tread_' + made.length;
    go.transform.localScale = new UE.Vector3(xMax - xMin, top, sizeZ);
    go.transform.position = new UE.Vector3((xMin + xMax) / 2, top / 2, (zFront + zBack) / 2);
    made.push({ go, y: top, zRange: [Math.round(zBack * 1000) / 1000, Math.round(zFront * 1000) / 1000] });
  }
  return made;
}

const pts = profile(1.93, 4.86, 3.1, 0.02);
const made = buildStepsFromProfile(pts, 1.25, 2.55, 0.012);
await awaitFrames(3);
const walk = await H.walkTo(1.93, 3.0, { maxFrames: 40, speed: 0.3, stallFrames: 12 });
for (const m of made) UE.Object.Destroy(m.go);
H.getActor().StopMove();
await awaitFrames(2);
return {
  profile: pts.filter((p, i) => i % 5 === 0),
  steps: made.map((m) => ({ y: Math.round(m.y * 1000) / 1000, z: m.zRange })),
  walk
};
