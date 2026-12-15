---@id 75a853ab-2564-426b-bf15-07e4d5191036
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
local escapedUntil = 0
local respawnHintUntil = 0
local wasHostile = false
local actorLookupAt = 0

local function getActor()
  local now = Time.time
  if now - actorLookupAt < 1 then
    return nil
  end
  actorLookupAt = now
  return ActorService.GetLocalActor()
end

local function captureSpawn(actor)
  if actor == nil then return end
  spawnPos = actor.position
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
  wasHostile = false
  respawnHintUntil = Time.time + 5
  actor:Teleport(spawnPos, spawnRot)
  logger:info("玩家已重生")
  return true
end

function Start()
  hp = MaxHealth
  local actor = ActorService.GetLocalActor()
  captureSpawn(actor)
  logger:info("玩家战斗状态就绪")
end

function Update()
  local now = Time.time
  local actor = ActorService.GetLocalActor()

  if actor ~= nil and spawnPos == nil then
    captureSpawn(actor)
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

local function alertText(now)
  if dead then return "你已被击败" end
  if now < escapedUntil then return "已脱离猎杀" end
  if hunterState == "search" then return "猎杀者正在搜寻" end
  if hostiles(hunterState) then return "猎杀者已发现你" end
  return "探索中"
end

local function hintText(now)
  if dead then return "正在返回草甸" end
  if now < respawnHintUntil then return "你已在草甸重生，猎杀者已返回巡逻" end
  if now < escapedUntil then return "拉开距离成功，猎杀者放弃了追击" end
  if hostiles(hunterState) then return "利用树木与山坡阻挡猎杀者，或退回草甸" end
  return "向北进入森林会惊动猎杀者"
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
  return {
    hp = hp,
    maxHp = MaxHealth,
    dead = dead,
    respawnIn = respawnIn,
    hurtAlpha = hurt,
    alertText = alertText(now),
    stateText = "猎杀者：" .. (stateLabel[hunterState] or hunterState),
    hintText = hintText(now),
    distance = hunterDistance,
  }
end

function OnRespawn()
  hp = MaxHealth
  dead = false
  hurtUntil = Time.time + 1.0
  hurtPulseUntil = 0
  respawnEpoch = respawnEpoch + 1
  hunterState = "patrol"
  wasHostile = false
  respawnHintUntil = Time.time + 5
end
