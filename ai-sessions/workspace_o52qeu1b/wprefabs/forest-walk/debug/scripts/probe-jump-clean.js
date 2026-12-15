// Clean-state jump check: native Jump() and Space held across frames.
const h = require('./helpers.js');
const out = {};
const gy = h.terrainY(0, -4);
h.setPlayerPosition(0, gy + 0.12, -4);
for (let i = 0; i < 2; i++) await awaitFrames(1);
const a = h.actor();
out.before = h.readState();
out.jumpHeight = a.jumpHeight;
out.minSlopeAngleLimit = a.minSlopeAngleLimit;
out.world = (function () {
  try {
    const roots = h.UE.Object.FindObjectsOfType(puer.$typeof(CS.DouyinWorldRoot));
    if (roots.Length === 0) return null;
    const r = roots.get_Item(0);
    return { MoveSpeed: r.MoveSpeed, JumpHeight: r.JumpHeight, MaxSpeed: r.MaxSpeed };
  } catch (e) { return { error: String(e && e.message ? e.message : e) }; }
})();

async function observe(frames) {
  const trace = [];
  for (let i = 0; i < frames; i++) {
    const s = h.readState();
    trace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded });
    await awaitFrames(1);
  }
  return trace;
}

let jumped = 0;
const cb = () => { jumped++; };
a.onJump.AddListener(cb);
a.Jump();
const apiTrace = await observe(12);
a.onJump.RemoveListener(cb);
const apiPeak = apiTrace.reduce((m, s) => Math.max(m, s.y), -99);
out.apiJump = { rise: h.round(apiPeak - out.before.pos.y, 3), events: jumped, airborne: apiTrace.filter((s) => !s.g).length, trace: apiTrace };

// Space across frames
const beforeSpace = h.readState();
await input.keyboard([{ type: 'down', key: 'Space' }]);
const spaceTrace = [];
for (let i = 0; i < 4; i++) { const s = h.readState(); spaceTrace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded, phase: 'held' }); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'Space' }]);
for (let i = 0; i < 8; i++) { const s = h.readState(); spaceTrace.push({ f: s.frame, t: s.time, y: s.pos.y, g: s.grounded, phase: 'after' }); await awaitFrames(1); }
const spacePeak = spaceTrace.reduce((m, s) => Math.max(m, s.y), -99);
out.spaceJump = { startY: beforeSpace.pos.y, rise: h.round(spacePeak - beforeSpace.pos.y, 3), airborne: spaceTrace.filter((s) => !s.g).length, trace: spaceTrace };
out.jumpHeightAfter = a.jumpHeight;
return out;
