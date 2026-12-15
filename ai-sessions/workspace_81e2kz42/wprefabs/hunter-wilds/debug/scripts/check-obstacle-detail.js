const h = require('./helpers.js');
const key = await h.hunterBindingKey();
const src = `
local Physics = CS.UnityEngine.Physics
local Vector3 = CS.UnityEngine.Vector3
local function probe(x, z)
  local hits = Physics.RaycastAll(Vector3(x, 40, z), Vector3(0, -1, 0), 80, 1)
  local bestName, bestY = nil, nil
  local names = {}
  for i = 0, hits.Length - 1 do
    local c = hits[i].collider
    if c ~= nil and not c.isTrigger and c.gameObject.name ~= 'terrain' and c.gameObject.name ~= 'PreviewFloor01' then
      names[#names+1] = c.gameObject.name .. '@' .. string.format('%.1f', hits[i].point.y)
      if bestY == nil or hits[i].point.y > bestY then bestY = hits[i].point.y; bestName = c.gameObject.name end
    end
  end
  return bestName, bestY, names
end
local out = {}
for z = 50, 60, 1 do
  local row = {}
  for x = 17, 24, 1 do
    local n, y, all = probe(x, z)
    row[#row+1] = n and (n .. ':' .. string.format('%.1f', y)) or '-'
  end
  out[#out+1] = { z = z, row = row }
end
local rock = {}
for z = 60, 72, 1 do
  local row = {}
  for x = 26, 36, 1 do
    local n, y, all = probe(x, z)
    row[#row+1] = n and (string.sub(n, 1, 4) .. ':' .. string.format('%.1f', y)) or '-'
  end
  rock[#rock+1] = { z = z, row = row }
end
return { xHeader = { 17, 18, 19, 20, 21, 22, 23, 24 }, trunk = out, rockX = { 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36 }, rock = rock }
`;
return await lua.eval(key, src);
