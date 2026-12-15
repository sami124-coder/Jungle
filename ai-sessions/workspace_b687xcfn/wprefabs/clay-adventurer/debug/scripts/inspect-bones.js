// Inspect model hierarchy, bones and UGCAnimator playback API (read-only).
const UE = CS.UnityEngine;

const model = UE.GameObject.Find('黏土风冒险家');
if (!model) return { error: 'model missing' };

const bones = [];
function walk(t, depth, path) {
  const p = path ? path + '/' + t.name : t.name;
  if (depth <= 6) {
    bones.push({ depth, name: t.name, path: p, pos: { x: +t.position.x.toFixed(3), y: +t.position.y.toFixed(3), z: +t.position.z.toFixed(3) } });
  }
  if (bones.length > 120) return;
  for (let i = 0; i < t.childCount; i++) walk(t.GetChild(i), depth + 1, p);
}
walk(model.transform, 0, '');

function props(obj, max) {
  const out = [];
  try {
    const t = obj.GetType();
    const ps = t.GetProperties();
    const n = Math.min(ps.Length, max || 80);
    for (let i = 0; i < n; i++) {
      const pi = ps.get_Item(i);
      let v = null;
      try {
        if (pi.CanRead && pi.GetIndexParameters().Length === 0) {
          const raw = pi.GetValue(obj, null);
          const tn = raw == null ? 'null' : String(raw.GetType().Name);
          if (raw == null || tn === 'Single' || tn === 'Double' || tn === 'Int32' || tn === 'Boolean' || tn === 'String' || tn === 'UInt32') {
            v = raw == null ? null : String(raw);
          } else {
            v = '<' + tn + '>';
          }
        }
      } catch (e) { v = '<err>'; }
      out.push(pi.Name + '=' + v);
    }
    const ms = t.GetMethods();
    const mn = Math.min(ms.Length, 60);
    const methods = [];
    for (let i = 0; i < mn; i++) {
      const m = ms.get_Item(i);
      if (m.IsPublic && !m.IsSpecialName) methods.push(m.Name);
    }
    return { properties: out, methods: Array.from(new Set(methods)) };
  } catch (e) {
    return { error: String(e) };
  }
}

const ua = model.GetComponent(puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator));
const state = ua ? ua.CurrentState : null;
let host = null;
try { host = ua ? ua.AnimationHost : null; } catch (e) {}

return {
  frame: UE.Time.frameCount,
  time: +UE.Time.time.toFixed(3),
  dt: +UE.Time.deltaTime.toFixed(4),
  unscaledDt: +UE.Time.unscaledDeltaTime.toFixed(4),
  modelScale: { x: model.transform.localScale.x, y: model.transform.localScale.y, z: model.transform.localScale.z },
  boneCount: bones.length,
  bones,
  stateName: state ? String(state.Name) : null,
  uaProps: ua ? props(ua, 60) : null,
  stateProps: state ? props(state, 60) : null,
  hostProps: host ? props(host, 60) : null,
  dataProps: ua && ua.Data ? props(ua.Data, 60) : null,
};
