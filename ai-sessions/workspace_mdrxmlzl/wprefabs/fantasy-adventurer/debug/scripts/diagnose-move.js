// 诊断：原始移动输入向量、原生形象旋转、角色层级
const h = require('./helpers.js');
const binding = await h.getBinding();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();

// 临时监听移动输入（仅本运行，重载后清除）
const attach = await lua.eval(binding.bindingKey, `
_G.__awcMoveLog = {}
_G.__awcMoveListener = function(v)
  if v == nil then
    table.insert(_G.__awcMoveLog, { x = -999, y = -999, f = CS.UnityEngine.Time.frameCount })
    return
  end
  table.insert(_G.__awcMoveLog, { x = v.x, y = v.y, f = CS.UnityEngine.Time.frameCount })
  if #_G.__awcMoveLog > 80 then table.remove(_G.__awcMoveLog, 1) end
end
CS.DouyinInputService.onMoveInputPerform:AddListener(_G.__awcMoveListener)
return true
`);

function dumpHierarchy(root, maxDepth) {
  const out = [];
  function walk(tr, depth) {
    const e = {
      name: tr.gameObject.name,
      depth,
      localPos: h.v3(tr.localPosition),
      localEuler: h.v3(tr.localEulerAngles),
      worldEuler: h.v3(tr.eulerAngles),
      active: tr.gameObject.activeSelf,
    };
    const rs = tr.gameObject.GetComponents(puer.$typeof(UE.Renderer));
    if (rs.Length > 0) {
      e.renderers = [];
      for (let i = 0; i < rs.Length; i++) {
        const r = rs.get_Item(i);
        const b = r.bounds;
        e.renderers.push({ name: r.gameObject.name, enabled: r.enabled, minY: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3) });
      }
    }
    out.push(e);
    if (depth >= maxDepth) return;
    for (let i = 0; i < tr.childCount; i++) walk(tr.GetChild(i), depth + 1);
  }
  walk(root.transform, 0);
  return out;
}

const actorBefore = { pos: h.v3(actor.position), rotY: actor.rotation.eulerAngles.y, camYaw: CS.DouyinCameraService.GetYaw() };
actor.SetVisible(true);
const hierarchy = dumpHierarchy(actor.gameObject, 4);

const frames = [];
async function observe() {
  for (let i = 0; i < 8; i++) {
    const p = actor.position;
    frames.push({ f: UE.Time.frameCount, pos: h.v3(p), rotY: +actor.rotation.eulerAngles.y.toFixed(2), camYaw: +CS.DouyinCameraService.GetYaw().toFixed(2), vis: actor.gameObject.activeInHierarchy });
    await awaitFrames(1);
  }
}
async function send() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(6); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
}
await Promise.all([observe(), send()]);
await awaitFrames(2);
const actorAfter = { pos: h.v3(actor.position), rotY: actor.rotation.eulerAngles.y, camYaw: CS.DouyinCameraService.GetYaw() };
const log = await lua.eval(binding.bindingKey, `return _G.__awcMoveLog or {}`);
await lua.eval(binding.bindingKey, `
if _G.__awcMoveListener ~= nil then CS.DouyinInputService.onMoveInputPerform:RemoveListener(_G.__awcMoveListener) end
_G.__awcMoveListener = nil
return true
`);
actor.SetVisible(false);
return { attach, actorBefore, actorAfter, frames, moveLog: log, hierarchy };
