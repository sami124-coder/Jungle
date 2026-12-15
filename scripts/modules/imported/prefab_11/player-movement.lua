---@id 93c7e831-34aa-4533-9b5c-96fd05c4c523
---@referenceName player-movement.lua
-- 按住 Shift 让本地玩家奔跑，并在松开、禁用或销毁时恢复原始移动速度
---@displayName 玩家奔跑
---@start
---@var RunMultiplier:number=1.75
---@name 奔跑速度倍率
---@desc 按住 Shift 时移动速度相对默认速度的倍率
---@end

local Input = CS.UnityEngine.Input
local KeyCode = CS.UnityEngine.KeyCode

local localActor = nil
local baseSpeed = nil
local isRunning = false

-- 优先复用 OnActorSpawned 缓存的本地角色，缺失时通过本地玩家重新获取
local function resolveLocalActor()
  if localActor ~= nil then
    return localActor
  end
  local player = CS.DouyinPlayerService.GetLocalPlayer()
  if player == nil then
    return nil
  end
  local actor = player:GetActor()
  if actor == nil or not actor.isLocal then
    return nil
  end
  localActor = actor
  return actor
end

-- 还原缓存的原始速度，幂等：未处于奔跑状态时直接返回
local function stopRunning()
  if isRunning and localActor ~= nil and baseSpeed ~= nil then
    localActor.speed = baseSpeed
  end
  isRunning = false
  baseSpeed = nil
end

local function isRunKeyHeld()
  if Input == nil or KeyCode == nil then
    return false
  end
  return Input.GetKey(KeyCode.LeftShift) or Input.GetKey(KeyCode.RightShift)
end

function Start()
  resolveLocalActor()
end

function OnActorSpawned(actor)
  if actor == nil or not actor.isLocal then
    return
  end
  -- 先结束旧角色的奔跑状态，再切换到新角色，避免把倍率写到新角色身上
  stopRunning()
  localActor = actor
end

function Update()
  local actor = resolveLocalActor()
  if actor == nil then
    return
  end
  if isRunKeyHeld() then
    if not isRunning then
      baseSpeed = actor.speed
      actor.speed = baseSpeed * RunMultiplier
      isRunning = true
    end
  elseif isRunning then
    stopRunning()
  end
end

function OnDisable()
  stopRunning()
end

function OnDestroy()
  stopRunning()
end
