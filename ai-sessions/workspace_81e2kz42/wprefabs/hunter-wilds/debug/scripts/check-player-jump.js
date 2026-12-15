// Jump entry validation: Space keyboard, native Jump() call, and jumpHeight runtime value.
const h = require('./helpers.js');

const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

const read = () => {
  const p = actor.position;
  const v = actor.velocity;
  let grounded = null;
  try { grounded = actor.IsGrounded(); } catch (e) { grounded = null; }
  let jh = null;
  try { jh = actor.jumpHeight; } catch (e) { jh = null; }
  return {
    frame: CS.UnityEngine.Time.frameCount,
    time: +CS.UnityEngine.Time.time.toFixed(3),
    pos: { x: +p.x.toFixed(4), y: +p.y.toFixed(4), z: +p.z.toFixed(4) },
    vel: { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) },
    grounded, jumpHeight: jh,
  };
};

const originalJumpHeight = read().jumpHeight;
const results = [];

async function observeJump(label, trigger) {
  const before = read();
  const samples = [];
  let triggerDone = false;
  async function observe() {
    for (let i = 0; i < 18; i++) {
      samples.push(read());
      await awaitFrames(1);
    }
  }
  async function act() {
    await trigger();
    triggerDone = true;
  }
  await Promise.all([observe(), act()]);
  // Wait for landing if still airborne.
  let landed = false;
  for (let i = 0; i < 15; i++) {
    const st = read();
    samples.push(st);
    if (st.grounded === true && st.vel.y <= 0.01) { landed = true; break; }
    await awaitFrames(1);
  }
  const ys = samples.map(s => s.pos.y);
  const maxY = Math.max(...ys);
  const minY = Math.min(...ys);
  results.push({
    label,
    triggerDone,
    before,
    maxY: +maxY.toFixed(4),
    minY: +minY.toFixed(4),
    rise: +(maxY - before.pos.y).toFixed(4),
    maxAbsVy: +Math.max(...samples.map(s => Math.abs(s.vel.y))).toFixed(3),
    groundedAfter: samples[samples.length - 1].grounded,
    landed,
    final: samples[samples.length - 1],
    samples: samples.map(s => ({ f: s.frame, y: s.pos.y, vy: s.vel.y, g: s.grounded, jh: s.jumpHeight })),
  });
}

try {
  // 1. Default jumpHeight (-1) with real keyboard Space.
  await observeJump('space-default-jumpHeight', async () => {
    await input.keyboard([{ type: 'press', key: 'Space' }]);
  });

  // 2. Restore jump height at runtime and retry the real keyboard Space entry.
  actor.jumpHeight = 1.3;
  await awaitFrames(3);
  await observeJump('space-jumpHeight1.3', async () => {
    await input.keyboard([{ type: 'press', key: 'Space' }]);
  });

  // 3. Native Jump() API with runtime jump height.
  await observeJump('nativeJump-jumpHeight1.3', async () => {
    actor.Jump();
  });
} finally {
  try { actor.StopMove(); } catch (e) {}
}

// Restore original runtime property.
try { actor.jumpHeight = originalJumpHeight; } catch (e) {}

return { ok: true, originalJumpHeight, results };
