const h = require('./helpers.js');
h.resetBindingCache();

const tp1 = await h.teleportPlayer(2, 12, 78);
const fly = await h.sampleHunter(45);
const lastFly = fly.series[fly.series.length - 1];
const hpAfterFly = await h.readCombat();
// drop the player near/below the hunter to trigger aerial dive + land
const tx = Math.max(1, Math.min(254, lastFly.pos.x + 1.5));
const tz = Math.max(1, Math.min(254, lastFly.pos.z + 1.5));
const tp2 = await h.teleportPlayer(tx, 20, tz);
const land = await h.sampleHunter(45);
const combat = await h.readCombat();

function summarize(r) {
  const states = [...new Set(r.series.map(s => s.state))];
  const anims = [...new Set(r.series.map(s => s.anim))];
  const ySeq = r.series.map(s => ({ f: s.frame, st: s.state, an: s.anim, y: +s.pos.y.toFixed(3), gy: s.groundY, dy: 0 }));
  for (let i = 1; i < ySeq.length; i++) ySeq[i].dy = +(ySeq[i].y - ySeq[i - 1].y).toFixed(3);
  return {
    states, anims,
    maxDy: r.maxVerticalDelta, maxYaw: r.maxYawDelta,
    ySeq,
    transitions: (() => {
      const out = [];
      for (let i = 1; i < r.series.length; i++) {
        if (r.series[i].state !== r.series[i - 1].state) out.push({ f: r.series[i].frame, from: r.series[i - 1].state, to: r.series[i].state });
      }
      return out;
    })(),
    end: r.series[r.series.length - 1],
  };
}

return {
  tp1, tp2, hpAfterFly, combat,
  fly: summarize(fly),
  land: summarize(land),
  playerBefore: fly.series[0].player,
};
