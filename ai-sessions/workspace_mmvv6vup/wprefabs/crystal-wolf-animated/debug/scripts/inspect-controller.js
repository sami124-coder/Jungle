const wolf = function () {
  const all = CS.UnityEngine.GameObject.FindObjectsOfType(puer.$typeof(CS.UnityEngine.GameObject));
  for (let i = 0; i < all.Length; i++) if (all.get_Item(i).name === '幽紫水晶狼') return all.get_Item(i);
  return null;
}();
const T = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
const comp = wolf == null ? null : wolf.GetComponent(T);
const out = { found: comp != null };
if (comp != null && comp.Controller != null) {
  const c = comp.Controller;
  out.controllerType = '' + c.GetType().FullName;
  out.hasGetType = typeof c.GetType === 'function';
  const methods = [];
  const props = [];
  const fields = [];
  try { const ms = c.GetType().GetMethods(); for (let i = 0; i < ms.Length; i++) { const m = ms.get_Item(i); if (('' + m.DeclaringType.Name) === 'UGCAnimController') methods.push(m.Name); } } catch (e) { out.methodsError = String(e); }
  try { const ps = c.GetType().GetProperties(); for (let i = 0; i < ps.Length; i++) { const p = ps.get_Item(i); if (('' + p.DeclaringType.Name) === 'UGCAnimController') props.push({ name: p.Name, type: '' + p.PropertyType.Name }); } } catch (e) { out.propsError = String(e); }
  try { const fs = c.GetType().GetFields(); for (let i = 0; i < fs.Length; i++) { const f = fs.get_Item(i); if (('' + f.DeclaringType.Name) === 'UGCAnimController') fields.push({ name: f.Name, type: '' + f.FieldType.Name }); } } catch (e) { out.fieldsError = String(e); }
  out.methods = Array.from(new Set(methods));
  out.props = props;
  out.fields = fields;
  try {
    const names = [];
    for (const k in c) names.push(k);
    out.enumerable = names;
  } catch (e) { out.enumError = String(e); }
}
return out;
