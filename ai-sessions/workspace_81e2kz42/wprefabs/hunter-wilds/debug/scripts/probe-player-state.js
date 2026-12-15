// Read-only local player state: pose, grounding, actor properties, ground hit chain.
const h = require('./helpers.js');

const src = `
local actor = CS.DouyinActorService.GetLocalActor()
if actor == nil then return { ok = false, reason = 'actor-missing' } end
local p = actor.position
local e = actor.rotation.eulerAngles
local vel = { x = 0, y = 0, z = 0 }
local okV, v = pcall(function() return actor.velocity end)
if okV and v ~= nil then vel = { x = v.x, y = v.y, z = v.z } end
local function scalar(getter)
  local ok, value = pcall(getter)
  if ok then return value end
  return '__err__'
end
local hits = CS.UnityEngine.Physics.RaycastAll(CS.UnityEngine.Vector3(p.x, p.y + 5, p.z), CS.UnityEngine.Vector3(0, -1, 0), 40, 1)
local ground = {}
for i = 0, hits.Length - 1 do
  local hit = hits[i]
  local go = hit.collider.gameObject
  ground[#ground + 1] = {
    name = go.name,
    y = hit.point.y,
    trigger = hit.collider.isTrigger,
    distance = hit.distance,
  }
end
local colliders = actor.gameObject:GetComponentsInChildren(typeof(CS.UnityEngine.Collider), true)
local colInfo = {}
for i = 0, colliders.Length - 1 do
  local c = colliders[i]
  local okB, b = pcall(function() return c.bounds end)
  colInfo[#colInfo + 1] = {
    name = c.gameObject.name,
    type = tostring(c:GetType().Name),
    trigger = c.isTrigger,
    enabled = c.enabled,
    minY = okB and b.min.y or nil,
    maxY = okB and b.max.y or nil,
  }
end
local cam = CS.UnityEngine.Camera.main
local cp = cam and cam.transform.position
return {
  ok = true,
  frame = CS.UnityEngine.Time.frameCount,
  time = CS.UnityEngine.Time.time,
  localActor = scalar(function() return actor.isLocal end),
  canMove = scalar(function() return actor:CanMove() end),
  grounded = scalar(function() return actor:IsGrounded() end),
  jumpHeight = scalar(function() return actor.jumpHeight end),
  speed = scalar(function() return actor.speed end),
  pos = { x = p.x, y = p.y, z = p.z },
  yaw = e.y,
  velocity = vel,
  camera = cp and { x = cp.x, y = cp.y, z = cp.z } or nil,
  ground = ground,
  colliders = colInfo,
}
`;
const state = await lua.eval(await h.combatBindingKey(), src);
return { runtime: 'probe-player-state', state };
