---@id 613399c8-828e-4d31-b33c-0cc396c4e200
---@referenceName ghost_knight.lua
-- Ghost Knight 跟随被控角色、动作状态机与头部火焰
---@displayName Ghost Knight 角色表现
---@start
---@var FlameEffect:UnityEngine.GameObject=nil
---@name 头部火焰特效
---@desc 骷髅头顶持续燃烧的粒子特效
---@refFrom asset
---@assetCategory Effect
---@dataType Prefab
---@var WalkThreshold:number=0.3
---@name 行走速度阈值
---@desc 移动速度高于该值开始播放行走
---@var RunThreshold:number=1.7
---@name 奔跑速度阈值
---@desc 移动速度高于该值切换为奔跑
---@end

local UnityEngine = CS.UnityEngine
local Vector3 = UnityEngine.Vector3
local Quaternion = UnityEngine.Quaternion
local Mathf = UnityEngine.Mathf
local Time = UnityEngine.Time
local DouyinActorService = CS.DouyinActorService
local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")
local Effect = require("official.effect.playback")

local logger = Logger.create("ghost-knight")
local runtimeScope = RuntimeScope.from(self)

local rootGo = nil
local animator = nil
local animatorType = nil
local host = nil
local actor = nil
local flameGo = nil
local flameHandle = nil
local flameRetryAt = 0
local currentClip = nil
local mode = "idle"
local modeUntil = 0
local attackUntil = 0
local lastAttackToken = 0
local lastYaw = 0
local hasYaw = false
local followBaseActorY = nil
local followBaseGroundY = 0
local wasControlled = false
local warnClips = {}

local function warnOnce(key, message)
  logger:warnOnce(key, message)
end

local function getAnimatorType()
  if animatorType ~= nil then return animatorType end
  local ok, value = pcall(function()
    return typeof(CS.ModularAnim.Runtime.UGCAnimator)
  end)
  if ok and value ~= nil then animatorType = value end
  return animatorType
end

local function getAnimator()
  if animator ~= nil then return animator end
  local componentType = getAnimatorType()
  if componentType == nil or rootGo == nil then return nil end
  local ok, component = pcall(function()
    return rootGo:GetComponent(componentType)
  end)
  if ok and component ~= nil then
    animator = component
  end
  return animator
end

local function playClip(name)
  if name == nil or name == currentClip then return end
  local player = getAnimator()
  if player == nil then return end
  local ok, played = pcall(function() return player:Play(name) end)
  if ok and played then
    currentClip = name
    return
  end
  if not warnClips[name] then
    warnClips[name] = true
    warnOnce("clip-" .. name, "动作播放未成功: " .. name)
  end
end

local function resolveFlameRoot()
  if runtimeScope == nil then return nil end
  local paths = {
    "GhostKnightRoot/MotionRoot/HipsPivot/TorsoPivot/HeadPivot/SkullPivot/FlameRoot",
    "MotionRoot/HipsPivot/TorsoPivot/HeadPivot/SkullPivot/FlameRoot",
  }
  for i = 1, #paths do
    local ok, go = pcall(function()
      return runtimeScope:GetGameObjectByPath(paths[i])
    end)
    if ok and go ~= nil then return go end
  end
  return nil
end

local function createFlame()
  if FlameEffect == nil or flameHandle ~= nil or rootGo == nil then return end
  if Time.time < flameRetryAt then return end
  flameRetryAt = Time.time + 1.5
  if Effect.isAvailable ~= nil then
    local ok, available = pcall(function() return Effect.isAvailable() end)
    if ok and available == false then return end
  end
  local parentGo = flameGo
  local position
  if parentGo ~= nil then
    position = parentGo.transform.position
  else
    parentGo = rootGo
    local base = parentGo.transform.position
    position = Vector3(base.x, base.y + 0.85, base.z)
  end
  local handle, reason = Effect.create(self, FlameEffect, position, { parent = parentGo, scale = 0.39 })
  if handle ~= nil then
    flameHandle = handle
    logger:info("头部火焰已创建")
  else
    warnOnce("flame-create", "头部火焰特效创建失败: " .. tostring(reason))
  end
end

local function followActor()
  if actor == nil then
    local ok, found = pcall(function() return DouyinActorService.GetLocalActor() end)
    if ok and found ~= nil then actor = found end
  end
  if actor == nil or rootGo == nil then return end
  local position = actor.position
  if followBaseActorY == nil then
    followBaseActorY = position.y
    followBaseGroundY = rootGo.transform.position.y
  end
  local y = followBaseGroundY + (position.y - followBaseActorY)
  rootGo.transform.position = Vector3(position.x, y, position.z)
  local euler = actor.rotation.eulerAngles
  rootGo.transform.rotation = Quaternion.Euler(0, euler.y, 0)
end

local function updateAnimation(controlled)
  local now = Time.time

  if host ~= nil and type(host.GetAttackToken) == "function" then
    local ok, token = pcall(function() return host.GetAttackToken() end)
    if ok and token ~= nil and token ~= lastAttackToken then
      lastAttackToken = token
      if controlled then
        attackUntil = now + 1.1
        mode = "attack"
        modeUntil = attackUntil
        playClip("SwordSwing")
      end
    end
  end

  if not controlled then
    if currentClip ~= "Idle" then
      mode = "idle"
      playClip("Idle")
    end
    return
  end

  if now < attackUntil then return end

  if actor == nil then
    local ok, found = pcall(function() return DouyinActorService.GetLocalActor() end)
    if ok and found ~= nil then actor = found end
  end
  if actor == nil then return end

  local velocity = actor.velocity
  local speed = math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z)
  local grounded = true
  if type(actor.IsGrounded) == "function" then
    local ok, value = pcall(function() return actor:IsGrounded() end)
    if ok and value ~= nil then grounded = value end
  end

  local euler = actor.rotation.eulerAngles
  if hasYaw and speed < 1.2 and mode == "idle" and now >= modeUntil then
    local delta = Mathf.DeltaAngle(lastYaw, euler.y)
    if math.abs(delta) > 160 * Time.deltaTime + 2 then
      lastYaw = euler.y
      mode = "turn"
      modeUntil = now + 0.6
      playClip("Turn")
      return
    end
  end
  lastYaw = euler.y
  hasYaw = true

  if not grounded then
    if mode ~= "jump" then
      mode = "jump"
      modeUntil = now + 0.9
      playClip("Jump")
    end
    return
  end
  if mode == "jump" then
    mode = "ground"
    modeUntil = now
  end

  if now < modeUntil then return end

  if speed > RunThreshold then
    if mode ~= "run" then
      mode = "run"
      playClip("Run")
    end
  elseif speed > WalkThreshold then
    if mode ~= "walk" then
      if mode == "idle" or mode == "stop" or mode == "ground" or mode == "turn" then
        mode = "start"
        modeUntil = now + 0.5
        playClip("WalkStart")
      else
        mode = "walk"
        playClip("Walk")
      end
    end
  else
    if mode == "walk" or mode == "run" or mode == "start" then
      mode = "stop"
      modeUntil = now + 0.5
      playClip("Stop")
    elseif mode == "stop" then
      if now >= modeUntil then
        mode = "idle"
        playClip("Idle")
      end
    elseif mode ~= "idle" then
      mode = "idle"
      playClip("Idle")
    end
  end
end

function TriggerAttack()
  if host ~= nil and type(host.TriggerAttack) == "function" then
    pcall(function() host.TriggerAttack() end)
  end
end

function GetClipName()
  return currentClip or "Idle"
end

function Start()
  rootGo = self.gameObject
  if runtimeScope ~= nil then
    local ok, value = pcall(function()
      return runtimeScope:GetRuntimeHostScript("switch_controller.lua")
    end)
    if ok then host = value end
  end
  if host == nil then
    warnOnce("host-missing", "未找到角色切换 Host，Ghost Knight 将保持待机")
  end
  flameGo = resolveFlameRoot()
  playClip("Idle")
  createFlame()
  if flameGo == nil then
    warnOnce("flame-root", "未找到 FlameRoot，火焰将跟随模型根节点")
  end
end

function LateUpdate()
  local controlled = false
  if host ~= nil and type(host.IsGhostControlled) == "function" then
    local ok, value = pcall(function() return host.IsGhostControlled() end)
    if ok then controlled = value == true end
  end
  if controlled then
    followActor()
    wasControlled = true
  elseif wasControlled then
    wasControlled = false
    followBaseActorY = nil
  end
  updateAnimation(controlled)
  if flameHandle == nil then
    createFlame()
  end
end

function OnDestroy()
  if flameHandle ~= nil then
    pcall(function() flameHandle:Release() end)
    flameHandle = nil
  end
end
