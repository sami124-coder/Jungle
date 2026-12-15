// 检查点4/5：运行中动画是否真实切换（骨骼姿态），Walk 轻推与 Run 满推
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(3);

const model = h.findModel();
const sks = model.GetComponentsInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true);
const sk = sks.get_Item(0);
let hips = null, leftUpLeg = null, leftArm = null, spine = null;
for (let i = 0; i < sk.bones.Length; i++) {
  const b = sk.bones.get_Item(i);
  if (b.name === 'Hips') hips = b;
  else if (b.name === 'UpperLeg.L') leftUpLeg = b;
  else if (b.name === 'UpperArm.L') leftArm = b;
  else if (b.name === 'Spine') spine = b;
}
function euler(t) { const e = t.localEulerAngles; return { x: +e.x.toFixed(1), y: +e.y.toFixed(1), z: +e.z.toFixed(1) }; }
function boneSnap() { return { hips: euler(hips), leg: euler(leftUpLeg), arm: euler(leftArm), spine: euler(spine) }; }
function diff(a, b) { return +(Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z)).toFixed(1); }

async function capture(label, frames, sendFn) {
  const framesOut = [];
  async function observe() {
    for (let i = 0; i < frames; i++) {
      const l = (await h.readAll(binding.bindingKey)).lua;
      framesOut.push({ f: UE.Time.frameCount, clip: l.currentClip, mag: l.moveMag, speed: +actor.speed.toFixed(2), bones: boneSnap() });
      await awaitFrames(1);
    }
  }
  await Promise.all([observe(), sendFn()]);
  const clips = [];
  for (const s of framesOut) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
  const legDiffs = [], armDiffs = [];
  for (let i = 1; i < framesOut.length; i++) {
    legDiffs.push(diff(framesOut[i].bones.leg, framesOut[i - 1].bones.leg));
    armDiffs.push(diff(framesOut[i].bones.arm, framesOut[i - 1].bones.arm));
  }
  return { label, clips, frames: framesOut.map(s => ({ f: s.f, clip: s.clip, mag: s.mag, speed: s.speed })), legDiffs, armDiffs, sampleBones: [framesOut[0].bones, framesOut[framesOut.length - 1].bones] };
}

const idle = await capture('idle', 4, async () => { await awaitFrames(4); });
const run = await capture('run(W)', 10, async () => {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(9); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
});
await awaitFrames(2);
const walk = await capture('walk(soft)', 10, async () => {
  try { for (let i = 0; i < 10; i++) { actor.MoveContinuously(new UE.Vector2(0, 0.3)); await awaitFrames(1); } } finally { actor.StopMove(); }
});
await awaitFrames(3);
const idle2 = await capture('idle2', 3, async () => { await awaitFrames(3); });

return { idle, run, walk, idle2 };
