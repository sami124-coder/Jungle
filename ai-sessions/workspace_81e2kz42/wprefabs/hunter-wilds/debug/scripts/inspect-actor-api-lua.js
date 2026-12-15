const h = require('./helpers.js');
const key = await h.combatBindingKey();
const src = `
local actor = CS.DouyinActorService.GetLocalActor()
if actor == nil then return { ok = false, reason = 'actor-missing' } end
local out = { props = {}, methods = {}, fields = {} }
local t = actor:GetType()
out.type = tostring(t.FullName)
local ps = t:GetProperties()
for i = 0, ps.Length - 1 do
  local p = ps[i]
  if string.find(string.lower(p.Name), 'jump') or string.find(string.lower(p.Name), 'ground')
    or string.find(string.lower(p.Name), 'speed') or string.find(string.lower(p.Name), 'grav') then
    local v = '__err__'
    local ok, value = pcall(function() return p:GetValue(actor, nil) end)
    if ok then v = tostring(value) end
    out.props[#out.props + 1] = { name = p.Name, type = tostring(p.PropertyType.FullName), canWrite = p.CanWrite, value = v }
  end
end
local ms = t:GetMethods()
for i = 0, ms.Length - 1 do
  local m = ms[i]
  if string.find(string.lower(m.Name), 'jump') or string.find(string.lower(m.Name), 'ground')
    or string.find(string.lower(m.Name), 'move') then
    out.methods[#out.methods + 1] = { name = m.Name, params = m:GetParameters().Length }
  end
end
local fs = t:GetFields()
for i = 0, fs.Length - 1 do
  local f = fs[i]
  if string.find(string.lower(f.Name), 'jump') or string.find(string.lower(f.Name), 'ground') then
    out.fields[#out.fields + 1] = { name = f.Name, type = tostring(f.FieldType.FullName) }
  end
end
local comps = actor.gameObject:GetComponents(typeof(CS.UnityEngine.Component))
out.comps = {}
for i = 0, comps.Length - 1 do out.comps[#out.comps + 1] = tostring(comps[i]:GetType().FullName) end
return out
`;
return await lua.eval(key, src);
