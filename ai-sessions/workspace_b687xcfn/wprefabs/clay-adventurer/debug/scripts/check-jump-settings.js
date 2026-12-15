// Diagnostic: can runtime GlobalSetting/WorldRoot jump height be raised to enable jump?
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const flags = CS.System.Reflection.BindingFlags.Public | CS.System.Reflection.BindingFlags.NonPublic | CS.System.Reflection.BindingFlags.Instance;

function findField(obj, name) {
  const fs = obj.GetType().GetFields(flags);
  for (let i = 0; i < fs.Length; i++) if (String(fs.get_Item(i).Name) === name) return fs.get_Item(i);
  return null;
}
function setField(obj, name, value) {
  const f = findField(obj, name);
  if (!f) return 'missing';
  try { f.SetValue(obj, value); return String(f.GetValue(obj)); } catch (e) { return 'ERR:' + String(e); }
}
const previewRoot = UE.GameObject.Find('previewGameRoot');
const gs = previewRoot.GetComponent(puer.$typeof(UE.MonoBehaviour)) || null;
// find GlobalSetting among components
let global = null;
const pcs = previewRoot.GetComponents(puer.$typeof(UE.Component));
for (let i = 0; i < pcs.Length; i++) if (String(pcs.get_Item(i).GetType().Name) === 'GlobalSetting') global = pcs.get_Item(i);
const worldRoot = UE.GameObject.Find('WorldRoot');
let wr = null;
const wcs = worldRoot.GetComponents(puer.$typeof(UE.Component));
for (let i = 0; i < wcs.Length; i++) if (String(wcs.get_Item(i).GetType().Name) === 'DouyinWorldRoot') wr = wcs.get_Item(i);

const out = { initialGlobal: global ? String(findField(global, 'JumpMaxHeight').GetValue(global)) : null };
if (global) out.globalSet = setField(global, 'JumpMaxHeight', 2.0);
if (wr) {
  const f = findField(wr, 'JumpHeight');
  if (f) { try { f.SetValue(wr, 2.0); out.worldJump = String(f.GetValue(wr)); } catch (e) { out.worldJump = 'ERR'; } }
}

const actor = CS.DouyinActorService.GetLocalActor();
actor.Jump();
const samples = [];
for (let i = 0; i < 12; i++) { samples.push(h.readState()); await awaitFrames(1); }
out.jumped = samples.some((s) => s.actor.y > 0.1 || s.grounded === false);
out.ys = samples.map((s) => +s.actor.y.toFixed(3));
out.grounded = samples.map((s) => s.grounded);
out.jumpHeight = Number(actor.jumpHeight);
return out;
