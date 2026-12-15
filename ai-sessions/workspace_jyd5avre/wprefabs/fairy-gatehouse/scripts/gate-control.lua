-- 控制城门双扇木门开合，并在本地玩家靠近时提供开门 / 关门按钮。
---@id c34a1d21-008a-4b81-952e-1d44d49133b6
---@referenceName gate-control.lua
---@displayName 城门开关
---@start
---@var DoorSwingSpeed:number=90
---@name 门扇开合速度
---@desc 门扇每秒转动的角度，默认约一秒多完成一次开合
---@group 城门
---@varSync isDoorOpen:bool=false
---@hidden
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local RuntimeScope = require("official.core.runtime_scope")
local Logger = require("official.core.logger")
local runtimeScope, runtimeScopeReason = RuntimeScope.from(self)
local logger = Logger.create("gate-control")

local LEFT_OPEN_ANGLE = -100
local RIGHT_OPEN_ANGLE = 100
local LEFT_CLOSED_ANGLE = 0
local RIGHT_CLOSED_ANGLE = 0
local ANGLE_EPSILON = 0.05

local leftPivot = nil
local rightPivot = nil
local interactorButton = nil
local localActorId = nil
local leftCurrent = LEFT_CLOSED_ANGLE
local rightCurrent = RIGHT_CLOSED_ANGLE
local leftTarget = LEFT_CLOSED_ANGLE
local rightTarget = RIGHT_CLOSED_ANGLE
local networkReady = false
local ownershipRequestPending = false

local function removeInteractorButton()
  if interactorButton == nil then
    return
  end
  self:RemoveInteractorButton(interactorButton)
  interactorButton = nil
end

local function refreshButtonText()
  if interactorButton == nil then
    return
  end
  local label = interactorButton:GetComponentInChildren(typeof(CS.UnityEngine.UI.Text), true)
  if label == nil then
    return
  end
  if isDoorOpen:GetValue() then
    label.text = "关门"
  else
    label.text = "开门"
  end
end

local function applyDoorState(open)
  leftTarget = open and LEFT_OPEN_ANGLE or LEFT_CLOSED_ANGLE
  rightTarget = open and RIGHT_OPEN_ANGLE or RIGHT_CLOSED_ANGLE
  refreshButtonText()
end

local function setDoorOpenFromAuthority()
  if not networkReady or not self:HasOwnership() then
    return false
  end
  isDoorOpen:SetValue(not isDoorOpen:GetValue())
  return true
end

function Start()
  if runtimeScope == nil then
    logger:warnOnce("scope-missing", "城门开合已关闭：无法取得资源作用域", runtimeScopeReason)
    return
  end

  leftPivot = runtimeScope:GetTransformByPath("LeftDoorPivot")
  rightPivot = runtimeScope:GetTransformByPath("RightDoorPivot")
  if leftPivot == nil or rightPivot == nil then
    leftPivot = nil
    rightPivot = nil
    logger:warnOnce("pivot-missing", "城门开合已关闭：未找到左右门轴节点")
    return
  end

  local initiallyOpen = networkReady and isDoorOpen:GetValue() or false
  leftCurrent = LEFT_CLOSED_ANGLE
  rightCurrent = RIGHT_CLOSED_ANGLE
  leftTarget = initiallyOpen and LEFT_OPEN_ANGLE or LEFT_CLOSED_ANGLE
  rightTarget = initiallyOpen and RIGHT_OPEN_ANGLE or RIGHT_CLOSED_ANGLE
  leftPivot.localEulerAngles = UnityEngine.Vector3(0, leftCurrent, 0)
  rightPivot.localEulerAngles = UnityEngine.Vector3(0, rightCurrent, 0)
end

function OnNetSpawned()
  if networkReady then
    return
  end
  networkReady = true
  isDoorOpen:OnValueChange(function(currentValue, _)
    applyDoorState(currentValue)
  end)
  applyDoorState(isDoorOpen:GetValue())
end

function Update()
  if leftPivot == nil or rightPivot == nil then
    return
  end

  local step = math.max(0, DoorSwingSpeed) * Time.deltaTime

  if math.abs(leftTarget - leftCurrent) > ANGLE_EPSILON then
    if leftCurrent < leftTarget then
      leftCurrent = math.min(leftCurrent + step, leftTarget)
    else
      leftCurrent = math.max(leftCurrent - step, leftTarget)
    end
    leftPivot.localEulerAngles = UnityEngine.Vector3(0, leftCurrent, 0)
  end

  if math.abs(rightTarget - rightCurrent) > ANGLE_EPSILON then
    if rightCurrent < rightTarget then
      rightCurrent = math.min(rightCurrent + step, rightTarget)
    else
      rightCurrent = math.max(rightCurrent - step, rightTarget)
    end
    rightPivot.localEulerAngles = UnityEngine.Vector3(0, rightCurrent, 0)
  end
end

function OnActorTriggerEnter(actor)
  if actor == nil or not actor.isLocal then
    return
  end
  if leftPivot == nil then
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
  ownershipRequestPending = false
  removeInteractorButton()
end

function OnFocus(handType)
  removeInteractorButton()
  interactorButton = self:AddInteractorButton()
  refreshButtonText()
end

function OnLostFocus(handType)
  removeInteractorButton()
end

function OnInteractorButtonClick(index)
  if index ~= 1 or localActorId == nil or ownershipRequestPending then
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
    setDoorOpenFromAuthority()
    return
  end

  ownershipRequestPending = true
  self:RequestOwnership(function(success)
    ownershipRequestPending = false
    if success then
      if not setDoorOpenFromAuthority() then
        logger:warnOnce("ownership-lost", "城门状态未写入：申请主权成功后主权已变化")
      end
    else
      logger:warnOnce("ownership-failed", "城门状态未写入：申请主权失败")
    end
  end)
end

function OnDisable()
  removeInteractorButton()
  localActorId = nil
  ownershipRequestPending = false
end
