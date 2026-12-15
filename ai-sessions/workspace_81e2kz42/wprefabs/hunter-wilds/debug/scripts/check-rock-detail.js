// Rock formation collision detail: does the player capsule pass into/through the rock mesh?
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };
const original = { pos: actor.position, rot: actor.rotation };

const key = await h.hunterBindingKey();
const rockInfo = await lua.eval(key, `
local rock = CS.UnityEngine.GameObject.Find('rock-formations')
if rock == nil then return nil end
local c = rock:GetComponent(typeof(CS.UnityEngine.MeshCollider))
return c ~= nil
`);

function state() {
  const p = actor.position;
  let grounded = null; try { grounded = actor.IsGrounded(); } catch (e) {}
  // horizontal rays at multiple heights toward +X
  const rays = [];
  for (const dy of [0.2, 0.5, 0.8, 1.1]) {
    const hits = UE.Physics.RaycastAll(new UE.Vector3(p.x, p.y + dy, p.z), new UE.Vector3(1, 0, 0), 3, 1);
    for (let i = 0; i < hits.Length; i++) {
      const hh = hits.get_Item(i);
      if (!hh.collider.isTrigger && hh.collider.gameObject.name !== 'PreviewFloor01') {
        rays.push({ dy, name: hh.collider.gameObject.name, dist: +hh.distance.toFixed(2) });
      }
    }
  }
  return { f: UE.Time.frameCount, x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), grounded, rays };
}

const samples = [];
try {
  actor.StopMove();
  actor.Teleport(new UE.Vector3(26.4, 1.1, 65));
  for (let i = 0; i < 6; i++) await awaitFrames(1);
  samples.push(state());
  actor.MoveContinuously(new UE.Vector2(0.25, 0));
  for (let i = 0; i < 22; i++) { await awaitFrames(1); samples.push(state()); }
} finally { actor.StopMove(); }
for (let i = 0; i < 2; i++) await awaitFrames(1);

// Overlap check at final position using sphere at capsule center.
const p = actor.position;
const sphereHits = [];
try {
  const hits = UE.Physics.OverlapSphere(new UE.Vector3(p.x, p.y + 0.45, p.z), 0.42, 1);
  for (let i = 0; i < hits.Length; i++) {
    const c = hits.get_Item(i);
    if (!c.isTrigger && c.gameObject.name !== 'PreviewFloor01') sphereHits.push(c.gameObject.name);
  }
} catch (e) { sphereHits.push('overlap-error:' + e.message); }
const final = state();
actor.Teleport(original.pos, original.rot);
for (let i = 0; i < 2; i++) await awaitFrames(1);
return { ok: true, rockInfo, final, sphereHits, samples };
