---@id 07f02a6c-ab47-4433-8ffe-f3c7b34b9cfe
---@referenceName castle-gate.lua
-- 控制城堡主门：靠近出现交互按钮，开门状态在房间内共享
---@displayName 城堡大门
---@start
---@varSync isOpen:bool=false
---@hidden
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time

local DOOR_OPEN_ANGLE = 100
local DOOR_SPEED = 120

local interactionButton = nil
local localActorId = nil
local triggerCount = 0
local desiredOpen = false
local leftPivot = nil
local rightPivot = nil
local leftClosedY = 0
local rightClosedY = 180
local leftTargetY = 0
local rightTargetY = 180
local pivotsReady = false

local function RefreshButtonText()
  if interactionButton == nil then
    return
  end
  local label = interactionButton:GetComponentInChildren(typeof(CS.UnityEngine.UI.Text), true)
  if label ~= nil then
    if isOpen:GetValue() then
      label.text = "关门"
    else
      label.text = "开门"
    end
  end
end

local function ResolvePivots()
  if pivotsReady then
    return true
  end
  local modelRoot = self.transform.parent
  if modelRoot == nil then
    return false
  end
  local doorRoot = modelRoot:Find("DoorRoot")
  if doorRoot == nil then
    return false
  end
  leftPivot = doorRoot:Find("MainGateLeftPivot")
  rightPivot = doorRoot:Find("MainGateRightPivot")
  if leftPivot == nil or rightPivot == nil then
    return false
  end
  leftClosedY = leftPivot.localEulerAngles.y
  rightClosedY = rightPivot.localEulerAngles.y
  if desiredOpen then
    leftTargetY = leftClosedY + DOOR_OPEN_ANGLE
    rightTargetY = rightClosedY - DOOR_OPEN_ANGLE
  else
    leftTargetY = leftClosedY
    rightTargetY = rightClosedY
  end
  pivotsReady = true
  return true
end

local function ApplyState(open)
  desiredOpen = open
  if not ResolvePivots() then
    return
  end
  if open then
    leftTargetY = leftClosedY + DOOR_OPEN_ANGLE
    rightTargetY = rightClosedY - DOOR_OPEN_ANGLE
  else
    leftTargetY = leftClosedY
    rightTargetY = rightClosedY
  end
end

function Start()
  ResolvePivots()
end

function OnNetSpawned()
  isOpen:OnValueChange(function(curVal, _)
    ApplyState(curVal)
    RefreshButtonText()
  end)
  ApplyState(isOpen:GetValue())
end

function Update()
  if leftPivot == nil or rightPivot == nil then
    if not ResolvePivots() then
      return
    end
  end
  local step = DOOR_SPEED * Time.deltaTime
  local leftY = leftPivot.localEulerAngles.y
  local rightY = rightPivot.localEulerAngles.y
  local leftDiff = leftTargetY - leftY
  if math.abs(leftDiff) > 0.01 then
    leftY = leftY + math.max(-step, math.min(step, leftDiff))
    leftPivot.localEulerAngles = UnityEngine.Vector3(0, leftY, 0)
  end
  local rightDiff = rightTargetY - rightY
  if math.abs(rightDiff) > 0.01 then
    rightY = rightY + math.max(-step, math.min(step, rightDiff))
    rightPivot.localEulerAngles = UnityEngine.Vector3(0, rightY, 0)
  end
end

function OnActorTriggerEnter(actor)
  if actor == nil or not actor.isLocal then
    return
  end
  triggerCount = triggerCount + 1
  localActorId = actor.actorID
  if triggerCount == 1 then
    self:EnableInteraction()
  end
end

function OnActorTriggerExit(actor)
  if actor == nil or not actor.isLocal then
    return
  end
  triggerCount = triggerCount - 1
  if triggerCount <= 0 then
    triggerCount = 0
    self:DisableInteraction()
    localActorId = nil
  end
end

function OnFocus(handType)
  interactionButton = self:AddInteractorButton()
  RefreshButtonText()
end

function OnLostFocus(handType)
  if interactionButton ~= nil then
    self:RemoveInteractorButton(interactionButton)
  end
  interactionButton = nil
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

function OnDisable()
  if interactionButton ~= nil then
    self:RemoveInteractorButton(interactionButton)
  end
  interactionButton = nil
  localActorId = nil
  triggerCount = 0
end
