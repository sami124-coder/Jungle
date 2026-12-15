// Lake approach: check whether the player is supported by terrain/water or by an invisible preview floor.
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

const key = await h.hunterBindingKey();
const waterInfo = await lua.eval(key, `
local water = CS.UnityEngine.GameObject.Find('water')
if water == nil then return nil end
local rs = water:GetComponentsInChildren(typeof(CS.UnityEngine.Renderer), true)
local list = {}
for i = 0, rs.Length - 1 do
  local b = rs[i].bounds
  list[#list + 1] = string.format('%s minY=%.3f maxY=%.3f center=(%.1f,%.1f,%.1f)', rs[i].gameObject.name, b.min.y, b.max.y, b.center.x, b.center.y, b.center.z)
end
return list
`);

const original = { pos: actor.position, rot: actor.rotation };
function readHit() {
  const p = actor.position;
  const hits = UE.Physics.RaycastAll(new UE.Vector3(p.x, 20, p.z), new UE.Vector3(0, -1, 0), 40, 1);
  const list = [];
  for (let i = 0; i < hits.Length; i++) {
    const hh = hits.get_Item(i);
    if (hh.collider.isTrigger) continue;
    list.push({ name: hh.collider.gameObject.name, y: +hh.point.y.toFixed(3) });
  }
  let grounded = null;
  try { grounded = actor.IsGrounded(); } catch (e) {}
  return {
    f: UE.Time.frameCount,
    x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3),
    grounded,
    hits: list,
  };
}

const samples = [];
try {
  actor.StopMove();
  actor.Teleport(new UE.Vector3(24, 0.8, 8));
  for (let i = 0; i < 8; i++) await awaitFrames(1);
  samples.push(readHit());
  actor.MoveContinuously(new UE.Vector2(0.25, 0));
  for (let i = 0; i < 22; i++) {
    await awaitFrames(1);
    samples.push(readHit());
  }
} finally {
  actor.StopMove();
}
for (let i = 0; i < 3; i++) await awaitFrames(1);
const end = readHit();
const cam = UE.Camera.main;
let camInfo = null;
if (cam) { const cp = cam.transform.position; camInfo = { x: +cp.x.toFixed(2), y: +cp.y.toFixed(2), z: +cp.z.toFixed(2) }; }
return {
  ok: true,
  waterInfo,
  original: { x: +original.pos.x.toFixed(2), y: +original.pos.y.toFixed(2), z: +original.pos.z.toFixed(2) },
  start: samples[0],
  end,
  camera: camInfo,
  trace: samples.map(s => ({ f: s.f, x: s.x, y: s.y, z: s.z, g: s.grounded, hits: s.hits })),
};
