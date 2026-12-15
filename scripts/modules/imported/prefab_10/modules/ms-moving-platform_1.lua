---@id 10aebdf2-3ecf-459c-af4e-0be65002e95e
---@referenceName ms-moving-platform.lua
-- 脚本驱动升降平台在两个路点之间平滑往返移动，并显性设置可踩层以稳定承载玩家。
---@start
---@var TravelOffset:Vector3=(0,2.5,0)
---@name 终点偏移
---@desc 相对启动位置的世界坐标偏移，默认沿竖直方向升降。
---@group 往返运动
---@var MoveSpeed:number=1.2
---@name 平台速度
---@desc 平台在两个路点之间移动的平均速度，单位为米/秒。
---@range 0.1,8,0.1
---@group 往返运动
---@var EndpointPause:number=0.25
---@name 端点停顿
---@desc 抵达任一路点后的短暂停顿时间，帮助端点反向更平顺。
---@range 0,3,0.05
---@group 往返运动
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time

local DEFAULT_LAYER = 0
local target = nil
local rb = nil
local startPos = nil
local endPos = nil
local phase = 0
local direction = 1
local pauseTimer = 0
local segmentDuration = 1
local warnedNoRigidbody = false

local function setLayerRecursive(trans, layer)
  if trans == nil then return end
  trans.gameObject:SetLayer(layer)
  for i = 0, trans.childCount - 1 do
    setLayerRecursive(trans:GetChild(i), layer)
  end
end

local function clamp01(v)
  if v < 0 then return 0 end
  if v > 1 then return 1 end
  return v
end

local function smoothStep01(v)
  local t = clamp01(v)
  return t * t * (3 - 2 * t)
end

local function makeVector(x, y, z)
  return UnityEngine.Vector3(x, y, z)
end

local function vectorDistance(a, b)
  if a == nil or b == nil then return 0 end
  local dx = b.x - a.x
  local dy = b.y - a.y
  local dz = b.z - a.z
  return math.sqrt(dx * dx + dy * dy + dz * dz)
end

local function lerpVector(a, b, t)
  local u = clamp01(t)
  return makeVector(
    a.x + (b.x - a.x) * u,
    a.y + (b.y - a.y) * u,
    a.z + (b.z - a.z) * u
  )
end

local function offsetToVector3(value)
  if value == nil then return makeVector(0, 2.5, 0) end
  return makeVector(value.x or 0, value.y or 0, value.z or 0)
end

local function movePlatformTo(pos)
  if pos == nil or target == nil then return end
  if rb ~= nil then
    rb:MovePosition(pos)
  else
    if not warnedNoRigidbody then
      UnityEngine.Debug.LogWarning("[module-moving-platform] Rigidbody missing; falling back to Transform movement, player carry may be less stable.")
      warnedNoRigidbody = true
    end
    target.position = pos
  end
end

local function rebuildWaypoints()
  if target == nil then return end
  startPos = target.position
  local offset = offsetToVector3(TravelOffset)
  endPos = makeVector(startPos.x + offset.x, startPos.y + offset.y, startPos.z + offset.z)

  local distance = vectorDistance(startPos, endPos)
  local speed = MoveSpeed or 1.2
  if speed < 0.1 then speed = 0.1 end
  segmentDuration = distance / speed
  if segmentDuration < 0.05 then segmentDuration = 0.05 end
end

function Start()
  target = self.transform
  if target == nil then return end

  setLayerRecursive(target, DEFAULT_LAYER)

  rb = self.gameObject:GetComponent(typeof(UnityEngine.Rigidbody))
  rebuildWaypoints()
  phase = 0
  direction = 1
  pauseTimer = 0
end

function FixedUpdate()
  if target == nil or startPos == nil or endPos == nil then return end

  local dt = Time.fixedDeltaTime
  if pauseTimer > 0 then
    pauseTimer = pauseTimer - dt
    if direction > 0 then
      movePlatformTo(startPos)
    else
      movePlatformTo(endPos)
    end
    return
  end

  phase = phase + dt / segmentDuration
  local completed = false
  if phase >= 1 then
    phase = 1
    completed = true
  end

  local t = smoothStep01(phase)
  if direction < 0 then
    t = 1 - t
  end

  movePlatformTo(lerpVector(startPos, endPos, t))

  if completed then
    direction = direction * -1
    phase = 0
    pauseTimer = EndpointPause or 0
    if pauseTimer < 0 then pauseTimer = 0 end
  end
end