const UE = CS.UnityEngine;

function getActor() {
  const actor = CS.DouyinActorService.GetLocalActor();
  if (actor == null || actor.isLocal !== true) throw new Error('local-actor-missing');
  return actor;
}

function readPos() {
  const a = getActor();
  const p = a.position;
  return { x: p.x, y: p.y, z: p.z };
}

function round3(v) { return Math.round(v * 1000) / 1000; }

function safe(p) {
  const ok = [p.x, p.y, p.z].every((v) => Number.isFinite(v) && v >= 0 && v <= 255);
  return { ok, p: { x: p.x, y: p.y, z: p.z } };
}

function grounded() {
  const a = getActor();
  try { return a.IsGrounded(); } catch (e) { return null; }
}

async function teleport(x, y, z) {
  const a = getActor();
  a.StopMove();
  a.Teleport(new UE.Vector3(x, y, z));
  await awaitFrames(12);
  return readPos();
}

// Ground height from physics raycast at a point, ignoring the player layer.
function groundAt(x, z, fromY = 9) {
  const mask = ~(1 << 8);
  const hits = UE.Physics.RaycastAll(new UE.Vector3(x, fromY, z), new UE.Vector3(0, -1, 0), fromY + 2, mask);
  let best = null;
  for (let i = 0; i < hits.Length; i++) {
    const h = hits.get_Item(i);
    if (h.collider.gameObject.name.startsWith('Preview')) continue;
    if (best == null || h.point.y > best.y) {
      best = { y: h.point.y, obj: h.collider.gameObject.name, normalY: h.normal.y, x: h.point.x, z: h.point.z };
    }
  }
  return best;
}

// Walk toward a waypoint with world-space MoveContinuously, sampling each frame.
// Stops when within tolerance, when no horizontal progress for stallFrames, or at maxFrames.
async function walkTo(tx, tz, opts = {}) {
  const a = getActor();
  const tolerance = opts.tolerance != null ? opts.tolerance : 0.18;
  const maxFrames = opts.maxFrames != null ? opts.maxFrames : 160;
  const stallFrames = opts.stallFrames != null ? opts.stallFrames : 25;
  const speed = opts.speed != null ? opts.speed : 0.3;
  const samples = [];
  const start = readPos();
  let stall = 0;
  let bestDist = Infinity;
  let last = start;
  let ended = 'max-frames';
  try {
    for (let f = 0; f < maxFrames; f++) {
      const p = readPos();
      const dx = tx - p.x;
      const dz = tz - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < bestDist - 0.01) { bestDist = dist; stall = 0; } else { stall++; }
      if (f % 2 === 0) samples.push({ f: UE.Time.frameCount, x: round3(p.x), y: round3(p.y), z: round3(p.z), d: round3(dist), g: grounded() });
      if (dist <= tolerance) { ended = 'reached'; break; }
      if (stall >= stallFrames) { ended = 'stalled'; break; }
      a.MoveContinuously(new UE.Vector2((dx / dist) * speed, (dz / dist) * speed));
      await awaitFrames(1);
      last = p;
    }
  } finally {
    a.StopMove();
  }
  const end = readPos();
  return { ended, start: { x: round3(start.x), y: round3(start.y), z: round3(start.z) }, end: { x: round3(end.x), y: round3(end.y), z: round3(end.z) }, samples, remaining: round3(Math.hypot(tx - end.x, tz - end.z)) };
}

module.exports = { UE, getActor, readPos, round3, safe, grounded, teleport, groundAt, walkTo };
