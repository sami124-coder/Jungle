---@id 421bba5e-6b45-4861-ad0f-e55e200f63a5
---@referenceName adventurer-controller.lua
---@displayName 冒险家角色控制
---@start
---@var WalkSpeed:number=1.8
---@name 行走速度
---@desc 轻推移动输入时的移动速度，单位米/秒
---@var RunSpeed:number=3.6
---@name 奔跑速度
---@desc 移动输入达到阈值时的奔跑速度，单位米/秒
---@var RunThreshold:number=0.75
---@name 奔跑输入阈值
---@desc 移动输入强度超过该值时切换为奔跑状态
---@end

-- 让冒险家角色跟随本地玩家，并驱动待机/行走/奔跑/跳跃/下落/落地动画

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local Mathf = CS.UnityEngine.Mathf
local ActorService = CS.DouyinActorService
local InputService = CS.DouyinInputService
local Logger = require("official.core.logger")

local logger = Logger.create("adventurer")

local JUMP_TIME = 0.55
local LAND_TIME = 0.45
local FALL_DELAY = 0.2
local SPEED_LERP = 8

local localActor = nil
local animator = nil
local animatorResolved = false
local currentClip = ""
local moveMag = 0
local jumpTimer = 0
local landTimer = 0
local originalSpeed = nil

local onMoveStart = nil
local onMovePerform = nil
local onMoveCancel = nil
local onJump = nil
local onGround = nil

local function resolveAnimator()
  if animatorResolved then
    return animator
  end
  animatorResolved = true

  local ok, ugcType = pcall(function()
    return typeof(CS.ModularAnim.Runtime.UGCAnimator)
  end)
  if ok and ugcType ~= nil then
    local ugc = self.gameObject:GetComponent(ugcType)
    if ugc ~= nil and ugc.enabled and ugc.Controller ~= nil then
      animator = ugc
      return animator
    end
  end

  local unityAnimator = self.gameObject:GetComponent(typeof(CS.UnityEngine.Animator))
  if unityAnimator ~= nil and unityAnimator.enabled and unityAnimator.runtimeAnimatorController ~= nil then
    animator = unityAnimator
  end
  return animator
end

local function playClip(name)
  if name == nil or name == "" then
    return false
  end
  if name == currentClip then
    return true
  end

  local player = resolveAnimator()
  if player == nil then
    logger:warnOnce("no-animator", "未找到可用的动画播放器")
    return false
  end

  -- UGCAnimator 单参数 Play 返回是否开始播放；Unity Animator 的 Play 无返回值，需查状态
  local ok, played = pcall(function()
    return player:Play(name)
  end)
  if ok and played == true then
    currentClip = name
    return true
  end

  if not ok then
    local fallbackOk, fallbackPlayed = pcall(function()
      local stateHash = UnityEngine.Animator.StringToHash(name)
      if not player:HasState(0, stateHash) then
        return false
      end
      player:Play(name, 0, 0.0)
      return true
    end)
    if fallbackOk and fallbackPlayed then
      currentClip = name
      return true
    end
  end

  logger:warnOnce("play-" .. name, "动画播放失败 " .. name)
  return false
end

local function attachLocalActor(actor)
  if actor == nil or not actor.isLocal or localActor ~= nil then
    return
  end
  localActor = actor
  originalSpeed = actor.speed
  actor:SetVisible(false)
  if onJump ~= nil then
    actor.onJump:AddListener(onJump)
  end
  if onGround ~= nil then
    actor.onFallingGround:AddListener(onGround)
  end
end

local function detachLocalActor()
  if localActor == nil then
    return
  end
  if onJump ~= nil then
    localActor.onJump:RemoveListener(onJump)
  end
  if onGround ~= nil then
    localActor.onFallingGround:RemoveListener(onGround)
  end
  if originalSpeed ~= nil then
    localActor.speed = originalSpeed
  end
  localActor:SetVisible(true)
  localActor = nil
  originalSpeed = nil
end

function Start()
  onJump = function()
    jumpTimer = JUMP_TIME
    landTimer = 0
    playClip("Jump")
  end

  onGround = function()
    if jumpTimer > 0 or currentClip == "Fall" then
      jumpTimer = 0
      landTimer = LAND_TIME
      playClip("Land")
    end
  end

  onMoveStart = function()
  end
  onMovePerform = function(vec)
    if vec == nil then
      return
    end
    local magnitude = math.sqrt(vec.x * vec.x + vec.y * vec.y)
    if magnitude > 1 then
      magnitude = 1
    end
    moveMag = magnitude
  end
  onMoveCancel = function()
    moveMag = 0
  end

  InputService.onMoveInputStart:AddListener(onMoveStart)
  InputService.onMoveInputPerform:AddListener(onMovePerform)
  InputService.onMoveInputCancel:AddListener(onMoveCancel)

  attachLocalActor(ActorService.GetLocalActor())
end

function OnActorSpawned(actor)
  attachLocalActor(actor)
end

function Update()
  if localActor == nil then
    attachLocalActor(ActorService.GetLocalActor())
    if localActor == nil then
      return
    end
  end

  local dt = Time.deltaTime
  local grounded = localActor:IsGrounded()
  local verticalSpeed = localActor.velocity.y

  if jumpTimer > 0 then
    jumpTimer = jumpTimer - dt
    if grounded and jumpTimer < JUMP_TIME - 0.05 then
      jumpTimer = 0
      landTimer = LAND_TIME
      playClip("Land")
    elseif jumpTimer < JUMP_TIME - FALL_DELAY and verticalSpeed < -0.1 then
      jumpTimer = 0
      playClip("Fall")
    end
  elseif landTimer > 0 then
    landTimer = landTimer - dt
    if landTimer < 0 then
      landTimer = 0
    end
  elseif not grounded then
    playClip("Fall")
  elseif moveMag > 0.05 then
    if moveMag >= RunThreshold then
      playClip("Run")
    else
      playClip("Walk")
    end
  else
    playClip("Idle")
  end

  if grounded then
    local targetSpeed = WalkSpeed
    if moveMag > 0.05 and moveMag >= RunThreshold then
      targetSpeed = RunSpeed
    end
    localActor.speed = Mathf.Lerp(localActor.speed, targetSpeed, dt * SPEED_LERP)
  end
end

function LateUpdate()
  if localActor == nil then
    return
  end
  local transform = self.transform
  transform.position = localActor.position
  transform.rotation = localActor.rotation
end

function OnDestroy()
  if onMoveStart ~= nil then
    InputService.onMoveInputStart:RemoveListener(onMoveStart)
  end
  if onMovePerform ~= nil then
    InputService.onMoveInputPerform:RemoveListener(onMovePerform)
  end
  if onMoveCancel ~= nil then
    InputService.onMoveInputCancel:RemoveListener(onMoveCancel)
  end
  onMoveStart = nil
  onMovePerform = nil
  onMoveCancel = nil

  detachLocalActor()
  onJump = nil
  onGround = nil
end
