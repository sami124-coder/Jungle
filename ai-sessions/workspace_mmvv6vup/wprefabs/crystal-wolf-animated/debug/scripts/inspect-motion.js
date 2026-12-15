const wolf = function () {
  const all = CS.UnityEngine.GameObject.FindObjectsOfType(puer.$typeof(CS.UnityEngine.GameObject));
  for (let i = 0; i < all.Length; i++) if (all.get_Item(i).name === '幽紫水晶狼') return all.get_Item(i);
  return null;
}();
const T = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
const comp = wolf == null ? null : wolf.GetComponent(T);
const out = { found: comp != null };
if (comp != null) {
  const st = comp.CurrentState;
  out.stateName = st == null ? null : st.Name;
  const m = st == null ? null : st.Motion;
  out.motionType = m == null ? null : '' + m.GetType().FullName;
  const names = [];
  if (m != null) for (const k in m) names.push(k);
  out.motionEnumerable = names;
  const vals = {};
  for (const k of names) {
    if (k.indexOf('$') === 0) continue;
    try {
      const v = m[k];
      if (v == null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') vals[k] = v;
      else vals[k] = '' + v;
    } catch (e) { vals[k] = 'err'; }
  }
  out.motionValues = vals;
  try { out.clipWrap = comp.Controller.Clips.get_Item(st.Name).wrapMode; } catch (e) { out.clipWrapError = String(e); }
  try { out.animHostType = '' + comp.AnimationHost.GetType().FullName; } catch (e) { out.animHostError = String(e); }
}
return out;
