// Focused stride check: animation cycle period and stance-phase foot slip.
// Walk nominal cycle 1.0s @ speed 1.35 -> 0.7407s; Run 0.72s @ 1.5 -> 0.48s.
// Slow motion keeps dt=0.05 so both cycles have enough samples.
const h = require('./helpers.js');

const held = new Set();
async function keyDown(key) {
  await input.keyboard([{ type: 'down', key }]);
  held.add(key);
}
async function keyUp(key) {
  if (!held.has(key)) return;
  await input.keyboard([{ type: 'up', key }]);
  held.delete(key);
}

const originalTimeScale = h.UE.Time.timeScale;
const SLOW = 0.15;
const rows = [];

async function sample(n, phase) {
  for (let i = 0; i < n; i++) {
    rows.push({ phase, ...h.readFootState() });
    await awaitFrames(1);
  }
}

try {
  h.UE.Time.timeScale = SLOW;
  await awaitFrames(3);
  await keyDown('w');
  await sample(15, 'walkWarm');
  await sample(44, 'walk');
  await keyDown('Shift');
  await sample(6, 'runWarm');
  await sample(34, 'run');
} finally {
  for (const key of Array.from(held)) {
    try {
      await keyUp(key);
    } catch (e) {}
  }
  h.UE.Time.timeScale = originalTimeScale;
  await awaitFrames(2);
}

function analyze(phase) {
  const arr = rows.filter((r) => r.phase === phase);
  const bodySpeeds = [];
  const stance = [];
  const forward = { x: 0, z: 1 }; // actor moves toward +Z in these runs
  const footRel = [];
  for (let i = 1; i < arr.length; i++) {
    const a = arr[i - 1];
    const b = arr[i];
    const dt = b.time - a.time;
    if (!(dt > 0)) continue;
    const bx = b.actor.x - a.actor.x;
    const bz = b.actor.z - a.actor.z;
    const bodyDist = Math.hypot(bx, bz);
    const bodySpeed = bodyDist / dt;
    const fwd = bodyDist > 1e-6 ? { x: bx / bodyDist, z: bz / bodyDist } : forward;
    bodySpeeds.push(bodySpeed);

    footRel.push({
      t: b.time,
      v: ((b.feet['foot.l'].x - b.model.x) * fwd.x + (b.feet['foot.l'].z - b.model.z) * fwd.z),
    });

    const perFoot = {};
    for (const name of ['foot.l', 'foot.r', 'toes_01.l', 'toes_01.r']) {
      const fa = a.feet[name];
      const fb = b.feet[name];
      if (!fa || !fb) continue;
      const wx = fb.x - fa.x;
      const wz = fb.z - fa.z;
      const relx = wx - bx;
      const relz = wz - bz;
      const backSpeed = -(relx * fwd.x + relz * fwd.z) / dt;
      perFoot[name] = {
        y: fa.y,
        y2: fb.y,
        dy: fb.y - fa.y,
        worldSpeed: Math.hypot(wx, wz) / dt,
        backSpeed,
        ratio: bodySpeed > 0.05 ? backSpeed / bodySpeed : null,
      };
    }
    const lower = perFoot['foot.l'].y <= perFoot['foot.r'].y ? 'foot.l' : 'foot.r';
    const lowerToe = lower === 'foot.l' ? 'toes_01.l' : 'toes_01.r';
    const other = lower === 'foot.l' ? 'foot.r' : 'foot.l';
    const f = perFoot[lower];
    const t = perFoot[lowerToe];
    const isStance = f.y <= 0.11 && Math.abs(f.dy) <= 0.012 && (perFoot[other].y - f.y) >= 0.015;
    if (isStance) {
      stance.push({
        f: b.frame,
        t: b.time,
        clip: b.clip,
        stateSpeed: b.stateSpeed,
        foot: lower,
        bodySpeed,
        footRatio: f.ratio,
        footWorldSpeed: f.worldSpeed,
        toeRatio: t ? t.ratio : null,
        toeWorldSpeed: t ? t.worldSpeed : null,
      });
    }
  }
  const mean = (xs) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null);
  const median = (xs) => {
    if (!xs.length) return null;
    const s = xs.slice().sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  };
  const stanceFootRatio = stance.map((s) => s.footRatio).filter((v) => v != null);
  const stanceToeRatio = stance.map((s) => s.toeRatio).filter((v) => v != null);
  const stanceWorldFrac = stance.map((s) => (s.bodySpeed > 0 ? s.footWorldSpeed / s.bodySpeed : null)).filter((v) => v != null);

  // Cycle period from local minima of the foot.l world height (one per cycle).
  const ys = arr.map((r) => ({ t: r.time, y: r.feet['foot.l'].y }));
  const minima = [];
  for (let i = 2; i < ys.length - 2; i++) {
    if (ys[i].y < ys[i - 1].y && ys[i].y <= ys[i + 1].y && ys[i].y < ys[i - 2].y && ys[i].y <= ys[i + 2].y) {
      minima.push(ys[i].t);
    }
  }
  const periods = [];
  for (let i = 1; i < minima.length; i++) periods.push(minima[i] - minima[i - 1]);

  return {
    frames: arr.length,
    dt: arr.length > 1 ? +(arr[1].time - arr[0].time).toFixed(4) : null,
    meanBodySpeed: mean(bodySpeeds),
    clips: Array.from(new Set(arr.map((r) => r.clip))),
    stateSpeeds: Array.from(new Set(arr.map((r) => r.stateSpeed))),
    stanceSamples: stance.length,
    meanFootRatio: mean(stanceFootRatio),
    medianFootRatio: median(stanceFootRatio),
    meanToeRatio: mean(stanceToeRatio),
    medianToeRatio: median(stanceToeRatio),
    meanFootWorldSpeedFrac: mean(stanceWorldFrac),
    minHeights: minima.map((t) => +t.toFixed(4)),
    periods: periods.map((p) => +p.toFixed(4)),
    meanPeriod: mean(periods),
    stanceRows: stance.map((s) => ({
      f: s.f,
      t: +s.t.toFixed(3),
      clip: s.clip,
      sp: +s.stateSpeed.toFixed(2),
      body: +s.bodySpeed.toFixed(3),
      footR: s.footRatio == null ? null : +s.footRatio.toFixed(3),
      toeR: s.toeRatio == null ? null : +s.toeRatio.toFixed(3),
      footW: +s.footWorldSpeed.toFixed(3),
      toeW: s.toeWorldSpeed == null ? null : +s.toeWorldSpeed.toFixed(3),
    })),
  };
}

const walk = analyze('walk');
const run = analyze('run');
return {
  walk: {
    ...walk,
    expectedPeriod: 1.0 / 1.35,
    periodError: walk.meanPeriod ? +(walk.meanPeriod / (1.0 / 1.35) - 1).toFixed(4) : null,
  },
  run: {
    ...run,
    expectedPeriod: 0.72 / 1.5,
    periodError: run.meanPeriod ? +(run.meanPeriod / (0.72 / 1.5) - 1).toFixed(4) : null,
  },
  restoredTimeScale: h.UE.Time.timeScale,
};
