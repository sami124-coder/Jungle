const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
return {
  state: await h.readHostState(hostKey),
  status: h.readStatusText(),
  timeScale: CS.UnityEngine.Time.timeScale,
  bounds: h.readMeshBounds(),
  pose: h.readPose(),
};
