const h = require('./helpers.js');
h.resetBindingCache();

const T = { x: 20, z: 55.25 };
const hunter = await h.readHunterFlat();
const H = hunter.pos;
let dx = T.x - H.x, dz = T.z - H.z;
const l = Math.hypot(dx, dz) || 1;
dx /= l; dz /= l;
const P = { x: +(T.x + dx * 7).toFixed(2), z: +(T.z + dz * 7).toFixed(2) };
const playerBefore = await h.readPlayer();
const py = Math.max(0.4, playerBefore.pos.y + 0.1);
if (!h.safeWorld(P.x, py, P.z)) return { aborted: 'unsafe', P, py };
const tp = await h.teleportPlayer(P.x, py, P.z);

const r = await h.sampleHunter(80);
const states = [...new Set(r.series.map(s => s.state))];
const minDistToTrunk = Math.min(...r.series.map(s => Math.hypot(s.pos.x - T.x, s.pos.z - T.z)));
const combat = await h.readCombat();
return {
  H: { x: +H.x.toFixed(2), z: +H.z.toFixed(2) }, T, P, tp, combat,
  hunterStateBefore: hunter.state, hunterAnimBefore: hunter.anim,
  statesSeen: states,
  animsSeen: [...new Set(r.series.map(s => s.anim))],
  blockedCounts: [...new Set(r.series.map(s => s.blockedCount))],
  steerSigns: [...new Set(r.series.map(s => s.steerSign))],
  minDistToTrunk: +minDistToTrunk.toFixed(2),
  maxVerticalDelta: r.maxVerticalDelta,
  maxYawDelta: r.maxYawDelta,
  trace: r.series.map(s => ({
    f: s.frame, st: s.state, an: s.anim,
    x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2),
    gy: s.groundY, dist: +Math.hypot(s.pos.x - tp.x, s.pos.z - tp.z).toFixed(2),
    toT: +Math.hypot(s.pos.x - T.x, s.pos.z - T.z).toFixed(2), blk: s.blockedCount, sg: s.steerSign,
  })),
};
