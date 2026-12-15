// 重载后回归：参数、原生隐藏、碰撞体、Run/TurnL/Idle、跳跃链路
const A = require('./anim.js');
const UE = A.UE;
const binding = await A.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
const model = A.model();
const snap = A.createSnapshotter(binding.bindingKey, model);
async function luaGet(expr) { try { return await lua.eval(binding.bindingKey, expr); } catch (e) { return 'err:' + e; } }

await awaitFrames(4);
try { actor.StopMove(); } catch (e) { }
for (let i = 0; i < 10; i++) {
  const s = await snap();
  if (s.clip === 'Idle') break;
  await awaitFrames(1);
}
const params = await luaGet('return { WalkSpeed = WalkSpeed, RunSpeed = RunSpeed, RunThreshold = RunThreshold, JumpHeight = JumpHeight }');
const rs = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
const native = [];
for (let i = 0; i < rs.Length; i++) native.push({ name: rs.get_Item(i).gameObject.name, enabled: rs.get_Item(i).enabled, visible: rs.get_Item(i).isVisible });
const cols = model.GetComponentsInChildren(puer.$typeof(UE.Collider), true);
const colEnabled = [];
for (let i = 0; i < cols.Length; i++) if (cols.get_Item(i).enabled) colEnabled.push(cols.get_Item(i).gameObject.name);

const clips = [];
const note = (s) => { if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip); };
UE.Time.timeScale = 0.15;
await awaitFrames(2);
await input.keyboard([{ type: 'down', key: 'w' }]);
let maxSpeed = 0, runFrames = 0, turnFrames = 0;
for (let i = 0; i < 8; i++) { const s = await snap(); note(s); maxSpeed = Math.max(maxSpeed, s.speed); if (s.clip === 'Run') runFrames++; await awaitFrames(1); }
await input.keyboard([{ type: 'down', key: 'a' }]);
for (let i = 0; i < 14; i++) { const s = await snap(); note(s); maxSpeed = Math.max(maxSpeed, s.speed); if (s.clip === 'TurnL') turnFrames++; await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'a' }]);
await input.keyboard([{ type: 'up', key: 'w' }]);
for (let i = 0; i < 6; i++) { note(await snap()); await awaitFrames(1); }
UE.Time.timeScale = 0.1;
await awaitFrames(2);
let maxOff = 0;
await input.keyboard([{ type: 'press', key: 'Space' }]);
for (let i = 0; i < 26; i++) { const s = await snap(); note(s); maxOff = Math.max(maxOff, s.m.y - s.a.y); await awaitFrames(1); }
UE.Time.timeScale = 1;
await awaitFrames(4);
const fin = await snap();
return {
  params, native, colEnabled, clips,
  runFrames, turnFrames, maxSpeed: +maxSpeed.toFixed(2), maxJumpOffset: +maxOff.toFixed(3),
  final: { clip: fin.clip, modelY: +fin.m.y.toFixed(3), actorY: +fin.a.y.toFixed(3), grounded: fin.grounded },
  camera: { yaw: CS.DouyinCameraService.GetYaw(), pitch: CS.DouyinCameraService.GetPitch() },
  timeScale: UE.Time.timeScale,
};
