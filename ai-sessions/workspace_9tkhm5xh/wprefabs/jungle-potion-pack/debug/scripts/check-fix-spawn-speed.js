// Check 8: 真实走近运行时刷新生成的 SpeedPotion(Clone)，预期自动拾取。
const V = require('./verify-lib.js');
const UE = V.UE;
const actor = V.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };
const binds = await V.resolveBindings();
if (!binds.host) return { ok: false, reason: 'host-binding-missing' };

let clones = V.listClones();
const speeds = clones.filter((c) => c.itemId === 'speed');
if (speeds.length === 0) return { ok: false, reason: 'no-speed-clone', clones };
speeds.sort((a, b) => V.capsuleDistance(actor, a.pos) - V.capsuleDistance(actor, b.pos));
const target = speeds[0];
const stageInfo = V.chooseStage(actor, target, clones);
if (stageInfo == null) return { ok: false, reason: 'no-safe-stage', target, clones };

const before = {
  actor: V.actorPos(actor),
  target,
  targetDist: Math.round(V.capsuleDistance(actor, target.pos) * 1000) / 1000,
  stage: stageInfo.stage,
  stageAngle: stageInfo.angle,
  host: await V.hostState(binds.host),
  ui: V.uiState(),
  cloneCount: clones.length,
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
const move = await V.walkUntilCloneGone(actor, target.id, target.pos, { maxFrames: 120, speedScale: 0.3, samples });

const afterPickup = {
  actor: V.actorPos(actor),
  host: await V.hostState(binds.host),
  ui: V.uiState(),
  cloneCount: V.listClones().length,
  cloneAlive: V.listClones().some((c) => c.id === target.id),
  frame: UE.Time.frameCount,
};

await awaitFrames(20);
const settled = {
  host: await V.hostState(binds.host),
  ui: V.uiState(),
  cloneAlive: V.listClones().some((c) => c.id === target.id),
};

return { ok: true, before, staged, move, afterPickup, settled, samples };
