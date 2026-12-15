// Check 10: 摆放药水 PlaceableItems/HealthPotion 回归，真实走近，预期 +1 且只结算一次。
const V = require('./verify-lib.js');
const UE = V.UE;
const actor = V.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };
const binds = await V.resolveBindings();
if (!binds.host) return { ok: false, reason: 'host-binding-missing' };

const HEALTH_PATH = V.PATHS.health;
const TARGET = { x: -1.2, z: 0 };
const STAGE = { x: -1.2, z: 1.8 };

function segmentDistance(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / (abx * abx + abz * abz)));
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

// 若克隆靠近接近路线，先重刷，避免走在路上误拾其它药水污染计数。
let clones = V.listClones();
let cycleCount = 0;
let clearance = null;
for (let i = 0; i < 8; i++) {
  clones = V.listClones();
  const near = clones.filter((c) => {
    const dStage = Math.hypot(c.pos.x - STAGE.x, c.pos.z - STAGE.z);
    const dPath = segmentDistance(c.pos.x, c.pos.z, STAGE.x, STAGE.z, TARGET.x, TARGET.z);
    return dStage < 1.0 || dPath < 1.2;
  });
  clearance = { nearCount: near.length, near: near.map((c) => ({ name: c.name, pos: c.pos })) };
  if (near.length === 0) break;
  await V.forceSpawnCycle(binds.host);
  await awaitFrames(12);
  cycleCount++;
}

const healthGoBefore = UE.GameObject.Find(HEALTH_PATH);
const before = {
  actor: V.actorPos(actor),
  host: await V.hostState(binds.host),
  ui: V.uiState(),
  placeableExists: healthGoBefore != null,
  cloneCount: clones.length,
  clearance,
  cycleCount,
  targetDist: Math.round(V.capsuleDistance(actor, { x: TARGET.x, y: 0.35, z: TARGET.z }) * 1000) / 1000,
};
if (!before.placeableExists) return { ok: false, reason: 'placeable-missing', before };

actor.Teleport(new UE.Vector3(STAGE.x, actor.position.y, STAGE.z));
await awaitFrames(15);
const staged = {
  actor: V.actorPos(actor),
  placeableExists: UE.GameObject.Find(HEALTH_PATH) != null,
  host: await V.hostState(binds.host),
};

const samples = [];
let stopReason = 'max-frames';
try {
  for (let i = 0; i < 100; i++) {
    if (UE.GameObject.Find(HEALTH_PATH) == null) { stopReason = 'picked'; break; }
    const p = actor.position;
    const dx = TARGET.x - p.x;
    const dz = TARGET.z - p.z;
    const d = Math.hypot(dx, dz);
    if (i % 2 === 0) samples.push({ frame: UE.Time.frameCount, dist: Math.round(d * 1000) / 1000, z: Math.round(p.z * 1000) / 1000 });
    if (d <= 0.02) { stopReason = 'reached-center'; break; }
    if (!actor.CanMove()) { stopReason = 'cannot-move'; break; }
    actor.MoveContinuously(new UE.Vector2((dx / d) * 0.3, (dz / d) * 0.3));
    await awaitFrames(1);
  }
} finally {
  actor.StopMove();
}
await awaitFrames(4);

const afterPickup = {
  actor: V.actorPos(actor),
  host: await V.hostState(binds.host),
  ui: V.uiState(),
  placeableExists: UE.GameObject.Find(HEALTH_PATH) != null,
  cloneCount: V.listClones().length,
};

// 额外等待，确认不存在二次结算。
await awaitFrames(30);
const settled = {
  host: await V.hostState(binds.host),
  ui: V.uiState(),
  placeableExists: UE.GameObject.Find(HEALTH_PATH) != null,
};

return { ok: true, before, staged, stopReason, samples, afterPickup, settled };
