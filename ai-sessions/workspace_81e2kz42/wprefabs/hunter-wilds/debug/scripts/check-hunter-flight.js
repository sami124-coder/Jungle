// Hunter regression: ground chase to high-ground flight, then low-ground landing.
// Player pose is prepared directly only to create the elevation difference; hunter behavior is sampled natively.
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };
const original = { pos: actor.position, rot: actor.rotation };

async function settle(n) { for (let i = 0; i < n; i++) await awaitFrames(1); }
function frameOf(raw) {
  const s = h.flatten(raw);
  return {
    f: s.frame, st: s.state, an: s.anim,
    x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2),
    gy: s.groundY, gap: s.groundY === null ? null : +(s.pos.y - s.groundY).toFixed(3),
    playerY: s.player ? +s.player.y.toFixed(2) : null,
    dist: s.player ? +Math.hypot(s.pos.x - s.player.x, s.pos.z - s.player.z).toFixed(2) : null,
  };
}
async function run(label, tx, ty, tz, frames) {
  actor.StopMove();
  actor.Teleport(new UE.Vector3(tx, ty, tz));
  await settle(2);
  const samples = [];
  for (let i = 0; i < frames; i++) { samples.push(frameOf(await h.readHunter())); await awaitFrames(1); }
  return { label, startPlayer: { x: tx, y: ty, z: tz }, samples };
}

const phases = [];
try {
  phases.push(await run('player-high', -20, 6.2, 55, 45));
  phases.push(await run('player-low', -5, 0.8, 55, 45));
} finally { actor.StopMove(); }
actor.Teleport(original.pos, original.rot);
await settle(2);

const transitions = [];
const all = phases.flatMap(p => p.samples);
for (let i = 1; i < all.length; i++) {
  if (all[i].st !== all[i - 1].st) transitions.push({ f: all[i].f, from: all[i - 1].st, to: all[i].st, y: all[i].y, playerY: all[i].playerY, dist: all[i].dist });
}
const states = [...new Set(all.map(s => s.st))];
const anims = [...new Set(all.map(s => s.an))];
const fly = all.filter(s => s.st === 'fly' || s.st === 'aerial');
const maxFlyGap = fly.length ? Math.max(...fly.map(s => Math.abs(s.gap || 0))) : null;
const maxFlyRise = fly.length ? Math.max(...fly.map(s => s.y)) : null;
const lands = all.filter(s => s.st === 'land');
const maxLandGap = lands.length ? Math.max(...lands.map(s => Math.abs(s.gap || 0))) : null;
const final = all[all.length - 1];
return {
  ok: true,
  states, anims, transitions,
  flightSamples: fly.length,
  maxFlyRise: maxFlyRise === null ? null : +maxFlyRise.toFixed(2),
  maxFlyGroundGap: maxFlyGap,
  landSamples: lands.length,
  maxLandGroundGap: maxLandGap,
  final,
  phases: phases.map(p => ({ label: p.label, first: p.samples[0], last: p.samples[p.samples.length - 1], trace: p.samples.filter((s, i) => i % 5 === 0) })),
};
