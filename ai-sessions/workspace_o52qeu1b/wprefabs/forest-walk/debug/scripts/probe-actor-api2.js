// Deeper introspection of actor jump API and document settings.
const h = require('./helpers.js');
const a = h.actor();
const out = {};

function listMembers(t, kind) {
  let arr = null;
  if (kind === 'methods') arr = t.GetMethods();
  if (kind === 'properties') arr = t.GetProperties();
  if (kind === 'fields') arr = t.GetFields();
  if (arr == null) return { error: 'null array' };
  const names = [];
  for (let i = 0; i < arr.Length; i++) names.push(arr.get_Item(i).Name);
  return { count: arr.Length, names: names.slice(0, 80) };
}

const t = a.GetType();
out.actorType = t.FullName;
out.methods = listMembers(t, 'methods');
out.properties = listMembers(t, 'properties');
out.fields = listMembers(t, 'fields');

const keys = [];
for (const k in a) { keys.push(k); if (keys.length >= 60) break; }
out.enumerableKeys = keys;
out.typeofs = {};
for (const n of ['Jump', 'CanJump', 'SetJumpHeight', 'jumpHeight', 'JumpHeight', 'GetJumpHeight', 'IsGrounded', 'Teleport', 'MoveContinuously', 'StopMove', 'Immobilize']) {
  try { out.typeofs[n] = typeof a[n]; } catch (e) { out.typeofs[n] = 'error:' + String(e && e.message ? e.message : e); }
}

try {
  const svc = CS.DouyinActorService;
  const st = svc.GetType();
  out.serviceType = st.FullName;
  out.serviceMethods = listMembers(st, 'methods');
} catch (e) { out.serviceError = String(e && e.message ? e.message : e); }

try {
  const ds = CS.DocumentSettings;
  if (ds == null) out.documentSettings = { exists: false };
  else {
    const dt = ds.GetType();
    out.documentSettings = { exists: true, type: dt.FullName, methods: listMembers(dt, 'methods'), properties: listMembers(dt, 'properties') };
  }
} catch (e) { out.documentSettings = { error: String(e && e.message ? e.message : e) }; }

return out;
