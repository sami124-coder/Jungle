// Try native jump through the Lua binding: set jumpHeight=1, call Jump(), sample.
const h = require('./helpers.js');
const out = {};
const bindings = await lua.bindings();
out.bindings = bindings.map((b) => ({ key: b.bindingKey, name: b.referenceName || b.scriptName || b.name, scriptId: b.scriptId }));
const target = bindings.find((b) => /player-movement/.test(String(b.referenceName || b.name || b.filePath || ''))) || bindings[0];
if (!target) return { ok: false, reason: 'no-lua-binding', bindings: out.bindings };

const src = [
  'local a = CS.DouyinActorService.GetLocalActor()',
  'if a == nil then return { ok = false } end',
  'local before = a.jumpHeight',
  'a.jumpHeight = 1',
  'local after = a.jumpHeight',
  'a.Jump()',
  'return { ok = true, before = before, after = after }',
].join('\n');
try {
  out.lua = await lua.eval(target.bindingKey, src);
} catch (e) {
  out.luaError = String(e && e.message ? e.message : e);
}
const a = h.actor();
out.jsJumpHeight = a.jumpHeight;
const trace = [];
for (let i = 0; i < 10; i++) {
  const s = h.readState();
  trace.push({ f: s.frame, y: s.pos.y, g: s.grounded });
  await awaitFrames(1);
}
const peak = trace.reduce((m, s) => Math.max(m, s.y), -99);
out.result = { startY: trace.length ? h.round(trace[0].y, 3) : null, peakY: h.round(peak, 3), rise: trace.length ? h.round(peak - trace[0].y, 3) : null, airborne: trace.filter((s) => !s.g).length, trace };
return out;
