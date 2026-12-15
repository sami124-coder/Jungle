const cam = CS.UnityEngine.Camera.main;
if (cam == null) return { ok: false, reason: 'no-main-camera' };
const look = new CS.UnityEngine.Vector3(0, 0.18, 0.45);
cam.transform.position = new CS.UnityEngine.Vector3(1.65, 0.33, 1.45);
cam.transform.LookAt(look);
return { ok: true, pos: [cam.transform.position.x, cam.transform.position.y, cam.transform.position.z], look: [look.x, look.y, look.z], timeScale: CS.UnityEngine.Time.timeScale };
