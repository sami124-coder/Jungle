---@id 421bba5e-6b45-4861-ad0f-e55e200f63a5
---@referenceName adventurer-controller.lua
---@displayName 冒险家角色控制
---@start
---@var WalkSpeed:number=0.8
---@name 行走速度
---@desc 轻推移动输入时的移动速度，单位米/秒
---@var RunSpeed:number=1.65
---@name 奔跑速度
---@desc 移动输入达到阈值时的奔跑速度，单位米/秒
---@var SprintSpeed:number=2.4
---@name 冲刺速度
---@desc 按住 Q 键时的移动速度，单位米/秒
---@var RunThreshold:number=0.75
---@name 奔跑输入阈值
---@desc 移动输入强度超过该值时切换为奔跑状态
---@var JumpHeight:number=0.55
---@name 跳跃高度
---@desc 本地角色跳跃的最大高度，单位米
---@end

-- 让冒险家角色跟随本地玩家，并驱动待机/行走/奔跑/跳跃/下落/落地动画

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local Mathf = CS.UnityEngine.Mathf
local RendererType = typeof(CS.UnityEngine.Renderer)
local ColliderType = typeof(CS.UnityEngine.Collider)
local ActorService = CS.DouyinActorService
local InputService = CS.DouyinInputService
local Logger = require("official.core.logger")

local logger = Logger.create("adventurer")

-- 冲刺：按住 Q 进入，松开后平滑回到奔跑/行走
-- 这些状态先于 isSprintKeyHeld 声明，保证函数读到的是本脚本的局部变量而不是全局 nil
local SPRINT_MIN_INPUT = 0.2
local sprintHeld = false
local sprintKeyAvailable = true

-- Q 键冲刺输入：PC 端读取键盘；移动端/受限环境读取失败时自动降级为无冲刺
local function isSprintKeyHeld()
  if not sprintKeyAvailable then
    return false
  end
  local ok, pressed = pcall(function()
    return CS.UnityEngine.Input.GetKey(CS.UnityEngine.KeyCode.Q)
  end)
  if not ok then
    sprintKeyAvailable = false
    logger:warnOnce("sprint-key", "当前环境无法读取 Q 键，冲刺按键不可用")
    return false
  end
  return pressed == true
end

local LAND_TIME = 0.45
local SPEED_LERP = 6
local TURN_SPEED = 10
local JUMP_GRAVITY = 10
local MAX_STEP_DISTANCE = 2
local TURN_DURATION = 0.45
-- 移动输入方向在短时间内突变超过该角度时播放转身动作（W 保持时按 A/D 为 45°）
local TURN_TRIGGER_ANGLE = 35

-- 兼容不同 Lua 版本：5.1/5.2 使用 math.atan2，5.3+ 使用 math.atan(y, x)
local atan2 = math.atan2 or function(y, x)
  return math.atan(y, x)
end

local localActor = nil
local animator = nil
local currentClip = ""
local moveMag = 0
local landTimer = 0
local originalSpeed = nil

-- 本地视觉跳跃：平台 Actor 在当前房间（Pet 角色）不产生竖直位移，
-- 因此用模型竖直偏移 + 自建重力/落地判定表现跳跃，水平位移与碰撞仍由平台负责。
local jumping = false
local jumpVelocity = 0
local jumpElapsed = 0
local jumpRiseTime = 0
local jumpOffset = 0
local jumpJustStarted = false

-- modelYaw 按 Actor 的实际水平位移更新，保证角色朝向实际移动方向。
local modelYaw = 0
local hasLastPosition = false
local lastPositionX = 0
local lastPositionZ = 0

-- 转向动作与走跑滞回：避免方向突变和阈值附近来回切换
local turnTimer = 0
local isRunning = false
-- 输入方向突变检测：只比较摇杆/键盘输入本身的方向，
-- 避免相机旋转导致的“朝向-移动方向”差值反复触发转身动画。
local lastInputYaw = nil
local pendingTurn = nil

local onMoveStart = nil
local onMovePerform = nil
local onMoveCancel = nil
local onJumpInput = nil
local onJump = nil
local onGround = nil
local onActorLoaded = nil

-- 原生形象：SetVisible 在头像异步加载完成后可能被重新覆盖，
-- 因此同时记录并禁用原生渲染器，并在形象切换后重新隐藏。
local NATIVE_HIDE_CHECK_INTERVAL = 0.5
local nativeHideTimer = 0
local nativeRendererStates = {}
local nativeRendererCount = 0

local function hideNativeRenderers(actor)
  local gameObject = actor.gameObject
  if gameObject == nil then
    return
  end
  local renderers = gameObject:GetComponentsInChildren(RendererType, true)
  if renderers == nil then
    return
  end
  for index = 0, renderers.Length - 1 do
    local renderer = renderers[index]
    if renderer ~= nil then
      local record = nativeRendererStates[renderer]
      if record == nil then
        record = { enabled = renderer.enabled }
        nativeRendererStates[renderer] = record
        nativeRendererCount = nativeRendererCount + 1
      end
      if renderer.enabled then
        renderer.enabled = false
      end
    end
  end
end

local function ensureNativeHidden(actor)
  if actor == nil then
    return
  end
  -- SetVisible(false) 负责渲染对象；渲染器禁用兜底，覆盖头像异步替换的情况
  pcall(function()
    actor:SetVisible(false)
  end)
  hideNativeRenderers(actor)
end

local function restoreNativeVisible()
  for renderer, record in pairs(nativeRendererStates) do
    pcall(function()
      renderer.enabled = record.enabled
    end)
  end
  nativeRendererStates = {}
  nativeRendererCount = 0
end

-- 冒险家只是本地视觉替身，模型加载时自动附带的 MeshCollider 会与玩家胶囊体重叠，
-- 物理排斥会把角色横向挤开并带动相机抖动，因此禁用该视觉节点的碰撞体。
local function disableVisualColliders()
  local colliders = self.gameObject:GetComponentsInChildren(ColliderType, true)
  if colliders == nil then
    return
  end
  for index = 0, colliders.Length - 1 do
    local collider = colliders[index]
    if collider ~= nil and collider.enabled then
      collider.enabled = false
    end
  end
end

local function resolveAnimator()
  if animator ~= nil then
    return animator
  end

  local ok, ugcType = pcall(function()
    return typeof(CS.ModularAnim.Runtime.UGCAnimator)
  end)
  if ok and ugcType ~= nil then
    local ugc = self.gameObject:GetComponent(ugcType)
    if ugc ~= nil and ugc.enabled and ugc.Controller ~= nil then
      animator = ugc
      return animator
    end
  end

  local unityAnimator = self.gameObject:GetComponent(typeof(CS.UnityEngine.Animator))
  if unityAnimator ~= nil and unityAnimator.enabled and unityAnimator.runtimeAnimatorController ~= nil then
    animator = unityAnimator
  end
  return animator
end

local function playClip(name)
  if name == nil or name == "" then
    return false
  end
  if name == currentClip then
    return true
  end

  local player = resolveAnimator()
  if player == nil then
    logger:warnOnce("no-animator", "未找到可用的动画播放器")
    return false
  end

  -- UGCAnimator 单参数 Play 返回是否开始播放；Unity Animator 的 Play 无返回值，需查状态
  local ok, played = pcall(function()
    return player:Play(name)
  end)
  if ok and played == true then
    currentClip = name
    return true
  end

  if not ok then
    local fallbackOk, fallbackPlayed = pcall(function()
      local stateHash = UnityEngine.Animator.StringToHash(name)
      if not player:HasState(0, stateHash) then
        return false
      end
      player:Play(name, 0, 0.0)
      return true
    end)
    if fallbackOk and fallbackPlayed then
      currentClip = name
      return true
    end
  end

  logger:warnOnce("play-" .. name, "动画播放失败 " .. name)
  return false
end

local function resetJumpState()
  jumping = false
  jumpVelocity = 0
  jumpElapsed = 0
  jumpRiseTime = 0
  jumpOffset = 0
  jumpJustStarted = false
end

local function attachLocalActor(actor)
  if actor == nil or not actor.isLocal then
    return
  end
  if localActor == actor then
    return
  end
  if localActor ~= nil then
    -- 本地 Actor 重新生成时，先解除旧 Actor 的监听并恢复旧状态
    if onJump ~= nil then
      localActor.onJump:RemoveListener(onJump)
    end
    if onGround ~= nil then
      localActor.onFallingGround:RemoveListener(onGround)
    end
    if onActorLoaded ~= nil then
      localActor.onActorLoaded:RemoveListener(onActorLoaded)
    end
    restoreNativeVisible()
    if originalSpeed ~= nil then
      localActor.speed = originalSpeed
    end
    localActor:SetVisible(true)
  end

  localActor = actor
  originalSpeed = actor.speed
  resetJumpState()
  landTimer = 0
  turnTimer = 0
  isRunning = false
  sprintHeld = false
  lastInputYaw = nil
  pendingTurn = nil
  currentClip = ""
  nativeHideTimer = 0
  modelYaw = actor.rotation.eulerAngles.y
  local startPos = actor.position
  lastPositionX = startPos.x
  lastPositionZ = startPos.z
  hasLastPosition = true
  ensureNativeHidden(actor)
  if onJump ~= nil then
    actor.onJump:AddListener(onJump)
  end
  if onGround ~= nil then
    actor.onFallingGround:AddListener(onGround)
  end
  if onActorLoaded ~= nil then
    actor.onActorLoaded:AddListener(onActorLoaded)
  end
end

local function detachLocalActor()
  if localActor == nil then
    return
  end
  if onJump ~= nil then
    localActor.onJump:RemoveListener(onJump)
  end
  if onGround ~= nil then
    localActor.onFallingGround:RemoveListener(onGround)
  end
  if onActorLoaded ~= nil then
    localActor.onActorLoaded:RemoveListener(onActorLoaded)
  end
  restoreNativeVisible()
  if originalSpeed ~= nil then
    localActor.speed = originalSpeed
  end
  localActor:SetVisible(true)
  localActor = nil
  originalSpeed = nil
  resetJumpState()
  landTimer = 0
  hasLastPosition = false
  turnTimer = 0
  isRunning = false
  sprintHeld = false
  lastInputYaw = nil
  pendingTurn = nil
end

local function startJump()
  if localActor == nil or jumping then
    return
  end
  if landTimer > 0 or not localActor:IsGrounded() then
    return
  end
  local height = JumpHeight
  if height == nil or height <= 0 then
    height = 0.55
  end
  jumpVelocity = math.sqrt(2 * JUMP_GRAVITY * height)
  jumpRiseTime = jumpVelocity / JUMP_GRAVITY
  jumpElapsed = 0
  jumpOffset = 0
  jumping = true
  jumpJustStarted = true
  landTimer = 0
  turnTimer = 0
  playClip("Jump")
end

local function updateFacing(dt)
  local position = localActor.position
  if hasLastPosition then
    local dx = position.x - lastPositionX
    local dz = position.z - lastPositionZ
    local distance = math.sqrt(dx * dx + dz * dz)
    if distance > 0.01 then
      if distance >= MAX_STEP_DISTANCE then
        -- 传送/重生等大位移不参与转向
        modelYaw = localActor.rotation.eulerAngles.y
      else
        local targetYaw = atan2(dx, dz) * 180 / math.pi
        local alpha = 1 - math.exp(-TURN_SPEED * dt)
        if alpha > 1 then
          alpha = 1
        end
        modelYaw = Mathf.LerpAngle(modelYaw, targetYaw, alpha)
      end
    end
  end
  lastPositionX = position.x
  lastPositionZ = position.z
  hasLastPosition = true
end

function Start()
  onJumpInput = function()
    -- 平台跳跃输入入口（空格/跳跃按钮）；原生 Actor 无竖直跳跃能力时由脚本表现
    startJump()
  end

  onActorLoaded = function(actor)
    if localActor == nil then
      return
    end
    if actor ~= nil and actor ~= localActor then
      return
    end
    -- 头像异步替换后旧渲染器引用已失效，重新记录并隐藏新渲染器
    nativeRendererStates = {}
    nativeRendererCount = 0
    ensureNativeHidden(localActor)
  end

  onJump = function()
    -- 原生跳跃事件已触发时取消脚本竖直偏移，交给平台接地状态驱动动画
    resetJumpState()
    landTimer = 0
    turnTimer = 0
    playClip("Jump")
  end

  onGround = function()
    if localActor == nil then
      return
    end
    resetJumpState()
    if currentClip == "Fall" or currentClip == "Jump" then
      landTimer = LAND_TIME
      playClip("Land")
    end
  end

  onMoveStart = function()
  end
  onMovePerform = function(vec)
    if vec == nil then
      return
    end
    local magnitude = math.sqrt(vec.x * vec.x + vec.y * vec.y)
    if magnitude > 1 then
      magnitude = 1
    end
    moveMag = magnitude
    if magnitude > 0.2 then
      local inputYaw = atan2(vec.x, vec.y) * 180 / math.pi
      if lastInputYaw ~= nil then
        local inputDelta = Mathf.DeltaAngle(lastInputYaw, inputYaw)
        if math.abs(inputDelta) >= TURN_TRIGGER_ANGLE then
          pendingTurn = inputDelta > 0 and "TurnR" or "TurnL"
        end
      end
      lastInputYaw = inputYaw
    else
      lastInputYaw = nil
    end
  end
  onMoveCancel = function()
    moveMag = 0
    lastInputYaw = nil
    pendingTurn = nil
  end

  InputService.onMoveInputStart:AddListener(onMoveStart)
  InputService.onMoveInputPerform:AddListener(onMovePerform)
  InputService.onMoveInputCancel:AddListener(onMoveCancel)
  InputService.onJumpInputStart:AddListener(onJumpInput)

  disableVisualColliders()
  attachLocalActor(ActorService.GetLocalActor())
end

function OnActorSpawned(actor)
  attachLocalActor(actor)
end

function Update()
  if localActor == nil then
    attachLocalActor(ActorService.GetLocalActor())
    if localActor == nil then
      return
    end
  end

  local dt = Time.deltaTime
  local grounded = localActor:IsGrounded()
  sprintHeld = isSprintKeyHeld()
  if turnTimer > 0 then
    turnTimer = turnTimer - dt
    if turnTimer < 0 then
      turnTimer = 0
    end
  end

  -- 头像可能在运行时异步加载/切换，周期性复核原生渲染器是否仍隐藏
  nativeHideTimer = nativeHideTimer + dt
  if nativeHideTimer >= NATIVE_HIDE_CHECK_INTERVAL then
    nativeHideTimer = 0
    ensureNativeHidden(localActor)
    -- 模型网格异步加载后可能补上 MeshCollider，需要持续保持禁用
    disableVisualColliders()
  end

  if jumping and not grounded then
    -- 原生跳跃接管：取消本地竖直偏移，避免叠加
    resetJumpState()
  end

  if jumping then
    if jumpJustStarted then
      -- 起跳当帧先播放在地动作，下一帧开始推进竖直位移
      jumpJustStarted = false
      playClip("Jump")
    else
      jumpElapsed = jumpElapsed + dt
      local t = jumpElapsed
      jumpOffset = jumpVelocity * t - 0.5 * JUMP_GRAVITY * t * t
      local currentVelocity = jumpVelocity - JUMP_GRAVITY * t
      if jumpOffset <= 0 and currentVelocity < 0 then
        jumpOffset = 0
        jumping = false
        landTimer = LAND_TIME
        playClip("Land")
      elseif t < jumpRiseTime then
        playClip("Jump")
      else
        playClip("Fall")
      end
    end
  end

  if not jumping then
    if pendingTurn ~= nil then
      if turnTimer <= 0 and landTimer <= 0 and grounded and moveMag > 0.2 then
        turnTimer = TURN_DURATION
        playClip(pendingTurn)
      end
      pendingTurn = nil
    end
    if turnTimer > 0 then
      -- 转向动作播放期间保持当前片段，动作结束后自然接回走/跑
    elseif landTimer > 0 then
      landTimer = landTimer - dt
      if landTimer < 0 then
        landTimer = 0
      end
      playClip("Land")
    elseif not grounded then
      playClip("Fall")
    elseif moveMag > 0.05 then
      local sprinting = sprintHeld and moveMag >= SPRINT_MIN_INPUT
      if sprinting then
        isRunning = true
      elseif isRunning then
        if moveMag < RunThreshold - 0.15 then
          isRunning = false
        end
      elseif moveMag >= RunThreshold then
        isRunning = true
      end
      if sprinting then
        playClip("Sprint")
      elseif isRunning then
        playClip("Run")
      else
        playClip("Walk")
      end
    else
      isRunning = false
      playClip("Idle")
    end
  end

  if grounded then
    local targetSpeed = WalkSpeed
    if moveMag > 0.05 then
      if sprintHeld and moveMag >= SPRINT_MIN_INPUT then
        targetSpeed = SprintSpeed
      elseif isRunning then
        targetSpeed = RunSpeed
      end
    end
    localActor.speed = Mathf.Lerp(localActor.speed, targetSpeed, dt * SPEED_LERP)
  end

  updateFacing(dt)
end

function LateUpdate()
  if localActor == nil then
    return
  end
  local position = localActor.position
  self.transform.position = UnityEngine.Vector3(position.x, position.y + jumpOffset, position.z)
  self.transform.rotation = UnityEngine.Quaternion.Euler(0, modelYaw, 0)
end

function OnDestroy()
  if onMoveStart ~= nil then
    InputService.onMoveInputStart:RemoveListener(onMoveStart)
  end
  if onMovePerform ~= nil then
    InputService.onMoveInputPerform:RemoveListener(onMovePerform)
  end
  if onMoveCancel ~= nil then
    InputService.onMoveInputCancel:RemoveListener(onMoveCancel)
  end
  if onJumpInput ~= nil then
    InputService.onJumpInputStart:RemoveListener(onJumpInput)
  end
  onMoveStart = nil
  onMovePerform = nil
  onMoveCancel = nil
  onJumpInput = nil
  onActorLoaded = nil

  detachLocalActor()
  onJump = nil
  onGround = nil
end
