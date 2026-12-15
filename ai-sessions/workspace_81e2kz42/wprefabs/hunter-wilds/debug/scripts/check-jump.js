// H: jump inputs (Space, native Jump button, actor:Jump) and platform limits.
const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();

function read() {
  const p = actor.position;
  let grounded = null, jh = null, canMove = null;
  try { grounded = actor.IsGrounded(); } catch (e) {}
  try { jh = actor.jumpHeight; } catch (e) {}
  try { canMove = actor.CanMove(); } catch (e) {}
  return { f: UE.Time.frameCount, y: +p.y.toFixed(4), grounded, jumpHeight: jh, canMove };
}

const result = { before: read() };

async function sampleWith(action, frames) {
  const samples = [read()];
  async function run() { await action(); }
  async function observe() {
    for (let i = 0; i < frames; i++) { samples.push(read()); await awaitFrames(1); }
  }
  await Promise.all([observe(), run()]);
  await awaitFrames(1);
  samples.push(read());
  const ys = samples.map(s => s.y);
  return { minY: +Math.min(...ys).toFixed(4), maxY: +Math.max(...ys).toFixed(4), samples };
}

result.space = await sampleWith(async () => {
  await input.keyboard([{ type: 'down', key: 'Space' }]);
  for (let i = 0; i < 8; i++) await awaitFrames(1);
  await input.keyboard([{ type: 'up', key: 'Space' }]);
}, 12);

const combatKey = await h.combatBindingKey();
result.actorJump = await lua.eval(combatKey, `
local actor = CS.DouyinActorService.GetLocalActor()
local out = {}
if actor == nil then return { ok = false, reason = 'actor-missing' } end
local ok, err = pcall(function() actor:Jump() end)
out.callOk = ok
out.err = ok and nil or tostring(err)
out.jumpHeight = actor.jumpHeight
return out
`);
result.afterActorJump = await sampleWith(async () => {
  await lua.eval(combatKey, `local actor = CS.DouyinActorService.GetLocalActor(); if actor ~= nil then pcall(function() actor:Jump() end) end`);
}, 10);

// Inspect the native Jump button implementation.
const jumpGo = UE.GameObject.Find('Jump');
if (jumpGo) {
  const comps = jumpGo.GetComponents(puer.$typeof(UE.Component));
  const types = [];
  for (let i = 0; i < comps.Length; i++) types.push(comps.get_Item(i).GetType().FullName);
  result.jumpButton = { path: jumpGo.name, active: jumpGo.activeInHierarchy, layer: jumpGo.layer, components: types };
  const etType = CS.UnityEngine.EventSystems && CS.UnityEngine.EventSystems.EventTrigger;
  const et = etType ? jumpGo.GetComponent(puer.$typeof(etType)) : null;
  if (et) {
    const entries = [];
    for (let i = 0; i < et.triggers.Count; i++) {
      const e = et.triggers.get_Item(i);
      entries.push({ eventID: e.eventID, count: e.callback.GetPersistentEventCount() });
    }
    result.jumpButton.eventTrigger = entries;
  }
} else result.jumpButton = null;

result.after = read();
return result;
