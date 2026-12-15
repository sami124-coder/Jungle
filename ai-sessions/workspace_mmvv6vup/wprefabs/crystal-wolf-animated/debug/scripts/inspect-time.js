const wolf = function () {
  const all = CS.UnityEngine.GameObject.FindObjectsOfType(puer.$typeof(CS.UnityEngine.GameObject));
  for (let i = 0; i < all.Length; i++) if (all.get_Item(i).name === '幽紫水晶狼') return all.get_Item(i);
  return null;
}();
const T = puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator);
const comp = wolf == null ? null : wolf.GetComponent(T);
const r = { found: comp != null };
if (comp != null) {
  r.layerCount = comp.layerCount;
  r.isGraphPlaying = comp.IsGraphPlaying;
  r.isPaused = comp.IsPaused;
  r.currentState = (() => { try { return comp.CurrentState; } catch (e) { return 'err:' + e; } })();
  r.normalizedTimes = [];
  for (let i = 0; i < comp.layerCount; i++) r.normalizedTimes.push(comp.GetLayerNormalizedTime(i));
  r.layerStates = [];
  for (let i = 0; i < comp.layerCount; i++) { try { r.layerStates.push(comp.GetLayerState(i)); } catch (e) { r.layerStates.push('err:' + e); } }
  r.tryCurrent = comp.TryGetCurrentAnimation ? comp.TryGetCurrentAnimation() : 'no-method';
}
return r;
