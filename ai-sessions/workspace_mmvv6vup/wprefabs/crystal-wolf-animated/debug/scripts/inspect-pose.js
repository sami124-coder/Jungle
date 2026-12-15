const h = require('./helpers.js');
const b = await h.getBindings();
const p = h.readPose();
return {
  hostKey: b.hostKey,
  uiKey: b.uiKey,
  poseFound: p.found,
  boneKeys: Object.keys(p.bones),
  chest: p.bones.chest,
  tail4: p.bones['tail_04'],
  status: h.readStatusText(),
  wolf: p.wolf,
};
