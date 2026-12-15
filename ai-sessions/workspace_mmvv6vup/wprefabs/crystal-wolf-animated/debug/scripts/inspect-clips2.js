const wolf = function () {
  const all = CS.UnityEngine.GameObject.FindObjectsOfType(puer.$typeof(CS.UnityEngine.GameObject));
  for (let i = 0; i < all.Length; i++) if (all.get_Item(i).name === '幽紫水晶狼') return all.get_Item(i);
  return null;
}();
const T = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
const comp = wolf == null ? null : wolf.GetComponent(T);
const out = { found: comp != null && comp.Controller != null };
if (out.found) {
  const c = comp.Controller;
  try {
    const result = c.EnumerateClips();
    out.enumResultType = '' + typeof result;
    if (result != null) {
      out.enumTypeName = result.GetType ? '' + result.GetType().FullName : 'no-gettype';
      if (Array.isArray(result)) {
        out.items = result.map(x => ({ name: x.name, length: x.length, frameRate: x.frameRate }));
      } else if (result.Count !== undefined) {
        out.count = result.Count;
        out.items = [];
        for (let i = 0; i < result.Count; i++) {
          const x = result.get_Item ? result.get_Item(i) : result[i];
          out.items.push({ name: x == null ? null : x.name, length: x == null ? null : x.length, frameRate: x == null ? null : x.frameRate });
        }
      } else if (result.Length !== undefined) {
        out.items = [];
        for (let i = 0; i < result.Length; i++) { const x = result.get_Item(i); out.items.push({ name: x.name, length: x.length, frameRate: x.frameRate }); }
      }
    }
  } catch (e) { out.enumError = String(e); }
  try {
    const keys = c.Clips.Keys;
    out.keysType = '' + keys.GetType().FullName;
    const arr = [];
    for (const k of keys) arr.push(k);
    out.keys = arr;
  } catch (e) { out.keysError = String(e); }
  try {
    const d = c.Clips.get_Item('Defeat');
    out.defeat = d == null ? null : { name: d.name, length: d.length, frameRate: d.frameRate };
  } catch (e) { out.defeatError = String(e); }
}
return out;
