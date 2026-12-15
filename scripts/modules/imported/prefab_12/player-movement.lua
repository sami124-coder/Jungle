---@id 7de5a467-de74-4a73-8588-ac6a474eb35e
---@sourceScriptId 93c7e831-34aa-4533-9b5c-96fd05c4c523
---@referenceName player-movement.lua
-- 按住 Shift 让本地玩家奔跑，按 Space 让本地玩家起跳
---@displayName 玩家奔跑与跳跃
---@start
---@var RunMultiplier:number=1.75
---@name 奔跑速度倍率
---@desc 按住 Shift 时移动速度相对默认速度的倍率
---@var JumpSpeed:number=6
---@name 跳跃初速度
---@desc 按 Space 起跳时的竖直速度，实际高度由角色重力决定
---@end

local Input = CS.UnityEngine.Input
local KeyCode = CS.UnityEngine.KeyCode
local Time = CS.UnityEngine.Time
local Vector3 = CS.UnityEngine.Vector3

local localActor = nil
local baseSpeed = nil
local isRunning = false
local lastJumpTime = -100
local JUMP_COOLDOWN = 0.35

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

-- 仅在落地、可控且未处于座椅/飞行/游泳等状态时允许起跳
local function canJump(actor)
  if actor == nil or not actor.isLocal then
    return false
  end
  if not actor:IsGrounded() or not actor:CanMove() then
    return false
  end
  if actor:IsBusy() or actor:IsFlying() or actor:IsSwimming()
      or actor:IsSitting() or actor:IsImmobilize() then
    return false
  end
  return Time.time - lastJumpTime >= JUMP_COOLDOWN
end

-- 平台 Jump 在当前运行时无效，使用可用的竖直起跳通道
local function tryJump(actor)
  if not canJump(actor) then
    return
  end
  -- 热替换时新参数可能尚未注入，回落到注解默认值
  local speed = JumpSpeed
  if type(speed) ~= "number" or speed <= 0 then
    speed = 6
  end
  lastJumpTime = Time.time
  actor:LaunchCharacter(Vector3(0, speed, 0))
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
  if Input.GetKeyDown(KeyCode.Space) then
    tryJump(actor)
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
