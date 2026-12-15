const h = require('./helpers.js');
const cam = CS.UnityEngine.Camera.main;
if (cam == null) return { ok: false, reason: 'no-main-camera' };
if (!globalThis.__awcCameraSaved) {
  globalThis.__awcCameraSaved = {
    pos: [cam.transform.position.x, cam.transform.position.y, cam.transform.position.z],
    rot: [cam.transform.rotation.x, cam.transform.rotation.y, cam.transform.rotation.z, cam.transform.rotation.w],
  };
}
const target = new CS.UnityEngine.Vector3(0, 0.52, 0.02);
cam.transform.position = new CS.UnityEngine.Vector3(2.2, 1.35, 2.25);
cam.transform.LookAt(target);
return {
  ok: true,
  saved: globalThis.__awcCameraSaved,
  cameraPos: [cam.transform.position.x, cam.transform.position.y, cam.transform.position.z],
  target: [target.x, target.y, target.z],
  state: await h.readHostState((await h.getBindings()).hostKey),
  bounds: h.readMeshBounds(),
  timeScale: CS.UnityEngine.Time.timeScale,
};
