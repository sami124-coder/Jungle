// 诊断：原生形象渲染器状态/包围盒、模型与原生形象空间关系、脚本关键 upvalue
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
await awaitFrames(5);
const actor = CS.DouyinActorService.GetLocalActor();

function v3(v) { return { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) }; }

const native = actor.gameObject;
const nativeRenderers = [];
const rs = native.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
for (let i = 0; i < rs.Length; i++) {
  const r = rs.get_Item(i);
  const b = r.bounds;
  nativeRenderers.push({
    name: r.gameObject.name, enabled: r.enabled, isVisible: r.isVisible,
    boundsMin: v3(b.min), boundsMax: v3(b.max),
    rootScale: v3(r.transform.lossyScale), goActive: r.gameObject.activeInHierarchy,
  });
}
const model = h.findModel();
const modelSk = model.GetComponentsInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true).get_Item(0);
const mb = modelSk.bounds;

// 原生形象层级
const hierarchy = [];
(function walk(t, d) {
  if (d > 4) return;
  hierarchy.push(' '.repeat(d * 2) + t.gameObject.name + ' active=' + t.gameObject.activeSelf + ' scale=' + t.localScale.x.toFixed(2));
  for (let i = 0; i < t.childCount; i++) walk(t.GetChild(i), d + 1);
})(native.transform, 0);

const upvalues = await lua.eval(binding.bindingKey, `
local function dump(label, fn)
  local out = { label = label, type = type(fn), names = {} }
  if type(fn) ~= 'function' then return out end
  local i = 1
  while true do
    local n, v = debug.getupvalue(fn, i)
    if n == nil then break end
    local t = type(v)
    local entry = { name = n, type = t }
    if t == 'number' or t == 'string' or t == 'boolean' then entry.value = v end
    out.names[#out.names + 1] = entry
    i = i + 1
    if i > 40 then break end
  end
  return out
end
return {
  Start = dump('Start', Start),
  Update = dump('Update', Update),
  LateUpdate = dump('LateUpdate', LateUpdate),
  attach = dump('attach', attachLocalActor),
  playClip = dump('playClip', playClip),
}
`);

return {
  native: { name: native.name, activeSelf: native.activeSelf, pos: v3(native.transform.position), scale: v3(native.transform.lossyScale), layer: native.layer, renderers: nativeRenderers },
  model: { pos: v3(model.transform.position), boundsMin: v3(mb.min), boundsMax: v3(mb.max) },
  hierarchy,
  upvalues,
  actorSpeed: actor.speed,
};
