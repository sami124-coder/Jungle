// 隔离测试：MoveContinuously 固定世界 +X 是否直线移动；键盘 W 的输入强度与动画
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
if (actor == null) return { ok: false, reason: 'local-actor-missing' };

function p() { const a = actor.position; return { f: UE.Time.frameCount, t: +UE.Time.time.toFixed(2), x: +a.x.toFixed(3), y: +a.y.toFixed(3), z: +a.z.toFixed(3), rotY: +actor.rotation.eulerAngles.y.toFixed(1) }; }
const luaNow = async () => (await h.readAll(binding.bindingKey)).lua;

const straight = [];
await awaitFrames(3);
const startStraight = { pos: p(), lua: await luaNow() };
try {
  actor.MoveContinuously(new UE.Vector2(1, 0));
  for (let i = 0; i < 12; i++) {
    straight.push({ ...p(), lua: i % 4 === 0 ? await luaNow() : null });
    await awaitFrames(1);
  }
} finally { actor.StopMove(); }
await awaitFrames(3);
const endStraight = { pos: p(), lua: await luaNow() };
const stopSamples = [];
for (let i = 0; i < 3; i++) { stopSamples.push(p()); await awaitFrames(1); }

// 键盘 W：只按一次，观察输入强度是否进入脚本
const keySamples = [];
const keyLua = [];
await input.keyboard([{ type: 'down', key: 'w' }]);
try {
  for (let i = 0; i < 10; i++) {
    keySamples.push(p());
    if (i % 2 === 0) keyLua.push(await luaNow());
    await awaitFrames(1);
  }
} finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
await awaitFrames(3);
const endKey = { pos: p(), lua: await luaNow() };

return {
  startStraight, straight, endStraight, stopSamples,
  keySamples, keyLua: keyLua.map(l => ({ moveMag: l.moveMag, currentClip: l.currentClip })), endKey,
  dxStraight: +(endStraight.pos.x - startStraight.pos.x).toFixed(3),
};
