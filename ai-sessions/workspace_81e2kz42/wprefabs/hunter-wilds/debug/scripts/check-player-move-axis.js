// Move the local player continuously along a world axis and sample per-frame motion.
// Args are configured below; keep moves short and safe inside [0,255].
const h = require('./helpers.js');
const UE = CS.UnityEngine;

const CFG = {
  dirX: 0,
  dirZ: 0.25,
  frames: 20,
  settleFrames: 8,
};

const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

const read = async () => {
  const p = actor.position;
  const vel = actor.velocity;
  const e = actor.rotation.eulerAngles;
  let grounded = null;
  try { grounded = actor.IsGrounded(); } catch (err) { grounded = null; }
  const cam = CS.UnityEngine.Camera.main;
  const cp = cam ? cam.transform.position : null;
  return {
    frame: CS.UnityEngine.Time.frameCount,
    time: +CS.UnityEngine.Time.time.toFixed(3),
    dt: +CS.UnityEngine.Time.deltaTime.toFixed(4),
    pos: { x: +p.x.toFixed(4), y: +p.y.toFixed(4), z: +p.z.toFixed(4) },
    vel: { x: +vel.x.toFixed(4), y: +vel.y.toFixed(4), z: +vel.z.toFixed(4) },
    yaw: +e.y.toFixed(2),
    grounded,
    camera: cp ? { x: +cp.x.toFixed(3), y: +cp.y.toFixed(3), z: +cp.z.toFixed(3) } : null,
  };
};

// Wait for any pre-existing motion to settle without writing pose.
for (let i = 0; i < CFG.settleFrames; i++) await awaitFrames(1);
const before = await read();

const samples = [];
let maxDh = 0, maxDy = 0, maxAbsVy = 0, maxCamDy = 0, minStep = Infinity, maxStep = 0;
try {
  actor.MoveContinuously(new UE.Vector2(CFG.dirX, CFG.dirZ));
  let prev = before;
  for (let i = 0; i < CFG.frames; i++) {
    await awaitFrames(1);
    const cur = await read();
    const dh = Math.hypot(cur.pos.x - prev.pos.x, cur.pos.z - prev.pos.z);
    const dy = cur.pos.y - prev.pos.y;
    const camDy = (prev.camera && cur.camera) ? cur.camera.y - prev.camera.y : 0;
    if (i > 0) { // ignore first input frame for per-step statistics
      maxDh = Math.max(maxDh, dh);
      maxDy = Math.max(maxDy, Math.abs(dy));
      maxAbsVy = Math.max(maxAbsVy, Math.abs(cur.vel.y));
      maxCamDy = Math.max(maxCamDy, Math.abs(camDy));
      minStep = Math.min(minStep, dh);
      maxStep = Math.max(maxStep, dh);
    }
    samples.push({ ...cur, dh: +dh.toFixed(4), dy: +dy.toFixed(4), camDy: +camDy.toFixed(4) });
    prev = cur;
  }
} finally {
  actor.StopMove();
}
// Post-stop settle.
const stopSamples = [];
for (let i = 0; i < 5; i++) { await awaitFrames(1); stopSamples.push(await read()); }
const after = stopSamples[stopSamples.length - 1];
const totalDh = Math.hypot(after.pos.x - before.pos.x, after.pos.z - before.pos.z);

return {
  before,
  after,
  totalHorizontal: +totalDh.toFixed(3),
  maxStep: +maxStep.toFixed(4),
  minStepAfterFirst: isFinite(minStep) ? +minStep.toFixed(4) : null,
  maxDriftY: +maxDy.toFixed(4),
  maxAbsVy: +maxAbsVy.toFixed(4),
  maxCameraDY: +maxCamDy.toFixed(4),
  samples,
  stopSamples: stopSamples.map(s => ({ frame: s.frame, pos: s.pos, grounded: s.grounded, vel: s.vel })),
};
