const h = require('./helpers.js');
const extra = h.collidersNamed((c) => /PreviewFloor|^Cube/.test(c.transform.name));
// report full hierarchy roots and renderer info for these objects
const detail = [];
const UE = h.UE;
for (const row of extra) {
  const go = UE.GameObject.Find(row.name);
  detail.push({ name: row.name, active: go ? go.activeInHierarchy : null });
}
return { extra, detail, roots: extra.map((r) => r.path) };
