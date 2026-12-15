const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
const click = h.clickButtonByName('alertBtn');
await awaitFrames(1);
return { click, state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time };
