const h = require('./helpers.js');
h.resetBindingCache();
const combat = await h.combatBindingKey();

const tp = await h.teleportPlayer(0, 6, 70);
await awaitFrames(12);
const landed = await h.readPlayer();

async function sample(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = await h.readPlayer();
    out.push({ f: CS.UnityEngine.Time.frameCount, x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(4), z: +p.pos.z.toFixed(2), vy: +p.vel.y.toFixed(3), g: p.grounded });
    await awaitFrames(1);
  }
  return out;
}

// Try native jump at terrain
const s1 = await sample(3);
await lua.eval(combat, `local a = CS.DouyinActorService.GetLocalActor(); a:Jump(); return true`);
const afterJump1 = await sample(22);

// Try with explicit jumpHeight then jump
const setH = await lua.eval(combat, `
local a = CS.DouyinActorService.GetLocalActor()
local before = a.jumpHeight
a.jumpHeight = 3
a:Jump()
return { before = before, after = a.jumpHeight }
`);
const afterJump2 = await sample(26);

const all = [...s1, ...afterJump1, ...afterJump2];
return {
  teleport: tp, landed: { pos: landed.pos, grounded: landed.grounded },
  jumpHeightSet: setH,
  maxY: Math.max(...all.map(s => s.y)), minY: Math.min(...all.map(s => s.y)),
  airborne: all.filter(s => s.g === false).length,
  s1, afterJump1, afterJump2,
};
