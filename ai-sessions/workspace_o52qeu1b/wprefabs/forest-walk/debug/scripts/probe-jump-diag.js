// Diagnose why the hot-replaced jump path does not fire.
const h = require('./helpers.js');
const UE = h.UE;
const out = {};
const bindings = await lua.bindings();
const target = bindings.find((b) => /player-movement/.test(String(b.referenceName || ''))) || bindings[0];
out.bindingKey = target ? target.bindingKey : null;
if (!target) return { ok: false, reason: 'no-binding' };

const condSrc = [
  'local a = CS.DouyinActorService.GetLocalActor()',
  'if a == nil then return { ok = false } end',
  'return {',
  '  ok = true,',
  '  jumpSpeed = type(JumpSpeed) == "number" and JumpSpeed or -1,',
  '  updateType = type(Update),',
  '  launchType = type(a.LaunchCharacter),',
  '  grounded = a:IsGrounded(),',
  '  canMove = a:CanMove(),',
  '  busy = a:IsBusy(),',
  '  flying = a:IsFlying(),',
  '  swimming = a:IsSwimming(),',
  '  sitting = a:IsSitting(),',
  '  immobilized = a:IsImmobilize(),',
  '}',
].join('\n');
try { out.conditions = await lua.eval(target.bindingKey, condSrc); } catch (e) { out.conditionsError = String(e && e.message ? e.message : e); }

// Direct LaunchCharacter call from Lua.
const launchSrc = [
  'local a = CS.DouyinActorService.GetLocalActor()',
  'if a == nil then return { ok = false } end',
  'local ok, err = pcall(function()',
  '  a:LaunchCharacter(CS.UnityEngine.Vector3(0, 6, 0))',
  'end)',
  'return { ok = ok, error = tostring(err) }',
].join('\n');
try { out.launchCall = await lua.eval(target.bindingKey, launchSrc); } catch (e) { out.launchError = String(e && e.message ? e.message : e); }

const trace = [];
for (let i = 0; i < 9; i++) {
  const s = h.readState();
  trace.push({ f: s.frame, y: s.pos.y, g: s.grounded });
  await awaitFrames(1);
}
const peak = trace.reduce((m, s) => Math.max(m, s.y), -99);
out.launchResult = { rise: trace.length ? h.round(peak - trace[0].y, 3) : null, airborne: trace.filter((s) => !s.g).length, trace };
return out;
