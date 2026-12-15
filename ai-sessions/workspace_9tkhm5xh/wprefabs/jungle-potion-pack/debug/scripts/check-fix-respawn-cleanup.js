// Check 12: ForceSpawnCycle 清理上一轮未拾取克隆，并验证新一轮克隆仍可真实走近拾取。
const V = require('./verify-lib.js');
const UE = V.UE;
const actor = V.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };
const binds = await V.resolveBindings();
if (!binds.host) return { ok: false, reason: 'host-binding-missing' };

const NAMES = { health: '治疗药水', speed: '加速药水', invisibility: '隐身药水' };

const oldClones = V.listClones();
const oldIds = V.cloneIds(oldClones);
const beforeCycle = { host: await V.hostState(binds.host), ui: V.uiState(), oldCount: oldIds.length };

await V.forceSpawnCycle(binds.host);
await awaitFrames(12);

const newClones = V.listClones();
const survivors = newClones.filter((c) => oldIds.indexOf(c.id) >= 0);
const afterCycle = {
  newCount: newClones.length,
  cleanupOk: survivors.length === 0,
  survivors: survivors.map((c) => c.name),
  hostAfterCycle: await V.hostState(binds.host),
  uiAfterCycle: V.uiState(),
};

if (newClones.length === 0) return { ok: false, reason: 'no-new-clones', beforeCycle, afterCycle };

const baseline = await V.hostState(binds.host);
newClones.sort((a, b) => V.capsuleDistance(actor, a.pos) - V.capsuleDistance(actor, b.pos));
const target = newClones[0];
const stageInfo = V.chooseStage(actor, target, newClones);
if (stageInfo == null) return { ok: false, reason: 'no-safe-stage', target, afterCycle };

const targetBefore = {
  target,
  targetDist: Math.round(V.capsuleDistance(actor, target.pos) * 1000) / 1000,
  stage: stageInfo.stage,
  baselineCount: baseline[target.itemId],
  ui: V.uiState(),
  cloneCount: newClones.length,
  ids: V.cloneIds(newClones),
};

actor.Teleport(new UE.Vector3(stageInfo.stage.x, stageInfo.stage.y, stageInfo.stage.z));
await awaitFrames(15);
const staged = {
  actor: V.actorPos(actor),
  targetDist: Math.round(V.capsuleDistance(actor, target.pos) * 1000) / 1000,
  host: await V.hostState(binds.host),
  cloneAlive: V.listClones().some((c) => c.id === target.id),
};

const samples = [];
const move = await V.walkUntilCloneGone(actor, target.id, target.pos, { maxFrames: 140, speedScale: 0.3, samples });

const afterPickup = {
  actor: V.actorPos(actor),
  host: await V.hostState(binds.host),
  ui: V.uiState(),
  cloneAlive: V.listClones().some((c) => c.id === target.id),
  cloneCount: V.listClones().length,
};

await awaitFrames(20);
const settled = {
  host: await V.hostState(binds.host),
  ui: V.uiState(),
  cloneAlive: V.listClones().some((c) => c.id === target.id),
};

const expectedToast = '获得 ' + NAMES[target.itemId] + ' ×1';
const delta = afterPickup.host[target.itemId] - targetBefore.baselineCount;
return { ok: true, beforeCycle, afterCycle, targetBefore, staged, move, afterPickup, settled, expectedToast, delta, samples };
