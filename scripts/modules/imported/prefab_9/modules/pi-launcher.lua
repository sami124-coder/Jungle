---@id fc8bff54-79dc-4247-a802-ce58991e2aa1
---@referenceName tripo_node_1f5269a8-daf2-4fd6-8c84-a7701f89a6c2_LaunchInteractionAnchor_pi-launcher.lua
-- 炮台近距离【发射】按钮：蓄力后把本地角色从炮口沿炮管方向按预设弧线轨迹发射
---@start
---@var ButtonText:string="发射"
---@name 按钮文案
---@desc 玩家靠近炮台时显示的交互按钮文字
---@group 交互
---@var LaunchDelay:number=2.0
---@name 发射准备时长
---@desc 点击后角色隐藏锁定并等待炮台完成缩放蓄力的秒数；默认对应1秒缩小+1秒膨胀
---@range 0.1,4,0.1
---@group 发射
---@var LaunchDistance:number=35.0
---@name 发射距离
---@desc 角色从炮口沿炮管方向飞行的水平/前向距离（米）
---@range 1,100,1
---@group 发射
---@var LaunchTravelSeconds:number=1.1
---@name 飞行时长
---@desc 角色沿预设轨迹从炮口飞到落点的耗时，数值越小移动越快
---@range 0.1,3,0.05
---@group 发射
---@var LaunchArcHeight:number=4.0
---@name 轨迹抛物线高度
---@desc 预设飞行轨迹中段相对直线路径额外抬升的高度（米）
---@range 0,12,0.25
---@group 发射
---@var LaunchMuzzleOffset:number=0.15
---@name 炮口起点偏移
---@desc 从炮口沿炮管方向略微前移，避免角色出生点与炮口模型重叠
---@range 0,2,0.05
---@group 发射
---@varSync launchVisualSeq:int
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time

local localActor = nil
local interactionButton = nil
local ownershipPending = false
local motionScript = nil
local rootTransform = nil
local visualRootTransform = nil
local netSpawned = false
local launchVisualInitialized = false
local lastLaunchVisualSeq = 0

local launchState = "idle"
local activeActor = nil
local stateTimer = 0
local savedSpeed = nil
local hiddenRenderers = nil
local travelActorTransform = nil
local travelStartPosition = nil
local travelEndPosition = nil
local travelDirection = nil
local lastTrajectoryPosition = nil

local muzzleTargetPath = "tripo_node_1f5269a8-daf2-4fd6-8c84-a7701f89a6c2/MuzzleAnchor"

local function resolveModuleRootTransform()
  if self.transform ~= nil and self.transform.parent ~= nil and self.transform.parent.parent ~= nil then
    return self.transform.parent.parent
  end
  return self.transform
end

local function resolveVisualRootTransform()
  if self.transform ~= nil and self.transform.parent ~= nil then
    return self.transform.parent
  end
  return self.transform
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

local function normalizePath(path)
  if path == nil then return "" end
  local result = tostring(path)
  while string.sub(result, 1, 1) == "/" do
    result = string.sub(result, 2)
  end
  while string.sub(result, -1) == "/" do
    result = string.sub(result, 1, string.len(result) - 1)
  end
  return result
end

local function collectTransformPaths(parent, currentPath, entries)
  entries[#entries + 1] = { path = currentPath, transform = parent }
  for i = 0, parent.childCount - 1 do
    local child = parent:GetChild(i)
    if child ~= nil then
      local childPath = child.name
      if currentPath ~= "" then
        childPath = currentPath .. "/" .. child.name
      end
      collectTransformPaths(child, childPath, entries)
    end
  end
end

local function pathHasSuffix(path, suffix)
  if path == suffix then return true end
  local pathLen = string.len(path)
  local suffixLen = string.len(suffix)
  if suffixLen <= 0 or pathLen <= suffixLen then return false end
  if string.sub(path, pathLen - suffixLen + 1) ~= suffix then return false end
  return string.sub(path, pathLen - suffixLen, pathLen - suffixLen) == "/"
end

local function findUniquePathSuffix(entries, suffix)
  local found = nil
  local count = 0
  for i = 1, #entries do
    local entry = entries[i]
    if pathHasSuffix(entry.path, suffix) then
      found = entry.transform
      count = count + 1
    end
  end
  return found, count
end

local function findChild(parent, targetPath)
  if parent == nil or targetPath == nil then return nil end

  local entries = {}
  collectTransformPaths(parent, normalizePath(parent.name), entries)

  local lookupPath = normalizePath(targetPath)
  if lookupPath == "" then return parent end

  while lookupPath ~= "" do
    local found, count = findUniquePathSuffix(entries, lookupPath)
    if count == 1 then return found end
    if count > 1 then return nil end

    local slashIdx = string.find(lookupPath, "/", 1, true)
    if slashIdx == nil then break end
    lookupPath = string.sub(lookupPath, slashIdx + 1)
    lookupPath = normalizePath(lookupPath)
  end

  return nil
end

local function getActorTransform(actor)
  if actor == nil then
    return nil
  end
  if actor.transform ~= nil then
    return actor.transform
  end
  if actor.gameObject ~= nil then
    return actor.gameObject.transform
  end
  return nil
end

local function vectorMagnitude(v)
  if v == nil then
    return 0
  end
  return math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
end

local function normalizeVector(v, fallback)
  local mag = vectorMagnitude(v)
  if mag <= 0.001 then
    return fallback
  end
  return UnityEngine.Vector3(v.x / mag, v.y / mag, v.z / mag)
end

local function addVector(a, b)
  return UnityEngine.Vector3(a.x + b.x, a.y + b.y, a.z + b.z)
end

local function multiplyVector(v, scalar)
  return UnityEngine.Vector3(v.x * scalar, v.y * scalar, v.z * scalar)
end

local function subtractVector(a, b)
  return UnityEngine.Vector3(a.x - b.x, a.y - b.y, a.z - b.z)
end

local function lerpVector(a, b, t)
  return UnityEngine.Vector3(
    a.x + (b.x - a.x) * t,
    a.y + (b.y - a.y) * t,
    a.z + (b.z - a.z) * t
  )
end

local function clamp01(value)
  if value < 0 then return 0 end
  if value > 1 then return 1 end
  return value
end

local function smooth01(value)
  local t = clamp01(value)
  return t * t * (3 - 2 * t)
end

local function cacheMotionScript()
  local ownerObject = self.gameObject
  if rootTransform ~= nil then
    ownerObject = rootTransform.gameObject
  end
  if ownerObject == nil then
    return
  end

  local scriptComp = ownerObject:GetDouyinScript("ms-launch-scale.lua")
  if scriptComp ~= nil then
    motionScript = scriptComp.script
  end
end

local function safeGetLaunchVisualSeq()
  if launchVisualSeq == nil then
    return 0
  end

  local value = launchVisualSeq:GetValue()
  if value == nil then
    return 0
  end
  return tonumber(value) or 0
end

local function playSharedLaunchVisual()
  if rootTransform == nil then
    rootTransform = resolveModuleRootTransform()
  end
  if visualRootTransform == nil then
    visualRootTransform = resolveVisualRootTransform()
  end
  if motionScript == nil then
    cacheMotionScript()
  end
  if motionScript ~= nil and motionScript.PlayLaunchScale ~= nil then
    motionScript.PlayLaunchScale()
  end
end

local function publishLaunchVisual()
  if not netSpawned or launchVisualSeq == nil then
    playSharedLaunchVisual()
    return
  end

  local nextSeq = safeGetLaunchVisualSeq() + 1
  launchVisualSeq:SetValue(nextSeq)
end

local function getMuzzleTransform()
  if rootTransform == nil then
    return nil
  end

  local muzzle = findChild(rootTransform, muzzleTargetPath)
  if muzzle ~= nil then
    return muzzle
  end
  muzzle = findChild(rootTransform, "Anchors/MuzzleAnchor")
  if muzzle ~= nil then
    return muzzle
  end
  return findChild(rootTransform, "MuzzleAnchor")
end

local function resolveLaunchPose()
  if rootTransform == nil then
    rootTransform = resolveModuleRootTransform()
  end
  if visualRootTransform == nil then
    visualRootTransform = resolveVisualRootTransform()
  end

  local fallbackDirection = UnityEngine.Vector3(0, 0, 1)
  local poseRoot = visualRootTransform
  if poseRoot == nil then
    poseRoot = rootTransform
  end
  local origin = poseRoot.position
  local direction = poseRoot.forward
  local muzzle = getMuzzleTransform()

  if muzzle ~= nil then
    origin = muzzle.position
    direction = muzzle.forward
    local positionalDirection = nil
    if poseRoot ~= nil then
      positionalDirection = subtractVector(muzzle.position, poseRoot.position)
    end
    if vectorMagnitude(positionalDirection) > 0.05 and vectorMagnitude(direction) <= 0.001 then
      direction = positionalDirection
    end
  elseif poseRoot ~= nil then
    direction = poseRoot.forward
    origin = addVector(poseRoot.position, multiplyVector(direction, 0.6))
  end

  direction = normalizeVector(direction, fallbackDirection)
  return origin, direction
end

local function hideActor(actor)
  hiddenRenderers = {}
  if actor == nil or actor.gameObject == nil then
    return
  end

  local renderers = actor.gameObject:GetComponentsInChildren(typeof(UnityEngine.Renderer), true)
  if renderers == nil then
    return
  end

  for i = 0, renderers.Length - 1 do
    local renderer = renderers[i]
    if renderer ~= nil then
      hiddenRenderers[#hiddenRenderers + 1] = { renderer = renderer, enabled = renderer.enabled }
      renderer.enabled = false
    end
  end
end

local function restoreActorVisible()
  if hiddenRenderers == nil then
    return
  end

  for i = 1, #hiddenRenderers do
    local entry = hiddenRenderers[i]
    if entry ~= nil and entry.renderer ~= nil then
      entry.renderer.enabled = entry.enabled
    end
  end
  hiddenRenderers = nil
end

local function restrictActor(actor)
  savedSpeed = nil
  if actor ~= nil and actor.speed ~= nil then
    savedSpeed = actor.speed
    actor.speed = 0
  end
end

local function restoreActorMovement(actor)
  if actor ~= nil and savedSpeed ~= nil then
    actor.speed = savedSpeed
  end
  savedSpeed = nil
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

local function clearTravelCache()
  travelActorTransform = nil
  travelStartPosition = nil
  travelEndPosition = nil
  travelDirection = nil
  lastTrajectoryPosition = nil
end

local function faceActorAlongDirection(actorTransform, direction)
  if actorTransform == nil or direction == nil or vectorMagnitude(direction) <= 0.001 then
    return
  end

  actorTransform.rotation = UnityEngine.Quaternion.LookRotation(direction, UnityEngine.Vector3(0, 1, 0))
end

local function evaluateTrajectoryPosition(t)
  if travelStartPosition == nil or travelEndPosition == nil then
    return nil
  end

  local progress = smooth01(t)
  local basePosition = lerpVector(travelStartPosition, travelEndPosition, progress)
  local lift = math.sin(progress * math.pi) * math.max(0, LaunchArcHeight)
  return addVector(basePosition, UnityEngine.Vector3(0, lift, 0))
end

local function applyTrajectoryPosition(t)
  if travelActorTransform == nil then
    return
  end

  local position = evaluateTrajectoryPosition(t)
  if position == nil then
    return
  end

  travelActorTransform.position = position
  lastTrajectoryPosition = position
  if travelDirection ~= nil then
    faceActorAlongDirection(travelActorTransform, travelDirection)
  end
end

local function startFastMove(actor)
  if actor == nil then
    return false
  end

  local actorTransform = getActorTransform(actor)
  if actorTransform == nil then
    UnityEngine.Debug.LogWarning("[module-cannon-launcher] Actor Transform not found; fast launch movement could not start.")
    return false
  end

  restoreActorVisible()

  local origin, direction = resolveLaunchPose()
  if origin == nil then
    origin = actorTransform.position
  end
  direction = normalizeVector(direction, UnityEngine.Vector3(0, 0, 1))

  local startPosition = addVector(origin, multiplyVector(direction, math.max(0, LaunchMuzzleOffset)))
  local distance = math.max(0, LaunchDistance)
  local endPosition = addVector(startPosition, multiplyVector(direction, distance))

  actorTransform.position = startPosition
  faceActorAlongDirection(actorTransform, direction)
  travelActorTransform = actorTransform
  travelStartPosition = startPosition
  travelEndPosition = endPosition
  travelDirection = direction
  lastTrajectoryPosition = startPosition
  stateTimer = 0
  launchState = "travelling"
  applyTrajectoryPosition(0)

  return true
end

local function completeLaunch()
  if travelActorTransform ~= nil and travelEndPosition ~= nil then
    travelActorTransform.position = travelEndPosition
    if travelDirection ~= nil then
      faceActorAlongDirection(travelActorTransform, travelDirection)
    end
  end

  local actor = activeActor
  restoreActorVisible()
  restoreActorMovement(actor)

  activeActor = nil
  launchState = "idle"
  stateTimer = 0
  clearTravelCache()
  setButtonText(ButtonText)
end

local function finishPreparation()
  if not startFastMove(activeActor) then
    completeLaunch()
    return
  end

  if LaunchTravelSeconds <= 0.01 then
    completeLaunch()
  end
end

local function beginLaunch(actor)
  if launchState ~= "idle" or actor == nil then
    return
  end

  activeActor = actor
  stateTimer = 0
  launchState = "preparing"

  hideActor(actor)
  restrictActor(actor)
  setButtonText("发射中")
end

function OnNetSpawned()
  netSpawned = true
  if launchVisualSeq == nil then
    return
  end

  launchVisualSeq:OnValueChange(function(curVal, preVal)
    local current = tonumber(curVal)
    if current == nil then
      current = safeGetLaunchVisualSeq()
    end

    if not launchVisualInitialized then
      launchVisualInitialized = true
      lastLaunchVisualSeq = current
      return
    end

    if current == lastLaunchVisualSeq then
      return
    end

    lastLaunchVisualSeq = current
    playSharedLaunchVisual()
  end)

  if not launchVisualInitialized then
    launchVisualInitialized = true
    lastLaunchVisualSeq = safeGetLaunchVisualSeq()
  end
end

function Start()
  rootTransform = resolveModuleRootTransform()
  visualRootTransform = resolveVisualRootTransform()
  cacheMotionScript()
end

function Update()
  if launchState == "preparing" then
    stateTimer = stateTimer + Time.deltaTime
    if stateTimer >= LaunchDelay then
      finishPreparation()
    end
    return
  end

  if launchState == "travelling" then
    if travelActorTransform == nil or travelStartPosition == nil or travelEndPosition == nil then
      completeLaunch()
      return
    end

    stateTimer = stateTimer + Time.deltaTime
    local duration = math.max(0.01, LaunchTravelSeconds)
    local t = clamp01(stateTimer / duration)
    applyTrajectoryPosition(t)

    if t >= 1 then
      completeLaunch()
    end
  end
end

function LateUpdate()
  if launchState ~= "travelling" or travelActorTransform == nil or lastTrajectoryPosition == nil then
    return
  end

  travelActorTransform.position = lastTrajectoryPosition
  if travelDirection ~= nil then
    faceActorAlongDirection(travelActorTransform, travelDirection)
  end
end

function OnActorTriggerEnter(actor)
  if actor == nil or not actor.isLocal then
    return
  end

  localActor = actor
  self:EnableInteraction()
end

function OnActorTriggerExit(actor)
  if actor == nil or not actor.isLocal then
    return
  end

  if launchState == "idle" and actor == localActor then
    localActor = nil
  end
  self:DisableInteraction()
end

function OnFocus(handType)
  interactionButton = self:AddInteractorButton()
  if launchState == "idle" then
    setButtonText(ButtonText)
  else
    setButtonText("发射中")
  end
end

function OnInteractorButtonClick(index)
  if index ~= 1 or localActor == nil then
    return
  end

  ensureOwnership(function()
    publishLaunchVisual()
    beginLaunch(localActor)
  end)
end

function OnLostFocus(handType)
  if interactionButton ~= nil then
    self:RemoveInteractorButton(interactionButton)
  end
  interactionButton = nil
end

function OnDisable()
  restoreActorVisible()
  restoreActorMovement(activeActor)
  launchState = "idle"
  activeActor = nil
  stateTimer = 0
  clearTravelCache()
  interactionButton = nil
end