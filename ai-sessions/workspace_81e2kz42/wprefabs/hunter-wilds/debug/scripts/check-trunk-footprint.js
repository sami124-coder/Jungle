const h = require('./helpers.js');
const key = await h.hunterBindingKey();
const src = `
local Physics = CS.UnityEngine.Physics
local Vector3 = CS.UnityEngine.Vector3
local pts = {}
for z = 52, 58, 0.5 do
  for x = 17, 23, 0.5 do
    local hits = Physics.RaycastAll(Vector3(x, 40, z), Vector3(0, -1, 0), 80, 1)
    for i = 0, hits.Length - 1 do
      local c = hits[i].collider
      if c ~= nil and c.gameObject.name == 'tree-trunks' and not c.isTrigger then
        pts[#pts+1] = string.format('%.1f,%.1f:%.1f', x, z, hits[i].point.y)
      end
    end
  end
end
return pts
`;
const r = await lua.eval(key, src);
return { count: r.length, pts: r };
