---@id c6520116-40d4-44f1-a14d-cb6f589c7e1d
---@referenceName switch_controller.lua
-- 在主角与 Ghost Knight 之间切换控制，保存和恢复主角的位置、朝向与速度
---@displayName 角色切换控制
---@start
---@var WalkSpeed:number=1.0
---@name Ghost Knight 行走速度
---@desc 操控 Ghost Knight 时的基础移动速度，已按模型步幅校准，改大容易脚滑
---@var RunSpeed:number=2.4
---@name Ghost Knight 奔跑速度
---@desc 持续移动后自动切换到的奔跑速度
---@var AutoRunDelay:number=0.8
---@name 自动奔跑延迟
---@desc 持续推动摇杆多少秒后进入奔跑
---@end

local UnityEngine = CS.UnityEngine
local Vector2 = UnityEngine.Vector2
local Vector3 = UnityEngine.Vector3
local Time = UnityEngine.Time
local Input = UnityEngine.Input
local DouyinActorService = CS.DouyinActorService
local DouyinInputService = CS.DouyinInputService
local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")

local logger = Logger.create("ghost-switch")
local runtimeScope = RuntimeScope.from(self)

local hostRoot = nil
local ghostRoot = nil
local localActor = nil
local controlled = false
local savedPos = nil
local savedRot = nil
local defaultSpeed = nil
local actorBaseY = 0
local ghostBaseY = 0
local moveVec = Vector2(0, 0)
local runHold = 0
local running = false
local attackToken = 0
local lastToggleAt = -10
local ready = false
local keyCodeTab = nil
local keyCodeAttack = nil

local function onMoveStart(value)
  moveVec = value
end

local function onMovePerform(value)
  moveVec = value
end

local function onMoveCancel(value)
  moveVec = Vector2(0, 0)
  runHold = 0
end

local function warnOnce(key, message)
  logger:warnOnce(key, message)
end

local function resolveGhostRoot()
  if runtimeScope == nil then return nil end
  local ok, go = pcall(function()
    return runtimeScope:GetGameObjectByPath("GhostKnight")
  end)
  if ok and go ~= nil then return go end
  local root = runtimeScope:GetResourceRoot()
  if root == nil then return nil end
  local found = nil
  pcall(function()
    local child = root.transform:Find("GhostKnight")
    if child ~= nil then found = child.gameObject end
  end)
  return found
end

local function prepare()
  if runtimeScope == nil then return false end
  if hostRoot == nil then hostRoot = runtimeScope:GetResourceRoot() end
  if ghostRoot == nil then ghostRoot = resolveGhostRoot() end
  if localActor == nil then
    local ok, actor = pcall(function()
      return DouyinActorService.GetLocalActor()
    end)
    if ok and actor ~= nil then localActor = actor end
  end
  if localActor ~= nil and defaultSpeed == nil then
    local ok, speed = pcall(function() return localActor.speed end)
    if ok and speed ~= nil and speed > 0 then defaultSpeed = speed end
  end
  ready = localActor ~= nil and ghostRoot ~= nil
  return ready
end

local function initKeys()
  if keyCodeTab == nil then
    local ok, code = pcall(function() return UnityEngine.KeyCode.Tab end)
    if ok then keyCodeTab = code end
  end
  if keyCodeAttack == nil then
    local ok, code = pcall(function() return UnityEngine.KeyCode.J end)
    if ok then keyCodeAttack = code end
  end
end

local function keyDown(code)
  if code == nil then return false end
  local ok, down = pcall(function() return Input.GetKeyDown(code) end)
  return ok and down == true
end

local function applyWalkSpeed()
  if localActor == nil then return end
  pcall(function() localActor:SetSpeed(WalkSpeed, 0.85) end)
  running = false
end

local function applyRunSpeed()
  if localActor == nil then return end
  pcall(function() localActor:SetSpeed(RunSpeed, 0.9) end)
  running = true
end

local function restoreSpeed()
  if localActor == nil then return end
  if defaultSpeed ~= nil then
    pcall(function() localActor:SetSpeed(defaultSpeed, 1) end)
  end
  running = false
end

local function enterGhost()
  if localActor == nil or ghostRoot == nil then return false end
  savedPos = localActor.position
  savedRot = localActor.rotation
  local ghostTransform = ghostRoot.transform
  local gpos = ghostTransform.position
  local grot = ghostTransform.rotation
  pcall(function() localActor.velocity = Vector3(0, 0, 0) end)
  pcall(function() localActor:Teleport(Vector3(gpos.x, gpos.y, gpos.z), grot) end)
  pcall(function() localActor:SetVisible(false) end)
  actorBaseY = gpos.y
  ghostBaseY = gpos.y
  controlled = true
  moveVec = Vector2(0, 0)
  runHold = 0
  applyWalkSpeed()
  return true
end

local function exitGhost()
  controlled = false
  moveVec = Vector2(0, 0)
  runHold = 0
  if localActor == nil then return false end
  pcall(function() localActor.velocity = Vector3(0, 0, 0) end)
  if savedPos ~= nil and savedRot ~= nil then
    local pos = savedPos
    local rot = savedRot
    pcall(function() localActor:Teleport(pos, rot) end)
  end
  pcall(function() localActor:SetVisible(true) end)
  restoreSpeed()
  savedPos = nil
  savedRot = nil
  return true
end

-- 公共接口：UI 与 Ghost Knight 表现脚本通过 Host 读取当前状态
function ToggleCharacter()
  if not ready and not prepare() then return controlled end
  if Time.time - lastToggleAt < 0.3 then return controlled end
  lastToggleAt = Time.time
  if controlled then
    exitGhost()
  else
    enterGhost()
  end
  return controlled
end

function IsGhostControlled()
  return controlled
end

function GetModeName()
  if controlled then return "Ghost Knight" end
  return "主角"
end

function GetGhostY(actorY)
  return ghostBaseY + (actorY - actorBaseY)
end

function TriggerAttack()
  attackToken = attackToken + 1
  return attackToken
end

function GetAttackToken()
  return attackToken
end

function IsRunning()
  return running
end

function SwitchToGhost()
  if not controlled then return ToggleCharacter() end
  return controlled
end

function SwitchToPlayer()
  if controlled then return ToggleCharacter() end
  return controlled
end

function OnActorSpawned(actor)
  if actor ~= nil and actor.isLocal then
    localActor = actor
    if defaultSpeed == nil then
      local ok, speed = pcall(function() return actor.speed end)
      if ok and speed ~= nil and speed > 0 then defaultSpeed = speed end
    end
    prepare()
  end
end

function Start()
  prepare()
  initKeys()
  if DouyinInputService ~= nil then
    local ok = pcall(function()
      DouyinInputService.onMoveInputStart:AddListener(onMoveStart)
      DouyinInputService.onMoveInputPerform:AddListener(onMovePerform)
      DouyinInputService.onMoveInputCancel:AddListener(onMoveCancel)
    end)
    if not ok then
      warnOnce("move-input-bind", "移动输入监听不可用，自动奔跑将不会触发")
    end
  end
end

function Update()
  if not ready then
    prepare()
    if not ready then return end
  end
  if keyDown(keyCodeTab) then
    ToggleCharacter()
  end
  if controlled then
    if keyDown(keyCodeAttack) then
      TriggerAttack()
    end
    local magnitude = math.sqrt(moveVec.x * moveVec.x + moveVec.y * moveVec.y)
    if magnitude > 0.9 then
      runHold = runHold + Time.deltaTime
      if not running and runHold >= AutoRunDelay then
        applyRunSpeed()
      end
    else
      runHold = 0
      if running then
        applyWalkSpeed()
      end
    end
  end
end

function OnDestroy()
  pcall(function()
    if DouyinInputService ~= nil then
      DouyinInputService.onMoveInputStart:RemoveListener(onMoveStart)
      DouyinInputService.onMoveInputPerform:RemoveListener(onMovePerform)
      DouyinInputService.onMoveInputCancel:RemoveListener(onMoveCancel)
    end
  end)
  if controlled and localActor ~= nil then
    pcall(function() localActor:SetVisible(true) end)
    restoreSpeed()
  end
  controlled = false
  savedPos = nil
  savedRot = nil
end
