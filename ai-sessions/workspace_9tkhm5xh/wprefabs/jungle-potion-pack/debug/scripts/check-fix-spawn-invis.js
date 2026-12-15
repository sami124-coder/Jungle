// Check 9 (+12 首段): ForceSpawnCycle 重刷获得 InvisibilityPotion(Clone)，验证旧克隆清理并真实走近拾取。
const V = require('./verify-lib.js');
const UE = V.UE;
const actor = V.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };
const binds = await V.resolveBindings();
if (!binds.host) return { ok: false, reason: 'host-binding-missing' };

const oldClones = V.listClones();
const oldIds = V.cloneIds(oldClones);
const before = { host: await V.hostState(binds.host), ui: V.uiState(), oldCount: oldIds.length };

let invis = null;
let cycles = 0;
let cleanupOk = false;
let newClones = [];
for (let i = 0; i < 8; i++) {
  await V.forceSpawnCycle(binds.host);
  await awaitFrames(12);
  cycles++;
  newClones = V.listClones();
  const survivors = newClones.filter((c) => oldIds.indexOf(c.id) >= 0);
  if (i === 0) cleanupOk = survivors.length === 0;
  invis = newClones.filter((c) => c.itemId === 'invisibility');
  if (invis.length > 0) break;
}

const afterCycle = {
  cycles,
  cleanupOk,
  oldCount: oldIds.length,
  newCount: newClones.length,
  newIds: V.cloneIds(newClones),
  oldIdsSurviving: newClones.filter((c) => oldIds.indexOf(c.id) >= 0).map((c) => c.name),
  host: await V.hostState(binds.host),
  ui: V.uiState(),
};

if (invis.length === 0) return { ok: false, reason: 'no-invisibility-clone-after-cycles', before, afterCycle };

invis.sort((a, b) => V.capsuleDistance(actor, a.pos) - V.capsuleDistance(actor, b.pos));
const target = invis[0];
const currentClones = V.listClones();
const stageInfo = V.chooseStage(actor, target, currentClones);
if (stageInfo == null) return { ok: false, reason: 'no-safe-stage', target, clones: currentClones };

const targetBefore = {
  target,
  targetDist: Math.round(V.capsuleDistance(actor, target.pos) * 1000) / 1000,
  stage: stageInfo.stage,
  host: await V.hostState(binds.host),
  ui: V.uiState(),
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
const move = await V.walkUntilCloneGone(actor, target.id, target.pos, { maxFrames: 130, speedScale: 0.3, samples });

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

return { ok: true, before, afterCycle, targetBefore, staged, move, afterPickup, settled, samples };
