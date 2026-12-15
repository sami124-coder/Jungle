// Run stance sampled at dt=0.0167 (timeScale 0.05) to resolve the short contact phase.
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
const rows = [];
try {
  h.UE.Time.timeScale = 0.05;
  await awaitFrames(3);
  await keyDown('w');
  await keyDown('Shift');
  for (let i = 0; i < 12; i++) {
    rows.push({ phase: 'warm', ...h.readFootState() });
    await awaitFrames(1);
  }
  for (let i = 0; i < 58; i++) {
    rows.push({ phase: 'run', ...h.readFootState() });
    await awaitFrames(1);
  }
} finally {
  for (const key of Array.from(held)) {
    try {
      await keyUp(key);
    } catch (e) {}
  }
  h.UE.Time.timeScale = originalTimeScale;
  await awaitFrames(2);
}

const arr = rows.filter((r) => r.phase === 'run');
const records = [];
for (let i = 1; i < arr.length; i++) {
  const a = arr[i - 1];
  const b = arr[i];
  const dt = b.time - a.time;
  if (!(dt > 0)) continue;
  const bx = b.actor.x - a.actor.x;
  const bz = b.actor.z - a.actor.z;
  const dist = Math.hypot(bx, bz);
  const bodySpeed = dist / dt;
  const fwd = dist > 1e-6 ? { x: bx / dist, z: bz / dist } : { x: 0, z: 1 };
  const per = {};
  for (const name of ['foot.l', 'foot.r', 'toes_01.l', 'toes_01.r']) {
    const fa = a.feet[name];
    const fb = b.feet[name];
    if (!fa || !fb) continue;
    const wx = fb.x - fa.x;
    const wz = fb.z - fa.z;
    const back = -((wx - bx) * fwd.x + (wz - bz) * fwd.z) / dt;
    per[name] = {
      y: fa.y,
      worldSpeed: Math.hypot(wx, wz) / dt,
      backSpeed: back,
      ratio: bodySpeed > 0.05 ? back / bodySpeed : null,
    };
  }
  const lower = per['foot.l'].y <= per['foot.r'].y ? 'foot.l' : 'foot.r';
  const toe = lower === 'foot.l' ? 'toes_01.l' : 'toes_01.r';
  records.push({
    f: b.frame,
    t: +b.time.toFixed(4),
    clip: b.clip,
    stateSpeed: b.stateSpeed,
    body: +bodySpeed.toFixed(3),
    lower,
    footY: +per[lower].y.toFixed(4),
    footR: per[lower].ratio == null ? null : +per[lower].ratio.toFixed(3),
    footW: +per[lower].worldSpeed.toFixed(3),
    toeY: +per[toe].y.toFixed(4),
    toeR: per[toe].ratio == null ? null : +per[toe].ratio.toFixed(3),
    toeW: +per[toe].worldSpeed.toFixed(3),
    footLR: per['foot.l'].ratio == null ? null : +per['foot.l'].ratio.toFixed(3),
    footRR: per['foot.r'].ratio == null ? null : +per['foot.r'].ratio.toFixed(3),
  });
}
const mean = (xs) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null);
const median = (xs) => {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const planted = records.filter((r) => r.footY <= 0.105 && r.footW <= 0.6);
const plantedToe = records.filter((r) => r.toeY <= 0.06 && r.toeW <= 0.6);
const bodySpeeds = records.map((r) => r.body);

// period from foot.l height minima
const ys = arr.map((r) => ({ t: r.time, y: r.feet['foot.l'].y }));
const minima = [];
for (let i = 3; i < ys.length - 3; i++) {
  if (ys[i].y < ys[i - 1].y && ys[i].y <= ys[i + 1].y && ys[i].y < ys[i - 2].y && ys[i].y < ys[i - 3].y && ys[i].y <= ys[i + 2].y && ys[i].y <= ys[i + 3].y) {
    minima.push(ys[i].t);
  }
}
const periods = [];
for (let i = 1; i < minima.length; i++) periods.push(+(minima[i] - minima[i - 1]).toFixed(4));

return {
  dt: records.length ? +(arr[1].time - arr[0].time).toFixed(5) : null,
  frames: arr.length,
  clips: Array.from(new Set(arr.map((r) => r.clip))),
  stateSpeeds: Array.from(new Set(arr.map((r) => r.stateSpeed))),
  meanBodySpeed: mean(bodySpeeds),
  plantedCount: planted.length,
  meanFootRatio: mean(planted.map((r) => r.footR)),
  medianFootRatio: median(planted.map((r) => r.footR)),
  meanFootWorldFrac: mean(planted.map((r) => r.footW / r.body)),
  plantedToeCount: plantedToe.length,
  meanToeRatio: mean(plantedToe.map((r) => r.toeR)),
  medianToeRatio: median(plantedToe.map((r) => r.toeR)),
  periods,
  meanPeriod: mean(periods),
  records,
};
