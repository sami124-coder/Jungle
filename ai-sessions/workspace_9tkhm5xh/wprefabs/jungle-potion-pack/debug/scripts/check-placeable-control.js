// Control: walk into the authored placeable HealthPotion (patched probe) to verify trigger + log pipeline.
const H = require('./helpers.js');
const UE = H.UE;
const actor = H.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };
const binds = await H.resolveBindings();

actor.Teleport(new UE.Vector3(-1.2, 0.05, -1.3));
await awaitFrames(15);
const before = { actor: H.actorPos(actor), host: await H.hostState(binds.host), ui: H.readUi() };
const samples = [];
const move = await H.walkTo(actor, { x: -1.2, z: 0 }, { stopDistance: 0.08, speedScale: 0.4, maxSteps: 40, frameStep: 2, samples });
const after = { actor: H.actorPos(actor), host: await H.hostState(binds.host), ui: H.readUi(), potions: H.potionState() };
return { before, move, after };
