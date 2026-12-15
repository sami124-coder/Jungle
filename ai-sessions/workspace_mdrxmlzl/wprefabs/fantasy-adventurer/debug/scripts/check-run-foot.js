// 检查点4/5：慢速采样 Run 时的脚部世界位移，判断是否明显滑步/穿插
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
function pos(t) {
  const p = t.position; return { x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3) };
}

UE.Time.timeScale = 0.15;
await awaitFrames(2);
const samples = [];
async function observe() {
  for (let i = 0; i < 24; i++) {
    const l = (await h.readAll(binding.bindingKey)).lua;
    const a = actor.position;
    samples.push({ f: UE.Time.frameCount, a: { x: +a.x.toFixed(3), z: +a.z.toFixed(3) }, mL: pos(footL), mR: pos(footR), hips: pos(hips), clip: l.currentClip, mag: l.moveMag, speed: +actor.speed.toFixed(2), modelY: +model.transform.position.y.toFixed(3) });
    await awaitFrames(1);
  }
}
async function send() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(22); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
}
await Promise.all([observe(), send()]);
UE.Time.timeScale = 1;
await awaitFrames(3);

const rows = [];
for (let i = 1; i < samples.length; i++) {
  const a = samples[i - 1], b = samples[i];
  const bodyStep = Math.hypot(b.a.x - a.a.x, b.a.z - a.a.z);
  if (bodyStep < 0.01) continue;
  const dL = Math.hypot(b.mL.x - a.mL.x, b.mL.z - a.mL.z);
  const dR = Math.hypot(b.mR.x - a.mR.x, b.mR.z - a.mR.z);
  rows.push({ f: b.f, body: +bodyStep.toFixed(3), footL: +dL.toFixed(3), footR: +dR.toFixed(3), minFoot: +Math.min(dL, dR).toFixed(3), clip: b.clip, speed: b.speed });
}
const planted = rows.filter(r => r.minFoot < r.body * 0.5).length;
const avgRatio = rows.length ? +(rows.reduce((s, r) => s + r.minFoot / r.body, 0) / rows.length).toFixed(2) : null;
return { timeScaleRestored: UE.Time.timeScale, rows, plantedFrames: planted, totalFrames: rows.length, avgMinFootRatio: avgRatio, modelY: +model.transform.position.y.toFixed(3) };
