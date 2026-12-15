const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
const cam = CS.UnityEngine.Camera.main;
const comps = cam == null ? null : cam.GetComponents(puer.$typeof(CS.UnityEngine.Component));
const enabled = [];
if (comps != null) {
  for (let i = 0; i < comps.Length; i++) {
    const c = comps.get_Item(i);
    if (c == null) continue;
    const n = c.GetType().Name;
    if (n === 'ThirdPersonCameraController' || n.indexOf('CameraController') >= 0) {
      if (!c.enabled) { c.enabled = true; enabled.push(n); }
    }
  }
}
if (cam != null && globalThis.__awcCameraSaved) {
  const p = globalThis.__awcCameraSaved.pos;
  const r = globalThis.__awcCameraSaved.rot;
  cam.transform.position = new CS.UnityEngine.Vector3(p[0], p[1], p[2]);
  cam.transform.rotation = new CS.UnityEngine.Quaternion(r[0], r[1], r[2], r[3]);
}
CS.UnityEngine.Time.timeScale = 1;
h.clickButtonByName('idleBtn');
await awaitFrames(2);
return {
  enabled,
  state: await h.readHostState(hostKey),
  status: h.readStatusText(),
  cameraPos: cam == null ? null : [cam.transform.position.x, cam.transform.position.y, cam.transform.position.z],
  timeScale: CS.UnityEngine.Time.timeScale,
};
