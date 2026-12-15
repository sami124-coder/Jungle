// Experiment: find a runtime jumpHeight value that enables Jump(), using the native Jump() entry.
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };
const UE = CS.UnityEngine;

const read = () => {
  const p = actor.position;
  let grounded = null, jh = null;
  try { grounded = actor.IsGrounded(); } catch (e) {}
  try { jh = actor.jumpHeight; } catch (e) {}
  return { f: UE.Time.frameCount, y: +p.y.toFixed(4), vy: +actor.velocity.y.toFixed(3), grounded, jh };
};

async function trial(setValue) {
  actor.StopMove();
  try { actor.jumpHeight = setValue; } catch (e) {}
  await awaitFrames(2);
  const before = read();
  const ys = [];
  let jumpErr = null;
  try { actor.Jump(); } catch (e) { jumpErr = String(e); }
  for (let i = 0; i < 12; i++) { ys.push(read()); await awaitFrames(1); }
  return {
    setValue,
    jumpErr,
    before,
    maxRise: +(Math.max(...ys.map(s => s.y)) - before.y).toFixed(4),
    minY: +Math.min(...ys.map(s => s.y)).toFixed(4),
    final: ys[ys.length - 1],
    ys: ys.map(s => ({ f: s.f, y: s.y, vy: s.vy, g: s.grounded, jh: s.jh })),
  };
}

const results = [];
try {
  results.push(await trial(-1.3));
  results.push(await trial(-2.0));
  results.push(await trial(0.0));
  results.push(await trial(1.3));
} finally {
  try { actor.jumpHeight = -1; } catch (e) {}
  actor.StopMove();
}
return { ok: true, results };
