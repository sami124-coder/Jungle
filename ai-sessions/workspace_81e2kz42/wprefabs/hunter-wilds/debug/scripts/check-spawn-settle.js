// Post-reload spawn settle: ensure the actor starts on the ground and stays there.
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };
const out = [];
for (let i = 0; i < 10; i++) {
  const p = actor.position;
  let g = null; try { g = actor.IsGrounded(); } catch (e) {}
  const hits = UE.Physics.RaycastAll(new UE.Vector3(p.x, p.y + 5, p.z), new UE.Vector3(0, -1, 0), 40, 1);
  let terrain = null;
  for (let j = 0; j < hits.Length; j++) {
    const c = hits.get_Item(j).collider;
    if (!c.isTrigger && c.gameObject.name === 'terrain') {
      const y = hits.get_Item(j).point.y;
      if (terrain === null || y > terrain) terrain = y;
    }
  }
  out.push({ f: UE.Time.frameCount, x: +p.x.toFixed(3), y: +p.y.toFixed(4), z: +p.z.toFixed(3), g, terrain: terrain === null ? null : +terrain.toFixed(4) });
  await awaitFrames(1);
}
return { ok: true, samples: out };
