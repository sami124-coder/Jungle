// Experiment: LaunchCharacter and velocity channels as jump alternatives.
const h = require('./helpers.js');
const UE = h.UE;
const out = {};
const gy = h.terrainY(0, -4);
const a = h.actor();
out.api = { launchType: typeof a.LaunchCharacter, launchLength: a.LaunchCharacter ? a.LaunchCharacter.length : null, velocityType: typeof a.velocity };

async function observe(frames) {
  const rows = [];
  for (let i = 0; i < frames; i++) {
    const s = h.readState();
    rows.push({ f: s.frame, t: s.time, x: s.pos.x, y: s.pos.y, z: s.pos.z, g: s.grounded });
    await awaitFrames(1);
  }
  return rows;
}

async function attempt(label, fn) {
  h.setPlayerPosition(0, gy + 0.12, -4);
  for (let i = 0; i < 2; i++) await awaitFrames(1);
  const before = h.readState();
  let err = null;
  try { fn(); } catch (e) { err = String(e && e.message ? e.message : e); }
  const rows = await observe(10);
  const peak = rows.reduce((m, s) => Math.max(m, s.y), -99);
  return { label, error: err, startY: before.pos.y, peakY: h.round(peak, 3), rise: h.round(peak - before.pos.y, 3), airborne: rows.filter((s) => !s.g).length, end: h.posOf(a), rows };
}

out.launch = await attempt('LaunchCharacter(0,6,0)', () => a.LaunchCharacter(new UE.Vector3(0, 6, 0)));
out.velocity = await attempt('velocity=(0,6,0)', () => { a.velocity = new UE.Vector3(0, 6, 0); });
return out;
