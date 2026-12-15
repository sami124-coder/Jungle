// 读取脚本私有状态 + 动画组件状态
const bindings = await lua.bindings();
const target = bindings.find(b => b.referenceName === 'adventurer-controller.lua') || bindings[0];
if (!target) return { ok: false, reason: 'binding-missing', bindings };

const src = `
local out = { ok = true }
local function upvalsOf(fn)
  local result = {}
  if type(fn) ~= 'function' then return result end
  local i = 1
  while true do
    local name, value = debug.getupvalue(fn, i)
    if name == nil then break end
    local t = type(value)
    local v = nil
    if t == 'number' or t == 'string' or t == 'boolean' then
      v = value
    elseif t == 'nil' then
      v = 'nil'
    elseif t == 'table' then
      v = 'table'
    else
      v = t
    end
    result[i] = { name = name, type = t, value = v }
    i = i + 1
    if i > 40 then break end
  end
  return result
end
out.update = upvalsOf(Update)
out.lateUpdate = upvalsOf(LateUpdate)
out.start = upvalsOf(Start)
out.selfType = type(self)
out.hasSelf = self ~= nil
if self ~= nil then
  out.selfName = self.gameObject ~= nil and self.gameObject.name or 'no-go'
end
return out
`;
const luaState = await lua.eval(target.bindingKey, src);

const UE = CS.UnityEngine;
const go = UE.GameObject.Find('冒险家角色');
let anim = null;
if (go != null) {
  try {
    const ugc = go.GetComponent(puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator));
    if (ugc != null) {
      const props = [];
      const ps = ugc.GetType().GetProperties();
      for (let i = 0; i < ps.Length; i++) {
        const p = ps.get_Item(i);
        props.push({ name: p.Name, type: p.PropertyType.Name, canRead: p.CanRead });
      }
      const fields = [];
      const fs = ugc.GetType().GetFields();
      for (let i = 0; i < fs.Length; i++) {
        const f = fs.get_Item(i);
        fields.push({ name: f.Name, type: f.FieldType.Name });
      }
      const methods = [];
      const ms = ugc.GetType().GetMethods();
      for (let i = 0; i < ms.Length; i++) {
        const m = ms.get_Item(i);
        if (m.DeclaringType == null) continue;
        if (m.DeclaringType.Name !== 'UGCAnimator') continue;
        methods.push({ name: m.Name, params: m.GetParameters().Length });
      }
      anim = { props, fields, methods };
    }
  } catch (e) { anim = { err: String(e) }; }
}
return { ok: true, luaState, anim, frame: UE.Time.frameCount };
