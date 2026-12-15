const h = require('./helpers.js');
const key = await h.hunterBindingKey();

// Locate trunk/rock footprint XZ used for obstacle tests.
const src = `
local Physics = CS.UnityEngine.Physics
local Vector3 = CS.UnityEngine.Vector3
local targets = { ['tree-trunks'] = true, ['rock-formations'] = true }
local out = {}
for z = 50, 100, 5 do
  for x = -50, 50, 5 do
    local hits = Physics.RaycastAll(Vector3(x, 60, z), Vector3(0, -1, 0), 120, 1)
    for i = 0, hits.Length - 1 do
      local c = hits[i].collider
      if c ~= nil and targets[c.gameObject.name] then
        output = nil
      end
    end
    local top = nil
    local which = nil
    for i = 0, hits.Length - 1 do
      local c = hits[i].collider
      if c ~= nil and targets[c.gameObject.name] and not c.isTrigger then
        local y = hits[i].point.y
        if top == nil or y > top then top = y; which = c.gameObject.name end
      end
    end
    if which ~= nil then
      out[#out+1] = string.format('%s x=%d z=%d top=%.1f', which, x, z, top)
    end
  end
end
return out
`;
const res = await lua.eval(key, src);
return { count: res.length, sample: res.slice(0, 80) };
