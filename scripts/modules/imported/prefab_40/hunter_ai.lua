---@id 090536a1-5bf4-4a34-bef6-ea44a09d5e9e
---@sourceScriptId 00211a05-c76c-4f69-b88c-8755329d8d77
---@referenceName hunter_ai.lua
-- The Hunter 的自主 AI：巡逻、发现、地面追逐、飞行追踪、俯冲与近战攻击
---@displayName 猎杀者AI
---@start
---@var DetectRange:number=30
---@name 警戒距离
---@desc 玩家进入该水平距离后开始锁定，单位米
---@group 感知
---@var LoseRange:number=50
---@name 脱离距离
---@desc 玩家拉开到该距离后放弃追击，单位米
---@group 感知
---@var PatrolRadius:number=40
---@name 巡逻半径
---@desc 以出生点为中心随机巡逻的范围，单位米
---@group 巡逻
---@var RunSpeed:number=6.8
---@name 奔跑速度
---@desc 地面追击速度，单位米/秒
---@group 移动
---@var FlySpeed:number=8
---@name 飞行速度
---@desc 空中追踪的水平速度，单位米/秒
---@group 移动
---@var MeleeRange:number=3.2
---@name 近战距离
---@desc 进入该距离后发动近战攻击，单位米
---@group 战斗
---@var MeleeDamage:number=18
---@name 近战伤害
---@group 战斗
---@var DiveDamage:number=28
---@name 俯冲伤害
---@group 战斗
---@var AttackCooldown:number=1.5
---@name 攻击冷却
---@desc 两次攻击之间至少间隔的秒数
---@group 战斗
---@var HitEffect:UnityEngine.GameObject=nil
---@name 命中特效
---@refFrom asset
---@assetCategory Effect
---@dataType Prefab
---@end

local UnityEngine = CS.UnityEngine
local Vector3 = UnityEngine.Vector3
local Quaternion = UnityEngine.Quaternion
local Time = UnityEngine.Time
local Physics = UnityEngine.Physics
local ActorService = CS.DouyinActorService
local Effect = require("official.effect.playback")
local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")
-- D8-A2 embedded engine-independent decision namespace.
local HunterDecision = {}

local DEFAULTS = {
  detectRange = 30,
  loseRange = 50,
  patrolRadius = 40,
  meleeRange = 3.2,
  attackCooldown = 1.5,
  searchDuration = 3.5,
  turnSpeed = 7,
  fovDegrees = 360,
  neighborCheckInterval = 0.25,
}

local VALID_STATES = {
  idle = true, patrol = true, detect = true, chase = true,
  fly = true, aerial = true, land = true, attack = true,
  search = true, ["return"] = true, defeated = true,
}

local registry = {}

local function finite(value)
  return type(value) == "number" and value == value
    and value ~= math.huge and value ~= -math.huge
end

local function nonNegative(value)
  return finite(value) and value >= 0
end

local function copyConfig(input)
  local config = {}
  for key, defaultValue in pairs(DEFAULTS) do
    local value = input ~= nil and input[key] or nil
    config[key] = value == nil and defaultValue or value
  end
  if not nonNegative(config.detectRange)
      or not nonNegative(config.loseRange)
      or config.loseRange < config.detectRange
      or not nonNegative(config.patrolRadius)
      or not nonNegative(config.meleeRange)
      or not nonNegative(config.attackCooldown)
      or not nonNegative(config.searchDuration)
      or not nonNegative(config.turnSpeed)
      or not finite(config.fovDegrees)
      or config.fovDegrees <= 0 or config.fovDegrees > 360
      or not nonNegative(config.neighborCheckInterval) then
    return nil
  end
  return config
end

local Context = {}
Context.__index = Context

function Context:register(id)
  if id == nil or registry[id] ~= nil then return false end
  registry[id] = self
  self.registryId = id
  return true
end

function Context:unregister()
  if self.registryId == nil or registry[self.registryId] ~= self then return false end
  registry[self.registryId] = nil
  self.registryId = nil
  return true
end

function Context:setDisabled(value)
  self.disabled = value == true
end

function Context:beginUpdate(token)
  if self.disabled or token == nil or token == self.lastUpdateToken then return false end
  self.lastUpdateToken = token
  self.movementClaimed = false
  self.attackClaimed = false
  return true
end

function Context:claimMovement()
  if self.disabled or self.movementClaimed then return false end
  self.movementClaimed = true
  return true
end

function Context:claimAttack()
  if self.disabled or self.attackClaimed then return false end
  self.attackClaimed = true
  return true
end

function Context:canDetect(targetValid, distance, verticalDifference, angleDegrees, visible)
  if self.disabled or targetValid ~= true or not finite(distance)
      or not finite(verticalDifference) or distance < 0 then return false end
  if distance > self.config.detectRange or math.abs(verticalDifference) >= 12 then return false end
  if visible == false then return false end
  if self.config.fovDegrees < 360 then
    if not finite(angleDegrees) or math.abs(angleDegrees) > self.config.fovDegrees * 0.5 then return false end
  end
  return true
end

function Context:shouldLoseTarget(targetValid, playerDead, distance)
  if targetValid ~= true or playerDead == true then return true end
  return not finite(distance) or distance > self.config.loseRange
end

function Context:acceptPatrolPoint(homeX, homeZ, x, z)
  if not finite(homeX) or not finite(homeZ) or not finite(x) or not finite(z) then return false end
  local dx, dz = x - homeX, z - homeZ
  if math.sqrt(dx * dx + dz * dz) > self.config.patrolRadius then return false end
  local key = string.format("%.4f:%.4f", x, z)
  if key == self.lastPatrolKey then return false end
  self.lastPatrolKey = key
  return true
end

function Context:canAttack(targetValid, distance, verticalDifference, currentTime, cooldownUntil)
  return not self.disabled and targetValid == true
    and finite(distance) and distance <= self.config.meleeRange
    and finite(verticalDifference) and math.abs(verticalDifference) < 2.4
    and finite(currentTime) and finite(cooldownUntil) and currentTime > cooldownUntil
end

function Context:searchExpired(currentTime, searchUntil)
  return finite(currentTime) and finite(searchUntil) and currentTime > searchUntil
end

function Context:canTransition(fromState, toState)
  return VALID_STATES[fromState] == true and VALID_STATES[toState] == true
end

function Context:shouldCheckNeighbors(currentTime)
  if not finite(currentTime) then return false end
  if self.lastNeighborCheck ~= nil
      and currentTime - self.lastNeighborCheck < self.config.neighborCheckInterval then return false end
  self.lastNeighborCheck = currentTime
  return true
end

function Context:getConfig()
  local result = {}
  for key, value in pairs(self.config) do result[key] = value end
  return result
end

function HunterDecision.create(config)
  local validated = copyConfig(config)
  if validated == nil then return nil, "invalid-config" end
  return setmetatable({
    config = validated,
    disabled = false,
    lastUpdateToken = nil,
    movementClaimed = false,
    attackClaimed = false,
    lastPatrolKey = nil,
    lastNeighborCheck = nil,
    registryId = nil,
  }, Context)
end

function HunterDecision.registrySize()
  local count = 0
  for _ in pairs(registry) do count = count + 1 end
  return count
end

HunterDecision.DEFAULTS = DEFAULTS
local logger = Logger.create("hunter-ai")

local WalkSpeed = 2.4
local SprintSpeed = 11.5
local DiveSpeed = 16
local MaxAltitude = 26
local FlyClimbSpeed = 5.5
local LandSpeed = 8
local AttackWindup = 0.35
local AttackHitTime = 0.45
local AttackDuration = 1.0
local SearchDuration = 3.5
local TurnSpeed = 7
local EnemyHeight = 1.4
-- 贴地与绕障参数：地面探测忽略自身/玩家碰撞体，只接纳参考高度附近的可行走表面
local GroundProbeUp = 3.0
local GroundProbeDown = 30
local StepUpHeight = 0.9
local FallSpeed = 10
local BlockProbeHeight = 1.1
local BlockProbeDistance = 1.6
local BlockNormalY = 0.65
local SteerHoldTime = 0.5
local SteerRetryTime = 0.25
local SteerFlipAfter = 1.2
local MeleeStandoff = 2.2
local FaceDeadband = 0.35

local runtimeScope = RuntimeScope.from(self)
local root = nil
local animator = nil
local hostScript = nil
local hostRetryAt = 0

local state = "idle"
local stateTime = 0
local animName = nil
local homePos = nil
local homeGroundY = 0
local groundY = 0
local lastKnownPos = nil
local patrolPoint = nil
local patrolWaitUntil = 0
local searchUntil = 0
local cooldownUntil = 0
local attackTimer = 0
local attackHitDone = false
local blockedCount = 0
local steerSign = 1
local steerUntil = 0
local steerCooldownUntil = 0
local steerFlipAt = 0
local steerDirX = 0
local steerDirZ = 0
local lastMoveX = 0
local lastMoveZ = 0
local selfObjectId = nil
local seenRespawnEpoch = -1
local maxSeenEpoch = -1
local lastReportAt = 0
local lastReportState = nil
local lastPosReportAt = 0
local decision = nil

local function now()
  return Time.time
end

local function horizDirTo(px, pz)
  local pos = root.position
  local dx = px - pos.x
  local dz = pz - pos.z
  local l = math.sqrt(dx * dx + dz * dz)
  if l < 0.001 then return 0, 0, 0 end
  return dx / l, dz / l, l
end

local function raycastHits(origin, dir, dist)
  local ok, hits = pcall(function()
    return Physics.RaycastAll(origin, dir, dist, 1)
  end)
  if not ok or hits == nil then return nil end
  return hits
end

local function instanceIdOf(transform)
  if transform == nil then return nil end
  local ok, id = pcall(function()
    return transform.gameObject:GetInstanceID()
  end)
  if ok then return id end
  return nil
end

-- transform 是否位于 ancestorId 对应的对象层级内
local function isUnder(transform, ancestorId)
  if transform == nil or ancestorId == nil then return false end
  local t = transform
  for _ = 1, 20 do
    if instanceIdOf(t) == ancestorId then return true end
    local ok, parent = pcall(function()
      return t.parent
    end)
    if not ok or parent == nil then return false end
    t = parent
  end
  return false
end

local function localActorTransform()
  local actor = ActorService.GetLocalActor()
  if actor == nil then return nil end
  local ok, t = pcall(function()
    return actor.gameObject.transform
  end)
  if ok then return t end
  return nil
end

-- 地面/阻挡探测必须排除角色自身和玩家碰撞体，否则会踩到自己的网格或玩家头顶
local function isExcludedCollider(collider)
  if collider == nil then return true end
  local ok, t = pcall(function()
    return collider.transform
  end)
  if not ok or t == nil then return true end
  if isUnder(t, selfObjectId) then return true end
  local playerTransform = localActorTransform()
  if playerTransform ~= nil and isUnder(t, instanceIdOf(playerTransform)) then return true end
  return false
end

-- 从 origin 向下找最高处、且不高于 refY + StepUpHeight 的可行走表面
local function highestGroundBelow(x, z, originY, refY)
  local hits = raycastHits(Vector3(x, originY, z), Vector3(0, -1, 0), GroundProbeDown)
  if hits == nil then return nil end
  local best = nil
  for i = 0, hits.Length - 1 do
    local h = hits[i]
    if h ~= nil and h.collider ~= nil and not h.collider.isTrigger and not isExcludedCollider(h.collider) then
      local y = h.point.y
      if y <= refY + StepUpHeight and (best == nil or y > best) then best = y end
    end
  end
  return best
end

-- 在地面探测参考高度，用于贴合地形（不含自身与玩家，不会爬上树干/岩石顶）
local function probeGround(x, z, refY)
  return highestGroundBelow(x, z, refY + GroundProbeUp, refY)
end

-- 逐帧限制高度变化：上台阶有限，下落有速度上限，避免贴地时瞬移弹跳
local function applyGroundY(targetY, dt)
  if targetY == nil then return groundY end
  local dy = targetY - groundY
  local maxDown = FallSpeed * dt
  if dy > StepUpHeight then dy = StepUpHeight end
  if dy < -maxDown then dy = -maxDown end
  groundY = groundY + dy
  return groundY
end

local function isBlocked(dirX, dirZ, dist)
  if dirX == 0 and dirZ == 0 then return false end
  local pos = root.position
  local origin = Vector3(pos.x, pos.y + BlockProbeHeight, pos.z)
  local hits = raycastHits(origin, Vector3(dirX, 0, dirZ), dist or BlockProbeDistance)
  if hits == nil then return false end
  for i = 0, hits.Length - 1 do
    local h = hits[i]
    if h ~= nil and h.collider ~= nil and not h.collider.isTrigger and h.distance > 0.05 then
      if not isExcludedCollider(h.collider) then
        local normal = h.normal
        -- 只把陡立面当作阻挡；可行走的坡面（法线朝上）不算阻挡，避免上坡时逐帧左右摆
        if math.abs(normal.y) < BlockNormalY then
          return true
        end
      end
    end
  end
  return false
end

local function getAnimator()
  if animator ~= nil then return animator end
  local ok, ugcType = pcall(function()
    return typeof(CS.ModularAnim.Runtime.UGCAnimator)
  end)
  if not ok or ugcType == nil then return nil end
  local found = nil
  local okGet, value = pcall(function()
    return root.gameObject:GetComponent(ugcType)
  end)
  if okGet then found = value end
  if found == nil then
    local okChild, childValue = pcall(function()
      return root.gameObject:GetComponentInChildren(ugcType)
    end)
    if okChild then found = childValue end
  end
  animator = found
  return animator
end

local function setAnim(name)
  if animName == name then return end
  local a = getAnimator()
  if a == nil then return end
  if a.enabled == false then return end
  if a.Controller == nil then return end
  local ok, played = pcall(function()
    return a:Play(name)
  end)
  if ok and played then
    animName = name
  end
end

local function host()
  if hostScript ~= nil then return hostScript end
  local t = now()
  if t < hostRetryAt then return nil end
  hostRetryAt = t + 1
  if runtimeScope == nil then return nil end
  hostScript = runtimeScope:GetRuntimeHostScript("player_combat.lua")
  return hostScript
end

local function report(stateName, distance)
  local t = now()
  if stateName == lastReportState and t - lastReportAt < 0.25 then return end
  local h = host()
  if h ~= nil and type(h.ReportHunterState) == "function" then
    h.ReportHunterState(stateName, distance)
  end
  lastReportState = stateName
  lastReportAt = t
end

local function playerDead()
  local h = host()
  if h ~= nil and type(h.IsPlayerDead) == "function" then
    return h.IsPlayerDead()
  end
  return false
end

-- 以较低频率上报世界坐标，供 HUD 小地图绘制猎杀者位置
local function reportPosition()
  local t = now()
  if t - lastPosReportAt < 0.1 then return end
  lastPosReportAt = t
  local h = host()
  if h ~= nil and type(h.ReportHunterPosition) == "function" then
    local pos = root.position
    h.ReportHunterPosition(pos.x, pos.y, pos.z)
  end
end

local function damagePlayer(damage, kind)
  local h = host()
  if h == nil or type(h.ApplyDamage) ~= "function" then return false end
  local pos = root.position
  return h.ApplyDamage(damage, pos, kind)
end

local function spawnHitEffect(x, y, z)
  if HitEffect == nil then return end
  pcall(function()
    Effect.spawn(self, HitEffect, Vector3(x, y, z), { scale = 1 })
  end)
end

local function faceDirection(dx, dz, vertical, dt)
  local flatLen = math.sqrt(dx * dx + dz * dz)
  if flatLen < 0.0001 then return end
  local vy = vertical or 0
  if vy > 0.75 then vy = 0.75 end
  if vy < -0.75 then vy = -0.75 end
  local look = Quaternion.LookRotation(Vector3(dx, vy, dz), Vector3(0, 1, 0))
  root.rotation = Quaternion.Slerp(root.rotation, look, math.min(1, TurnSpeed * dt))
end

local function faceToward(x, z, vertical, dt)
  local dx, dz, l = horizDirTo(x, z)
  -- 距离过近时方向噪声大，保持当前朝向，避免贴身时高频旋转
  if l ~= nil and l < FaceDeadband then return end
  faceDirection(dx, dz, vertical, dt)
end

-- 优先朝实际移动方向转身，绕障侧移时不会反复对着目标左右摆
local function faceMovement(dt, fallbackX, fallbackZ)
  if lastMoveX ~= 0 or lastMoveZ ~= 0 then
    faceDirection(lastMoveX, lastMoveZ, 0, dt)
  elseif fallbackX ~= nil then
    faceToward(fallbackX, fallbackZ, 0, dt)
  end
end

local function setState(nextState)
  if state == nextState then return end
  if decision ~= nil and not decision:canTransition(state, nextState) then return end
  state = nextState
  stateTime = 0
  if nextState == "attack" then
    attackTimer = 0
    attackHitDone = false
  elseif nextState == "search" then
    searchUntil = now() + SearchDuration
  elseif nextState == "patrol" then
    patrolPoint = nil
    patrolWaitUntil = 0
  end
end

local function choosePatrolPoint()
  for _ = 1, 4 do
    local angle = math.random() * math.pi * 2
    local radius = 6 + math.random() * PatrolRadius
    local x = homePos.x + math.cos(angle) * radius
    local z = homePos.z + math.sin(angle) * radius
    if decision == nil or decision:acceptPatrolPoint(homePos.x, homePos.z, x, z) then
      -- 巡逻点只用水平坐标；高度由逐帧地面探测决定，避免把树上/岩石顶当成目标高度
      return Vector3(x, homeGroundY, z)
    end
  end
  return nil
end

local function stepToward(targetX, targetZ, speed, dt)
  local dx, dz, dist = horizDirTo(targetX, targetZ)
  lastMoveX, lastMoveZ = 0, 0
  if dist < 0.05 then return 0 end
  if decision ~= nil and not decision:claimMovement() then return dist end
  local t = now()
  local dirX, dirZ = dx, dz
  local steering = t < steerUntil
  if steering then
    dirX, dirZ = steerDirX, steerDirZ
  elseif t >= steerCooldownUntil and isBlocked(dx, dz, BlockProbeDistance) then
    blockedCount = blockedCount + 1
    if t >= steerFlipAt then
      steerSign = -steerSign
      steerFlipAt = t + SteerFlipAfter
    end
    local side = steerSign
    steerDirX = -dz * side
    steerDirZ = dx * side
    steerUntil = t + SteerHoldTime
    steerCooldownUntil = t + SteerHoldTime + SteerRetryTime
    steering = true
    dirX, dirZ = steerDirX, steerDirZ
  end
  local stepLen = speed * dt
  if steering then stepLen = stepLen * 0.9 end
  local nx = root.position.x + dirX * stepLen
  local nz = root.position.z + dirZ * stepLen
  local gy = probeGround(nx, nz, groundY)
  local ny = applyGroundY(gy, dt)
  root.position = Vector3(nx, ny, nz)
  lastMoveX, lastMoveZ = dirX, dirZ
  return dist
end

-- 在空中朝目标点移动，考虑前方障碍时上抬或侧移
local function stepAir(targetX, targetY, targetZ, speed, dt)
  local pos = root.position
  local dx = targetX - pos.x
  local dz = targetZ - pos.z
  local flat = math.sqrt(dx * dx + dz * dz)
  if decision ~= nil and not decision:claimMovement() then return flat end
  local mx, mz = 0, 0
  if flat > 0.01 then
    mx = dx / flat
    mz = dz / flat
  end
  local nx = pos.x + mx * speed * dt
  local nz = pos.z + mz * speed * dt
  local ny = pos.y
  local verticalDiff = targetY - pos.y
  local climb = FlyClimbSpeed * dt
  if verticalDiff > climb then
    ny = pos.y + climb
  elseif verticalDiff < -climb then
    ny = pos.y - climb
  else
    ny = targetY
  end
  lastMoveX, lastMoveZ = mx, mz
  local t = now()
  if isBlocked(mx, mz, 2.2) then
    if t >= steerCooldownUntil then
      blockedCount = blockedCount + 1
      if t >= steerFlipAt then
        steerSign = -steerSign
        steerFlipAt = t + SteerFlipAfter
      end
      steerUntil = t + SteerHoldTime
      steerCooldownUntil = t + SteerHoldTime + SteerRetryTime
    end
    if t < steerUntil then
      local side = steerSign
      nx = pos.x + (-mz * side) * speed * dt
      nz = pos.z + (mx * side) * speed * dt
      lastMoveX, lastMoveZ = -mz * side, mx * side
    end
    ny = ny + 1.6 * dt
  end
  if ny > homeGroundY + MaxAltitude then ny = homeGroundY + MaxAltitude end
  root.position = Vector3(nx, ny, nz)
  return flat
end

local function inAttackCone(px, pz)
  local dx, dz, dist = horizDirTo(px, pz)
  if dist <= 0.01 then return true, dist end
  local f = root.forward
  local dot = f.x * dx + f.z * dz
  return dot > 0.15, dist
end

function Start()
  root = self.transform
  selfObjectId = instanceIdOf(root)
  homePos = root.position
  local gy = highestGroundBelow(homePos.x, homePos.z, homePos.y + 2.5, homePos.y + 2.5)
  groundY = gy or homePos.y
  homeGroundY = groundY
  root.position = Vector3(homePos.x, groundY, homePos.z)
  decision = HunterDecision.create({
    detectRange = DetectRange,
    loseRange = LoseRange,
    patrolRadius = PatrolRadius,
    meleeRange = MeleeRange,
    attackCooldown = AttackCooldown,
    searchDuration = SearchDuration,
    turnSpeed = TurnSpeed,
    fovDegrees = 360,
  })
  if decision ~= nil then decision:register(tostring(selfObjectId)) end
  getAnimator()
  setState("idle")
  setAnim("Idle")
  logger:info("猎杀者已就位", homePos.x, groundY, homePos.z)
  reportPosition()
end

function Update()
  if root == nil then return end
  if decision ~= nil and not decision:beginUpdate(now()) then return end
  local dt = Time.deltaTime
  if dt > 0.05 then dt = 0.05 end
  reportPosition()
  stateTime = stateTime + dt

  local target = ActorService.GetLocalActor()
  local dead = playerDead()

  local h = host()
  if h ~= nil and type(h.GetRespawnEpoch) == "function" then
    local epoch = h.GetRespawnEpoch()
    if epoch ~= seenRespawnEpoch then
      if seenRespawnEpoch >= 0 or epoch > 0 then
        -- 玩家重生：猎杀者回到巡逻起点
        root.position = Vector3(homePos.x, homeGroundY, homePos.z)
        groundY = homeGroundY
        cooldownUntil = 0
        animName = nil
        setState("patrol")
        setAnim("Idle")
      end
      seenRespawnEpoch = epoch
      maxSeenEpoch = epoch
    end
  end

  local hdist = 999
  local py = root.position.y
  if target ~= nil then
    local px, pz = target.position.x, target.position.z
    py = target.position.y
    local dx = px - root.position.x
    local dz = pz - root.position.z
    hdist = math.sqrt(dx * dx + dz * dz)
    if hdist <= DetectRange + 8 then
      lastKnownPos = Vector3(px, py, pz)
    end
  end

  if dead and state ~= "defeated" and state ~= "patrol" then
    setState("defeated")
  end

  if state == "idle" then
    setAnim("Idle")
    report("patrol", hdist)
    if stateTime > 0.8 then setState("patrol") end
    return
  end

  if state == "defeated" then
    setAnim("Idle")
    report("defeated", hdist)
    if stateTime > 1.5 then setState("patrol") end
    return
  end

  if state == "patrol" then
    report("patrol", hdist)
    if target ~= nil and not dead and (decision == nil
        or decision:canDetect(true, hdist, py - root.position.y, 0, true)) then
      setState("detect")
      return
    end
    local t = now()
    if patrolPoint == nil then
      if t < patrolWaitUntil then
        setAnim("Idle")
        return
      end
      patrolPoint = choosePatrolPoint()
      if patrolPoint == nil then
        setAnim("Idle")
        patrolWaitUntil = t + 0.8
        return
      end
    end
    local d = stepToward(patrolPoint.x, patrolPoint.z, WalkSpeed, dt)
    setAnim("Walk")
    faceMovement(dt, patrolPoint.x, patrolPoint.z)
    if d < 1.2 or blockedCount > 3 then
      blockedCount = 0
      patrolPoint = nil
      patrolWaitUntil = t + 0.8 + math.random() * 1.6
    end
    return
  end

  if state == "detect" then
    report("detect", hdist)
    setAnim("Idle")
    if target ~= nil then
      faceToward(target.position.x, target.position.z, 0, dt)
    end
    if stateTime > 0.5 then
      setState("chase")
      cooldownUntil = now() + 0.4
    end
    return
  end

  if state == "chase" then
    report("chase", hdist)
    if decision ~= nil and decision:shouldLoseTarget(target ~= nil, dead, hdist) then
      setState("search")
      return
    elseif decision == nil and (target == nil or dead or hdist > LoseRange) then
      setState("search")
      return
    end

    local highGround = py - groundY
    if highGround > 1.8 or blockedCount > 4 then
      blockedCount = 0
      cooldownUntil = now() + 0.5
      setState("fly")
      return
    end

    local speed = RunSpeed
    if hdist > 12 and now() > cooldownUntil then
      speed = SprintSpeed
      setAnim("Sprint")
    else
      setAnim("Run")
    end
    if hdist > MeleeStandoff then
      stepToward(target.position.x, target.position.z, speed, dt)
      faceMovement(dt, target.position.x, target.position.z)
    else
      lastMoveX, lastMoveZ = 0, 0
      faceToward(target.position.x, target.position.z, 0, dt)
    end

    if (decision ~= nil and decision:canAttack(true, hdist, py - root.position.y, now(), cooldownUntil))
        or (decision == nil and hdist <= MeleeRange and math.abs(py - root.position.y) < 2.4 and now() > cooldownUntil) then
      setState("attack")
    end
    return
  end

  if state == "fly" then
    report("fly", hdist)
    if target == nil or dead then
      setState("land")
      return
    end
    if hdist > LoseRange + 10 then
      setState("land")
      return
    end

    local desiredY = py + 3.2
    if desiredY > homeGroundY + MaxAltitude then desiredY = homeGroundY + MaxAltitude end
    local horizontal = stepAir(target.position.x, desiredY, target.position.z, FlySpeed, dt)

    if horizontal > 4 then
      local dx, dz = horizDirTo(target.position.x, target.position.z)
      faceDirection(dx, dz, -0.18, dt)
    else
      faceToward(target.position.x, target.position.z, -0.35, dt)
    end

    if horizontal > 0.6 then
      setAnim("Fly")
    else
      setAnim("Hover")
    end

    local above = root.position.y - py
    if horizontal < 12 and above > 2.6 then
      setState("aerial")
      return
    end
    -- 玩家站在高处时先爬升到可俯冲高度；长时间仍无法接近才落地，避免逐帧切换状态
    if horizontal <= MeleeRange * 1.4 and stateTime > 6 then
      setState("land")
      return
    end
    return
  end

  if state == "aerial" then
    report("aerial", hdist)
    setAnim("Dive")
    if target == nil then
      setState("land")
      return
    end
    local pos = root.position
    local dx = target.position.x - pos.x
    local dy = py - pos.y
    local dz = target.position.z - pos.z
    local full = math.sqrt(dx * dx + dy * dy + dz * dz)
    local step = DiveSpeed * dt
    if full <= step or full < 2.8 then
      root.position = Vector3(target.position.x, py + 1.2, target.position.z)
      if decision == nil or decision:claimAttack() then
        damagePlayer(DiveDamage, "dive")
      end
      spawnHitEffect(target.position.x, py + 0.4, target.position.z)
      cooldownUntil = now() + AttackCooldown
      groundY = probeGround(target.position.x, target.position.z, py) or py
      setState("land")
      return
    end
    root.position = Vector3(
      pos.x + dx / full * step,
      pos.y + dy / full * step,
      pos.z + dz / full * step
    )
    faceDirection(dx, dz, -0.55, dt)
    if stateTime > 2.6 then
      setState("land")
    end
    return
  end

  if state == "land" then
    report("land", hdist)
    setAnim("Land")
    local pos = root.position
    local dx, dz = 0, 0
    local nx, nz = pos.x, pos.z
    if target ~= nil then
      dx, dz = horizDirTo(target.position.x, target.position.z)
      nx = pos.x + dx * 1.6 * dt
      nz = pos.z + dz * 1.6 * dt
    end
    -- 以新位置下方的真实地面为目标，不用玩家高度，避免玩家跳跃时悬空
    local gy = probeGround(nx, nz, pos.y) or groundY
    local ny = pos.y - LandSpeed * dt
    if ny < gy then ny = gy end
    root.position = Vector3(nx, ny, nz)
    groundY = ny
    if target ~= nil then
      faceDirection(dx, dz, 0, dt)
    end
    if ny <= gy + 0.05 or stateTime > 3 then
      root.position = Vector3(nx, gy, nz)
      groundY = gy
      setState("chase")
    end
    return
  end

  if state == "attack" then
    report("attack", hdist)
    setAnim("Attack")
    attackTimer = attackTimer + dt
    if target ~= nil then
      faceToward(target.position.x, target.position.z, 0, dt)
    end
    if not attackHitDone and attackTimer >= AttackHitTime and target ~= nil then
      attackHitDone = true
      local okCone, dist = inAttackCone(target.position.x, target.position.z)
      if dist <= MeleeRange * 1.35 and okCone and math.abs(py - root.position.y) < 2.6 then
        if decision == nil or decision:claimAttack() then
          damagePlayer(MeleeDamage, "melee")
        end
        spawnHitEffect(
          (target.position.x + root.position.x) * 0.5,
          (py + root.position.y) * 0.5 + 0.9,
          (target.position.z + root.position.z) * 0.5
        )
      end
    end
    if attackTimer >= AttackDuration then
      cooldownUntil = now() + AttackCooldown
      setState("chase")
    end
    return
  end

  if state == "search" then
    report("search", hdist)
    if target ~= nil and not dead and hdist <= DetectRange then
      setState("detect")
      return
    end
    if lastKnownPos ~= nil then
      local d = stepToward(lastKnownPos.x, lastKnownPos.z, WalkSpeed * 1.4, dt)
      setAnim("Walk")
      faceMovement(dt, lastKnownPos.x, lastKnownPos.z)
      if d < 2.0 then
        lastKnownPos = nil
      end
    else
      setAnim("Idle")
    end
    if (decision ~= nil and decision:searchExpired(now(), searchUntil))
        or (decision == nil and now() > searchUntil) then
      setState("return")
    end
    return
  end

  if state == "return" then
    report("patrol", hdist)
    if target ~= nil and not dead and hdist <= DetectRange then
      setState("detect")
      return
    end
    local d = stepToward(homePos.x, homePos.z, WalkSpeed, dt)
    setAnim("Walk")
    faceMovement(dt, homePos.x, homePos.z)
    if d < 1.5 then
      setState("patrol")
      setAnim("Idle")
    end
    return
  end
end

function OnDisable()
  animName = nil
  if decision ~= nil then decision:setDisabled(true) end
end

function OnEnable()
  if decision ~= nil then decision:setDisabled(false) end
end

function OnDestroy()
  if decision ~= nil then
    decision:unregister()
    decision = nil
  end
end
