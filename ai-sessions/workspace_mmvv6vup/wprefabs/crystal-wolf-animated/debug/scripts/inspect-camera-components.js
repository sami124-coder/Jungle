const cam = CS.UnityEngine.Camera.main;
const comps = cam == null ? null : cam.GetComponents(puer.$typeof(CS.UnityEngine.Component));
const names = [];
if (comps != null) for (let i = 0; i < comps.Length; i++) { const c = comps.get_Item(i); names.push(c == null ? 'NULL' : c.GetType().Name); }
return {
  cam: cam == null ? null : { pos: [cam.transform.position.x, cam.transform.position.y, cam.transform.position.z], rot: [cam.transform.rotation.x, cam.transform.rotation.y, cam.transform.rotation.z, cam.transform.rotation.w], enabled: cam.enabled },
  names,
};
