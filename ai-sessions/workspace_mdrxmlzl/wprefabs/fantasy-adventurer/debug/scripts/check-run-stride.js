// 测量 Run 动画的自然步幅/步频：脚相对身体的前后位移序列（慢速采样）
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
UE.Time.timeScale = 1;
await awaitFrames(3);
const model = h.findModel();
const sks = model.GetComponentsInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true);
const sk = sks.get_Item(0);
let footL = null, footR = null, hips = null;
for (let i = 0; i < sk.bones.Length; i++) {
  const b = sk.bones.get_Item(i);
  if (b.name === 'Foot.L') footL = b;
  else if (b.name === 'Foot.R') footR = b;
  else if (b.name === 'Hips') hips = b;
}

UE.Time.timeScale = 0.15;
await awaitFrames(2);
const frames = [];
async function observe() {
  for (let i = 0; i < 26; i++) {
    const l = (await h.readAll(binding.bindingKey)).lua;
    const a = actor.position;
    const lz = footL.position.z - a.z, rz = footR.position.z - a.z;
    const hy = hips.position.y - a.y;
    frames.push({ f: UE.Time.frameCount, az: +a.z.toFixed(3), lz: +lz.toFixed(3), rz: +rz.toFixed(3), hipsY: +hy.toFixed(3), clip: l.currentClip, speed: +actor.speed.toFixed(2) });
    await awaitFrames(1);
  }
}
async function send() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(24); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
}
await Promise.all([observe(), send()]);
UE.Time.timeScale = 1;
await awaitFrames(3);

function range(arr) { return { min: +Math.min(...arr).toFixed(3), max: +Math.max(...arr).toFixed(3), span: +(Math.max(...arr) - Math.min(...arr)).toFixed(3) }; }
const runFrames = frames.filter(x => x.clip === 'Run');
return { frames, left: range(runFrames.map(x => x.lz)), right: range(runFrames.map(x => x.rz)), runCount: runFrames.length, timeScale: UE.Time.timeScale };
