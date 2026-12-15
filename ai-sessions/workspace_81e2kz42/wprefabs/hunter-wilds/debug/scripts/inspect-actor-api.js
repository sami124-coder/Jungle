// Introspect the local actor type for jump-related members and movement config.
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };
const t = actor.GetType();
const props = [];
const ps = t.GetProperties();
for (let i = 0; i < ps.Length; i++) {
  const p = ps[i];
  const name = p.Name;
  if (/jump|ground|speed|move|grav|height/i.test(name)) {
    let value = '__err__';
    try { value = p.GetValue(actor); } catch (e) { value = '__geterr__:' + e.message; }
    props.push({ name, type: p.PropertyType.FullName, canWrite: p.CanWrite, value: typeof value === 'object' && value !== null ? String(value) : value });
  }
}
const methods = [];
const ms = t.GetMethods();
for (let i = 0; i < ms.Length; i++) {
  const m = ms[i];
  if (/jump|ground|move|teleport|speed|grav/i.test(m.Name)) methods.push({ name: m.Name, params: m.GetParameters().Length });
}
const fields = [];
const fs = t.GetFields();
for (let i = 0; i < fs.Length; i++) {
  const f = fs[i];
  if (/jump|ground|speed|move/i.test(f.Name)) fields.push({ name: f.Name, type: f.FieldType.FullName });
}
// Components on the player object
const comps = [];
const col = actor.gameObject.GetComponents(puer.$typeof(CS.UnityEngine.Component));
for (let i = 0; i < col.Length; i++) comps.push(col[i].GetType().FullName);
return { type: t.FullName, props, methods, fields, comps };
