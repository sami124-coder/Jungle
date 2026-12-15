const h = require('./helpers.js');
h.resetBindingCache();
const info = await lua.eval(await h.combatBindingKey(), `
local actor = CS.DouyinActorService.GetLocalActor()
if actor == nil then return nil end
local okJ, jh = pcall(function() return actor.jumpHeight end)
local okS, sp = pcall(function() return actor.speed end)
local okC, cm = pcall(function() return actor.CanMove() end)
return { jumpHeight = okJ and jh or nil, speed = okS and sp or nil, canMove = okC and cm or nil }
`);
const series = [];
async function observe() {
  for (let i = 0; i < 26; i++) {
    const p = await h.readPlayer();
    series.push({ f: CS.UnityEngine.Time.frameCount, y: +p.pos.y.toFixed(4), vy: +p.vel.y.toFixed(3), g: p.grounded });
    await awaitFrames(1);
  }
}
async function doJump() {
  await awaitFrames(2);
  await lua.eval(await h.combatBindingKey(), `local a = CS.DouyinActorService.GetLocalActor(); a:Jump(); return true`);
}
await Promise.all([observe(), doJump()]);
return { info, series, maxY: Math.max(...series.map(s => s.y)), airborne: series.filter(s => s.g === false).length };
