// Terrain/obstacle traversal checks for the local player.
// Each scenario teleports only to establish the start point, then moves through the real MoveContinuously entry.
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

const original = { pos: actor.position, rot: actor.rotation };

function terrainY(x, z) {
  const hits = UE.Physics.RaycastAll(new UE.Vector3(x, 60, z), new UE.Vector3(0, -1, 0), 120, 1);
  let best = null;
  const extra = [];
  for (let i = 0; i < hits.Length; i++) {
    const c = hits.get_Item(i).collider;
    if (c.isTrigger) continue;
    if (c.gameObject.name === 'terrain') {
      if (best === null || hits.get_Item(i).point.y > best) best = hits.get_Item(i).point.y;
    } else if (c.gameObject.name !== 'PreviewFloor01') {
      extra.push({ name: c.gameObject.name, y: +hits.get_Item(i).point.y.toFixed(2) });
    }
  }
  return { y: best, other: extra };
}

function frameState() {
  const p = actor.position;
  const v = actor.velocity;
  let grounded = null;
  try { grounded = actor.IsGrounded(); } catch (e) {}
  const g = terrainY(p.x, p.z);
  return {
    f: UE.Time.frameCount,
    pos: { x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3) },
    vel: { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) },
    grounded,
    terrainY: g.y === null ? null : +g.y.toFixed(3),
    groundGap: g.y === null ? null : +(p.y - g.y).toFixed(3),
    other: g.other,
  };
}

async function settle(n) { for (let i = 0; i < n; i++) await awaitFrames(1); }

async function scenario(cfg) {
  actor.StopMove();
  actor.Teleport(new UE.Vector3(cfg.x, cfg.y, cfg.z));
  await settle(8);
  const start = frameState();
  const samples = [];
  let blockedAt = null;
  let maxStep = 0, maxDy = 0, maxGap = 0, minGap = 999, maxGroundGapDelta = 0;
  try {
    actor.MoveContinuously(new UE.Vector2(cfg.dx, cfg.dz));
    let prev = start;
    for (let i = 0; i < cfg.frames; i++) {
      await awaitFrames(1);
      const st = frameState();
      const dh = Math.hypot(st.pos.x - prev.pos.x, st.pos.z - prev.pos.z);
      const dy = st.pos.y - prev.pos.y;
      const gapDelta = (st.groundGap !== null && prev.groundGap !== null) ? st.groundGap - prev.groundGap : 0;
      maxStep = Math.max(maxStep, dh);
      maxDy = Math.max(maxDy, Math.abs(dy));
      maxGroundGapDelta = Math.max(maxGroundGapDelta, Math.abs(gapDelta));
      if (st.groundGap !== null) { maxGap = Math.max(maxGap, st.groundGap); minGap = Math.min(minGap, st.groundGap); }
      if (blockedAt === null && i > 2 && dh < 0.01) blockedAt = st.f;
      samples.push({ ...st, dh: +dh.toFixed(4), dy: +dy.toFixed(4) });
      prev = st;
    }
  } finally {
    actor.StopMove();
  }
  await settle(3);
  const end = frameState();
  return {
    name: cfg.name,
    start, end,
    movedHoriz: +Math.hypot(end.pos.x - start.pos.x, end.pos.z - start.pos.z).toFixed(3),
    maxStep: +maxStep.toFixed(4),
    maxDy: +maxDy.toFixed(4),
    maxGroundGap: +maxGap.toFixed(3),
    minGroundGap: +minGap.toFixed(3),
    maxGroundGapChange: +maxGroundGapDelta.toFixed(3),
    blockedAt,
    samples: samples.map(s => ({ f: s.f, x: s.pos.x, y: s.pos.y, z: s.pos.z, g: s.grounded, t: s.terrainY, gap: s.groundGap, dh: s.dh, other: s.other })),
  };
}

const results = [];
try {
  // A. Walk up the west slope (-X) from the meadow edge.
  results.push(await scenario({ name: 'slope-west', x: -15, y: 3.2, z: 55, dx: -0.25, dz: 0, frames: 26 }));
  // B. Walk into the tree trunk at ~(7,36).
  results.push(await scenario({ name: 'tree-trunk', x: 7, y: 0.7, z: 31.5, dx: 0, dz: 0.25, frames: 26 }));
  // C. Walk along the meadow back toward spawn (+X) for lateral check.
  results.push(await scenario({ name: 'lateral-east', x: -10, y: 2.0, z: 30, dx: 0.25, dz: 0, frames: 20 }));
} finally {
  actor.StopMove();
  actor.Teleport(original.pos, original.rot);
  await settle(3);
}
return { ok: true, restored: frameState(), results };

