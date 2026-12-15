// Scan obstacle colliders/trunk footprints near the meadow and north forest.
const h = require('./helpers.js');
const key = await h.hunterBindingKey();
const src = `
local Physics = CS.UnityEngine.Physics
local Vector3 = CS.UnityEngine.Vector3
local names = { ['tree-trunks'] = true, ['rock-formations'] = true }
local tops = {}
for z = 30, 80, 1 do
  for x = -40, 40, 1 do
    local hits = Physics.RaycastAll(Vector3(x, 40, z), Vector3(0, -1, 0), 80, 1)
    local best, which = nil, nil
    for i = 0, hits.Length - 1 do
      local c = hits[i].collider
      if c ~= nil and names[c.gameObject.name] and not c.isTrigger then
        local y = hits[i].point.y
        if best == nil or y > best then best = y; which = c.gameObject.name end
      end
    end
    if best ~= nil and best > 1.5 then
      tops[#tops + 1] = { x = x, z = z, y = best, name = which }
    end
  end
end
local cols = {}
for _, name in ipairs({ 'tree-trunks', 'rock-formations' }) do
  local go = CS.UnityEngine.GameObject.Find(name)
  if go == nil then cols[#cols+1] = name .. ':missing' else
    local list = go:GetComponentsInChildren(typeof(CS.UnityEngine.Collider), true)
    for i = 0, list.Length - 1 do
      local c = list[i]
      local b = c.bounds
      if c.enabled and not c.isTrigger then
        cols[#cols+1] = string.format('%s/%s min=(%.1f,%.1f,%.1f) max=(%.1f,%.1f,%.1f)', name, tostring(c:GetType().Name), b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z)
      end
    end
  end
end
-- group hit points into contiguous clusters (coarse)
return { hits = #tops, sample = tops, colliders = cols }
`;
const r = await lua.eval(key, src);
// Cluster hits by simple 2D proximity.
const pts = r.sample || [];
const clusters = [];
for (const p of pts) {
  let c = clusters.find(cl => Math.abs(cl.cx - p.x) <= 2 && Math.abs(cl.cz - p.z) <= 2);
  if (!c) { c = { cx: p.x, cz: p.z, n: 0, minX: p.x, maxX: p.x, minZ: p.z, maxZ: p.z, maxY: 0, name: p.name }; clusters.push(c); }
  c.n++; c.minX = Math.min(c.minX, p.x); c.maxX = Math.max(c.maxX, p.x);
  c.minZ = Math.min(c.minZ, p.z); c.maxZ = Math.max(c.maxZ, p.z);
  c.maxY = Math.max(c.maxY, p.y);
}
clusters.sort((a, b) => b.n - a.n);
return { total: pts.length, colliders: r.colliders, clusters: clusters.slice(0, 15) };
