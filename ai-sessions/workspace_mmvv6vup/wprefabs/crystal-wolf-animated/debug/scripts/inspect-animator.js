const wolf = function () {
  const all = CS.UnityEngine.GameObject.FindObjectsOfType(puer.$typeof(CS.UnityEngine.GameObject));
  for (let i = 0; i < all.Length; i++) if (all.get_Item(i).name === '幽紫水晶狼') return all.get_Item(i);
  return null;
}();
const T = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
const comp = wolf == null ? null : wolf.GetComponent(T);
const out = { found: comp != null };
if (comp != null) {
  const names = [];
  for (const k in comp) names.push(k);
  out.enumerable = names;
  out.timeScale = CS.UnityEngine.Time.timeScale;
  out.deltaTime = CS.UnityEngine.Time.deltaTime;
  out.unscaledDeltaTime = CS.UnityEngine.Time.unscaledDeltaTime;
  out.time = CS.UnityEngine.Time.time;
  out.speed = (() => { try { return comp.Speed; } catch (e) { return 'err:' + e; } })();
  out.playbackSpeed = (() => { try { return comp.PlaybackSpeed; } catch (e) { return 'err:' + e; } })();
}
return out;
