const h = require('./helpers.js');
const cam = CS.UnityEngine.Camera.main;
if (cam == null) return { ok: false, reason: 'no-main-camera' };
const comps = cam.GetComponents(puer.$typeof(CS.UnityEngine.Component));
const disabled = [];
if (!globalThis.__awcCameraSaved) {
  globalThis.__awcCameraSaved = {
    pos: [cam.transform.position.x, cam.transform.position.y, cam.transform.position.z],
    rot: [cam.transform.rotation.x, cam.transform.rotation.y, cam.transform.rotation.z, cam.transform.rotation.w],
  };
}
for (let i = 0; i < comps.Length; i++) {
  const c = comps.get_Item(i);
  if (c == null) continue;
  const n = c.GetType().Name;
  if (n === 'ThirdPersonCameraController' || n.indexOf('CameraController') >= 0) {
    if (c.enabled) { c.enabled = false; disabled.push(n); }
  }
}
const look = new CS.UnityEngine.Vector3(0, 0.52, 0.02);
cam.transform.position = new CS.UnityEngine.Vector3(2.0, 1.25, 1.95);
cam.transform.LookAt(look);
return {
  ok: true,
  disabled,
  cameraPos: [cam.transform.position.x, cam.transform.position.y, cam.transform.position.z],
  look: [look.x, look.y, look.z],
  state: await h.readHostState((await h.getBindings()).hostKey),
  bounds: h.readMeshBounds(),
  timeScale: CS.UnityEngine.Time.timeScale,
};
