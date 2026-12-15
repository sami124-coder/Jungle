// Read jump-related actor properties.
const h = require('./helpers.js');
const a = h.actor();
const out = { keys: [] };
for (const k in a) {
  if (!/jump|height|gravity|speed|move|ground|fall|slope|step/i.test(k)) continue;
  let v = null;
  try { v = a[k]; } catch (e) { v = 'error'; }
  if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string' || v === null) {
    out.keys.push({ k, type: typeof v, value: v });
  } else {
    out.keys.push({ k, type: typeof v });
  }
}
return out;
