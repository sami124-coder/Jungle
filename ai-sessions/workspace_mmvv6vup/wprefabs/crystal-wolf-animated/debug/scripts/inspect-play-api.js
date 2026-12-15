const wolf = function () {
  const all = CS.UnityEngine.GameObject.FindObjectsOfType(puer.$typeof(CS.UnityEngine.GameObject));
  for (let i = 0; i < all.Length; i++) if (all.get_Item(i).name === '幽紫水晶狼') return all.get_Item(i);
  return null;
}();
const T = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
const comp = wolf == null ? null : wolf.GetComponent(T);
const out = { found: comp != null };
if (comp != null) {
  const ms = comp.GetType().GetMethods();
  const play = [];
  const clip = [];
  for (let i = 0; i < ms.Length; i++) {
    const m = ms.get_Item(i);
    if (m.Name === 'Play' || m.Name === 'CrossFade' || m.Name === 'SetOverrideClip' || m.Name === 'TryGetClip') {
      const ps = m.GetParameters();
      const params = [];
      for (let j = 0; j < ps.Length; j++) params.push({ name: ps.get_Item(j).Name, type: '' + ps.get_Item(j).ParameterType.Name, optional: ps.get_Item(j).IsOptional });
      play.push({ name: m.Name, returnType: '' + m.ReturnType.Name, params });
    }
  }
  out.methods = play;
  try { out.defeatClipWrap = comp.Controller.Clips.get_Item('Defeat').wrapMode; } catch (e) { out.defeatWrapError = String(e); }
  try { out.defeatClipLength = comp.Controller.Clips.get_Item('Defeat').length; } catch (e) { out.defeatLenError = String(e); }
  try { out.defeatClipIsLooping = comp.Controller.Clips.get_Item('Defeat').isLooping; } catch (e) { out.defeatLoopError = String(e); }
}
return out;
