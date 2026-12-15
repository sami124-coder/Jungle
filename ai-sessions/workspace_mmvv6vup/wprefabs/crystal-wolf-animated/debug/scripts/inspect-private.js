const h = require('./helpers.js');
const { hostKey, uiKey } = await h.getBindings();
return {
  host: await h.readHostPrivate(hostKey),
  ui: await h.readUiPrivate(uiKey),
  status: h.readStatusText(),
  pose: h.readPose(),
};
