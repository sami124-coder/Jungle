local CS = CS
local UnityEngine = CS.UnityEngine
local out = {}

local ugcType = typeof(CS.ModularAnim.Runtime.UGCAnimator)
local ua = self.gameObject:GetComponent(ugcType)
out.found = ua ~= nil
if ua == nil then
  return out
end

local function listMembers(obj, label)
  local t = obj:GetType()
  local props = {}
  local okP, ps = pcall(function() return t:GetProperties() end)
  if okP and ps ~= nil then
    for i = 0, ps.Length - 1 do
      local p = ps[i]
      props[#props + 1] = p.Name
    end
  end
  local fields = {}
  local okF, fs = pcall(function() return t:GetFields() end)
  if okF and fs ~= nil then
    for i = 0, fs.Length - 1 do
      local f = fs[i]
      fields[#fields + 1] = f.Name .. ":" .. tostring(f.FieldType.Name)
    end
  end
  local methods = {}
  local okM, ms = pcall(function() return t:GetMethods() end)
  if okM and ms ~= nil then
    local seen = {}
    for i = 0, ms.Length - 1 do
      local m = ms[i]
      if not m.IsSpecialName and not seen[m.Name] then
        seen[m.Name] = true
        methods[#methods + 1] = m.Name
      end
    end
  end
  out[label] = { typeName = tostring(t.FullName), props = table.concat(props, ","), fields = table.concat(fields, ","), methods = table.concat(methods, ",") }
end

listMembers(ua, "ua")

local state = nil
pcall(function() state = ua.CurrentState end)
out.stateName = state ~= nil and tostring(state.Name) or nil
if state ~= nil then
  listMembers(state, "state")
  local vals = {}
  for _, name in ipairs({ "Speed", "PlaybackSpeed", "Time", "NormalizedTime", "Length", "Duration", "Weight", "IsPlaying", "Name", "Loop" }) do
    local ok, v = pcall(function() return state[name] end)
    if ok then
      vals[#vals + 1] = name .. "=" .. tostring(v)
    end
  end
  out.stateValues = table.concat(vals, ",")
end

local data = nil
pcall(function() data = ua.Data end)
if data ~= nil then
  listMembers(data, "data")
  local vals = {}
  for _, name in ipairs({ "StateEnterTime", "CurrentTime", "NormalizedTime", "Speed", "StateSpeed", "PlaybackSpeed" }) do
    local ok, v = pcall(function() return data[name] end)
    if ok then
      vals[#vals + 1] = name .. "=" .. tostring(v)
    end
  end
  out.dataValues = table.concat(vals, ",")
end

local host = nil
pcall(function() host = ua.AnimationHost end)
if host ~= nil then
  listMembers(host, "host")
end

return out
