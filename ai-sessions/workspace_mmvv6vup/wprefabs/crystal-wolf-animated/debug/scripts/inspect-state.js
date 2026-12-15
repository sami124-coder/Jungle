const wolf = function () {
  const all = CS.UnityEngine.GameObject.FindObjectsOfType(puer.$typeof(CS.UnityEngine.GameObject));
  for (let i = 0; i < all.Length; i++) if (all.get_Item(i).name === '幽紫水晶狼') return all.get_Item(i);
  return null;
}();
const T = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
const comp = wolf == null ? null : wolf.GetComponent(T);
const out = { found: comp != null };
if (comp != null) {
  const cs = comp.CurrentState;
  out.stateType = cs == null ? null : '' + cs.GetType().FullName;
  const names = [];
  if (cs != null) for (const k in cs) names.push(k);
  out.stateEnumerable = names;
  const vals = {};
  for (const k of names) {
    if (k.indexOf('$') === 0) continue;
    try {
      const v = cs[k];
      if (v == null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') vals[k] = v;
      else vals[k] = '' + v;
    } catch (e) { vals[k] = 'err'; }
  }
  out.stateValues = vals;
  out.currentName = (() => { try { return comp.name; } catch (e) { return 'err'; } })();
}
return out;
