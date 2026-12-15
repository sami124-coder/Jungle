// 检查点 1+4（Q 可用性）：开局状态、原生隐藏、模型/骨骼、Idle 轮廓量测、按住 Q 与 W+Q 的输入采样
const h = require('./v-helpers.js');
const UE = h.UE;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();

// 等待模型与地面就绪
let waited = 0;
let model = null;
for (let i = 0; i < 40; i++) {
  model = h.findModel();
  if (model != null && actor != null && actor.IsGrounded()) break;
  await awaitFrames(2);
  waited += 2;
}
if (actor == null || model == null) return { ok: false, reason: 'actor-or-model-missing', waited };

// UGCAnimator 是否存在且已绑定 Controller
let ugc = null, ugcErr = null;
try {
  const t = typeof CS.ModularAnim.Runtime.UGCAnimator;
  ugc = model.GetComponent(t);
} catch (e) { ugcErr = String(e); }
const animatorInfo = ugc == null
  ? { found: false, err: ugcErr }
  : { found: true, enabled: ugc.enabled, controllerBound: ugc.Controller != null };

// 原生渲染器与视觉碰撞体
const renderers = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
const native = [];
for (let i = 0; i < renderers.Length; i++) {
  const r = renderers.get_Item(i);
  native.push({ name: r.gameObject.name, enabled: r.enabled, visible: r.isVisible });
}
const colliders = model.GetComponentsInChildren(puer.$typeof(UE.Collider), true);
let colliderOn = 0;
for (let i = 0; i < colliders.Length; i++) if (colliders.get_Item(i).enabled) colliderOn++;
const smr = h.getSMR();
const openState = {
  waited,
  actor: { pos: h.v3(actor.position), grounded: actor.IsGrounded(), speed: +actor.speed.toFixed(2) },
  model: { pos: h.v3(model.transform.position), scale: +model.transform.localScale.x.toFixed(3) },
  animatorInfo,
  nativeRenderers: native,
  nativeVisibleCount: native.filter(r => r.enabled).length,
  colliderCount: colliders.Length,
  colliderEnabled: colliderOn,
  smr: smr == null ? null : { bones: smr.bones.Length, vertexCount: smr.sharedMesh.vertexCount, enabled: smr.enabled },
};
await awaitFrames(2);
const idleState = await h.readState(binding.bindingKey);
const idleClear = h.clearanceReport(900);

// Q 单键：按下不移动，读取 Unity 输入与脚本状态
const qSamples = [];
async function sampleQ(frames) {
  for (let i = 0; i < frames; i++) {
    let getKey = 'err', getKeyOk = false;
    try { const v = UE.Input.GetKey(UE.KeyCode.Q); getKeyOk = true; getKey = v; } catch (e) { getKey = String(e); }
    const s = await h.readState(binding.bindingKey);
    qSamples.push({ f: s.frame, time: s.time, getKey, getKeyOk, sprintHeld: s.lua.sprintHeld, clip: s.lua.clip, speed: s.actor.speed, grounded: s.actor.grounded });
    await awaitFrames(1);
  }
}
async function holdQ(frames) {
  await input.keyboard([{ type: 'down', key: 'q' }]);
  try { await awaitFrames(frames); } finally { await input.keyboard([{ type: 'up', key: 'q' }]); }
}
await Promise.all([sampleQ(6), holdQ(6)]);
await awaitFrames(2);

// W+Q：应进入 Sprint
const wqSamples = [];
async function sampleWQ(frames) {
  for (let i = 0; i < frames; i++) {
    const s = await h.readState(binding.bindingKey);
    wqSamples.push({ f: s.frame, time: s.time, clip: s.lua.clip, sprintHeld: s.lua.sprintHeld, moveMag: s.lua.moveMag, isRunning: s.lua.isRunning, speed: s.actor.speed, pos: s.actor.pos });
    await awaitFrames(1);
  }
}
async function holdWQ(frames) {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  await input.keyboard([{ type: 'down', key: 'q' }]);
  try { await awaitFrames(frames); } finally {
    await input.keyboard([{ type: 'up', key: 'q' }]);
    await input.keyboard([{ type: 'up', key: 'w' }]);
  }
}
await Promise.all([sampleWQ(10), holdWQ(10)]);
await awaitFrames(4);

const end = await h.readState(binding.bindingKey);
const clips = [];
for (const s of wqSamples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);

return {
  openState,
  idle: { clip: idleState.lua.clip, moveMag: idleState.lua.moveMag, params: idleState.lua.params, sprintHeld: idleState.lua.sprintHeld, animatorType: idleState.lua.animatorType },
  idleClear,
  qOnly: {
    samples: qSamples,
    getKeyTrueFrames: qSamples.filter(s => s.getKey === true).length,
    sprintHeldTrueFrames: qSamples.filter(s => s.sprintHeld === true).length,
    getKeyOk: qSamples.every(s => s.getKeyOk),
  },
  wq: {
    samples: wqSamples,
    clipSequence: clips,
    maxSpeed: Math.max(...wqSamples.map(s => s.speed)),
    sprintHeldFrames: wqSamples.filter(s => s.sprintHeld === true).length,
  },
  end: { clip: end.lua.clip, speed: end.actor.speed, pos: end.actor.pos, sprintHeld: end.lua.sprintHeld, grounded: end.actor.grounded },
};
