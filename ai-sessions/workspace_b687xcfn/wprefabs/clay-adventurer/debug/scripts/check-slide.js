// Foot-slide ratio and Shift-release ramp, sampled in slow motion so that the
// 0.18s speed ramp and ~0.5s stance phases span multiple frames.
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

async function sample(n, phase, rows) {
  for (let i = 0; i < n; i++) {
    rows.push({ phase, ...h.readFootState() });
    await awaitFrames(1);
  }
}

function analyze(rows, phase) {
  const arr = rows.filter((r) => r.phase === phase);
  const records = [];
  for (let i = 1; i < arr.length; i++) {
    const a = arr[i - 1];
    const b = arr[i];
    const dt = b.time - a.time;
    if (!(dt > 0) || !a.actor || !b.actor) continue;
    const bx = b.actor.x - a.actor.x;
    const bz = b.actor.z - a.actor.z;
    const bodyDist = Math.hypot(bx, bz);
    const bodySpeed = bodyDist / dt;
    const fwd = bodyDist > 1e-6 ? { x: bx / bodyDist, z: bz / bodyDist } : { x: 0, z: 1 };
    const feet = ['foot.l', 'foot.r'];
    const info = {};
    for (const name of feet) {
      const fa = a.feet[name];
      const fb = b.feet[name];
      if (!fa || !fb) continue;
      const wx = fb.x - fa.x;
      const wz = fb.z - fa.z;
      const relx = wx - bx;
      const relz = wz - bz;
      const backSpeed = -(relx * fwd.x + relz * fwd.z) / dt;
      info[name] = {
        y: +(fa.y).toFixed(4),
        y2: +(fb.y).toFixed(4),
        worldSpeed: +(Math.hypot(wx, wz) / dt).toFixed(3),
        backSpeed: +backSpeed.toFixed(3),
        ratio: bodySpeed > 0.05 ? +(backSpeed / bodySpeed).toFixed(3) : null,
      };
    }
    const lower = !info['foot.l'] || !info['foot.r']
      ? null
      : info['foot.l'].y <= info['foot.r'].y ? 'foot.l' : 'foot.r';
    records.push({
      f: b.frame,
      t: b.time,
      clip: b.clip,
      stateSpeed: b.stateSpeed,
      bodySpeed: +bodySpeed.toFixed(3),
      lower,
      footL: info['foot.l'],
      footR: info['foot.r'],
      support: lower ? info[lower] : null,
    });
  }
  const supportRatios = records.map((r) => (r.support ? r.support.ratio : null)).filter((v) => v != null);
  const supportWorld = records.map((r) => (r.support ? r.support.worldSpeed : null)).filter((v) => v != null);
  const mean = (xs) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null);
  return {
    frames: records.length,
    meanBodySpeed: mean(records.map((r) => r.bodySpeed)),
    meanSupportRatio: mean(supportRatios),
    meanSupportWorldSpeed: mean(supportWorld),
    stateSpeeds: Array.from(new Set(records.map((r) => r.stateSpeed))),
    clips: Array.from(new Set(records.map((r) => r.clip))),
    records,
  };
}

let rows = [];
try {
  h.UE.Time.timeScale = SLOW;
  await awaitFrames(3);
  rows.push({ phase: 'setup', ...h.readFootState() });
  await keyDown('w');
  await sample(15, 'walkWarm', rows);
  await sample(44, 'walk', rows);
  await keyDown('Shift');
  await sample(6, 'runWarm', rows);
  await sample(34, 'run', rows);
  await keyUp('Shift');
  await sample(26, 'ramp', rows);
} finally {
  for (const key of Array.from(held)) {
    try {
      await keyUp(key);
    } catch (e) {}
  }
  h.UE.Time.timeScale = originalTimeScale;
  await awaitFrames(2);
}

const walk = analyze(rows, 'walk');
const run = analyze(rows, 'run');
const rampRows = rows
  .filter((r) => r.phase === 'ramp')
  .map((r) => ({ f: r.frame, t: r.time, clip: r.clip, stateSpeed: r.stateSpeed, actorSpeed: r.actorSpeed }));

return {
  timeScale: { original: originalTimeScale, slow: SLOW, dtDuringSlow: rows[0].time != null ? h.num(h.UE.Time.deltaTime, 4) : null },
  walk,
  run,
  ramp: {
    rows: rampRows,
    sequence: Array.from(new Set(rampRows.map((r) => r.actorSpeed))),
    clips: Array.from(new Set(rampRows.map((r) => r.clip))),
  },
  restoredTimeScale: h.UE.Time.timeScale,
};
