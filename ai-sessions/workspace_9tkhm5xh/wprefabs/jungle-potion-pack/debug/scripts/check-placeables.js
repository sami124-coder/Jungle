// Check: walk into PlaceableItems SpeedPotion (0,0) and InvisibilityPotion (1.2,0),
// observe pickup, toast text and hotbar counts.
const H = require('./helpers.js');
const actor = H.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };

const binds = await H.resolveBindings();
const report = { binds: Object.keys(binds), steps: [] };

async function step(name, target, stopDistance) {
  const before = {
    actor: H.actorPos(actor),
    potions: H.potionState(),
    host: await H.hostState(binds.host),
    ui: H.readUi(),
  };
  const samples = [];
  const move = await H.walkTo(actor, target, { stopDistance, speedScale: 0.25, maxSteps: 100, frameStep: 1, samples });
  const after = {
    actor: H.actorPos(actor),
    potions: H.potionState(),
    host: await H.hostState(binds.host),
    ui: H.readUi(),
  };
  let minHorizontal = 999;
  for (const s of samples) {
    const h = Math.hypot(s.pos.x - target.x, s.pos.z - target.z);
    if (h < minHorizontal) minHorizontal = h;
  }
  report.steps.push({ name, target, move, minHorizontal, before, after });
}

await step('speed', { x: 0, z: 0 }, 0.1);
await step('invisibility', { x: 1.2, z: 0 }, 0.1);

return report;
