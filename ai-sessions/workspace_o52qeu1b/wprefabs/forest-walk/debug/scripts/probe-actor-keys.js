// List all enumerable actor keys and scalar values.
const h = require('./helpers.js');
const a = h.actor();
const rows = [];
for (const k in a) {
  let v = a[k];
  const t = typeof v;
  if (t === 'number' || t === 'boolean' || t === 'string') rows.push({ k, t, v });
  else rows.push({ k, t });
}
return { count: rows.length, rows };
