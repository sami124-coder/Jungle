// Locate an action button center and click it with real mouse input.
const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
const targetName = 'alertBtn';
const go = h.onlyGo(targetName);
if (go == null) return { ok: false, reason: 'button-not-found' };
const rt = go.GetComponent(puer.$typeof(CS.UnityEngine.RectTransform));
const canvas = go.GetComponentInParent(puer.$typeof(CS.UnityEngine.Canvas));
const cam = canvas != null && canvas.renderMode != CS.UnityEngine.RenderMode.ScreenSpaceOverlay ? canvas.worldCamera : null;
function screenAt(lx, ly) {
  const world = rt.TransformPoint(new CS.UnityEngine.Vector3(lx, ly, 0));
  const sp = CS.UnityEngine.RectTransformUtility.WorldToScreenPoint(cam, world);
  return { sx: sp.x, sy: sp.y, nx: sp.x / CS.UnityEngine.Screen.width, ny: 1 - sp.y / CS.UnityEngine.Screen.height };
}
const r = rt.rect;
const corners = {
  bottomLeft: screenAt(r.xMin, r.yMin),
  bottomRight: screenAt(r.xMax, r.yMin),
  topLeft: screenAt(r.xMin, r.yMax),
  topRight: screenAt(r.xMax, r.yMax),
};
const center = screenAt(r.center.x, r.center.y);
const x = center.nx;
const y = center.ny;
const before = { state: await h.readHostState(hostKey), status: h.readStatusText() };
const receipt = await input.mouse([{ type: 'click', x, y }]);
await awaitFrames(2);
const after = { state: await h.readHostState(hostKey), status: h.readStatusText() };
return {
  ok: true, targetName,
  screen: { w: CS.UnityEngine.Screen.width, h: CS.UnityEngine.Screen.height },
  rect: { x: r.x, y: r.y, width: r.width, height: r.height, pivot: { x: rt.pivot.x, y: rt.pivot.y } },
  corners, center, normalized: { x, y }, before, receipt, after,
};
