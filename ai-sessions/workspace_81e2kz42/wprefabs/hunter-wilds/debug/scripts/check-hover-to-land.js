const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;

const tp1 = await h.teleportPlayer(2, 1.2, 62);
const s1 = await h.sampleHunter(26);
const tp2 = await h.teleportPlayer(2, 1.4, 70);
const actor = CS.DouyinActorService.GetLocalActor();
actor.rotation = UE.Quaternion.Euler(0, 180, 0);
const s2 = await h.sampleHunter(22);

function summarize(r, label) {
  const gaps = r.series.map(s => (s.groundY == null ? null : +(s.pos.y - s.groundY).toFixed(4)));
  return {
    label,
    states: [...new Set(r.series.map(s => s.state))],
    anims: [...new Set(r.series.map(s => s.anim))],
    maxDy: r.maxVerticalDelta, maxYaw: r.maxYawDelta,
    maxGroundGap: gaps.filter(g => g != null).reduce((m, g) => Math.max(m, Math.abs(g)), 0),
    trace: r.series.map((s, i) => ({ f: s.frame, st: s.state, an: s.anim, x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2), gy: s.groundY, gap: gaps[i] })),
    end: r.series[r.series.length - 1],
  };
}
return { tp1, tp2, phase1: summarize(s1, 'approach62'), phase2: summarize(s2, 'slope70') };
