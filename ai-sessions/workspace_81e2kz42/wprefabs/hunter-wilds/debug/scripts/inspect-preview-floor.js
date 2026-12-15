// Inspect the runtime-injected PreviewFloor01 object and terrain/water collision setup.
const h = require('./helpers.js');
const key = await h.hunterBindingKey();
const src = `
local go = CS.UnityEngine.GameObject.Find('PreviewFloor01')
local out = { found = go ~= nil }
if go ~= nil then
  local t = go.transform
  local p = t.position
  local chain = {}
  local cur = t
  for i = 1, 8 do chain[#chain+1] = cur.gameObject.name; cur = cur.parent; if cur == nil then break end end
  out.name = go.name
  out.active = go.activeSelf
  out.activeInHierarchy = go.activeInHierarchy
  out.layer = go.layer
  out.position = { x = p.x, y = p.y, z = p.z }
  out.scale = { x = t.localScale.x, y = t.localScale.y, z = t.localScale.z }
  out.chain = table.concat(chain, ' <- ')
  local comps = go:GetComponents(typeof(CS.UnityEngine.Component))
  out.comps = {}
  for i = 0, comps.Length - 1 do
    local c = comps[i]
    local desc = tostring(c:GetType().FullName)
    if string.find(desc, 'Collider') then
      local b = c.bounds
      desc = desc .. string.format(' trigger=%s enabled=%s min=(%.2f,%.2f,%.2f) max=(%.2f,%.2f,%.2f)',
        tostring(c.isTrigger), tostring(c.enabled), b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z)
    end
    out.comps[#out.comps + 1] = desc
  end
end
local water = CS.UnityEngine.GameObject.Find('water')
out.water = { found = water ~= nil }
if water ~= nil then
  local wp = water.transform.position
  out.water.position = { x = wp.x, y = wp.y, z = wp.z }
  local wc = water:GetComponentsInChildren(typeof(CS.UnityEngine.Collider), true)
  out.water.colliders = {}
  for i = 0, wc.Length - 1 do
    local c = wc[i]
    local b = c.bounds
    out.water.colliders[#out.water.colliders + 1] = string.format('%s trigger=%s minY=%.2f maxY=%.2f',
      c.gameObject.name, tostring(c.isTrigger), b.min.y, b.max.y)
  end
end
return out
`;
return await lua.eval(key, src);

