// Hunter obstacle regression: lure it through the tree line and watch whether it stays on walkable ground.
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };
const original = { pos: actor.position, rot: actor.rotation };

actor.StopMove();
actor.Teleport(new UE.Vector3(0, 0.7, 60));
for (let i = 0; i < 12; i++) await awaitFrames(1);
const trigger = h.flatten(await h.readHunter());

actor.Teleport(new UE.Vector3(7, 0.7, 30));
const samples = [];
for (let i = 0; i < 90; i++) {
  const s = h.flatten(await h.readHunter());
  samples.push({
    f: s.frame, st: s.state, an: s.anim,
    x: +s.pos.x.toFixed(2), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(2),
    gy: s.groundY, gap: s.groundY === null ? null : +(s.pos.y - s.groundY).toFixed(3),
    dist: s.player ? +Math.hypot(s.pos.x - s.player.x, s.pos.z - s.player.z).toFixed(2) : null,
  });
  await awaitFrames(1);
}
actor.StopMove();
actor.Teleport(original.pos, original.rot);
for (let i = 0; i < 2; i++) await awaitFrames(1);

const transitions = [];
for (let i = 1; i < samples.length; i++) if (samples[i].st !== samples[i - 1].st) transitions.push({ f: samples[i].f, from: samples[i - 1].st, to: samples[i].st, y: samples[i].y, gy: samples[i].gy, dist: samples[i].dist });
const groundChase = samples.filter(s => s.st === 'chase');
const chaseWorstGap = groundChase.length ? Math.max(...groundChase.map(s => Math.abs(s.gap || 0))) : null;
const chaseMaxY = groundChase.length ? Math.max(...groundChase.map(s => s.y)) : null;
const states = [...new Set(samples.map(s => s.st))];
return {
  ok: true,
  trigger: { f: trigger.frame, st: trigger.state, an: trigger.anim, pos: trigger.pos },
  states,
  transitions,
  chaseSamples: groundChase.length,
  chaseWorstGap,
  chaseMaxY: chaseMaxY === null ? null : +chaseMaxY.toFixed(2),
  final: samples[samples.length - 1],
  trace: samples.filter((s, i) => i % 4 === 0),
};

