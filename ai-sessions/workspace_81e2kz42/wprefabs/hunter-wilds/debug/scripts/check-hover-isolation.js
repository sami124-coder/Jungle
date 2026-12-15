const h = require('./helpers.js');
h.resetBindingCache();
const key = await h.hunterBindingKey();

// Place the player low, then reproduce the "hover exactly 3.2m above player" fly configuration.
const tp = await h.teleportPlayer(2, 0.5, 60);
const setup = await lua.eval(key, `
local r = self.transform
local p = CS.DouyinActorService.GetLocalActor().position
r.position = CS.UnityEngine.Vector3(p.x + 0.5, p.y + 3.2, p.z + 0.5)
local targets = { state = 'fly', stateTime = 0, groundY = 0, cooldownUntil = 0, blockedCount = 0, steerUntil = 0, steerCooldownUntil = 0 }
local found = {}
local i = 1
while true do
  local n, v = debug.getupvalue(Update, i)
  if n == nil then break end
  if targets[n] ~= nil then
    local ok = debug.setupvalue(Update, i, targets[n])
    found[n] = ok
  end
  i = i + 1
end
return { set = found, pos = { x = r.position.x, y = r.position.y, z = r.position.z } }
`);

const series = [];
for (let i = 0; i < 34; i++) {
  const s = await h.readHunterFlat();
  series.push({ f: s.frame, st: s.state, an: s.anim, x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2), gy: s.groundY, py: +s.player.y.toFixed(3) });
  await awaitFrames(1);
}
const transitions = [];
for (let i = 1; i < series.length; i++) {
  if (series[i].st !== series[i - 1].st) transitions.push({ f: series[i].f, from: series[i - 1].st, to: series[i].st, y: series[i].y });
}
return { tp, setup, transitions, states: [...new Set(series.map(s => s.st))], anims: [...new Set(series.map(s => s.an))], series, combat: await h.readCombat() };
