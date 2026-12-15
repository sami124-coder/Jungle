// Death -> respawn: verify respawn location, landing and health restore on the original map.
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

const read = () => {
  const p = actor.position;
  let grounded = null;
  try { grounded = actor.IsGrounded(); } catch (e) {}
  const hits = UE.Physics.RaycastAll(new UE.Vector3(p.x, p.y + 5, p.z), new UE.Vector3(0, -1, 0), 40, 1);
  let terrainY = null;
  for (let i = 0; i < hits.Length; i++) {
    const c = hits.get_Item(i).collider;
    if (!c.isTrigger && c.gameObject.name === 'terrain') {
      const y = hits.get_Item(i).point.y;
      if (terrainY === null || y > terrainY) terrainY = y;
    }
  }
  return {
    f: UE.Time.frameCount,
    x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3),
    grounded, terrainY: terrainY === null ? null : +terrainY.toFixed(3),
  };
};

const key = await h.combatBindingKey();
const before = await h.readCombat();
await lua.eval(key, `return ApplyDamage(999, CS.UnityEngine.Vector3(0,0,0), 'debug')`);
const samples = [];
for (let i = 0; i < 30; i++) {
  samples.push({ ...read(), combat: await h.readCombat() });
  await awaitFrames(1);
}
const after = await h.readCombat();
// Find first post-respawn grounded sample and minimum y.
let firstGrounded = null, minY = 999, maxY = -999;
for (const s of samples) {
  if (s.combat.dead !== true && s.grounded === true && firstGrounded === null) firstGrounded = s;
  minY = Math.min(minY, s.y);
  maxY = Math.max(maxY, s.y);
}
return {
  before,
  after,
  firstGrounded,
  minY: +minY.toFixed(3),
  maxY: +maxY.toFixed(3),
  samples: samples.map(s => ({ f: s.f, x: s.x, y: s.y, z: s.z, g: s.grounded, terr: s.terrainY, hp: s.combat.hp, dead: s.combat.dead, ep: s.combat.epoch })),
};

