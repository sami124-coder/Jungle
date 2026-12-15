// Map LaunchCharacter upward speed to jump height.
const h = require('./helpers.js');
const UE = h.UE;
const out = {};
const gy = h.terrainY(0, -4);
const a = h.actor();
const speeds = [2.5, 3.5, 4.5];
out.trials = [];
for (const v of speeds) {
  h.setPlayerPosition(0, gy + 0.12, -4);
  for (let i = 0; i < 2; i++) await awaitFrames(1);
  const before = h.readState();
  a.LaunchCharacter(new UE.Vector3(0, v, 0));
  const rows = [];
  for (let i = 0; i < 9; i++) {
    const s = h.readState();
    rows.push({ f: s.frame, y: s.pos.y, g: s.grounded });
    await awaitFrames(1);
  }
  const peak = rows.reduce((m, s) => Math.max(m, s.y), -99);
  out.trials.push({ speed: v, rise: h.round(peak - before.pos.y, 3), airborne: rows.filter((s) => !s.g).length, landedAtEnd: rows[rows.length - 1].g, rows });
}
return out;
