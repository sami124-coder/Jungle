---@id 0dc9ca1f-ea66-4484-8e6f-d13436422a56
---@sourceScriptId 56539fb2-7948-4938-b3a5-83ae063503b9
---@referenceName adventurer-control.lua
-- 让冒险家角色接管本地玩家：跟随玩家移动、按速度切换走路/跑步、处理跳跃与落地
---@displayName 冒险家角色控制
---@start
---@var WalkSpeed:number=1.55
---@name 走路速度
---@desc 与走路动画步幅匹配的移动速度（米/秒）；动画播放倍率为 2.5，改动过大仍会出现滑步
---@group 移动
---@var RunSpeed:number=3.3
---@name 跑步速度
---@desc 与跑步动画步幅匹配的移动速度（米/秒）；动画播放倍率为 2.85，改动过大仍会出现滑步
---@group 移动
---@var TurnSharpness:number=12
---@name 转向平滑
---@desc 数值越大转身越快，0 表示与玩家朝向完全同步
---@group 移动
---@var HeightOffset:number=0
---@name 高度校准
---@desc 角色贴地高度微调；出现悬空时调小，陷入地面时调大
---@group 校准
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local Vector3 = CS.UnityEngine.Vector3
local Quaternion = CS.UnityEngine.Quaternion
local DouyinActorService = CS.DouyinActorService
local DouyinInputService = CS.DouyinInputService
local Logger = require("official.core.logger")

local logger = Logger.create("adventurer")

-- 动作时长：与模型自带动作保持一致，用于判断单次动作何时结束
local JUMP_CLIP_DURATION = 0.95
local LAND_CLIP_DURATION = 0.5
local RETRY_INTERVAL = 0.5
local MOVE_EPSILON = 0.05
local RUN_INPUT_THRESHOLD = 0.95
local KEYBOARD_RUN_GRACE = 0.6
local SPEED_EPSILON = 0.001
-- Acceleration and braking in metres per second squared.
local SPEED_RAMP_UP = 8.0
local SPEED_RAMP_DOWN = 6.0
-- 内置形象资源可能晚于脚本加载，需要持续补隐藏，避免出现两个角色叠在一起
local HIDE_REFRESH_INTERVAL = 0.25
-- 平台原生跳跃不可用时的补偿：上升时间与高度与平台默认跳跃高度保持一致
local JUMP_REQUEST_GRACE = 0.15
local JUMP_RISE_TIME_MIN = 0.45
local JUMP_RISE_FRAME_SCALE = 2.4
local JUMP_FALLBACK_HEIGHT = 1.0

local actor = nil
local animator = nil
local baseActorSpeed = nil
local groundOffset = 0
local retryTimer = 0

local inputReady = false
local keyboardReady = false
local moveMagnitude = 0

local currentClip = nil
local state = "ground"
local jumpStartTime = 0
local landEndTime = 0
local landedFlag = false
local lastKeyboardMoveTime = -math.huge
local spaceWasDown = false
local jumpRequestedAt = nil
local fallbackJumpActive = false
local fallbackJumpStartTime = 0
local fallbackJumpGroundY = 0
local fallbackJumpRiseTime = JUMP_RISE_TIME_MIN
local visualColliders = {}
local nextHideRefresh = 0
local appliedSpeed = nil

-- 展示模型只负责跟随与播放动作，不能保留 GLB 自带的实体碰撞，否则会阻挡/推挤玩家
local function suppressVisualColliders()
  local ok, colliders = pcall(function()
    return self.gameObject:GetComponentsInChildren(typeof(UnityEngine.Collider), true)
  end)
  if not ok or colliders == nil then
    return
  end
  for index = 0, colliders.Length - 1 do
    local collider = colliders[index]
    if collider ~= nil and collider.enabled then
      visualColliders[#visualColliders + 1] = collider
      collider.enabled = false
    end
  end
end

local function restoreVisualColliders()
  for _, collider in ipairs(visualColliders) do
    if collider ~= nil then
      pcall(function()
        collider.enabled = true
      end)
    end
  end
  visualColliders = {}
end

-- 隐藏内置玩家形象：SetVisible 可能被之后加载的形象资源覆盖，因此同时直接关闭其渲染器
local function setActorRenderersEnabled(enabled)
  if actor == nil then
    return
  end
  local ok, renderers = pcall(function()
    return actor.gameObject:GetComponentsInChildren(typeof(UnityEngine.Renderer), true)
  end)
  if not ok or renderers == nil then
    return
  end
  for index = 0, renderers.Length - 1 do
    local renderer = renderers[index]
    if renderer ~= nil then
      pcall(function()
        renderer.enabled = enabled
      end)
    end
  end
end

local function hideLocalActor()
  if actor == nil then
    return
  end
  pcall(function()
    actor:SetVisible(false)
  end)
  setActorRenderersEnabled(false)
end

local function showLocalActor()
  if actor == nil then
    return
  end
  setActorRenderersEnabled(true)
  pcall(function()
    actor:SetVisible(true)
  end)
end

local function resolveAnimator()
  local ok, ugcType = pcall(function()
    return typeof(CS.ModularAnim.Runtime.UGCAnimator)
  end)
  if not ok or ugcType == nil then
    return nil
  end
  return self.gameObject:GetComponent(ugcType)
end

local function playClip(name)
  if animator == nil then
    return false
  end
  if currentClip == name then
    return true
  end
  local ok, played = pcall(function()
    return animator:Play(name)
  end)
  if not ok then
    logger:warnOnce("play-error-" .. name, "动画播放异常", name)
    return false
  end
  if played == false then
    logger:warnOnce("play-reject-" .. name, "动画状态不可用", name)
    return false
  end
  currentClip = name
  return true
end

local function shiftHeld()
  if not keyboardReady then
    return false
  end
  local ok, pressed = pcall(function()
    return UnityEngine.Input.GetKey(UnityEngine.KeyCode.LeftShift)
      or UnityEngine.Input.GetKey(UnityEngine.KeyCode.RightShift)
  end)
  return ok and pressed == true
end

local function keyboardMoveHeld()
  if not keyboardReady then
    return false
  end
  local ok, pressed = pcall(function()
    return UnityEngine.Input.GetKey(UnityEngine.KeyCode.W)
      or UnityEngine.Input.GetKey(UnityEngine.KeyCode.A)
      or UnityEngine.Input.GetKey(UnityEngine.KeyCode.S)
      or UnityEngine.Input.GetKey(UnityEngine.KeyCode.D)
  end)
  return ok and pressed == true
end

-- 电脑用 Shift 跑步；触屏把摇杆推到底跑步。识别到键盘移动时不把满摇杆当作跑步。
-- 松开键盘后输入监听可能晚一帧收到取消事件，用宽限期避免误触发一帧跑步。
local function wantsRun(now)
  if moveMagnitude < 0.1 then
    return false
  end
  if shiftHeld() then
    return true
  end
  if keyboardMoveHeld() then
    return false
  end
  if now - lastKeyboardMoveTime <= KEYBOARD_RUN_GRACE then
    return false
  end
  return moveMagnitude >= RUN_INPUT_THRESHOLD
end

-- Ramp the configured movement speed independently of frame rate.
local function applyMoveSpeed(run, deltaTime)
  if actor == nil then
    return
  end
  -- Existing instances serialize RunSpeed, so scale their configured base speed.
  local target = run and RunSpeed * (4.5 / 3.3) or WalkSpeed
  if target <= 0 then
    return
  end
  if appliedSpeed == nil then
    appliedSpeed = math.min(WalkSpeed, target)
  end
  if target >= appliedSpeed then
    appliedSpeed = math.min(target, appliedSpeed + SPEED_RAMP_UP * deltaTime)
  else
    local step = SPEED_RAMP_DOWN * deltaTime
    appliedSpeed = math.max(target, appliedSpeed - step)
  end
  if math.abs(actor.speed - appliedSpeed) > SPEED_EPSILON then
    actor.speed = appliedSpeed
  end
end

local function updateLocomotion(run, now)
  if actor == nil or animator == nil then
    return
  end
  local grounded = actor:IsGrounded()
  local velocity = actor.velocity
  local planarSpeed = math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z)

  -- 补偿跳跃上升阶段由脚本写入高度，此时地面检测可能仍短暂为 true，不能切回走/待机
  if fallbackJumpActive then
    return
  end

  if not grounded then
    if state == "ground" then
      -- 没有起跳却离开了地面（走下台阶、坠落）
      state = "air"
      playClip("Air")
    elseif state == "jump" and (now - jumpStartTime) >= JUMP_CLIP_DURATION then
      -- 起跳动作播完仍在空中，保持腾空循环
      playClip("Air")
    end
    return
  end

  if state == "jump" and not landedFlag and (now - jumpStartTime) < JUMP_CLIP_DURATION then
    -- 落地检测尚未上报时先保持起跳动作，避免瞬间闪回待机
    return
  end

  if landedFlag then
    landedFlag = false
    if state == "jump" or state == "air" then
      state = "land"
      landEndTime = now + LAND_CLIP_DURATION
      playClip("Land")
      return
    end
  end

  if state == "land" then
    if now < landEndTime then
      return
    end
    state = "ground"
    currentClip = nil
  end

  if planarSpeed > MOVE_EPSILON then
    if run then
      playClip("Run")
    else
      playClip("Walk")
    end
  else
    playClip("Idle")
  end
end

local function onActorJump()
  if actor == nil then
    return
  end
  state = "jump"
  jumpStartTime = Time.time
  landedFlag = false
  playClip("Jump")
end

local function onActorLanded()
  landedFlag = true
end

-- 形象切换/加载完成后重新隐藏，避免仔仔与冒险家同时出现
local function onActorLoaded()
  hideLocalActor()
end

-- 同时使用按下事件与按住采样，避免低帧率下按键落在两帧之间而漏掉起跳
local function spaceDown()
  if not keyboardReady then
    return false
  end
  local ok, down, downEvent = pcall(function()
    return UnityEngine.Input.GetKey(UnityEngine.KeyCode.Space),
      UnityEngine.Input.GetKeyDown(UnityEngine.KeyCode.Space)
  end)
  if not ok then
    return false
  end
  local pressed = downEvent == true or (down == true and not spaceWasDown)
  spaceWasDown = down == true
  return pressed
end

local function requestNativeJump()
  if actor == nil or jumpRequestedAt ~= nil then
    return
  end
  if not actor:IsGrounded() then
    return
  end
  jumpRequestedAt = Time.time
  pcall(function()
    actor:Jump()
  end)
end

local function startFallbackJump(now)
  local p = actor.position
  fallbackJumpGroundY = p.y
  fallbackJumpStartTime = now
  -- 低帧率下保证上升段跨多帧可见，正常帧率下使用自然起跳时长
  fallbackJumpRiseTime = math.max(JUMP_RISE_TIME_MIN, Time.deltaTime * JUMP_RISE_FRAME_SCALE)
  fallbackJumpActive = true
  jumpRequestedAt = nil
  state = "jump"
  jumpStartTime = now
  landedFlag = false
  playClip("Jump")
  logger:warnOnce("native-jump-fallback", "平台跳跃未生效，已启用脚本跳跃补偿")
end

local function updateJumpRequest(now)
  if jumpRequestedAt == nil then
    return
  end
  -- 原生 onJump 已上报，交给普通跳跃状态处理
  if state ~= "ground" then
    jumpRequestedAt = nil
    return
  end
  if now - jumpRequestedAt < JUMP_REQUEST_GRACE then
    return
  end
  jumpRequestedAt = nil
  if actor ~= nil and actor:IsGrounded() then
    startFallbackJump(now)
  end
end

-- 原生跳跃不可用时，按抛物线上升段写入 Actor 高度；停止写入后由平台重力自然落地
local function applyFallbackJumpHeight(now)
  if not fallbackJumpActive or actor == nil then
    return
  end
  local t = (now - fallbackJumpStartTime) / fallbackJumpRiseTime
  if t >= 1 then
    fallbackJumpActive = false
    return
  end
  if t < 0 then
    t = 0
  end
  local eased = 1 - (1 - t) * (1 - t)
  local p = actor.position
  actor.position = Vector3(p.x, fallbackJumpGroundY + JUMP_FALLBACK_HEIGHT * eased, p.z)
end

local function computeGroundOffset(a)
  local ok, offset = pcall(function()
    local collider = a.gameObject:GetComponent(typeof(UnityEngine.Collider))
    if collider == nil then
      return 0
    end
    return a.position.y - collider.bounds.min.y
  end)
  if ok and type(offset) == "number" and offset > -1 and offset < 2 then
    return offset
  end
  return 0
end

local function detachActor()
  if actor == nil then
    return
  end
  pcall(function()
    actor.onJump:RemoveListener(onActorJump)
    actor.onFallingGround:RemoveListener(onActorLanded)
    actor.onActorLoaded:RemoveListener(onActorLoaded)
  end)
  if baseActorSpeed ~= nil then
    actor.speed = baseActorSpeed
  end
  showLocalActor()
  actor = nil
  baseActorSpeed = nil
  appliedSpeed = nil
  currentClip = nil
  state = "ground"
  jumpRequestedAt = nil
  fallbackJumpActive = false
  lastKeyboardMoveTime = -math.huge
  spaceWasDown = false
end

local function attachActor(nextActor)
  if nextActor == nil or actor == nextActor then
    return
  end
  detachActor()
  actor = nextActor
  baseActorSpeed = nextActor.speed
  groundOffset = computeGroundOffset(nextActor)
  hideLocalActor()
  nextHideRefresh = 0
  appliedSpeed = nil
  pcall(function()
    nextActor.onJump:AddListener(onActorJump)
    nextActor.onFallingGround:AddListener(onActorLanded)
    nextActor.onActorLoaded:AddListener(onActorLoaded)
  end)
  if animator == nil then
    animator = resolveAnimator()
  end
  if animator == nil then
    logger:warnOnce("no-animator", "未找到角色动画组件，动作不会播放")
  end
  currentClip = nil
  state = "ground"
  landedFlag = false
  jumpRequestedAt = nil
  fallbackJumpActive = false
  lastKeyboardMoveTime = -math.huge
  spaceWasDown = false
  logger:info("冒险家已接管本地玩家")
end

local function onMoveInputStart()
end

local function onMoveInputPerform(vec)
  moveMagnitude = vec.magnitude
end

local function onMoveInputCancel()
  moveMagnitude = 0
end

function Start()
  local ok = pcall(function()
    return UnityEngine.Input.GetKey(UnityEngine.KeyCode.W)
  end)
  keyboardReady = ok

  suppressVisualColliders()

  DouyinInputService.onMoveInputStart:AddListener(onMoveInputStart)
  DouyinInputService.onMoveInputPerform:AddListener(onMoveInputPerform)
  DouyinInputService.onMoveInputCancel:AddListener(onMoveInputCancel)
  inputReady = true

  animator = resolveAnimator()
  local a = DouyinActorService.GetLocalActor()
  if a ~= nil then
    attachActor(a)
  else
    retryTimer = RETRY_INTERVAL
  end
end

function OnActorSpawned(spawnedActor)
  if spawnedActor ~= nil and spawnedActor.isLocal then
    attachActor(spawnedActor)
  end
end

function OnActorDespawned(despawnedActor)
  if despawnedActor ~= nil and despawnedActor == actor then
    detachActor()
    retryTimer = RETRY_INTERVAL
  end
end

function Update()
  if actor == nil then
    retryTimer = retryTimer - Time.deltaTime
    if retryTimer <= 0 then
      retryTimer = RETRY_INTERVAL
      local a = DouyinActorService.GetLocalActor()
      if a ~= nil then
        attachActor(a)
      end
    end
    return
  end

  local now = Time.time
  -- 持续压制内置形象：形象资源晚加载时 SetVisible 会失效，这里周期性补隐藏
  if now >= nextHideRefresh then
    nextHideRefresh = now + HIDE_REFRESH_INTERVAL
    hideLocalActor()
  end

  if spaceDown() then
    requestNativeJump()
  end

  updateJumpRequest(now)
  if keyboardMoveHeld() then
    lastKeyboardMoveTime = now
  end

  local run = wantsRun(now)
  applyMoveSpeed(run, Time.deltaTime)
  -- Follow attained speed through acceleration and braking.
  local runningGait = appliedSpeed > WalkSpeed + (currentClip == "Run" and 0.4 or 0.8)
  updateLocomotion(runningGait, now)
end

function LateUpdate()
  if actor == nil then
    return
  end
  local now = Time.time
  applyFallbackJumpHeight(now)
  local p = actor.position
  self.transform.position = Vector3(p.x, p.y - groundOffset + HeightOffset, p.z)

  local targetRotation = actor.rotation
  if TurnSharpness > 0 then
    local factor = 1 - math.exp(-TurnSharpness * Time.deltaTime)
    self.transform.rotation = Quaternion.Slerp(self.transform.rotation, targetRotation, factor)
  else
    self.transform.rotation = targetRotation
  end
end

function OnDestroy()
  if inputReady then
    DouyinInputService.onMoveInputStart:RemoveListener(onMoveInputStart)
    DouyinInputService.onMoveInputPerform:RemoveListener(onMoveInputPerform)
    DouyinInputService.onMoveInputCancel:RemoveListener(onMoveInputCancel)
    inputReady = false
  end
  detachActor()
  restoreVisualColliders()
end
