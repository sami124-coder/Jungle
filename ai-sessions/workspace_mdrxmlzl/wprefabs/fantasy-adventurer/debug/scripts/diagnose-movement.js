// 诊断：移动时的速度/相机偏航/帧间隔，检查 Actor 刚体与动画根运动
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
if (actor == null) return { ok: false, reason: 'local-actor-missing' };
actor.StopMove();
await awaitFrames(3);

function v3(v) { return { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) }; }
function camYaw() { try { return +CS.DouyinCameraService.GetYaw().toFixed(1); } catch (e) { return 'err'; } }
function sample() {
  const a = actor.position;
  let vel = null; try { vel = v3(actor.velocity); } catch (e) { vel = 'err'; }
  return {
    f: UE.Time.frameCount, dt: +UE.Time.deltaTime.toFixed(3),
    pos: v3(a), rotY: +actor.rotation.eulerAngles.y.toFixed(1), vel,
    speed: +actor.speed.toFixed(2), grounded: actor.IsGrounded(),
    camSvcYaw: camYaw(), camMainYaw: +UE.Camera.main.transform.eulerAngles.y.toFixed(1),
  };
}

// 强制相机 yaw = 0 后按世界 +Z 移动
try { CS.DouyinCameraService.SetYaw(0); CS.DouyinCameraService.SetPitch(15); } catch (e) { }
await awaitFrames(2);
const before = sample();
const samples = [];
try {
  actor.MoveContinuously(new UE.Vector2(0, 1));
  for (let i = 0; i < 10; i++) {
    samples.push(sample());
    await awaitFrames(1);
  }
} finally { actor.StopMove(); }
await awaitFrames(2);
const after = sample();

// 组件与碰撞检查
function comps(go) {
  const cols = go.GetComponentsInChildren(puer.$typeof(UE.Collider), true);
  const colList = [];
  for (let i = 0; i < cols.Length; i++) {
    const c = cols.get_Item(i);
    const b = c.bounds;
    colList.push({ name: c.gameObject.name, type: c.GetType().Name, enabled: c.enabled, trigger: c.isTrigger, size: v3(b.size) });
  }
  const anims = go.GetComponentsInChildren(puer.$typeof(UE.Animator), true);
  const animList = [];
  for (let i = 0; i < anims.Length; i++) {
    const an = anims.get_Item(i);
    animList.push({ name: an.gameObject.name, enabled: an.enabled, applyRootMotion: an.applyRootMotion, ctrl: an.runtimeAnimatorController ? an.runtimeAnimatorController.name : null });
  }
  const rbs = go.GetComponentsInChildren(puer.$typeof(UE.Rigidbody), true);
  const rbList = [];
  for (let i = 0; i < rbs.Length; i++) {
    const rb = rbs.get_Item(i);
    rbList.push({ name: rb.gameObject.name, isKinematic: rb.isKinematic, vel: v3(rb.velocity) });
  }
  return { colList, animList, rbList };
}

const player = comps(actor.gameObject);
const model = h.findModel();
const modelComps = comps(model);

return { before, samples, after, player, model: modelComps };
