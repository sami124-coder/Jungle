---@id 2029b793-7730-4bb7-b66a-4fa88a42983b
---@sourceScriptId 75a853ab-2564-426b-bf15-07e4d5191036
---@referenceName player_combat.lua
-- 维护玩家生命值、受击、死亡与重生，并向 HUD 与敌人提供状态查询
---@displayName 玩家战斗与重生
---@start
---@var MaxHealth:number=100
---@name 最大生命值
---@desc 玩家初始与重生后的生命值
---@group 战斗
---@var RespawnDelay:number=3
---@name 重生倒计时
---@desc 死亡后等待多少秒自动重生，单位秒
---@group 重生
---@var HitInvulnerability:number=0.6
---@name 受击无敌时间
---@desc 两次受击之间至少间隔的秒数，避免同一动作连续扣血
---@group 战斗
---@end

local UnityEngine = CS.UnityEngine
local Vector3 = UnityEngine.Vector3
local Time = UnityEngine.Time
local Physics = UnityEngine.Physics
local ActorService = CS.DouyinActorService
local Logger = require("official.core.logger")
local logger = Logger.create("player-combat")

local hp = MaxHealth
local dead = false
local deadAt = 0
local hurtUntil = 0
local hurtPulseUntil = 0
local spawnPos = nil
local spawnRot = nil
local respawnEpoch = 0
local hunterState = "patrol"
local hunterDistance = 999
local hunterX = 0
local hunterY = 0
local hunterZ = 55
local hunterPosSeenAt = -999
local escapedUntil = 0
local respawnHintUntil = 0
local wasHostile = false
local actorLookupAt = 0
local healthProvider = nil

local function getActor()
  local now = Time.time
  if now - actorLookupAt < 1 then
    return nil
  end
  actorLookupAt = now
  return ActorService.GetLocalActor()
end

-- 药水系统只通过这个适配器读写生命值；真实状态仍由本脚本唯一持有。
local function publishHealthProvider()
  if healthProvider == nil then
    healthProvider = {
      get = function()
        return hp
      end,
      getMax = function()
        return MaxHealth
      end,
      set = function(_, value)
        if dead then return hp end
        local nextHp = tonumber(value)
        if nextHp == nil then return hp end
        hp = math.max(0, math.min(MaxHealth, nextHp))
        return hp
      end,
      heal = function(_, fraction)
        if dead then return 0 end
        local ratio = tonumber(fraction) or 0
        if ratio <= 0 then return 0 end
        local before = hp
        hp = math.min(MaxHealth, hp + MaxHealth * ratio)
        return hp - before
      end,
      isDead = function()
        return dead
      end,
    }
  end

  _G.JungleCombatHealth = healthProvider
  local potions = _G.JunglePotions
  if type(potions) == "table" and type(potions.Health) == "table" then
    potions.Health.provider = healthProvider
  end
end

-- 出生/重生落点：读取原始地图 terrain 的实际高度，避免在脚下留下落差
local GroundProbeUp = 4
local GroundProbeDown = 40

local function terrainHeightAt(actor, pos)
  local hits = Physics.RaycastAll(
    Vector3(pos.x, pos.y + GroundProbeUp, pos.z),
    Vector3(0, -1, 0),
    GroundProbeDown,
    1
  )
  if hits == nil then return nil end
  local best = nil
  for i = 0, hits.Length - 1 do
    local hit = hits[i]
    if hit ~= nil and hit.collider ~= nil and not hit.collider.isTrigger
      and hit.collider.gameObject.name == "terrain" then
      local y = hit.point.y
      if best == nil or y > best then best = y end
    end
  end
  return best
end

-- Actor.position 与角色胶囊底部的差值；吸附地面时保留该偏移
local function footOffset(actor)
  local colliders = actor.gameObject:GetComponentsInChildren(typeof(UnityEngine.Collider), true)
  if colliders == nil then return 0 end
  local minY = nil
  for i = 0, colliders.Length - 1 do
    local collider = colliders[i]
    if collider ~= nil and collider.enabled and not collider.isTrigger then
      local bounds = collider.bounds
      if minY == nil or bounds.min.y < minY then minY = bounds.min.y end
    end
  end
  if minY == nil then return 0 end
  return actor.position.y - minY
end

local function captureSpawn(actor)
  if actor == nil then return end
  local pos = actor.position
  local groundY = terrainHeightAt(actor, pos)
  if groundY ~= nil then
    spawnPos = Vector3(pos.x, groundY + footOffset(actor), pos.z)
  else
    spawnPos = pos
  end
  spawnRot = actor.rotation
end

local function hostiles(state)
  return state == "detect" or state == "chase" or state == "fly"
    or state == "aerial" or state == "attack" or state == "land"
end

local stateLabel = {
  patrol = "巡逻",
  detect = "警戒",
  chase = "高速追逐",
  fly = "飞行追踪",
  aerial = "空中俯冲",
  attack = "近战攻击",
  land = "降落",
  search = "搜寻目标",
  ["return"] = "返回领地",
  idle = "待机",
  defeated = "目标已击倒",
}

local function respawnPlayer()
  local actor = ActorService.GetLocalActor()
  if actor == nil then
    return false
  end
  if spawnPos == nil then
    captureSpawn(actor)
    if spawnPos == nil then return false end
  end
  hp = MaxHealth
  dead = false
  hurtUntil = Time.time + 1.0
  hurtPulseUntil = 0
  respawnEpoch = respawnEpoch + 1
  hunterState = "patrol"
  hunterDistance = 999
  hunterPosSeenAt = -999
  wasHostile = false
  respawnHintUntil = Time.time + 5
  actor:Teleport(spawnPos, spawnRot)
  logger:info("玩家已重生")
  return true
end

function Start()
  hp = MaxHealth
  publishHealthProvider()
  local actor = ActorService.GetLocalActor()
  captureSpawn(actor)
  if actor ~= nil and spawnPos ~= nil then
    -- 平台初始位置可能高于地形；先落到已验证的出生落点，避免开局下坠
    actor:Teleport(spawnPos, spawnRot)
  end
  logger:info("玩家战斗状态就绪")
end

function Update()
  local now = Time.time
  local actor = ActorService.GetLocalActor()

  if actor ~= nil and spawnPos == nil then
    captureSpawn(actor)
    if spawnPos ~= nil then
      actor:Teleport(spawnPos, spawnRot)
    end
  end

  if dead then
    if now - deadAt >= RespawnDelay then
      respawnPlayer()
    end
    return
  end

  -- 掉出地形时按重生处理，避免玩家永久坠落
  if actor ~= nil and actor.position.y < -25 then
    logger:warnOnce("player-fell", "玩家掉出地形，执行重生")
    hp = 0
    dead = true
    deadAt = now
    respawnPlayer()
  end
end

-- 敌人调用：对玩家造成伤害，返回是否真正生效
function ApplyDamage(damage, sourcePosition, attackKind)
  local now = Time.time
  if dead or damage == nil or damage <= 0 then
    return false
  end
  if now < hurtUntil then
    return false
  end
  hp = hp - damage
  if hp < 0 then hp = 0 end
  hurtUntil = now + HitInvulnerability
  hurtPulseUntil = now + 0.35
  if hp <= 0 then
    hp = 0
    dead = true
    deadAt = now
    hunterState = "defeated"
    logger:info("玩家被击败", attackKind or "")
  end
  return true
end

function IsPlayerDead()
  return dead
end

function GetRespawnEpoch()
  return respawnEpoch
end

function GetHealth()
  return hp, MaxHealth
end

-- 敌人每帧或状态切换时报告自身状态，供 HUD 显示
function ReportHunterState(state, distance)
  if type(state) ~= "string" then return end
  hunterState = state
  if distance ~= nil then hunterDistance = distance end
  local now = Time.time
  local hostileNow = hostiles(state)
  if wasHostile and (state == "patrol" or state == "return") and not dead then
    escapedUntil = now + 4
  end
  wasHostile = hostileNow
end

-- 敌人每帧上报世界坐标，供小地图显示
function ReportHunterPosition(x, y, z)
  if type(x) ~= "number" or type(z) ~= "number" then return end
  hunterX = x
  hunterZ = z
  if type(y) == "number" then hunterY = y end
  hunterPosSeenAt = Time.time
end

local function alertText(now)
  if dead then return "已倒下" end
  if now < escapedUntil then return "已脱离" end
  if hunterState == "search" then return "搜寻中" end
  if hostiles(hunterState) then return "已发现你" end
  return "安全"
end

local function hintText(now)
  if dead then return "正在重生" end
  if now < respawnHintUntil then return "你已重生，猎杀者已返回巡逻" end
  if now < escapedUntil then return "已脱离追击，猎杀者正在搜寻" end
  if hostiles(hunterState) then return "猎杀者正在追击，保持距离" end
  return "猎杀者正在场地中巡逻"
end

-- 0 = 安全，1 = 搜寻，2 = 已发现/追击
local function threatLevel()
  if dead then return 0 end
  if hunterState == "search" then return 1 end
  if hostiles(hunterState) then return 2 end
  return 0
end

-- HUD 调用：读取一份展示快照
function GetHudState()
  local now = Time.time
  local hurt = 0
  if now < hurtPulseUntil then
    hurt = (hurtPulseUntil - now) / 0.35
  end
  local respawnIn = 0
  if dead then
    respawnIn = math.max(0, RespawnDelay - (now - deadAt))
  end

  local actor = ActorService.GetLocalActor()
  local playerX, playerZ = 0, 0
  if actor ~= nil then
    playerX = actor.position.x
    playerZ = actor.position.z
  end
  local hunterVisible = (now - hunterPosSeenAt) <= 1.5
  local liveDistance = hunterDistance
  if hunterVisible then
    local dx = hunterX - playerX
    local dz = hunterZ - playerZ
    liveDistance = math.sqrt(dx * dx + dz * dz)
  end

  return {
    hp = hp,
    maxHp = MaxHealth,
    dead = dead,
    respawnIn = respawnIn,
    hurtAlpha = hurt,
    alertText = alertText(now),
    stateText = "猎杀者：" .. (stateLabel[hunterState] or hunterState),
    hintText = hintText(now),
    playerX = playerX,
    playerZ = playerZ,
    playerVisible = actor ~= nil,
    hunterX = hunterX,
    hunterY = hunterY,
    hunterZ = hunterZ,
    hunterVisible = hunterVisible,
    threat = threatLevel(),
    distance = liveDistance,
  }
end

function OnRespawn()
  hp = MaxHealth
  dead = false
  hurtUntil = Time.time + 1.0
  hurtPulseUntil = 0
  respawnEpoch = respawnEpoch + 1
  hunterState = "patrol"
  hunterPosSeenAt = -999
  wasHostile = false
  respawnHintUntil = Time.time + 5
end

function OnDestroy()
  if _G.JungleCombatHealth == healthProvider then
    _G.JungleCombatHealth = nil
  end
  local potions = _G.JunglePotions
  if type(potions) == "table" and type(potions.Health) == "table"
    and potions.Health.provider == healthProvider then
    potions.Health.provider = nil
  end
end
