// Check 7: 新包加载后的开局状态（HUD、clones、Host 库存、UI 计数）。
const V = require('./verify-lib.js');
const actor = V.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };
const binds = await V.resolveBindings();
await awaitFrames(5);
return {
  ok: true,
  frame: CS.UnityEngine.Time.frameCount,
  time: CS.UnityEngine.Time.time,
  actor: V.actorPos(actor),
  canMove: actor.CanMove(),
  clones: V.listClones(),
  host: await V.hostState(binds.host),
  ui: V.uiState(),
  bindings: { host: !!binds.host, ui: !!binds.ui, health: !!binds.health },
};
