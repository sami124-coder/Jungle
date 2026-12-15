const wolf = function () {
  const all = CS.UnityEngine.GameObject.FindObjectsOfType(puer.$typeof(CS.UnityEngine.GameObject));
  for (let i = 0; i < all.Length; i++) if (all.get_Item(i).name === '幽紫水晶狼') return all.get_Item(i);
  return null;
}();
const T = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
const comp = wolf == null ? null : wolf.GetComponent(T);
const out = { found: comp != null };
if (comp != null) {
  const anim = comp.AnimationHost;
  out.animType = anim == null ? null : '' + anim.GetType().FullName;
  if (anim != null) {
    out.isPlaying = (() => { try { return anim.IsPlaying('Defeat'); } catch (e) { return 'err:' + e; } })();
    let st = null;
    try { st = anim.GetState('Defeat'); } catch (e) { out.stateError = String(e); }
    if (st != null) {
      out.state = {
        name: st.name,
        length: st.length,
        time: st.time,
        normalizedTime: st.normalizedTime,
        speed: st.speed,
        wrapMode: st.wrapMode,
        enabled: st.enabled,
        weight: st.weight,
      };
    }
    out.clipWrap = (() => { try { return comp.Controller.Clips.get_Item('Defeat').wrapMode; } catch (e) { return 'err'; } })();
  }
}
return out;
