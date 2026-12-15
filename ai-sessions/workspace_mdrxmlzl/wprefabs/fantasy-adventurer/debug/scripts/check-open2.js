// 检查点1（修复复测）：等待原生头像异步加载，确认渲染器被重新隐藏、模型仍贴地
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
if (actor == null) return { ok: false, reason: 'local-actor-missing' };

function v3(v) { return { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) }; }

function nativeSnap() {
  const rs = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
  const list = [];
  for (let i = 0; i < rs.Length; i++) {
    const r = rs.get_Item(i);
    list.push({ id: r.GetInstanceID(), name: r.gameObject.name, enabled: r.enabled, visible: r.isVisible });
  }
  return list;
}

await awaitFrames(20);
const initial = nativeSnap();
let replaced = false, waited = 0;
const initialIds = initial.map(r => r.id).join(',');
for (let i = 0; i < 120; i++) {
  await awaitFrames(5);
  waited += 5;
  const cur = nativeSnap();
  if (cur.map(r => r.id).join(',') !== initialIds) { replaced = true; break; }
}
await awaitFrames(20);

const after = nativeSnap();
const model = h.findModel();
const modelPos = model ? model.transform.position : null;
const lua = (await h.readAll(binding.bindingKey)).lua;

return {
  ok: true,
  initial,
  waitedFrames: waited,
  replaced,
  after,
  enabledAfter: after.filter(r => r.enabled).length,
  actor: { pos: v3(actor.position), grounded: actor.IsGrounded() },
  model: modelPos ? { pos: v3(modelPos), offset: { x: +(modelPos.x - actor.position.x).toFixed(4), y: +(modelPos.y - actor.position.y).toFixed(4), z: +(modelPos.z - actor.position.z).toFixed(4) } } : null,
  lua,
};
