const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;

const actor = CS.DouyinActorService.GetLocalActor();
actor.StopMove();
// natural fall from 4m above the meadow (no teleport clamp)
actor.position = new UE.Vector3(20, 4.2, 62);
const fall = [];
for (let i = 0; i < 16; i++) {
  const p = await h.readPlayer();
  fall.push({ f: CS.UnityEngine.Time.frameCount, y: +p.pos.y.toFixed(4), vy: +p.vel.y.toFixed(2), g: p.grounded, cy: +p.camera.y.toFixed(3) });
  await awaitFrames(1);
}

// Walk toward the rock cluster (29,66) using the platform move entry, sampling player + camera.
const walk = [];
async function observe() {
  for (let i = 0; i < 28; i++) {
    const p = await h.readPlayer();
    const hn = await h.readHunterFlat();
    walk.push({
      f: CS.UnityEngine.Time.frameCount,
      x: +p.pos.x.toFixed(3), y: +p.pos.y.toFixed(4), z: +p.pos.z.toFixed(3),
      cy: +p.camera.y.toFixed(4), g: p.grounded,
      hs: hn.state, hy: +hn.pos.y.toFixed(3), hgy: hn.groundY,
    });
    await awaitFrames(1);
  }
}
async function move() {
  await awaitFrames(1);
  try {
    for (let i = 0; i < 12; i++) {
      const p = await h.readPlayer();
      const dx = 30 - p.pos.x, dz = 67 - p.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.5) break;
      actor.MoveContinuously(new UE.Vector2(dx / d * 0.25, dz / d * 0.25));
      await awaitFrames(2);
    }
  } finally {
    actor.StopMove();
  }
}
await Promise.all([observe(), move()]);

function deltas(series, key) {
  const out = [];
  for (let i = 1; i < series.length; i++) out.push(+(series[i][key] - series[i - 1][key]).toFixed(4));
  return out;
}
const pyD = deltas(walk, 'y');
const camD = deltas(walk, 'cy');
return {
  fall,
  walk,
  playerRange: { minY: Math.min(...walk.map(w => w.y)), maxY: Math.max(...walk.map(w => w.y)), moved: +Math.hypot(walk[walk.length - 1].x - walk[0].x, walk[walk.length - 1].z - walk[0].z).toFixed(2) },
  playerMaxStepY: Math.max(...pyD.map(Math.abs)),
  cameraMaxStepY: Math.max(...camD.map(Math.abs)),
  cameraSteps: camD,
  playerSteps: pyD,
  hunterStates: [...new Set(walk.map(w => w.hs))],
  combat: await h.readCombat(),
};
