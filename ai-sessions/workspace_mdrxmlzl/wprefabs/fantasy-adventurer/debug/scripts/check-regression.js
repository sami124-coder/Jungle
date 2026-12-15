// 检查 F：回归（原生隐藏、视觉碰撞体禁用、模型跟随、WASD 与相机方向一致、相机跟随）
const A = require('./anim.js');
const UE = A.UE;
const binding = await A.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
const model = A.model();
const snap = A.createSnapshotter(binding.bindingKey, model);
const cam = CS.DouyinCameraService;

await awaitFrames(3);
try { actor.StopMove(); } catch (e) { }
for (let i = 0; i < 10; i++) {
  const s = await snap();
  if (s.clip === 'Idle') break;
  await awaitFrames(1);
}

const rs = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
const nativeRenderers = [];
for (let i = 0; i < rs.Length; i++) nativeRenderers.push({ name: rs.get_Item(i).gameObject.name, enabled: rs.get_Item(i).enabled, visible: rs.get_Item(i).isVisible });

const cols = model.GetComponentsInChildren(puer.$typeof(UE.Collider), true);
const colliders = [];
for (let i = 0; i < cols.Length; i++) colliders.push({ name: cols.get_Item(i).gameObject.name, type: cols.get_Item(i).GetType().Name, enabled: cols.get_Item(i).enabled });

const base = await snap();
const modelOffset0 = { x: +(base.m.x - base.a.x).toFixed(4), z: +(base.m.z - base.a.z).toFixed(4) };

const dirs = [
  { key: 'w', name: 'W', expect: (yaw) => ({ x: Math.sin(yaw * Math.PI / 180), z: Math.cos(yaw * Math.PI / 180) }) },
  { key: 's', name: 'S', expect: (yaw) => ({ x: -Math.sin(yaw * Math.PI / 180), z: -Math.cos(yaw * Math.PI / 180) }) },
  { key: 'a', name: 'A', expect: (yaw) => ({ x: -Math.cos(yaw * Math.PI / 180), z: Math.sin(yaw * Math.PI / 180) }) },
  { key: 'd', name: 'D', expect: (yaw) => ({ x: Math.cos(yaw * Math.PI / 180), z: -Math.sin(yaw * Math.PI / 180) }) },
];
const results = [];
for (const d of dirs) {
  try { actor.StopMove(); } catch (e) { }
  await awaitFrames(2);
  const yaw = cam.GetYaw();
  const p0 = actor.position;
  await input.keyboard([{ type: 'down', key: d.key }]);
  let frames = 0, p1 = p0;
  for (let i = 0; i < 4; i++) { await awaitFrames(1); p1 = actor.position; frames++; }
  await input.keyboard([{ type: 'up', key: d.key }]);
  const dx = p1.x - p0.x, dz = p1.z - p0.z;
  const len = Math.hypot(dx, dz);
  const e = d.expect(yaw);
  const dot = len > 1e-4 ? (dx / len) * e.x + (dz / len) * e.z : null;
  results.push({ key: d.name, yaw: +yaw.toFixed(1), dx: +dx.toFixed(3), dz: +dz.toFixed(3), moved: +len.toFixed(3), cosError: dot == null ? null : +dot.toFixed(3), angleDeg: dot == null ? null : +(Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI).toFixed(1), frames });
  await awaitFrames(2);
}
try { actor.StopMove(); } catch (e) { }
await awaitFrames(2);
const after = await snap();
const camPos = UE.Camera.main != null ? UE.Camera.main.transform.position : null;
return {
  nativeRenderers, colliders: colliders.filter(c => c.enabled), allColliderCount: colliders.length,
  modelOffset0, modelOffsetAfter: { x: +(after.m.x - after.a.x).toFixed(4), z: +(after.m.z - after.a.z).toFixed(4) },
  camera: { yaw: cam.GetYaw(), pitch: cam.GetPitch(), dist: camPos == null ? null : +Math.hypot(camPos.x - after.a.x, camPos.z - after.a.z).toFixed(2) },
  wasd: results,
  finalClip: after.clip,
};
