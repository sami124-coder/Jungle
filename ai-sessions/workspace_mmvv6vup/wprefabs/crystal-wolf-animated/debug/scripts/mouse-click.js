// Verify a real mouse click reaches the Unity Button / EventSystem path.
const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
const targetName = 'alertBtn';
const go = h.onlyGo(targetName);
if (go == null) return { ok: false, reason: 'button-not-found' };
const rt = go.GetComponent(puer.$typeof(CS.UnityEngine.RectTransform));
const canvas = go.GetComponentInParent(puer.$typeof(CS.UnityEngine.Canvas));
const cam = canvas != null && canvas.renderMode != CS.UnityEngine.RenderMode.ScreenSpaceOverlay ? canvas.worldCamera : null;
const screenPoint = CS.UnityEngine.RectTransformUtility.WorldToScreenPoint(cam, rt.position);
const x = screenPoint.x / CS.UnityEngine.Screen.width;
const y = 1 - screenPoint.y / CS.UnityEngine.Screen.height;
const before = { state: await h.readHostState(hostKey), status: h.readStatusText() };
const receipt = await input.mouse([{ type: 'click', x, y }]);
await awaitFrames(1);
const after = { state: await h.readHostState(hostKey), status: h.readStatusText() };
return {
  ok: true,
  targetName,
  screen: { width: CS.UnityEngine.Screen.width, height: CS.UnityEngine.Screen.height },
  screenPoint: { x: screenPoint.x, y: screenPoint.y },
  normalized: { x, y },
  before,
  receipt,
  after,
};
