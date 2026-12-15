// D4: break contact -> chase->search->return->patrol, grounding check.
const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();

actor.StopMove();
actor.Teleport(new UE.Vector3(0, 0.6, -2));
await awaitFrames(3);

const rows = [];
const stateChanges = [];
let prevState = null;
for (let i = 0; i < 120; i++) {
  const hf = await h.readHunterFlat();
  const row = {
    f: hf.frame,
    time: hf.time,
    state: hf.state,
    anim: hf.anim,
    pos: { x: +hf.pos.x.toFixed(3), y: +hf.pos.y.toFixed(4), z: +hf.pos.z.toFixed(3) },
    groundY: hf.groundY,
    homeGroundY: hf.homeGroundY,
  };
  rows.push(row);
  if (row.state !== prevState) { stateChanges.push({ f: row.f, time: row.time, state: row.state, pos: row.pos }); prevState = row.state; }
  if (row.state === 'patrol' && i > 5 && stateChanges.some(s => s.state === 'return')) break;
  await awaitFrames(1);
}

const steps = [];
let maxDy = 0, maxYGap = 0;
for (let i = 1; i < rows.length; i++) {
  const a = rows[i - 1], b = rows[i];
  const dh = Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
  steps.push({ f: b.f, state: b.state, dh: +dh.toFixed(3), dy: +(b.pos.y - a.pos.y).toFixed(4), y: b.pos.y, groundY: b.groundY });
  maxDy = Math.max(maxDy, Math.abs(b.pos.y - a.pos.y));
  if (b.groundY !== null) maxYGap = Math.max(maxYGap, Math.abs(b.pos.y - b.groundY));
}
const dh = steps.map(s => s.dh).sort((a, b) => a - b);
return {
  ok: true,
  frames: rows.length,
  stateChanges,
  final: rows[rows.length - 1],
  maxDy: +maxDy.toFixed(5),
  maxYVsGround: +maxYGap.toFixed(5),
  maxStep: +Math.max(...steps.map(s => s.dh)).toFixed(3),
  medianStep: +dh[Math.floor(dh.length / 2)].toFixed(3),
  steps: steps.filter(s => s.state !== 'attack'),
  playerPos: (() => { const p = actor.position; return { x: +p.x.toFixed(2), y: +p.y.toFixed(3), z: +p.z.toFixed(2) }; })(),
};
