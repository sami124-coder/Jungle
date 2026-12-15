// Diagnostic: does actor:SetVisible(false) block jumping? Compare visible/hidden.
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();

async function collect(n) {
  const seg = [];
  for (let i = 0; i < n; i++) {
    seg.push(h.readState());
    await awaitFrames(1);
  }
  return {
    jumped: seg.some((s) => s.grounded === false),
    clips: Array.from(new Set(seg.map((s) => s.clip))),
    maxY: +Math.max(...seg.map((s) => s.actor.y)).toFixed(3),
    ys: seg.map((s) => +s.actor.y.toFixed(2)),
  };
}

const out = {};
await awaitFrames(2);
actor.SetVisible(true);
await awaitFrames(2);
actor.Jump();
out.visibleJump = await collect(8);
await awaitFrames(2);
await input.keyboard([{ type: 'press', key: 'Space' }]);
out.visibleSpace = await collect(8);
await awaitFrames(2);
actor.SetVisible(false);
await awaitFrames(2);
actor.Jump();
out.hiddenJump = await collect(8);
await input.keyboard([{ type: 'press', key: 'Space' }]);
out.hiddenSpace = await collect(8);
return out;
