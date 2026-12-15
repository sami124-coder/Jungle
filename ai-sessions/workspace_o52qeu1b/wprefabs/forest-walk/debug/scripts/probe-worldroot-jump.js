// Locate DouyinWorldRoot and inspect its jump height; map jumpHeight setter behavior.
const h = require('./helpers.js');
const UE = h.UE;
const out = {};

try {
  out.hasWorldRootType = typeof CS.DouyinWorldRoot;
} catch (e) { out.hasWorldRootType = 'error:' + String(e && e.message ? e.message : e); }

try {
  const roots = UE.Object.FindObjectsOfType(puer.$typeof(CS.DouyinWorldRoot));
  out.worldRootCount = roots.Length;
  const rows = [];
  for (let i = 0; i < roots.Length; i++) {
    const r = roots.get_Item(i);
    const row = { obj: r.gameObject.name, path: h.pathOf(r.gameObject.transform) };
    for (const k in r) {
      const v = r[k];
      if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') row[k] = v;
    }
    rows.push(row);
  }
  out.worldRoots = rows;
} catch (e) {
  out.worldRootError = String(e && e.message ? e.message : e);
}

const a = h.actor();
out.jumpHeightStart = a.jumpHeight;
out.setterMapping = [];
for (const v of [1, 2, 0.5, -1, 3]) {
  a.jumpHeight = v;
  out.setterMapping.push({ set: v, read: a.jumpHeight, type: typeof a.jumpHeight });
}
return out;
