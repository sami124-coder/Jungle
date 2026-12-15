const key = await (require('./helpers.js')).hunterBindingKey();

// Terrain height grid + obstacle positions, using the runtime colliders.
const src = `
local Physics = CS.UnityEngine.Physics
local Vector3 = CS.UnityEngine.Vector3
local function groundY(x, z)
  local hits = Physics.RaycastAll(Vector3(x, 120, z), Vector3(0, -1, 0), 200, 1)
  local best = nil
  for i = 0, hits.Length - 1 do
    local h = hits[i]
    if h.collider ~= nil and not h.collider.isTrigger and h.collider.gameObject.name == 'terrain' then
      if best == nil or h.point.y > best then best = h.point.y end
    end
  end
  return best
end
local grid = {}
for x = -60, 60, 15 do
  local row = {}
  for z = 0, 120, 15 do
    local y = groundY(x, z)
    row[#row+1] = y and string.format('%.1f', y) or 'nil'
  end
  grid[#grid+1] = { x = x, ys = row }
end
local function colliderList(name, maxCount)
  local go = CS.UnityEngine.GameObject.Find(name)
  local out = {}
  if go == nil then return { name = name, found = false } end
  local cols = go:GetComponentsInChildren(typeof(CS.UnityEngine.Collider), true)
  out.found = true
  out.count = cols.Length
  for i = 0, cols.Length - 1 do
    if i >= maxCount then break end
    local c = cols[i]
    local b = c.bounds
    out[#out+1] = string.format('%s %s center=%.1f,%.1f,%.1f size=%.1f,%.1f,%.1f', tostring(c.gameObject.name), tostring(c:GetType().Name), b.center.x, b.center.y, b.center.z, b.size.x, b.size.y, b.size.z)
  end
  return out
end
local hunter = self.transform.position
return {
  grid = grid,
  zHeader = { 0, 15, 30, 45, 60, 75, 90, 105, 120 },
  hunter = string.format('%.1f,%.1f,%.1f', hunter.x, hunter.y, hunter.z),
  trunks = colliderList('tree-trunks', 8),
  rocks = colliderList('rock-formations', 8),
  terrain = colliderList('terrain', 2),
}
`;
return await lua.eval(key, src);
