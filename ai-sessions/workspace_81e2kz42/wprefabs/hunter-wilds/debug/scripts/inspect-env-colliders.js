// Inventory colliders under the original Environment map instance.
const h = require('./helpers.js');
const key = await h.hunterBindingKey();
const src = `
local env = CS.UnityEngine.GameObject.Find('Environment')
if env == nil then return { ok = false, reason = 'Environment-missing' } end
local cols = env:GetComponentsInChildren(typeof(CS.UnityEngine.Collider), true)
local out = {}
for i = 0, cols.Length - 1 do
  local c = cols[i]
  local b = c.bounds
  out[#out + 1] = string.format('%s | %s | enabled=%s trigger=%s layer=%d | min=(%.1f,%.1f,%.1f) max=(%.1f,%.1f,%.1f)',
    c.gameObject.name, tostring(c:GetType().Name), tostring(c.enabled), tostring(c.isTrigger), c.gameObject.layer,
    b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z)
end
return { ok = true, count = cols.Length, colliders = out }
`;
return await lua.eval(key, src);
