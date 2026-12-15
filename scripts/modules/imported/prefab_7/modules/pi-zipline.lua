---@id 6e38f848-94c2-4c04-9b5e-df5a7e70994c
---@referenceName pi-zipline.lua
-- 控制滑索的靠近交互、坐乘对齐和自动滑行
---@start
---@var TriggerRangeScale:number=1
---@name 触发范围倍率
---@desc 基于初始触发范围等比放大可交互区域
---@range 1,10,0.1
---@group 交互
---@var enterSeatText:string="乘坐滑索"
---@name 上索文案
---@desc 滑索空闲时交互按钮显示的文字
---@group 交互
---@var exitSeatText:string="松开滑索"
---@name 离索文案
---@desc 本地玩家正在滑行时交互按钮显示的文字
---@group 交互
---@var busyText:string="复位中"
---@name 复位文案
---@desc 滑轮返回起点时按钮显示的文字
---@group 交互
---@var SlideDuration:number=5.2
---@name 滑行时间
---@desc 从高塔滑到低塔所需秒数
---@range 2,12,0.1
---@group 滑行
---@var ReturnDuration:number=2.2
---@name 复位时间
---@desc 玩家离开后滑轮返回起点所需秒数
---@range 0.5,8,0.1
---@group 滑行
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local RuntimeScope = require("official.core.runtime_scope")
local Trigger = require("official.interaction.trigger")

Trigger.applyRangeScale(self, TriggerRangeScale)

local runtimeScope, runtimeScopeReason = RuntimeScope.from(self)

local trolleyPath = "ZiplineRoot/TrolleyPivot"
local seatAnchorPath = "ZiplineRoot/TrolleyPivot/HarnessSeat/SeatAnchor"
local standUpAnchorPath = "ZiplineRoot/TrolleyPivot/StandUpAnchor"

local startPoint = UnityEngine.Vector3(0, 3.05, -3.8)
local controlPoint = UnityEngine.Vector3(0, 2.48, 0.1)
local endPoint = UnityEngine.Vector3(0, 1.75, 4.2)
local boardingPointRadius = 2.0

local STATE_READY = 0
local STATE_SLIDING = 1
local STATE_WAIT_EXIT = 2
local STATE_RETURNING = 3

local localActor = nil
local activeRider = nil
local currentPlayer = nil
local hasPassenger = false
local interactionButton = nil
local interactionEnabled = false
local trolleyTrans = nil
local seatTrans = nil
local standUpTrans = nil
local JoyStickControlMain = nil
local slideState = STATE_READY
local slideTimer = 0
local returnStartProgress = 1
local trolleyProgress = 0
local savedBoardOffset = nil
local savedBoardRotation = nil
local seatedActors = {}
local savedScale = {}
local ownershipPending = false

local function clamp01(value)
  if value < 0 then return 0 end
  if value > 1 then return 1 end
  return value
end

local function smoothStep(value)
  local t = clamp01(value)
  return t * t * (3 - 2 * t)
end

local function getCablePoint(t)
  local oneMinus = 1 - t
  local x = oneMinus * oneMinus * startPoint.x + 2 * oneMinus * t * controlPoint.x + t * t * endPoint.x
  local y = oneMinus * oneMinus * startPoint.y + 2 * oneMinus * t * controlPoint.y + t * t * endPoint.y
  local z = oneMinus * oneMinus * startPoint.z + 2 * oneMinus * t * controlPoint.z + t * t * endPoint.z
  return UnityEngine.Vector3(x, y, z)
end

local function moveTrolleyTo(progress)
  trolleyProgress = clamp01(progress)
  if trolleyTrans ~= nil then
    trolleyTrans.localPosition = getCablePoint(trolleyProgress)
  end
end

local function setButtonText(text)
  if interactionButton == nil then
    return
  end

  local label = interactionButton:GetComponentInChildren(typeof(UnityEngine.UI.Text))
  if label ~= nil then
    label.text = text
  end
end

local function getActorPosition(actor)
  if actor == nil then return nil end
  if actor.gameObject ~= nil and actor.gameObject.transform ~= nil then
    return actor.gameObject.transform.position
  end
  return actor.position
end

local function isActorAtBoardingPoint(actor)
  local actorPos = getActorPosition(actor)
  if actorPos == nil or self == nil or self.transform == nil then return false end
  local boardPos = self.transform:TransformPoint(startPoint)
  local dx = actorPos.x - boardPos.x
  local dz = actorPos.z - boardPos.z
  return dx * dx + dz * dz <= boardingPointRadius * boardingPointRadius
end

local refreshButtonText = nil

local function showInteractionButton()
  if not interactionEnabled then
    self:EnableInteraction()
    interactionEnabled = true
  end
  refreshButtonText()
end

local function hideInteractionButton()
  self:DisableInteraction()
  interactionEnabled = false
  if interactionButton ~= nil then
    self:RemoveInteractorButton(interactionButton)
    interactionButton = nil
  end
end

refreshButtonText = function()
  if slideState == STATE_RETURNING then
    setButtonText(busyText)
  elseif hasPassenger then
    setButtonText(exitSeatText)
  else
    setButtonText(enterSeatText)
  end
end

local function ensureOwnership(action)
  if action == nil then
    return
  end

  if not DouyinNetService.isNetworkSettled then
    return
  end

  if self:HasOwnership() then
    action()
    return
  end

  if ownershipPending then
    return
  end
  ownershipPending = true

  self:RequestOwnership(function(bSucceed)
    ownershipPending = false
    if bSucceed then
      action()
    end
  end)
end

function resolveSeatTrans()
  return seatTrans
end

local function setActorColliderEnabled(actor, enabled)
  if actor == nil or actor.gameObject == nil then return end
  local collider = actor.gameObject:GetComponent(typeof(UnityEngine.Collider))
  if collider ~= nil then
    collider.enabled = enabled
  end
end

local function alignActorHipsToSeat(actor, target)
  target = target or resolveSeatTrans()
  if actor == nil or target == nil then return end
  local trans = actor.gameObject.transform
  trans:SetParent(target)
  trans.localPosition = UnityEngine.Vector3.zero
  trans.localRotation = UnityEngine.Quaternion.identity

  local orig = savedScale[actor] or UnityEngine.Vector3.one
  local p = target.lossyScale
  trans.localScale = UnityEngine.Vector3(orig.x / p.x, orig.y / p.y, orig.z / p.z)

  local animator = actor.gameObject:GetComponentInChildren(typeof(UnityEngine.Animator))
  if animator == nil then return end
  local hips = animator:GetBoneTransform(UnityEngine.HumanBodyBones.Hips)
  if hips == nil then return end

  local hipsPos = hips.position
  local transPos = trans.position
  trans.position = UnityEngine.Vector3(
    transPos.x - (hipsPos.x - transPos.x),
    transPos.y - (hipsPos.y - transPos.y),
    transPos.z - (hipsPos.z - transPos.z)
  )
end

local function placeActorAtStandPoint(actor)
  if actor == nil then return end
  actor.gameObject.transform:SetParent(nil)
  if savedScale[actor] ~= nil then
    actor.gameObject.transform.localScale = savedScale[actor]
    savedScale[actor] = nil
  end
  if standUpTrans ~= nil then
    actor.position = standUpTrans.position
    actor.rotation = standUpTrans.rotation
  elseif savedBoardOffset ~= nil then
    actor.position = UnityEngine.Vector3(
      self.transform.position.x + savedBoardOffset.x,
      self.transform.position.y + savedBoardOffset.y,
      self.transform.position.z + savedBoardOffset.z
    )
    actor.rotation = savedBoardRotation
    savedBoardOffset = nil
    savedBoardRotation = nil
  else
    local right = self.transform.right
    actor.position = UnityEngine.Vector3(
      self.transform.position.x + right.x,
      self.transform.position.y,
      self.transform.position.z + right.z
    )
    actor.rotation = self.transform.rotation
  end
end

local function beginSlide(actor)
  activeRider = actor
  slideState = STATE_SLIDING
  slideTimer = 0
  moveTrolleyTo(0)
end

local function beginReturn()
  if slideState == STATE_RETURNING then
    return
  end
  activeRider = nil
  slideState = STATE_RETURNING
  slideTimer = 0
  returnStartProgress = trolleyProgress
  refreshButtonText()
end

function Start()
  if runtimeScope ~= nil then
    trolleyTrans = runtimeScope:FindTransform(trolleyPath)
    seatTrans = runtimeScope:FindTransform(seatAnchorPath)
    standUpTrans = runtimeScope:FindTransform(standUpAnchorPath)
  end

  moveTrolleyTo(0)

  JoyStickControlMain = CS.DouyinUIService.GetJoyStickControl(CS.UIType.MoveJoyStick)
  if JoyStickControlMain ~= nil then
    JoyStickControlMain:OnUIDrag(OnUIDragMainMoveUI)
  end
end

function Update()
  if slideState == STATE_SLIDING then
    slideTimer = slideTimer + Time.deltaTime
    local t = smoothStep(slideTimer / SlideDuration)
    moveTrolleyTo(t)
    if t >= 1 then
      slideState = STATE_WAIT_EXIT
      slideTimer = 0
      if currentPlayer ~= nil then
        currentPlayer:StandUp(self.gameObject)
      end
    end
  elseif slideState == STATE_RETURNING then
    slideTimer = slideTimer + Time.deltaTime
    local t = smoothStep(slideTimer / ReturnDuration)
    moveTrolleyTo(returnStartProgress * (1 - t))
    if t >= 1 then
      slideState = STATE_READY
      slideTimer = 0
      moveTrolleyTo(0)
      if localActor ~= nil and not hasPassenger and isActorAtBoardingPoint(localActor) then
        showInteractionButton()
      end
    end
  elseif slideState == STATE_READY and not hasPassenger then
    local player = CS.DouyinActorService.GetLocalActor()
    if player ~= nil and isActorAtBoardingPoint(player) then
      localActor = player
      showInteractionButton()
    elseif localActor ~= nil then
      localActor = nil
      hideInteractionButton()
    end
  end
end

function LateUpdate()
  for actor, target in pairs(seatedActors) do
    alignActorHipsToSeat(actor, target)
  end
end

function OnDisable()
  if JoyStickControlMain ~= nil then
    JoyStickControlMain:OffUIDrag(OnUIDragMainMoveUI)
  end
end

function OnActorTriggerEnter(actor)
  if actor == nil or not actor.isLocal then
    return
  end

  localActor = actor
  if hasPassenger and currentPlayer == actor then
    showInteractionButton()
  elseif slideState == STATE_READY and isActorAtBoardingPoint(actor) then
    showInteractionButton()
  else
    hideInteractionButton()
  end
end

function OnActorTriggerExit(actor)
  if actor == nil or not actor.isLocal then
    return
  end

  if currentPlayer ~= actor then
    localActor = nil
    hideInteractionButton()
  end
end

function OnFocus(handType)
  if not hasPassenger and (localActor == nil or slideState ~= STATE_READY or not isActorAtBoardingPoint(localActor)) then
    hideInteractionButton()
    return
  end
  if interactionButton == nil then
    interactionButton = self:AddInteractorButton()
  end
  refreshButtonText()
end

function OnInteractorButtonClick(index)
  if index ~= 1 or localActor == nil then
    return
  end

  if not hasPassenger and not isActorAtBoardingPoint(localActor) then
    localActor = nil
    hideInteractionButton()
    return
  end

  ensureOwnership(function()
    if hasPassenger then
      localActor:StandUp(self.gameObject)
    else
      if slideState ~= STATE_READY or seatTrans == nil then
        return
      end
      localActor:SitDown(self.gameObject)
    end
  end)
end

function OnLostFocus(handType)
  if interactionButton ~= nil then
    self:RemoveInteractorButton(interactionButton)
  end
  interactionButton = nil
end

function OnSeatEntered(actor, handType)
  if actor == nil then return end
  local target = resolveSeatTrans()
  if target == nil then
    setActorColliderEnabled(actor, true)
    if actor.isLocal then
      hasPassenger = false
      setButtonText(enterSeatText)
    end
    return
  end

  if actor.isLocal then
    local actorPos = actor.gameObject.transform.position
    local rootPos = self.transform.position
    savedBoardOffset = UnityEngine.Vector3(actorPos.x - rootPos.x, actorPos.y - rootPos.y, actorPos.z - rootPos.z)
    savedBoardRotation = actor.gameObject.transform.rotation
    hasPassenger = true
    currentPlayer = actor
    setButtonText(exitSeatText)
  end

  savedScale[actor] = actor.gameObject.transform.localScale
  alignActorHipsToSeat(actor, target)
  seatedActors[actor] = target
  setActorColliderEnabled(actor, false)
  beginSlide(actor)
end

function OnSeatExited(actor)
  if actor == nil then return end

  seatedActors[actor] = nil
  placeActorAtStandPoint(actor)
  setActorColliderEnabled(actor, true)

  if activeRider == actor or slideState == STATE_SLIDING or slideState == STATE_WAIT_EXIT then
    beginReturn()
  end

  if actor.isLocal then
    hasPassenger = false
    currentPlayer = nil
    localActor = nil
    hideInteractionButton()
  end
end

function OnUIDragMainMoveUI(eventData)
  local localPlayer = CS.DouyinActorService.GetLocalActor()
  if localPlayer == nil or currentPlayer ~= localPlayer then return end
  localPlayer:StandUp(self.gameObject)
end