// C: real keyboard movement + multi-point ground walks.
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

function read() {
  const p = actor.position;
  const cam = UE.Camera.main;
  const cp = cam ? cam.transform.position : null;
  let grounded = null;
  try { grounded = actor.IsGrounded(); } catch (e) {}
  return {
    frame: UE.Time.frameCount,
    time: +UE.Time.time.toFixed(3),
    pos: { x: +p.x.toFixed(4), y: +p.y.toFixed(4), z: +p.z.toFixed(4) },
    grounded,
    cam: cp ? { x: +cp.x.toFixed(4), y: +cp.y.toFixed(4), z: +cp.z.toFixed(4) } : null,
  };
}

function summarize(samples) {
  let maxDy = 0, maxStep = 0, maxCamDy = 0;
  const steps = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, dh = Math.hypot(dx, dz);
    steps.push({ f: b.frame, dx: +dx.toFixed(3), dz: +dz.toFixed(3), dh: +dh.toFixed(3), y: b.pos.y });
    maxDy = Math.max(maxDy, Math.abs(b.pos.y - a.pos.y));
    maxStep = Math.max(maxStep, dh);
    if (a.cam && b.cam) maxCamDy = Math.max(maxCamDy, Math.abs(b.cam.y - a.cam.y));
  }
  const start = samples[0].pos, end = samples[samples.length - 1].pos;
  return {
    start, end,
    totalHoriz: +Math.hypot(end.x - start.x, end.z - start.z).toFixed(3),
    maxStep: +maxStep.toFixed(3),
    medianStep: steps.length ? +steps.map(s => s.dh).sort((a, b) => a - b)[Math.floor(steps.length / 2)].toFixed(3) : 0,
    maxDy: +maxDy.toFixed(5),
    maxCamDy: +maxCamDy.toFixed(5),
    groundedAll: samples.every(s => s.grounded === true),
    steps,
  };
}

const results = { keyboard: {}, points: [] };

async function keySegment(name, keys, frames) {
  const samples = [read()];
  let downDone = false;
  let err = null;
  async function send() {
    try {
      for (const k of keys) await input.keyboard([{ type: 'down', key: k }]);
      downDone = true;
      for (let i = 0; i < frames; i++) await awaitFrames(1);
    } catch (e) {
      err = String(e && e.message || e);
    } finally {
      for (const k of keys.slice().reverse()) {
        try { await input.keyboard([{ type: 'up', key: k }]); } catch (e) {}
      }
    }
  }
  async function observe() {
    for (let i = 0; i < frames + 2; i++) {
      samples.push(read());
      await awaitFrames(1);
    }
  }
  await Promise.all([observe(), send()]);
  await awaitFrames(2);
  samples.push(read());
  results.keyboard[name] = { keys, downDone, err, ...summarize(samples) };
}

// 1) Real keyboard directions from spawn.
await keySegment('W', ['W'], 10);
await keySegment('S', ['S'], 10);
await keySegment('A', ['A'], 10);
await keySegment('D', ['D'], 10);
// Run attempt: modifier + W (only if the platform maps a sprint modifier).
await keySegment('ShiftW', ['Shift', 'W'], 10);

// 2) Multi-point walks using move input (world direction), after teleport prep.
async function pointWalk(label, x, z, dirX, dirZ, frames) {
  actor.StopMove();
  actor.Teleport(new UE.Vector3(x, 0.6, z));
  await awaitFrames(8);
  const settle = read();
  const samples = [settle];
  let i = 0;
  let moving = false;
  async function move() {
    actor.MoveContinuously(new UE.Vector2(dirX, dirZ));
    moving = true;
    for (let k = 0; k < frames; k++) await awaitFrames(1);
  }
  async function observe() {
    for (let k = 0; k < frames; k++) {
      samples.push(read());
      await awaitFrames(1);
    }
  }
  await Promise.all([observe(), move()]);
  try { actor.StopMove(); } finally { moving = false; }
  await awaitFrames(2);
  samples.push(read());
  results.points.push({ label, dir: { x: dirX, z: dirZ }, settle, ...summarize(samples) });
}

await pointWalk('p1_40_-40_+Z', 40, -40, 0, 1, 8);
await pointWalk('p2_-40_0_+X', -40, 0, 1, 0, 8);
await pointWalk('p3_0_-60_+Z', 0, -60, 0, 1, 8);
await pointWalk('p4_60_-60_-X', 60, -60, -1, 0, 8);
await pointWalk('p5_-60_60_+Z', -60, 60, 0, 1, 8);

// Leave player near spawn-ish for next checks.
actor.StopMove();
actor.Teleport(new UE.Vector3(0, 0.6, -4));
await awaitFrames(4);
results.after = read();
return results;
