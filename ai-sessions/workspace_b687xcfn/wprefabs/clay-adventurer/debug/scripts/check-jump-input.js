// Diagnostic: find the real native jump entry (Space key variants vs jump button) and sample Jump/Air/Land.
const h = require('./helpers.js');

const out = { attempts: [], samples: [] };

async function collect(n, label) {
  const seg = [];
  for (let i = 0; i < n; i++) {
    seg.push(h.readState());
    await awaitFrames(1);
  }
  const jumped = seg.some((s) => s.grounded === false || s.clip === 'Jump' || s.clip === 'Air');
  out.attempts.push({ label, jumped, clips: Array.from(new Set(seg.map((s) => s.clip))), maxY: +Math.max(...seg.map((s) => s.actor.y)).toFixed(3) });
  for (const s of seg) out.samples.push({ label, ...s });
  return jumped;
}

await input.keyboard([{ type: 'down', key: 'Space' }, { type: 'wait', durationMs: 250 }, { type: 'up', key: 'Space' }]);
if (await collect(6, 'hold-Space')) return out;
await input.mouse([{ type: 'click', x: 0.868, y: 0.806 }]);
await collect(20, 'click-jump-button');
return out;
