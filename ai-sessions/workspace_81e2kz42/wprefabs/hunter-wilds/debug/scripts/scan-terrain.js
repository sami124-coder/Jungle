// Terrain height sampling grid for slope/lake precondition selection.
const h = require('./helpers.js');
const key = await h.hunterBindingKey();
const src = `
local Physics = CS.UnityEngine.Physics
local Vector3 = CS.UnityEngine.Vector3
local rows = {}
for z = -20, 80, 5 do
  local row = {}
  for x = -40, 40, 5 do
    local hits = Physics.RaycastAll(Vector3(x, 60, z), Vector3(0, -1, 0), 120, 1)
    local best, which = nil, nil
    for i = 0, hits.Length - 1 do
      local c = hits[i].collider
      if c ~= nil and c.gameObject.name == 'terrain' and not c.isTrigger then
        local y = hits[i].point.y
        if best == nil or y > best then best = y end
      end
    end
    row[#row + 1] = best and string.format('%.1f', best) or '--'
  end
  rows[#rows + 1] = string.format('z=%d: %s', z, table.concat(row, ' '))
end
return rows
`;
return await lua.eval(key, src);
