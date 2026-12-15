const h = require('./helpers.js');
const key = await h.hunterBindingKey();
const src = `
local Physics = CS.UnityEngine.Physics
local Vector3 = CS.UnityEngine.Vector3
local out = {}
for z = 58, 72, 0.5 do
  local hits = Physics.RaycastAll(Vector3(1.6, 5, z), Vector3(0, -1, 0), 30, 1)
  local parts = {}
  for i = 0, hits.Length - 1 do
    local c = hits[i].collider
    if c ~= nil and not c.isTrigger then
      parts[#parts+1] = c.gameObject.name .. '=' .. string.format('%.2f', hits[i].point.y)
    end
  end
  out[#out+1] = string.format('z=%.1f %s', z, table.concat(parts, ' '))
end
return out
`;
return await lua.eval(key, src);
