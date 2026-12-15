// 检查点：真实走向 PlaceableItems/HealthPotion（世界 x=-1.2, z=0），观察是否自动拾取
const H = require('./helpers.js');
const actor = H.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };

const before = {
  actor: H.actorPos(actor),
  potions: H.potionState(),
  host: await H.hostState(),
  item: await H.itemState(H.BINDINGS.health),
};

const triggerCenter = { x: -1.2, y: 0.45, z: 0 };
const samples = [];
// 先走到药水正前方 1.1m 处（z=-1.1），减少无关路程
const approach = await H.walkTo(actor, { x: -1.2, z: -1.2 }, { stopDistance: 0.25, speedScale: 0.3, maxSteps: 80, frameStep: 2, samples });
// 再沿 +Z 正常走入 Trigger 范围
const into = await H.walkTo(actor, { x: -1.2, z: 0.6 }, { stopDistance: 0.15, speedScale: 0.25, maxSteps: 80, frameStep: 1, samples });

const after = {
  actor: H.actorPos(actor),
  potions: H.potionState(),
  host: await H.hostState(),
  item: await H.itemState(H.BINDINGS.health),
  overlap: H.overlapTrigger(actor, triggerCenter, 0.45),
};

// 采样中最近的水平距离，判断是否真的进入过球体
let minHorizontal = 999;
let insideAny = false;
for (const s of samples) {
  const h = Math.hypot(s.pos.x - triggerCenter.x, s.pos.z - triggerCenter.z);
  if (h < minHorizontal) minHorizontal = h;
  const clampedY = Math.max(s.pos.y, Math.min(s.pos.y + 0.9, triggerCenter.y));
  const d = Math.sqrt((s.pos.x - triggerCenter.x) ** 2 + (clampedY - triggerCenter.y) ** 2 + (s.pos.z - triggerCenter.z) ** 2);
  if (d <= 0.45 + 0.16) insideAny = true;
}

return { before, approach, into, after, minHorizontal, insideAny, sampleCount: samples.length, lastSamples: samples.slice(-6) };
