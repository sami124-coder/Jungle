// Inspect actor states and enabled flags, especially jump-related.
const h = require('./helpers.js');
const a = h.actor();
const out = {};

try {
  const T = CS.ActorStateType;
  out.typeofEnum = typeof T;
  out.enumKeys = [];
  for (const k in T) {
    if (/^\d+$/.test(k)) continue;
    out.enumKeys.push({ k, v: T[k] });
  }
} catch (e) {
  out.enumError = String(e && e.message ? e.message : e);
}

try { out.state = String(a.GetState()); } catch (e) { out.stateError = String(e && e.message ? e.message : e); }
out.flags = {
  busy: (function () { try { return a.IsBusy(); } catch (e) { return 'err'; } })(),
  lossOfControl: (function () { try { return a.IsLossOfControl(); } catch (e) { return 'err'; } })(),
  immobilized: (function () { try { return a.IsImmobilize(); } catch (e) { return 'err'; } })(),
  flying: (function () { try { return a.IsFlying(); } catch (e) { return 'err'; } })(),
  swimming: (function () { try { return a.IsSwimming(); } catch (e) { return 'err'; } })(),
  grounded: a.IsGrounded(),
  canMove: a.CanMove(),
  isPet: a.isPet,
};

try {
  const states = [];
  for (const item of out.enumKeys) {
    try { states.push({ name: item.k, value: item.v, enabled: a.GetStateEnabled(item.v) }); } catch (e) { states.push({ name: item.k, value: item.v, error: String(e && e.message ? e.message : e) }); }
  }
  out.stateEnabled = states;
} catch (e) { out.stateEnabledError = String(e && e.message ? e.message : e); }
return out;
