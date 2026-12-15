// Diagnostic: invoke the native Jump button's onClick and sample jump/animation.
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const jumpGo = UE.GameObject.Find('Jump');
if (!jumpGo) return { error: 'Jump button not found' };
const btn = jumpGo.GetComponent(puer.$typeof(UE.UI.Button));
const rt = jumpGo.GetComponent(puer.$typeof(UE.RectTransform));
const cam = UE.Camera.main;
const screen = UE.RectTransformUtility.WorldToScreenPoint(cam, rt.position);
const before = h.readState();
const invokeResult = { listenersInvoked: true };
try { btn.onClick.Invoke(); } catch (e) { invokeResult.error = String(e); }
const samples = [];
for (let i = 0; i < 20; i++) {
  samples.push(h.readState());
  await awaitFrames(1);
}
return {
  screenPos: { x: screen.x, y: screen.y },
  interactable: btn.interactable,
  invokeResult,
  before,
  jumped: samples.some((s) => s.actor.y > 0.1 || s.grounded === false),
  ys: samples.map((s) => +s.actor.y.toFixed(3)),
  grounded: samples.map((s) => s.grounded),
  clips: Array.from(new Set(samples.map((s) => s.clip))),
  clipSeq: (() => { const r = []; for (const s of samples) if (!r.length || r[r.length - 1] !== s.clip) r.push(s.clip); return r; })(),
  modelYs: samples.map((s) => +s.model.y.toFixed(3)),
};
