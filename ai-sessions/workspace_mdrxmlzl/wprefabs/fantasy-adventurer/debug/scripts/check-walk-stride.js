// 测量 Walk 动画自然步频：临时提高 RunThreshold 使满推输入进入 Walk（仅测试隔离），慢速采样脚部
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
UE.Time.timeScale = 1;
await awaitFrames(2);
const model = h.findModel();
const sks = model.GetComponentsInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true);
const sk = sks.get_Item(0);
let footL = null, footR = null;
for (let i = 0; i < sk.bones.Length; i++) {
  const b = sk.bones.get_Item(i);
  if (b.name === 'Foot.L') footL = b;
  else if (b.name === 'Foot.R') footR = b;
}

const setThreshold = async (v) => lua.eval(binding.bindingKey, `RunThreshold = ${v}; return RunThreshold`);
const original = await lua.eval(binding.bindingKey, 'return RunThreshold');
await setThreshold(5);
UE.Time.timeScale = 0.15;
await awaitFrames(2);
const frames = [];
async function observe() {
  for (let i = 0; i < 26; i++) {
    const l = (await h.readAll(binding.bindingKey)).lua;
    const a = actor.position;
    frames.push({ f: UE.Time.frameCount, az: +a.z.toFixed(3), lz: +(footL.position.z - a.z).toFixed(3), rz: +(footR.position.z - a.z).toFixed(3), clip: l.currentClip, speed: +actor.speed.toFixed(2), mag: l.moveMag });
    await awaitFrames(1);
  }
}
async function send() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(24); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
}
await Promise.all([observe(), send()]);
UE.Time.timeScale = 1;
await setThreshold(original);
await awaitFrames(3);

function range(arr) { return { min: +Math.min(...arr).toFixed(3), max: +Math.max(...arr).toFixed(3), span: +(Math.max(...arr) - Math.min(...arr)).toFixed(3) }; }
const wf = frames.filter(x => x.clip === 'Walk');
return { frames, left: range(wf.map(x => x.lz)), right: range(wf.map(x => x.rz)), walkCount: wf.length, thresholdRestored: original, timeScale: UE.Time.timeScale };
