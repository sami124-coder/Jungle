---@id a7794bbc-f23c-472c-80a8-3704a6299a8e
---@referenceName castle-gate.lua
-- 控制童话城堡正门的多端共享开关，并驱动两扇门板向内开合
---@displayName 城堡正门
---@start
---@var OpenAngle:number=85
---@name 开门角度
---@desc 两扇门板向内打开的角度，单位度
---@varSync isOpen:bool=false
---@hidden
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time

local SwingSeconds = 0.8

local leftPivot = nil
local rightPivot = nil
local pivotsReady = false
local netReady = false
local valueHooked = false
local syncedOpen = false
local targetAngle = 0
local currentAngle = 0
local localActorId = nil
local interactionButton = nil
local ownershipPending = false

local function resolvePivots()
  if pivotsReady then
    return
  end
  local root = self.transform
  if root == nil then
    return
  end
  leftPivot = root:Find("Exterior/Entrance/GateDoors/LeftPivot")
  rightPivot = root:Find("Exterior/Entrance/GateDoors/RightPivot")
  pivotsReady = leftPivot ~= nil and rightPivot ~= nil
end

local function applyDoorAngle(angle)
  if leftPivot ~= nil then
    leftPivot.localEulerAngles = UnityEngine.Vector3(0, -angle, 0)
  end
  if rightPivot ~= nil then
    rightPivot.localEulerAngles = UnityEngine.Vector3(0, angle, 0)
  end
end

local function refreshButtonLabel()
  if interactionButton == nil then
    return
  end
  local label = interactionButton:GetComponentInChildren(
    typeof(CS.UnityEngine.UI.Text), true)
  if label == nil then
    return
  end
  if syncedOpen then
    label.text = "关门"
  else
    label.text = "开门"
  end
end

local function syncTargetFromState(open)
  syncedOpen = open
  targetAngle = open and OpenAngle or 0
  refreshButtonLabel()
end

function Start()
  resolvePivots()
end

function OnNetSpawned()
  netReady = true
  resolvePivots()
  if not valueHooked then
    valueHooked = true
    isOpen:OnValueChange(function(curVal, _)
      syncTargetFromState(curVal)
    end)
  end
  local open = isOpen:GetValue()
  syncTargetFromState(open)
  currentAngle = targetAngle
  applyDoorAngle(currentAngle)
end

function Update()
  if not pivotsReady then
    resolvePivots()
  end
  if not pivotsReady or currentAngle == targetAngle then
    return
  end

  local duration = SwingSeconds
  if duration <= 0 then
    duration = 0.01
  end
  local step = (math.max(1, OpenAngle) / duration) * Time.deltaTime

  if currentAngle < targetAngle then
    currentAngle = math.min(targetAngle, currentAngle + step)
  else
    currentAngle = math.max(targetAngle, currentAngle - step)
  end
  applyDoorAngle(currentAngle)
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
  localActorId = nil
  self:DisableInteraction()
  if interactionButton ~= nil then
    self:RemoveInteractorButton(interactionButton)
    interactionButton = nil
  end
end

function OnFocus(handType)
  interactionButton = self:AddInteractorButton()
  refreshButtonLabel()
end

function OnLostFocus(handType)
  if interactionButton ~= nil then
    self:RemoveInteractorButton(interactionButton)
    interactionButton = nil
  end
end

function OnInteractorButtonClick(index)
  if index ~= 1 or localActorId == nil or not netReady then
    return
  end
  if not CS.DouyinNetService.isNetworkSettled or self:IsNull() then
    return
  end

  local actor = DouyinActorService.GetActorById(localActorId)
  if actor == nil then
    return
  end

  local function toggle()
    isOpen:SetValue(not isOpen:GetValue())
  end

  if self:HasOwnership() then
    toggle()
    return
  end

  if ownershipPending then
    return
  end
  ownershipPending = true
  self:RequestOwnership(function(success)
    ownershipPending = false
    if self:IsNull() then
      return
    end
    if success and self:HasOwnership() then
      toggle()
    end
  end)
end
