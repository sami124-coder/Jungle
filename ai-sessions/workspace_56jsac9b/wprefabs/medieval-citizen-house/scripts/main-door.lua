---@id 2f2680b3-4ac3-44be-97b7-601e734eeffe
---@referenceName main-door.lua
-- 主入口双扇门：靠近显示交互按钮，点击后同步开关门扇
---@displayName 主门开关
---@start
---@varSync isOpen:bool=false
---@hidden
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local RuntimeScope = require("official.core.runtime_scope")

local OPEN_DEG = 108.9
local OPEN_SPEED = 130
local runtimeScope = RuntimeScope.from(self)

local leftPivot = nil
local rightPivot = nil
local interactionButton = nil
local localActorId = nil
local netReady = false
local firstSync = true
local currentLeft = 0
local currentRight = 0

local function moveTowards(current, target, maxDelta)
  if math.abs(target - current) <= maxDelta then
    return target
  end
  if target > current then
    return current + maxDelta
  end
  return current - maxDelta
end

local function applyDoorAngles()
  if leftPivot ~= nil then
    leftPivot.localEulerAngles = UnityEngine.Vector3(0, currentLeft, 0)
  end
  if rightPivot ~= nil then
    rightPivot.localEulerAngles = UnityEngine.Vector3(0, currentRight, 0)
  end
end

local function applyState(open, snap)
  local targetLeft = open and -OPEN_DEG or 0
  local targetRight = open and OPEN_DEG or 0
  if snap then
    currentLeft = targetLeft
    currentRight = targetRight
    applyDoorAngles()
  end
end

local function refreshButtonText()
  if interactionButton == nil then
    return
  end
  local label = interactionButton:GetComponentInChildren(
    typeof(CS.UnityEngine.UI.Text), true)
  if label ~= nil then
    local open = false
    if netReady then
      open = isOpen:GetValue()
    end
    label.text = open and "关门" or "开门"
  end
end

local function resolveDoorPivots()
  if runtimeScope == nil then
    return
  end
  if leftPivot == nil then
    leftPivot = runtimeScope:GetTransformByPath(
      "Architecture/ExteriorWalls/FrontWall/MainDoorLeft_Pivot")
  end
  if rightPivot == nil then
    rightPivot = runtimeScope:GetTransformByPath(
      "Architecture/ExteriorWalls/FrontWall/MainDoorRight_Pivot")
  end
end

function Start()
  resolveDoorPivots()
  if netReady then
    applyState(isOpen:GetValue(), true)
  else
    currentLeft = 0
    currentRight = 0
    applyDoorAngles()
  end
end

function OnNetSpawned()
  netReady = true

  isOpen:OnValueChange(function(curVal, _)
    refreshButtonText()
    if firstSync then
      firstSync = false
      applyState(curVal, true)
    end
  end)

  if firstSync then
    firstSync = false
    applyState(isOpen:GetValue(), true)
  end
end

function Update()
  if not netReady then
    return
  end
  if leftPivot == nil or rightPivot == nil then
    resolveDoorPivots()
    if leftPivot == nil or rightPivot == nil then
      return
    end
  end

  local open = isOpen:GetValue()
  local targetLeft = open and -OPEN_DEG or 0
  local targetRight = open and OPEN_DEG or 0
  local step = OPEN_SPEED * Time.deltaTime
  currentLeft = moveTowards(currentLeft, targetLeft, step)
  currentRight = moveTowards(currentRight, targetRight, step)
  applyDoorAngles()
end

function OnActorTriggerEnter(actor)
  if actor == nil or not actor.isLocal then
    return
  end
  localActorId = actor.actorID
  self:EnableInteraction()
end

function OnActorTriggerExit(actor)
  if actor == nil or not actor.isLocal then
    return
  end
  self:DisableInteraction()
  localActorId = nil
end

function OnFocus(handType)
  interactionButton = self:AddInteractorButton()
  refreshButtonText()
end

function OnLostFocus(handType)
  if interactionButton ~= nil then
    self:RemoveInteractorButton(interactionButton)
    interactionButton = nil
  end
end

function OnInteractorButtonClick(index)
  if index ~= 1 or localActorId == nil then
    return
  end

  local actor = DouyinActorService.GetActorById(localActorId)
  if actor == nil then
    return
  end

  if not CS.DouyinNetService.isNetworkSettled then
    return
  end

  if self:HasOwnership() then
    isOpen:SetValue(not isOpen:GetValue())
    return
  end

  self:RequestOwnership(function(success)
    if success then
      isOpen:SetValue(not isOpen:GetValue())
    end
  end)
end
