// Diagnostic: is native jump disabled by jumpHeight=-1? Test actor.Jump and Space with jumpHeight set.
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();

async function collect(n, label) {
  const seg = [];
  for (let i = 0; i < n; i++) {
    seg.push(h.readState());
    await awaitFrames(1);
  }
  return {
    label,
    jumped: seg.some((s) => s.grounded === false),
    clips: Array.from(new Set(seg.map((s) => s.clip))),
    maxY: +Math.max(...seg.map((s) => s.actor.y)).toFixed(3),
    minY: +Math.min(...seg.map((s) => s.actor.y)).toFixed(3),
    samples: seg,
  };
}

const out = { initialJumpHeight: Number(actor.jumpHeight), gravityScale: Number(actor.gravityScale) };
actor.Jump();
out.directJump = await collect(8, 'actor.Jump()');
out.afterDirect = { grounded: actor.IsGrounded(), y: +Number(actor.position.y).toFixed(3) };

actor.jumpHeight = 1.0;
out.setJumpHeight = Number(actor.jumpHeight);
await awaitFrames(2);
await input.keyboard([{ type: 'press', key: 'Space' }]);
out.spaceWithHeight = await collect(14, 'Space with jumpHeight=1');
out.afterSpace = { grounded: actor.IsGrounded(), y: +Number(actor.position.y).toFixed(3), jumpHeight: Number(actor.jumpHeight) };
actor.jumpHeight = -1;
return out;
