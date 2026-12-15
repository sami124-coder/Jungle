const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;

const tp1 = await h.teleportPlayer(2, 10, 80);
const up = await h.sampleHunter(16);
const last = up.series[up.series.length - 1];
const actor = CS.DouyinActorService.GetLocalActor();
const px = Math.max(1, Math.min(254, last.pos.x + 1));
const pz = Math.max(1, Math.min(254, last.pos.z + 1));
const py = (last.groundY == null ? 0.5 : last.groundY) + 0.4;
actor.position = new UE.Vector3(px, py, pz);
const down = await h.sampleHunter(26);
const transitions = [];
for (let i = 1; i < down.series.length; i++) {
  if (down.series[i].state !== down.series[i - 1].state) transitions.push({ f: down.series[i].frame, from: down.series[i - 1].state, to: down.series[i].state, y: +down.series[i].pos.y.toFixed(2), anim: down.series[i].anim });
}
return {
  tp1,
  up: { states: [...new Set(up.series.map(s => s.state))], anims: [...new Set(up.series.map(s => s.anim))], maxDy: up.maxVerticalDelta, y: up.series.map(s => +s.pos.y.toFixed(2)), ymax: Math.max(...up.series.map(s => s.pos.y)) },
  down: { states: [...new Set(down.series.map(s => s.state))], anims: [...new Set(down.series.map(s => s.anim))], transitions, maxDy: down.maxVerticalDelta, maxYaw: down.maxYawDelta, tail: down.series.slice(-6).map(s => ({ f: s.frame, st: s.state, an: s.anim, y: +s.pos.y.toFixed(3), gy: s.groundY })) },
  combat: await h.readCombat(),
};
