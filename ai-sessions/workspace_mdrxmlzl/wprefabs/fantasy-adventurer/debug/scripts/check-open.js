// 检查点1：开局状态（原生形象隐藏、冒险家模型贴地、背包/武器跟随）、基础角色/相机/Lua状态
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
await awaitFrames(20);

const actor = CS.DouyinActorService.GetLocalActor();
if (actor == null) return { ok: false, reason: 'local-actor-missing' };

function v3(v) { return v ? { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) } : null; }

function rendererInfo(go) {
  const out = [];
  if (go == null) return out;
  const rs = go.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
  for (let i = 0; i < rs.Length; i++) {
    const r = rs.get_Item(i);
    out.push({ name: r.gameObject.name, type: r.GetType().Name, enabled: r.enabled, visible: r.isVisible, sort: r.sortingOrder });
  }
  return out;
}

const model = h.findModel();
const modelRenderers = rendererInfo(model);
let skinnedBounds = null, footY = null;
if (model != null) {
  const sks = model.GetComponentsInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true);
  if (sks.Length > 0) {
    const sk = sks.get_Item(0);
    const b = sk.bounds;
    skinnedBounds = { center: v3(b.center), size: v3(b.size), minY: +b.min.y.toFixed(4), maxY: +b.max.y.toFixed(4) };
    footY = +b.min.y.toFixed(4);
  }
}
const children = [];
if (model != null) {
  for (let i = 0; i < model.transform.childCount; i++) {
    const c = model.transform.GetChild(i);
    children.push({ name: c.gameObject.name, pos: v3(c.position), active: c.gameObject.activeInHierarchy });
  }
}

// 原生形象：Actor 的 GameObject 及其子渲染器
const nativeRenderers = rendererInfo(actor.gameObject);
const nativeVis = {};
try { nativeVis.visible = actor.visible; } catch (e) { nativeVis.visible = 'err:' + e; }
try { nativeVis.isVisible = actor.isVisible; } catch (e) { nativeVis.isVisible = 'err:' + e; }

const luaState = await h.readAll(binding.bindingKey);
const sp = actor.position;
const cam = UE.Camera.main;

return {
  ok: true,
  actor: { name: actor.gameObject.name, isLocal: actor.isLocal, pos: v3(sp), grounded: actor.IsGrounded(), speed: +actor.speed.toFixed(3), rotY: +actor.rotation.eulerAngles.y.toFixed(1), nativeVis },
  nativeRenderers,
  model: model == null ? null : { name: model.name, active: model.activeInHierarchy, pos: v3(model.transform.position), yaw: +model.transform.eulerAngles.y.toFixed(1), scale: v3(model.transform.lossyScale), skinnedBounds, footY, children, renderers: modelRenderers },
  footDelta: (footY == null) ? null : +(footY - sp.y).toFixed(4),
  camera: cam == null ? null : { pos: v3(cam.transform.position), dist: +Math.hypot(cam.transform.position.x - sp.x, cam.transform.position.z - sp.z).toFixed(2) },
  lua: luaState.lua,
};
