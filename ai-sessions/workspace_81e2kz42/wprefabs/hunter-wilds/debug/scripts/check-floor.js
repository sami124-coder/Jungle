const h = require('./helpers.js');
const key = await h.hunterBindingKey();
const src = `
local out = {}
local function describe(name)
  local go = CS.UnityEngine.GameObject.Find(name)
  if go == nil then out[#out+1] = name .. ': missing'; return end
  local chain = {}
  local t = go.transform
  for i = 1, 8 do
    chain[#chain+1] = tostring(t.gameObject.name)
    t = t.parent
    if t == nil then break end
  end
  local cols = go:GetComponentsInChildren(typeof(CS.UnityEngine.Collider), true)
  local info = {}
  for i = 0, cols.Length - 1 do
    local c = cols[i]
    local b = c.bounds
    info[#info+1] = string.format('%s %s trigger=%s center=%.1f,%.1f,%.1f size=%.1f,%.1f,%.1f', tostring(c.gameObject.name), tostring(c:GetType().Name), tostring(c.isTrigger), b.center.x, b.center.y, b.center.z, b.size.x, b.size.y, b.size.z)
  end
  out[#out+1] = name .. ' chain=' .. table.concat(chain, ' <- ') .. ' colliders=' .. table.concat(info, ' | ')
end
describe('PreviewFloor01')
describe('terrain')
local cam = CS.UnityEngine.Camera.main
out[#out+1] = 'mainCamera=' .. tostring(cam ~= nil)
if cam ~= nil then
  local p = cam.transform.position
  out[#out+1] = string.format('camera=%s pos=%.2f,%.2f,%.2f', tostring(cam.gameObject.name), p.x, p.y, p.z)
end
return out
`;
return await lua.eval(key, src);
