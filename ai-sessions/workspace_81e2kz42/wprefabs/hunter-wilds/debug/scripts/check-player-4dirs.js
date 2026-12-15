// Four-direction movement check through MoveContinuously, sampled per frame.
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

function read() {
  const p = actor.position;
  let g = null; try { g = actor.IsGrounded(); } catch (e) {}
  const cam = UE.Camera.main;
  const cp = cam ? cam.transform.position : null;
  return {
    f: UE.Time.frameCount,
    x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3),
    g, camY: cp ? +cp.y.toFixed(3) : null,
  };
}

const dirs = [
  { name: 'forward+Z', v: [0, 0.25] },
  { name: 'back-Z', v: [0, -0.25] },
  { name: 'right+X', v: [0.25, 0] },
  { name: 'left-X', v: [-0.25, 0] },
];
const results = [];
for (const d of dirs) {
  actor.StopMove();
  for (let i = 0; i < 4; i++) await awaitFrames(1);
  const before = read();
  const samples = [];
  let maxDy = 0, maxCamDy = 0, minStep = 999, maxStep = 0;
  try {
    actor.MoveContinuously(new UE.Vector2(d.v[0], d.v[1]));
    let prev = before;
    for (let i = 0; i < 12; i++) {
      await awaitFrames(1);
      const cur = read();
      const dh = Math.hypot(cur.x - prev.x, cur.z - prev.z);
      const dy = Math.abs(cur.y - prev.y);
      const cdy = (cur.camY !== null && prev.camY !== null) ? Math.abs(cur.camY - prev.camY) : 0;
      if (i > 0) { minStep = Math.min(minStep, dh); maxStep = Math.max(maxStep, dh); maxDy = Math.max(maxDy, dy); maxCamDy = Math.max(maxCamDy, cdy); }
      samples.push({ ...cur, dh: +dh.toFixed(3), dy: +dy.toFixed(3) });
      prev = cur;
    }
  } finally { actor.StopMove(); }
  await awaitFrames(2);
  const end = read();
  results.push({
    name: d.name,
    before, end,
    moved: +Math.hypot(end.x - before.x, end.z - before.z).toFixed(2),
    minStep: +minStep.toFixed(3), maxStep: +maxStep.toFixed(3),
    maxDy: +maxDy.toFixed(3), maxCamDy: +maxCamDy.toFixed(3),
    groundedAll: samples.every(s => s.g === true),
    samples,
  });
}
return { ok: true, results };
