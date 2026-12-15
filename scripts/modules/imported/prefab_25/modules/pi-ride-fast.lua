---@id 7d938892-3aca-4c5f-9b7c-60552abff9af
---@referenceName pi-ride-fast.lua
-- 羽毛恐龙的靠近上骑、持续下骑按钮与高速地面奔跑控制
---@start
---@var TriggerRangeScale:number=1
---@name 触发范围倍率
---@desc 基于初始触发范围等比放大
---@group 交互
---@var enterSeatText:string="骑上"
---@name 上骑文案
---@desc 靠近恐龙时交互按钮显示的文字
---@group 交互
---@var exitSeatText:string="下骑"
---@name 下骑文案
---@desc 骑乘中右下角按钮显示的文字
---@group 交互
---@var topSpeed:number=13.5
---@name 最高奔跑速度
---@desc 恐龙向前疾跑时的最大水平速度
---@group 奔跑
---@var acceleration:number=24.0
---@name 起跑加速度
---@desc 按住前进时提升速度的快慢
---@group 奔跑
---@var braking:number=30.0
---@name 制动力
---@desc 反向输入时降低速度的快慢
---@group 奔跑
---@var turnSpeed:number=145.0
---@name 转向灵敏度
---@desc 左右输入控制恐龙转向的快慢
---@group 奔跑
---@var grip:number=0.88
---@name 抓地力
---@desc 数值越高越贴合前进方向，数值越低越容易甩尾
---@group 奔跑
---@var EnableMountedCamera:boolean=true
---@name 启用骑乘镜头
---@desc 骑乘时稍微抬高视角并增大视野，离座时恢复可读取的相机参数
---@group 镜头
---@var MountedCameraPitch:number=22.0
---@name 骑乘俯仰角
---@group 镜头
---@var MountedCameraFov:number=66.0
---@name 骑乘视野
---@group 镜头
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local Mathf = CS.UnityEngine.Mathf
local DouyinInputService = CS.DouyinInputService
local DouyinUIService = CS.DouyinUIService
local UIType = CS.UIType
local EventTrigger = CS.UnityEngine.EventSystems.EventTrigger
local EventTriggerType = CS.UnityEngine.EventSystems.EventTriggerType
local DouyinCameraService = CS.DouyinCameraService

local RuntimeScope = require("official.core.runtime_scope")
local Trigger = require("official.interaction.trigger")
local Logger = require("official.core.logger")

local logger = Logger.create("feather-dino")
local runtimeScope, runtimeScopeReason = RuntimeScope.from(self)
Trigger.applyRangeScale(self, TriggerRangeScale)

local seatAnchorPath = "model/SeatAnchor"
local standUpAnchorPath = "model/StandUpAnchor"
local seatTrans = nil
local standUpTrans = nil
local rb = nil

local localActor = nil
local currentPlayer = nil
local hasPassenger = false
local interactionButton = nil

local moveVec = UnityEngine.Vector2.zero
local onMoveInputStart = nil
local onMoveInputPerform = nil
local onMoveInputCancel = nil

local savedBoardOffset = nil
local savedBoardRotation = nil
local seatedActors = {}
local savedScale = {}

local dismountBtn = nil
local dismountTrigger = nil
local dismountClickHandler = nil

local previousPitch = nil
local previousFov = nil
local mountedCameraActive = false
local ownershipPending = false

local reverseSpeed = 5.0
local reverseAcceleration = 10.0
local accelerationCurve = 3.5
local coastingDrag = 7.0
local DEAD_ZONE = 0.1
local minHighSpeedSteerScale = 0.48
local sidewaysFriction = 7.0
local tiltSafetyStart = 14.0
local maxTiltAssistAngle = 25.0
local emergencyStabilityBrake = 16.0
local yawStability = 2.6
local pitchRollDamping = 8.0
local uprightAssist = 4.4
local tiltAssistStart = 4.0
local maxAngularVelocity = 4.5
local DEG_TO_RAD = math.pi / 180

local function v3(x, y, z)
  return UnityEngine.Vector3(x, y, z)
end

local function v3Scale(a, s)
  return UnityEngine.Vector3(a.x * s, a.y * s, a.z * s)
end

local function v3Add(a, b)
  return UnityEngine.Vector3(a.x + b.x, a.y + b.y, a.z + b.z)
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

local function setButtonText(text)
  if interactionButton == nil then
    return
  end

  local label = interactionButton:GetComponentInChildren(typeof(UnityEngine.UI.Text))
  if label ~= nil then
    label.text = text
  end
end

local function ClearTrigger(trigger)
  if trigger == nil then return end
  if trigger.triggers ~= nil then
    trigger.triggers:Clear()
  end
end

local function BindTrigger(btn, onDown, onUp)
  if btn == nil or btn.gameObject == nil then return nil end
  local trigger = btn.gameObject:GetComponent(typeof(EventTrigger))
  if trigger == nil then
    trigger = btn.gameObject:AddComponent(typeof(EventTrigger))
  end
  ClearTrigger(trigger)

  local entryDown = EventTrigger.Entry()
  entryDown.eventID = EventTriggerType.PointerDown
  entryDown.callback:AddListener(function(_) onDown() end)
  trigger.triggers:Add(entryDown)

  local entryUp = EventTrigger.Entry()
  entryUp.eventID = EventTriggerType.PointerUp
  entryUp.callback:AddListener(function(_) onUp() end)
  trigger.triggers:Add(entryUp)

  return trigger
end

local function SetButtonText(btn, text)
  if btn == nil then return end
  local label = btn:GetComponentInChildren(typeof(UnityEngine.UI.Text), true)
  if label ~= nil then
    label.gameObject:SetActive(true)
    label.text = text
  end
end

local function SetupActionButton(uiType, btnText, onDown, onUp)
  local btn = DouyinUIService.GetInteractionButton(uiType)
  if btn == nil then return nil, nil end
  btn.gameObject:SetActive(true)
  btn.transition = CS.UnityEngine.UI.Selectable.Transition.None
  if CS.ButtonTweenEffect ~= nil then
    local tween = btn.gameObject:GetComponentInChildren(typeof(CS.ButtonTweenEffect), true)
    if tween ~= nil then
      tween.enabled = false
    end
  end
  SetButtonText(btn, btnText)
  local trigger = BindTrigger(btn, onDown, onUp)
  return btn, trigger
end

local function HideButton(btn, trigger)
  if trigger ~= nil then ClearTrigger(trigger) end
  if btn ~= nil then btn.gameObject:SetActive(false) end
end

local function SetupClickActionButton(uiType, btnText, onClick)
  local btn, trigger = SetupActionButton(
    uiType, btnText,
    function() end,
    function() end
  )
  if btn == nil then return nil, nil, nil end
  btn.onClick:AddListener(onClick)
  return btn, trigger, onClick
end

local function HideClickActionButton(btn, trigger, onClick)
  if btn ~= nil and onClick ~= nil then
    btn.onClick:RemoveListener(onClick)
  end
  HideButton(btn, trigger)
end

local function HideDismountButton()
  HideClickActionButton(dismountBtn, dismountTrigger, dismountClickHandler)
  dismountBtn = nil
  dismountTrigger = nil
  dismountClickHandler = nil
end

local function ShowDismountButton()
  HideDismountButton()
  dismountBtn, dismountTrigger, dismountClickHandler = SetupClickActionButton(
    UIType.CustomMain,
    exitSeatText,
    function()
      if currentPlayer == nil then return end
      ensureOwnership(function()
        currentPlayer:StandUp(self.gameObject)
      end)
    end
  )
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
  if actor == nil or actor.gameObject == nil or target == nil then return end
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
    transPos.y - (hipsPos.y - transPos.y) + 0.08,
    transPos.z - (hipsPos.z - transPos.z)
  )
end

local function placeActorAtStandPoint(actor)
  if actor == nil or actor.gameObject == nil then return end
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

local function applyMountedCamera()
  if not EnableMountedCamera or DouyinCameraService == nil then return end
  previousPitch = DouyinCameraService.GetPitch()
  local camera = DouyinCameraService.GetCamera()
  if camera ~= nil then
    previousFov = camera.fieldOfView
    camera.fieldOfView = MountedCameraFov
  end
  DouyinCameraService.SetPitch(MountedCameraPitch)
  mountedCameraActive = true
end

local function restoreMountedCamera()
  if not mountedCameraActive or DouyinCameraService == nil then return end
  if previousPitch ~= nil then
    DouyinCameraService.SetPitch(previousPitch)
  end
  local camera = DouyinCameraService.GetCamera()
  if camera ~= nil and previousFov ~= nil then
    camera.fieldOfView = previousFov
  end
  previousPitch = nil
  previousFov = nil
  mountedCameraActive = false
end

local function resetDriveInput()
  moveVec = UnityEngine.Vector2.zero
end

function Start()
  if runtimeScope == nil then
    logger:warnOnce("scope", "RuntimeScope unavailable", runtimeScopeReason)
  else
    seatTrans = runtimeScope:FindTransform(seatAnchorPath)
    standUpTrans = runtimeScope:FindTransform(standUpAnchorPath)
    if seatTrans == nil then
      logger:warnOnce("seat", "SeatAnchor not found", seatAnchorPath)
    end
  end

  rb = self.gameObject:GetComponent(typeof(UnityEngine.Rigidbody))
  if rb == nil then
    logger:warnOnce("rigidbody", "Rigidbody not found; mounted movement disabled")
  end

  onMoveInputStart = function(vec)
    moveVec = vec
  end
  onMoveInputPerform = function(vec)
    moveVec = vec
  end
  onMoveInputCancel = function()
    moveVec = UnityEngine.Vector2.zero
  end

  if DouyinInputService ~= nil then
    DouyinInputService.onMoveInputStart:AddListener(onMoveInputStart)
    DouyinInputService.onMoveInputPerform:AddListener(onMoveInputPerform)
    DouyinInputService.onMoveInputCancel:AddListener(onMoveInputCancel)
  end
end

function OnActorTriggerEnter(actor)
  if actor == nil or not actor.isLocal then
    return
  end

  localActor = actor
  if not hasPassenger then
    self:EnableInteraction()
  end
end

function OnActorTriggerExit(actor)
  if actor == nil or not actor.isLocal then
    return
  end

  if not hasPassenger then
    self:DisableInteraction()
    localActor = nil
  end
end

function OnFocus(handType)
  interactionButton = self:AddInteractorButton()
  if hasPassenger then
    setButtonText(exitSeatText)
  else
    setButtonText(enterSeatText)
  end
end

function OnInteractorButtonClick(index)
  if index ~= 1 or localActor == nil then
    return
  end

  ensureOwnership(function()
    if hasPassenger then
      localActor:StandUp(self.gameObject)
    else
      if seatTrans == nil then
        logger:warnOnce("seat-click", "Cannot sit: SeatAnchor missing")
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
  if actor == nil or actor.gameObject == nil then return end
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
    currentPlayer = actor
    hasPassenger = true
    setButtonText(exitSeatText)
    self:DisableInteraction()
    ShowDismountButton()
    applyMountedCamera()
  end

  savedScale[actor] = actor.gameObject.transform.localScale
  alignActorHipsToSeat(actor, target)
  seatedActors[actor] = target
  setActorColliderEnabled(actor, false)
end

function OnSeatExited(actor)
  if actor == nil then return end

  seatedActors[actor] = nil
  placeActorAtStandPoint(actor)
  setActorColliderEnabled(actor, true)
  if actor.isLocal then
    hasPassenger = false
    currentPlayer = nil
    resetDriveInput()
    HideDismountButton()
    restoreMountedCamera()
    setButtonText(enterSeatText)
    if localActor ~= nil then
      self:EnableInteraction()
    end
  end
end

function LateUpdate()
  for actor, target in pairs(seatedActors) do
    alignActorHipsToSeat(actor, target)
  end
end

local function dampSidewaysSlip(horizontalVelocity, speedRatio, dt)
  if self == nil or self.transform == nil then
    return horizontalVelocity
  end

  local right = self.transform.right
  local lateralSpeed = UnityEngine.Vector3.Dot(horizontalVelocity, right)
  local dampingStrength = Mathf.Lerp(sidewaysFriction, sidewaysFriction * 1.35, speedRatio)
  local correction = lateralSpeed * Mathf.Clamp01(dampingStrength * dt)

  return UnityEngine.Vector3(
    horizontalVelocity.x - right.x * correction,
    0,
    horizontalVelocity.z - right.z * correction
  )
end

local function getTiltAngles()
  if self == nil or self.transform == nil then
    return 0, 0
  end

  local euler = self.transform.eulerAngles
  return Mathf.DeltaAngle(0, euler.x), Mathf.DeltaAngle(0, euler.z)
end

local function applyTiltSafetyBrake(horizontalVelocity, dt)
  local pitch, roll = getTiltAngles()
  local tiltMagnitude = Mathf.Max(Mathf.Abs(pitch), Mathf.Abs(roll))
  if tiltMagnitude <= tiltSafetyStart then
    return horizontalVelocity
  end

  local brakeRatio = Mathf.Clamp01((tiltMagnitude - tiltSafetyStart) / Mathf.Max(1.0, maxTiltAssistAngle - tiltSafetyStart))
  return UnityEngine.Vector3.MoveTowards(
    horizontalVelocity,
    UnityEngine.Vector3.zero,
    emergencyStabilityBrake * brakeRatio * dt
  )
end

local function stabilizeAngularMotion(body, turnInput, speedRatio, dt)
  if body == nil or self == nil or self.transform == nil then return end

  local localAngular = self.transform:InverseTransformDirection(body.angularVelocity)
  local pitch, roll = getTiltAngles()

  local pitchRollDampingT = Mathf.Clamp01(pitchRollDamping * dt)
  local yawDampingT = Mathf.Clamp01(yawStability * dt * (0.6 + speedRatio * 0.8))
  if math.abs(turnInput) > DEAD_ZONE then
    yawDampingT = yawDampingT * 0.35
  end

  local correctedX = Mathf.Lerp(localAngular.x, 0, pitchRollDampingT)
  local correctedY = Mathf.Lerp(localAngular.y, 0, yawDampingT)
  local correctedZ = Mathf.Lerp(localAngular.z, 0, pitchRollDampingT)

  local tiltMagnitude = Mathf.Max(Mathf.Abs(pitch), Mathf.Abs(roll))
  if tiltMagnitude > tiltAssistStart then
    local tiltRatio = Mathf.Clamp01((tiltMagnitude - tiltAssistStart) / Mathf.Max(1.0, maxTiltAssistAngle - tiltAssistStart))
    local assistT = Mathf.Clamp01(tiltRatio * dt * 4.0)
    correctedX = Mathf.Lerp(correctedX, -pitch * DEG_TO_RAD * uprightAssist, assistT)
    correctedZ = Mathf.Lerp(correctedZ, -roll * DEG_TO_RAD * uprightAssist, assistT)
  end

  local correctedWorld = self.transform:TransformDirection(UnityEngine.Vector3(correctedX, correctedY, correctedZ))
  body.angularVelocity = UnityEngine.Vector3.ClampMagnitude(correctedWorld, maxAngularVelocity)
end

function FixedUpdate()
  if rb == nil or moveVec == nil or not hasPassenger then return end
  if rb.isKinematic then return end
  if not DouyinNetService.isNetworkSettled or not self:HasOwnership() then return end

  local dt = Time.fixedDeltaTime
  local accelInput = 0
  if math.abs(moveVec.y) > DEAD_ZONE then
    accelInput = moveVec.y
  end
  local turnInput = 0
  if math.abs(moveVec.x) > DEAD_ZONE then
    turnInput = moveVec.x
  end

  local fwd = self.transform.forward
  local horizontalForward = UnityEngine.Vector3(fwd.x, 0, fwd.z)
  if horizontalForward.sqrMagnitude > 0.0001 then
    horizontalForward:Normalize()
  else
    return
  end

  local horizontalSpeed = UnityEngine.Vector3(rb.velocity.x, 0, rb.velocity.z).magnitude
  local speedRatio = 0
  if topSpeed > 0.0001 then
    speedRatio = Mathf.Clamp01(horizontalSpeed / topSpeed)
  end
  local steerScale = Mathf.Lerp(1.0, minHighSpeedSteerScale, speedRatio * speedRatio)
  local turningPower = turnInput * turnSpeed * dt * steerScale

  if math.abs(turnInput) > DEAD_ZONE then
    local turnAngle = UnityEngine.Quaternion.Euler(0, turningPower, 0)
    rb:MoveRotation(self.transform.rotation * turnAngle)
  end

  local localVel = self.transform:InverseTransformDirection(rb.velocity)
  local forwardVelSign = localVel.z
  local movingForward = forwardVelSign >= -0.05
  local accelForward = accelInput >= 0
  local maxSpd = movingForward and topSpeed or reverseSpeed
  local accelPower = accelForward and acceleration or reverseAcceleration

  local accelRampT = 0
  if maxSpd > 0.0001 then
    accelRampT = Mathf.Clamp01(horizontalSpeed / maxSpd)
  end
  local accelRamp = Mathf.Lerp(accelerationCurve, 1, accelRampT * accelRampT)
  local isBraking = (movingForward and accelInput < -0.01) or ((not movingForward) and accelInput > 0.01)
  local finalAccelPower = isBraking and braking or accelPower
  local finalAcceleration = finalAccelPower * accelRamp

  local targetHorizontalVelocity = UnityEngine.Vector3(rb.velocity.x, 0, rb.velocity.z)
  if not (horizontalSpeed >= maxSpd and not isBraking) then
    targetHorizontalVelocity = v3Add(targetHorizontalVelocity, v3Scale(horizontalForward, accelInput * finalAcceleration * dt))
  end

  if targetHorizontalVelocity.magnitude > maxSpd then
    targetHorizontalVelocity = UnityEngine.Vector3.ClampMagnitude(targetHorizontalVelocity, maxSpd)
  end

  if math.abs(accelInput) < 0.01 then
    targetHorizontalVelocity = UnityEngine.Vector3.MoveTowards(
      targetHorizontalVelocity,
      UnityEngine.Vector3.zero,
      coastingDrag * dt
    )
  end

  if math.abs(turnInput) > DEAD_ZONE and math.abs(forwardVelSign) > 0.1 then
    local dir = 1
    if forwardVelSign < -0.05 then dir = -1 end
    local steerAngle = turningPower * dir * grip
    local rot = UnityEngine.Quaternion.AngleAxis(steerAngle, UnityEngine.Vector3.up)
    targetHorizontalVelocity = rot * targetHorizontalVelocity
  end

  targetHorizontalVelocity = dampSidewaysSlip(targetHorizontalVelocity, speedRatio, dt)
  targetHorizontalVelocity = applyTiltSafetyBrake(targetHorizontalVelocity, dt)
  if targetHorizontalVelocity.magnitude > maxSpd then
    targetHorizontalVelocity = UnityEngine.Vector3.ClampMagnitude(targetHorizontalVelocity, maxSpd)
  end

  rb.velocity = UnityEngine.Vector3(targetHorizontalVelocity.x, rb.velocity.y, targetHorizontalVelocity.z)
  stabilizeAngularMotion(rb, turnInput, speedRatio, dt)
end

local function cleanupRuntimeUi()
  HideDismountButton()
  restoreMountedCamera()
end

function OnDisable()
  cleanupRuntimeUi()
end

function OnDestroy()
  if DouyinInputService ~= nil then
    if onMoveInputStart ~= nil then
      DouyinInputService.onMoveInputStart:RemoveListener(onMoveInputStart)
    end
    if onMoveInputPerform ~= nil then
      DouyinInputService.onMoveInputPerform:RemoveListener(onMoveInputPerform)
    end
    if onMoveInputCancel ~= nil then
      DouyinInputService.onMoveInputCancel:RemoveListener(onMoveInputCancel)
    end
  end
  cleanupRuntimeUi()
end