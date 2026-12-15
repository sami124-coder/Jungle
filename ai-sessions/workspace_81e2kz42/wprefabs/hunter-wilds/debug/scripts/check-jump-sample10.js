// Follow the Hammlet sample exactly: set jumpHeight = 10 and use Jump().
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };
const UE = CS.UnityEngine;
actor.StopMove();
const out = [];
for (const val of [10, 5]) {
  try { actor.jumpHeight = val; } catch (e) {}
  await awaitFrames(2);
  let jh = null; try { jh = actor.jumpHeight; } catch (e) {}
  const p0 = actor.position;
  const ys = [];
  try { actor.Jump(); } catch (e) {}
  for (let i = 0; i < 14; i++) {
    const p = actor.position;
    let g = null; try { g = actor.IsGrounded(); } catch (e) {}
    ys.push({ f: UE.Time.frameCount, y: +p.y.toFixed(3), vy: +actor.velocity.y.toFixed(2), g });
    await awaitFrames(1);
  }
  out.push({
    set: val,
    readBack: jh,
    startY: +p0.y.toFixed(3),
    maxY: +Math.max(...ys.map(s => s.y)).toFixed(3),
    rise: +(Math.max(...ys.map(s => s.y)) - p0.y).toFixed(3),
    samples: ys,
  });
}
try { actor.jumpHeight = -1; } catch (e) {}
actor.StopMove();
return { ok: true, out };
