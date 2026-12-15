// 检查点5：动画是否实际播放（骨骼姿态变化），并读取 pet/jump 相关平台属性
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
CS.DouyinCameraService.SetDistance(4.0);
CS.DouyinCameraService.SetPitch(18);
CS.DouyinCameraService.SetOffset(new UE.Vector3(0, 0, 0));
await awaitFrames(2);

const go = h.findModel();
let sk = null;
const sks = go.GetComponentsInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true);
if (sks.Length > 0) sk = sks.get_Item(0);
const boneInfo = { count: sk ? sk.bones.Length : 0, names: [] };
let hips = null, leftUpLeg = null, leftArm = null;
if (sk) {
  for (let i = 0; i < sk.bones.Length; i++) {
    const b = sk.bones.get_Item(i);
    if (i < 40) boneInfo.names.push(b.name);
    if (b.name === 'Hips') hips = b;
    if (b.name === 'LeftUpLeg') leftUpLeg = b;
    if (b.name === 'LeftArm') leftArm = b;
  }
}
function eulerOf(t) { if (!t) return null; const e = t.localEulerAngles; return { x: +e.x.toFixed(2), y: +e.y.toFixed(2), z: +e.z.toFixed(2) }; }
function boneSnap() { return { hips: eulerOf(hips), leftUpLeg: eulerOf(leftUpLeg), leftArm: eulerOf(leftArm) }; }

const platform = {};
try { platform.isPet = actor.isPet; } catch (e) { platform.isPet = 'err:' + e; }
try { platform.isMasterMode = actor.isMasterMode; } catch (e) { platform.isMasterMode = 'err:' + e; }
try { platform.jumpHeight = actor.jumpHeight; } catch (e) { platform.jumpHeight = 'err:' + e; }

const idle1 = [];
for (let i = 0; i < 3; i++) { idle1.push(boneSnap()); await awaitFrames(1); }
const luaIdle = (await h.readAll(binding.bindingKey)).lua;

const runSamples = [];
async function observeRun() {
  for (let i = 0; i < 6; i++) { runSamples.push(boneSnap()); await awaitFrames(1); }
}
async function sendRun() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(5); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
}
await Promise.all([observeRun(), sendRun()]);
const luaRun = (await h.readAll(binding.bindingKey)).lua;

const idle2 = [];
for (let i = 0; i < 3; i++) { idle2.push(boneSnap()); await awaitFrames(1); }
const luaIdle2 = (await h.readAll(binding.bindingKey)).lua;

function diff(a, b) {
  if (!a || !b) return null;
  return +(Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z)).toFixed(2);
}
const idleDiffs = [];
for (let i = 1; i < idle1.length; i++) idleDiffs.push(diff(idle1[i].leftUpLeg, idle1[i - 1].leftUpLeg));
const runDiffs = [];
for (let i = 1; i < runSamples.length; i++) runDiffs.push(diff(runSamples[i].leftUpLeg, runSamples[i - 1].leftUpLeg));

return { platform, boneInfo, luaIdle, luaRun, luaIdle2, idle1, idleDiffs, runSamples, runDiffs, idle2, pos: h.v3(actor.position) };
