const cam = CS.UnityEngine.Camera.main;
const actors = CS.DouyinActorService.GetLocalActor();
const dog = CS.UnityEngine.GameObject.Find('幽紫水晶狼');
return {
  hasCamera: cam != null,
  camera: cam == null ? null : { name: cam.name, pos: cam.transform.position, rot: cam.transform.rotation, fov: cam.fieldOfView },
  actor: actors == null ? null : { pos: actors.gameObject.transform.position },
  wolf: dog == null ? null : dog.transform.position,
  screen: { w: CS.UnityEngine.Screen.width, h: CS.UnityEngine.Screen.height },
};
