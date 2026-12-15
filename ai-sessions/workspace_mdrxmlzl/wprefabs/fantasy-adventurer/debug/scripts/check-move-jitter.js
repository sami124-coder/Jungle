// 复测：逐帧观察移动、松开后的位移与移动输入，判断是否存在回弹
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(3);

function snap() {
  const a = actor.position, v = actor.velocity;
  const go = h.findModel();
  return {
    f: UE.Time.frameCount,
    pos: { x: +a.x.toFixed(3), z: +a.z.toFixed(3) },
    vel: { x: +v.x.toFixed(3), z: +v.z.toFixed(3) },
    actorYaw: +actor.rotation.eulerAngles.y.toFixed(1),
    modelYaw: +go.transform.eulerAngles.y.toFixed(1),
  };
}
const frames = [];
async function observe() {
  for (let i = 0; i < 10; i++) {
    const l = (await h.readAll(binding.bindingKey)).lua;
    frames.push({ ...snap(), moveMag: l.moveMag, clip: l.currentClip });
    await awaitFrames(1);
  }
}
async function send() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(4); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
}
await Promise.all([observe(), send()]);
await awaitFrames(3);
const last = frames[frames.length - 1];
return {
  frames,
  last,
  after: snap(),
};
