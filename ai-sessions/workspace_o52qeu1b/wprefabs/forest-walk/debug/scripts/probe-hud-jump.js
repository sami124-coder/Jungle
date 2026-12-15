// Click the official bottom-right HUD buttons and observe whether the actor jumps.
const h = require('./helpers.js');
const out = {};
const gy = h.terrainY(0, -4);
h.setPlayerPosition(0, gy + 0.12, -4);
for (let i = 0; i < 2; i++) await awaitFrames(1);
out.before = h.readState();

async function clickSample(x, y, frames, label) {
  const start = h.readState();
  const trace = [];
  const clicks = input.mouse([{ type: 'click', x, y, button: 'left' }]);
  for (let i = 0; i < frames; i++) {
    const s = h.readState();
    trace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded });
    await awaitFrames(1);
  }
  await clicks;
  for (let i = 0; i < 2; i++) await awaitFrames(1);
  const end = h.readState();
  const peak = trace.reduce((m, s) => Math.max(m, s.y), -99);
  return { label, before: start.pos, end: end.pos, rise: h.round(peak - start.pos.y, 3), airborne: trace.filter((s) => !s.g).length, trace };
}

out.personButton = await clickSample(0.86, 0.85, 12, 'person-button');
out.socialButton = await clickSample(0.78, 0.73, 10, 'social-button');
return out;
