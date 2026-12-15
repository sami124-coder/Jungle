const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;

// Re-trigger flight from the hill.
const tp1 = await h.teleportPlayer(2, 12, 78);
const pre = await h.sampleHunter(34);
const last = pre.series[pre.series.length - 1];

// Put the player directly below the flying hunter without waiting, then sample immediately.
const actor = CS.DouyinActorService.GetLocalActor();
const px = Math.max(1, Math.min(254, last.pos.x + 1.0));
const pz = Math.max(1, Math.min(254, last.pos.z + 1.0));
const py = (last.groundY == null ? 0.5 : last.groundY) + 0.4;
actor.position = new UE.Vector3(px, py, pz);

const r = await h.sampleHunter(40);
const combat = await h.readCombat();
const transitions = [];
for (let i = 1; i < r.series.length; i++) {
  if (r.series[i].state !== r.series[i - 1].state) transitions.push({ f: r.series[i].frame, from: r.series[i - 1].state, to: r.series[i].state, anim: r.series[i].anim });
}
return {
  tp1,
  flyPhase: { states: [...new Set(pre.series.map(s => s.state))], anims: [...new Set(pre.series.map(s => s.anim))], endY: last.pos.y, groundY: last.groundY },
  playerPlaced: { x: px, y: py, z: pz },
  statesSeen: [...new Set(r.series.map(s => s.state))],
  animsSeen: [...new Set(r.series.map(s => s.anim))],
  transitions,
  maxVerticalDelta: r.maxVerticalDelta,
  maxYawDelta: r.maxYawDelta,
  combat,
  trace: r.series.map(s => ({ f: s.frame, st: s.state, an: s.anim, y: +s.pos.y.toFixed(3), gy: s.groundY, yaw: +s.euler.y.toFixed(1), hp: undefined })),
  end: r.series[r.series.length - 1],
};
