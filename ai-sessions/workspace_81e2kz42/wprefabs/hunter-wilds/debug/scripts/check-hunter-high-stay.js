// Keep the player on the high slope: verify flight -> dive -> landing on elevated ground -> attack.
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };
const original = { pos: actor.position, rot: actor.rotation };

actor.StopMove();
actor.Teleport(new UE.Vector3(-20, 6.2, 55));
for (let i = 0; i < 2; i++) await awaitFrames(1);

const samples = [];
for (let i = 0; i < 55; i++) {
  const raw = await h.readHunter();
  const s = h.flatten(raw);
  let hp = null; try { const c = await h.readCombat(); hp = c.hp; } catch (e) {}
  samples.push({
    f: s.frame, st: s.state, an: s.anim,
    x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2),
    gy: s.groundY, gap: s.groundY === null ? null : +(s.pos.y - s.groundY).toFixed(3),
    playerY: s.player ? +s.player.y.toFixed(2) : null,
    dist: s.player ? +Math.hypot(s.pos.x - s.player.x, s.pos.z - s.player.z).toFixed(2) : null,
    hp,
  });
  await awaitFrames(1);
}
actor.StopMove();
actor.Teleport(original.pos, original.rot);
for (let i = 0; i < 2; i++) await awaitFrames(1);

const transitions = [];
for (let i = 1; i < samples.length; i++) if (samples[i].st !== samples[i - 1].st) transitions.push({ f: samples[i].f, from: samples[i - 1].st, to: samples[i].st, y: samples[i].y, gy: samples[i].gy, playerY: samples[i].playerY, dist: samples[i].dist });
const states = [...new Set(samples.map(s => s.st))];
const anims = [...new Set(samples.map(s => s.an))];
const hps = samples.map(s => s.hp).filter(v => typeof v === 'number');
return {
  ok: true,
  states, anims, transitions,
  hpFirst: hps.length ? hps[0] : null,
  hpLast: hps.length ? hps[hps.length - 1] : null,
  lowGapSamples: samples.filter(s => s.gap !== null && s.gap < 1.5).length,
  maxGap: Math.max(...samples.map(s => s.gap || 0)),
  final: samples[samples.length - 1],
  trace: samples.filter((s, i) => i % 4 === 0),
};
