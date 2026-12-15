const H = require('./helpers.js');
const { UE } = H;

// Fine step profile along the A flight centerline and a side lane.
const lines = {};
for (const x of [1.93, 1.4, 2.3]) {
  const pts = [];
  for (let z = 5.0; z >= 3.8; z -= 0.02) {
    const g = H.groundAt(x, z);
    pts.push({ z: H.round3(z), y: g ? H.round3(g.y) : null, n: g ? H.round3(g.normalY) : null });
  }
  lines[String(x)] = pts;
}

// Walk from the ground in front of the A flight toward the stairs.
const tel = H.safe({ x: 1.93, y: 0.05, z: 5.3 });
const pos0 = await H.teleport(1.93, 0.05, 5.3);
const walk = await H.walkTo(1.93, 2.6, { maxFrames: 200, speed: 0.3 });

return { lines, teleportTargetSafe: tel, pos0, walk };
