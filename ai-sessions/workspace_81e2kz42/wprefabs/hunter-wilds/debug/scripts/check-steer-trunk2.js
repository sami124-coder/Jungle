const h = require('./helpers.js');
h.resetBindingCache();

// Step 1: lure the hunter into the meadow east of home.
const tp1 = await h.teleportPlayer(10, 0.5, 57);
const s1 = await h.sampleHunter(18);

// Step 2: place the player so the straight line hunter->player crosses the trunk (20,55.25).
const hunterNow = s1.series[s1.series.length - 1];
let hx = hunterNow.pos.x, hz = hunterNow.pos.z;
let dirx = 30 - hx, dirz = 53 - hz;
const len = Math.hypot(dirx, dirz) || 1;
dirx /= len; dirz /= len;
// Choose a point 30m beyond the hunter along the line through the trunk: ensure trunk lies between.
const trunk = { x: 20, z: 55.25 };
const cross = Math.hypot((trunk.x - hx) * dirz - (trunk.z - hz) * dirx);
const tp2 = await h.teleportPlayer(30, 0.5, 53);
const r = await h.sampleHunter(75);

const states = [...new Set(r.series.map(s => s.state))];
return {
  tp1, step1: {
    states: [...new Set(s1.series.map(s => s.state))],
    start: s1.series[0].pos, end: hunterNow.pos,
  },
  lineCheck: { hunterAtStep2: { x: +hx.toFixed(2), z: +hz.toFixed(2) }, crossDistanceToTrunk: +cross.toFixed(2) },
  tp2,
  statesSeen: states,
  animsSeen: [...new Set(r.series.map(s => s.anim))],
  blockedCounts: [...new Set(r.series.map(s => s.blockedCount))],
  steerSigns: [...new Set(r.series.map(s => s.steerSign))],
  minDistToTrunk: +Math.min(...r.series.map(s => Math.hypot(s.pos.x - trunk.x, s.pos.z - trunk.z))).toFixed(2),
  maxVerticalDelta: r.maxVerticalDelta,
  maxYawDelta: r.maxYawDelta,
  trace: r.series.map(s => ({
    f: s.frame, st: s.state, an: s.anim,
    x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2),
    gy: s.groundY, toT: +Math.hypot(s.pos.x - trunk.x, s.pos.z - trunk.z).toFixed(2),
    blk: s.blockedCount, sg: s.steerSign,
  })),
  combat: await h.readCombat(),
};
