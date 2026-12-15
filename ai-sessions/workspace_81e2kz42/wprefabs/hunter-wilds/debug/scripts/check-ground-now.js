const h = require('./helpers.js');
const a = await h.readHunterFlat();
const probes = await h.groundProbeRaw(a.pos.x, a.pos.z, a.pos.y + 3);
await awaitFrames(2);
const b = await h.readHunterFlat();
return { a, b, probes };
