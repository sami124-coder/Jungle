// Post-reload verification: parameter injection and Space jump.
const h = require('./helpers.js');
const out = {};
const bindings = await lua.bindings();
const target = bindings.find((b) => /player-movement/.test(String(b.referenceName || ''))) || bindings[0];
out.binding = target ? { key: target.bindingKey, params: target.params } : null;
if (target) {
  try {
    out.lua = await lua.eval(target.bindingKey, 'return { jumpSpeed = type(JumpSpeed) == "number" and JumpSpeed or -1, updateType = type(Update) }');
  } catch (e) { out.luaError = String(e && e.message ? e.message : e); }
}

const gy = h.terrainY(0, -4);
h.setPlayerPosition(0, gy + 0.12, -4);
for (let i = 0; i < 2; i++) await awaitFrames(1);
const before = h.readState();
const trace = [];
await input.keyboard([{ type: 'down', key: 'Space' }]);
for (let i = 0; i < 4; i++) { const s = h.readState(); trace.push({ f: s.frame, y: s.pos.y, g: s.grounded }); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'Space' }]);
for (let i = 0; i < 9; i++) { const s = h.readState(); trace.push({ f: s.frame, y: s.pos.y, g: s.grounded }); await awaitFrames(1); }
const peak = trace.reduce((m, s) => Math.max(m, s.y), -99);
out.jump = { startY: before.pos.y, rise: h.round(peak - before.pos.y, 3), airborne: trace.filter((s) => !s.g).length, landed: h.readState().grounded, trace };
return out;
