---@id 316d1740-6cab-4c27-ac95-dbfe8300b3b2
---@referenceName wolf-animation-controller.lua
-- 统一维护水晶狼的动作状态、单次动作回落与倒地锁定
---@displayName 水晶狼动画控制器

local Logger = require("official.core.logger")
local logger = Logger.create("wolf-anim")

-- 动作时长与 GLB 中的实际曲线一致，用于单次动作结束后自动回落。
local CLIP_DURATION = {
  Idle = 3, Walk = 1.2, Run = 0.7, Sprint = 0.5, LookAround = 3,
  Howl = 3, Alert = 1, Growl = 2, Bite = 0.8, Pounce = 1.2,
  Jump = 1, HitReaction = 0.5, Defeat = 2, Sleep = 5,
}
local LOOPING = {
  Idle = true, Walk = true, Run = true, Sprint = true, Sleep = true,
}
local MODEL_NAME = "幽紫水晶狼"

local modelRoot = nil
local ugcAnimator = nil
local ugcUnavailable = false
local currentState = "Idle"
local previousLoopState = "Idle"
local oneShotRemaining = 0
local isOneShot = false

local function resolveAnimator()
  if ugcAnimator ~= nil then return ugcAnimator end
  if ugcUnavailable then return nil end
  if modelRoot == nil then
    local modelTransform = self.transform:Find(MODEL_NAME)
    if modelTransform == nil then return nil end
    modelRoot = modelTransform.gameObject
  end
  local ok, ugcType = pcall(function()
    return CS.ModularAnim.Runtime.UGCAnimator
  end)
  if not ok or ugcType == nil then
    ugcUnavailable = true
    logger:warnOnce("ugc-missing", "当前环境没有 UGCAnimator，无法播放水晶狼动作")
    return nil
  end
  ugcAnimator = modelRoot:GetComponent(typeof(ugcType))
  if ugcAnimator == nil then
    logger:warnOnce("ugc-not-found", "水晶狼模型上没有找到动画播放组件")
  end
  return ugcAnimator
end

local function playClip(name)
  local ugc = resolveAnimator()
  if ugc == nil then return false end
  if not ugc.enabled or ugc.Controller == nil then
    logger:warnOnce("ugc-not-ready", "动画播放组件尚未就绪")
    return false
  end
  local ok, played = pcall(function()
    return ugc:Play(name)
  end)
  if not ok then
    logger:warnOnce("play-error-" .. name, "播放动作失败", name)
    return false
  end
  if played == false then
    logger:warnOnce("play-rejected-" .. name, "动画播放组件拒绝播放", name)
    return false
  end
  return true
end

-- force 为 true 时允许在倒地状态下直接切换，供预览面板逐个测试动作。
local function requestState(name, force)
  if CLIP_DURATION[name] == nil then return false end
  if currentState == "Defeat" and name ~= "Idle" and force ~= true then
    return false
  end
  if name == currentState and LOOPING[name] then return true end
  if not playClip(name) then return false end
  if LOOPING[currentState] then
    previousLoopState = currentState
  end
  currentState = name
  if LOOPING[name] then
    isOneShot = false
    oneShotRemaining = 0
  else
    isOneShot = true
    oneShotRemaining = CLIP_DURATION[name]
  end
  return true
end

function Start()
  resolveAnimator()
end

function Update()
  if not isOneShot then return end
  oneShotRemaining = oneShotRemaining - CS.UnityEngine.Time.deltaTime
  if oneShotRemaining > 0 then return end
  isOneShot = false
  oneShotRemaining = 0
  if currentState == "Defeat" then return end
  local target = "Idle"
  if currentState == "HitReaction" and LOOPING[previousLoopState] then
    target = previousLoopState
  end
  requestState(target, true)
end

-- 供其它脚本或 AI 控制调用：播放指定动作，返回是否成功。
function PlayState(name, force)
  return requestState(name, force == true)
end

-- 供读取方查询当前动作名。
function GetState()
  return currentState
end
