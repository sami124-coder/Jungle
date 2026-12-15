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
  let clips = null;
  try { clips = c.Clips; } catch (e) { out.clipsError = String(e); }
  if (clips != null) {
    out.clipsType = '' + clips.GetType().FullName;
    out.count = clips.Count !== undefined ? clips.Count : (clips.Length !== undefined ? clips.Length : null);
    const arr = [];
    try {
      for (let i = 0; i < out.count; i++) {
        const clip = clips.get_Item ? clips.get_Item(i) : clips[i];
        arr.push({ index: i, name: clip == null ? null : clip.name, length: clip == null ? null : clip.length, frameRate: clip == null ? null : clip.frameRate });
      }
    } catch (e) { out.itemError = String(e); }
    out.clips = arr;
  }
  try {
    const en = c.EnumerateClips;
    out.enumerateType = '' + typeof en;
  } catch (e) { out.enumError = String(e); }
}
return out;
