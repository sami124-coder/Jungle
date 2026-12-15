---@id 022f25e5-bfd2-4b72-a851-37fcb7a75fd8
---@referenceName runtime-host.lua
-- 药水系统 Host：背包库存、拾取、饮用、治疗/加速/隐身适配接口与 10 分钟随机刷新。
---@displayName 药水系统
---@start
---@var EnableSpawner:boolean=true
---@name 启用随机刷新
---@desc 关闭后不会自动生成药水，只保留手动摆放的道具。
---@var SpawnInterval:number=600
---@name 刷新间隔（秒）
---@desc 每轮随机刷新的时间间隔，默认 600 秒（10 分钟）。
---@var SpawnCountMin:int=8
---@name 每轮最少数量
---@var SpawnCountMax:int=15
---@name 每轮最多数量
---@var SpawnOnStart:boolean=true
---@name 开始后立即刷新
---@desc 进入游戏后先刷一轮，之后按间隔刷新。
---@var ClearPrevious:boolean=true
---@name 刷新前清理旧物品
---@desc 每轮刷新前移除上一轮未拾取的生成物；手动摆放的道具不受影响。
---@var HealthPotionWeight:int=35
---@name 治疗药水权重
---@var SpeedPotionWeight:int=40
---@name 加速药水权重
---@var InvisibilityPotionWeight:int=25
---@name 隐身药水权重
---@group 刷新
---@var HealthMax:number=100
---@name 默认最大生命值
---@desc 未接入外部生命系统时，适配器使用的最大生命值。
---@var HealthStart:number=100
---@name 默认初始生命值
---@var HealFraction:number=0.5
---@name 治疗比例
---@desc 恢复最大生命值的比例，默认 0.5 即 50%。
---@group 治疗
---@var SpeedMultiplier:number=1.5
---@name 加速倍率
---@var SpeedDuration:number=10
---@name 加速持续时间（秒）
---@group 加速
---@var InvisibilityDuration:number=8
---@name 隐身持续时间（秒）
---@group 隐身
---@var DrinkDelay:number=0.55
---@name 饮用动作时长（秒）
---@desc 从喝下到效果生效的延迟，用于播放饮用动作和音效。
---@var PickupSound:UnityEngine.AudioClip=nil
---@name 拾取音效
---@refFrom asset
---@assetCategory Music
---@dataType Audio
---@var PickupSoundVolume:number=0.8
---@name 拾取音量
---@var PickupSoundMaxDistance:number=8
---@name 拾取最大作用范围
---@var DrinkSound:UnityEngine.AudioClip=nil
---@name 饮用音效
---@refFrom asset
---@assetCategory Music
---@dataType Audio
---@var DrinkSoundVolume:number=0.9
---@name 饮用音量
---@var DrinkSoundMaxDistance:number=6
---@name 饮用最大作用范围
---@var HealSound:UnityEngine.AudioClip=nil
---@name 治疗音效
---@refFrom asset
---@assetCategory Music
---@dataType Audio
---@var HealSoundVolume:number=0.9
---@name 治疗音量
---@var HealSoundMaxDistance:number=8
---@name 治疗最大作用范围
---@var SpeedSound:UnityEngine.AudioClip=nil
---@name 加速音效
---@refFrom asset
---@assetCategory Music
---@dataType Audio
---@var SpeedSoundVolume:number=0.9
---@name 加速音量
---@var SpeedSoundMaxDistance:number=8
---@name 加速最大作用范围
---@var InvisibilitySound:UnityEngine.AudioClip=nil
---@name 隐身音效
---@refFrom asset
---@assetCategory Music
---@dataType Audio
---@var InvisibilitySoundVolume:number=0.8
---@name 隐身音量
---@var InvisibilitySoundMaxDistance:number=6
---@name 隐身最大作用范围
---@group 音效
---@var HealEffect:UnityEngine.GameObject=nil
---@name 治疗特效
---@refFrom asset
---@assetCategory Effect
---@dataType Prefab
---@var SpeedEffect:UnityEngine.GameObject=nil
---@name 加速特效
---@refFrom asset
---@assetCategory Effect
---@dataType Prefab
---@var InvisibilityEffect:UnityEngine.GameObject=nil
---@name 隐身特效
---@refFrom asset
---@assetCategory Effect
---@dataType Prefab
---@group 特效
---@end

local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")
local Spawn = require("official.core.spawn")
local Effect = require("official.effect.playback")

local logger = Logger.create("potion-host")
local UnityEngine = CS.UnityEngine
local Vector3 = CS.UnityEngine.Vector3
local Quaternion = CS.UnityEngine.Quaternion
local Time = CS.UnityEngine.Time
local Object = CS.UnityEngine.Object
local GameObject = CS.UnityEngine.GameObject
local AudioSource = CS.UnityEngine.AudioSource
local AudioRolloffMode = CS.UnityEngine.AudioRolloffMode
local HumanBodyBones = CS.UnityEngine.HumanBodyBones

local runtimeScope, runtimeScopeReason = RuntimeScope.from(self)

local ITEM_NAMES = {
    health = "治疗药水",
    speed = "加速药水",
    invisibility = "隐身药水",
}

local ITEM_TEMPLATE_PATHS = {
    health = "ItemTemplates/HealthPotion",
    speed = "ItemTemplates/SpeedPotion",
    invisibility = "ItemTemplates/InvisibilityPotion",
}

local HAND_VISUAL_PATHS = {
    health = "HandVisuals/HealthPotion",
    speed = "HandVisuals/SpeedPotion",
    invisibility = "HandVisuals/InvisibilityPotion",
}

local MAX_STACK = 99
local INVENTORY = { health = 0, speed = 0, invisibility = 0 }
local pendingUse = { health = 0, speed = 0, invisibility = 0 }
local healthStates = {}
local spawnedItems = setmetatable({}, { __mode = "k" })
local handVisuals = {}
local drinkQueue = {}
local localActor = nil
local ui = nil
local uiTimer = 0
local healthTimer = 0
local healthProviderTimer = 0
local combatHealthProvider = nil
local speedState = { active = false, timer = 0, duration = 0, base = 4 }
local invisState = { active = false, timer = 0, duration = 0 }
local speedEffectHandle = nil
local invisEffectHandle = nil
local nextSpawnAt = 0
local shuttingDown = false

local globals = _G
local api = globals.JunglePotions
if type(api) ~= "table" then
    api = {}
    globals.JunglePotions = api
end
api.Health = api.Health or {}
api.Speed = api.Speed or {}
api.Invisibility = api.Invisibility or {}
api.Inventory = api.Inventory or {}
api.Events = api.Events or {}
api.Drink = api.Drink or {}
api.Hunter = api.Hunter or {}

-- 前向声明：让适配器、UI 与效果函数彼此引用时不受定义顺序影响。
local pushInventory, pushHealth, pushTimers, toast
local getHealth, getMaxHealth
local applyPotion, applySpeed, applyInvisibility
local restoreSpeed, restoreInvisibility
local createSpeedEffect, createInvisibilityEffect
local releaseEffect

-- 战斗脚本发布的 provider 是正常玩法中的唯一生命值来源。
-- 宿主仍保留原 fallback 状态，仅用于战斗资源尚未就绪的隔离预览。
local function refreshCombatHealthProvider()
    local provider = globals.JungleCombatHealth
    if type(provider) == "table"
        and type(provider.get) == "function"
        and type(provider.getMax) == "function"
        and type(provider.heal) == "function" then
        combatHealthProvider = provider
        api.Health.provider = provider
        return true
    end

    if combatHealthProvider ~= nil and api.Health.provider == combatHealthProvider then
        api.Health.provider = nil
    end
    combatHealthProvider = nil
    return false
end

local function getLocalActor()
    if localActor ~= nil then
        return localActor
    end
    local ok, actor = pcall(function()
        return DouyinActorService.GetLocalActor()
    end)
    if ok and actor ~= nil and actor.isLocal then
        return actor
    end
    return nil
end

local function getInventoryCopy()
    return {
        health = INVENTORY.health or 0,
        speed = INVENTORY.speed or 0,
        invisibility = INVENTORY.invisibility or 0,
    }
end

local function getHealthState(actor)
    local key = (actor ~= nil and actor.actorID) or actor or "local"
    local state = healthStates[key]
    if state == nil then
        local maxValue = math.max(1, HealthMax)
        local startValue = math.max(0, math.min(maxValue, HealthStart))
        state = { current = startValue, max = maxValue }
        healthStates[key] = state
    end
    return state
end

local function getHealthProvider()
    return api.Health ~= nil and api.Health.provider or nil
end

getMaxHealth = function(actor)
    local provider = getHealthProvider()
    if provider ~= nil and type(provider.getMax) == "function" then
        local ok, value = pcall(provider.getMax, actor)
        if ok and type(value) == "number" then
            return math.max(1, value)
        end
    end
    local state = getHealthState(actor)
    return state.max
end

getHealth = function(actor)
    local maxValue = getMaxHealth(actor)
    local provider = getHealthProvider()
    if provider ~= nil and type(provider.get) == "function" then
        local ok, value = pcall(provider.get, actor)
        if ok and type(value) == "number" then
            return math.max(0, math.min(maxValue, value))
        end
    end
    local state = getHealthState(actor)
    return math.max(0, math.min(maxValue, state.current))
end

local function notifyHealthChanged(actor, value, maxValue)
    if type(api.Health.onChanged) == "function" then
        pcall(api.Health.onChanged, actor, value, maxValue)
    end
end

local function setHealthValue(actor, value)
    local maxValue = getMaxHealth(actor)
    local clamped = math.max(0, math.min(maxValue, value))
    local provider = getHealthProvider()
    if provider ~= nil and type(provider.set) == "function" then
        local ok = pcall(provider.set, actor, clamped)
        if ok then
            pushHealth()
            notifyHealthChanged(actor, clamped, maxValue)
            return clamped
        end
    end
    local state = getHealthState(actor)
    state.current = clamped
    pushHealth()
    notifyHealthChanged(actor, clamped, maxValue)
    return clamped
end

local function healActor(actor, fraction)
    local provider = getHealthProvider()
    if provider ~= nil and type(provider.heal) == "function" then
        local ok, gained = pcall(provider.heal, actor, fraction)
        if ok then
            pushHealth()
            return type(gained) == "number" and gained or 0
        end
    end
    local maxValue = getMaxHealth(actor)
    local before = getHealth(actor)
    local after = math.min(maxValue, before + maxValue * fraction)
    setHealthValue(actor, after)
    return after - before
end

local function releaseEffect(handle)
    if handle == nil then
        return
    end
    pcall(function()
        handle:Release()
    end)
end

local function getActorEffectPosition(actor)
    if actor == nil then
        return Vector3(0, 0, 0)
    end
    -- 特效资源以地面中心为原点；优先使用 Actor 世界位置，取不到时再退回髋骨。
    local posOk, pos = pcall(function()
        return actor.position
    end)
    if posOk and pos ~= nil then
        return pos
    end
    local boneOk, bone = pcall(function()
        return actor:GetBoneTransform(HumanBodyBones.Hips)
    end)
    if boneOk and bone ~= nil then
        local bonePosOk, bonePos = pcall(function()
            return bone.position
        end)
        if bonePosOk and bonePos ~= nil then
            return bonePos
        end
    end
    return Vector3(0, 0, 0)
end

local function followEffect(handle, actor)
    if handle == nil or actor == nil then
        return
    end
    local ok, go = pcall(function()
        return handle:GetGameObject()
    end)
    if not ok or go == nil then
        return
    end
    local pos = getActorEffectPosition(actor)
    pcall(function()
        go.transform.position = pos
    end)
end

local function playAt(clip, position, volume, maxDistance)
    if clip == nil or type(volume) ~= "number" or volume <= 0 then
        return
    end
    if type(maxDistance) ~= "number" or maxDistance <= 0 then
        return
    end
    local audioObject = nil
    local ok = pcall(function()
        audioObject = GameObject("PotionAudio")
        audioObject.transform.position = position
        local source = audioObject:AddComponent(typeof(AudioSource))
        source.playOnAwake = false
        source.loop = false
        source.spatialBlend = 1
        source.rolloffMode = AudioRolloffMode.Linear
        source.minDistance = math.min(1, maxDistance * 0.1)
        source.maxDistance = maxDistance
        source.volume = math.max(0, math.min(1, volume))
        source.clip = clip
        source:Play()
    end)
    if not ok then
        if audioObject ~= nil then
            pcall(function()
                Object.Destroy(audioObject)
            end)
        end
        logger:warnOnce("potion-audio-failed", "药水音效播放失败")
        return
    end
    local length = 1
    local lengthOk, clipLength = pcall(function()
        return clip.length
    end)
    if lengthOk and type(clipLength) == "number" and clipLength > 0 then
        length = clipLength
    end
    pcall(function()
        Object.Destroy(audioObject, length + 0.2)
    end)
end

local function spawnHealEffect(actor)
    if HealEffect == nil or actor == nil then
        return
    end
    local position = getActorEffectPosition(actor)
    local parent = nil
    local parentOk, actorGameObject = pcall(function()
        return actor.gameObject
    end)
    if parentOk then
        parent = actorGameObject
    end
    local ok = pcall(function()
        Effect.spawn(self, HealEffect, position, { parent = parent, scale = 1 })
    end)
    if not ok then
        logger:warnOnce("potion-heal-effect", "治疗特效播放失败")
    end
end

createSpeedEffect = function(actor)
    if SpeedEffect == nil or actor == nil then
        return
    end
    releaseEffect(speedEffectHandle)
    speedEffectHandle = nil
    local position = getActorEffectPosition(actor)
    local ok, handle = pcall(function()
        return Effect.create(self, SpeedEffect, position, {})
    end)
    if ok and handle ~= nil then
        speedEffectHandle = handle
    else
        logger:warnOnce("potion-speed-effect", "加速特效创建失败")
    end
end

createInvisibilityEffect = function(actor)
    if InvisibilityEffect == nil or actor == nil then
        return
    end
    releaseEffect(invisEffectHandle)
    invisEffectHandle = nil
    local position = getActorEffectPosition(actor)
    local ok, handle = pcall(function()
        return Effect.create(self, InvisibilityEffect, position, {})
    end)
    if ok and handle ~= nil then
        invisEffectHandle = handle
    else
        logger:warnOnce("potion-invis-effect", "隐身特效创建失败")
    end
end

local function spawnHandVisual(actor, itemId)
    if actor == nil then
        return
    end
    if type(api.Drink.play) == "function" then
        local ok, handled = pcall(api.Drink.play, actor, itemId)
        if ok and handled == true then
            return
        end
    end
    local path = HAND_VISUAL_PATHS[itemId]
    if path == nil then
        return
    end
    local position = getActorEffectPosition(actor)
    local ok, handObject = pcall(function()
        return Spawn.spawn(self, path, { networked = false, position = position })
    end)
    if not ok or handObject == nil then
        logger:warnOnce("potion-hand-" .. tostring(itemId), "药水手持表现创建失败")
        return
    end
    pcall(function()
        handObject:SetActive(true)
    end)
    local boneOk, bone = pcall(function()
        return actor:GetBoneTransform(HumanBodyBones.RightHand)
    end)
    if boneOk and bone ~= nil then
        pcall(function()
            handObject.transform:SetParent(bone, false)
        end)
        pcall(function()
            handObject.transform.localPosition = Vector3(0, 0, 0)
        end)
        pcall(function()
            handObject.transform.localRotation = Quaternion.identity
        end)
        pcall(function()
            handObject.transform.localScale = Vector3(0.8, 0.8, 0.8)
        end)
    end
    local pivot = nil
    local pivotOk, pivotValue = pcall(function()
        return handObject.transform:Find("PotionVisualPivot")
    end)
    if pivotOk then
        pivot = pivotValue
    end
    handVisuals[#handVisuals + 1] = {
        go = handObject,
        pivot = pivot,
        elapsed = 0,
        duration = 1.0,
    }
end

local function updateHandVisuals(deltaTime)
    for index = #handVisuals, 1, -1 do
        local entry = handVisuals[index]
        entry.elapsed = entry.elapsed + deltaTime
        local elapsed = entry.elapsed
        local angle = 0
        if elapsed < 0.3 then
            angle = -75 * (elapsed / 0.3)
        elseif elapsed < 0.65 then
            angle = -75
        elseif elapsed < 0.9 then
            angle = -75 * (1 - (elapsed - 0.65) / 0.25)
        end
        local target = entry.pivot
        if target == nil and entry.go ~= nil then
            target = entry.go.transform
        end
        if target ~= nil then
            pcall(function()
                target.localEulerAngles = Vector3(angle, 0, 0)
            end)
        end
        if elapsed >= entry.duration then
            if entry.go ~= nil then
                local destroyOk = pcall(function()
                    Spawn.destroy(entry.go)
                end)
                if not destroyOk then
                    pcall(function()
                        Object.Destroy(entry.go)
                    end)
                end
            end
            handVisuals[index] = nil
        end
    end
end

local function clearHandVisuals()
    for index = #handVisuals, 1, -1 do
        local entry = handVisuals[index]
        if entry.go ~= nil then
            local destroyOk = pcall(function()
                Spawn.destroy(entry.go)
            end)
            if not destroyOk then
                pcall(function()
                    Object.Destroy(entry.go)
                end)
            end
        end
        handVisuals[index] = nil
    end
end

local function getBaseSpeed(actor)
    local provider = api.Speed ~= nil and api.Speed.provider or nil
    if provider ~= nil and type(provider.getBaseSpeed) == "function" then
        local ok, value = pcall(provider.getBaseSpeed, actor)
        if ok and type(value) == "number" and value > 0 then
            return value
        end
    end
    local ok, value = pcall(function()
        return actor.speed
    end)
    if ok and type(value) == "number" and value > 0 then
        return value
    end
    return 4
end

local function notifySpeedChanged(actor, active, remaining)
    if type(api.Speed.onChanged) == "function" then
        pcall(api.Speed.onChanged, actor, active, remaining)
    end
end

applySpeed = function(actor)
    if actor == nil then return false end
    local provider = api.Speed ~= nil and api.Speed.provider or nil
    if provider ~= nil and type(provider.apply) == "function" then
        local ok, applied = pcall(provider.apply, actor, SpeedMultiplier, SpeedDuration)
        if not ok or applied == false then
            logger:warnOnce("potion-speed-provider", "加速适配器执行失败")
            return false
        end
    else
        if not speedState.active then speedState.base = getBaseSpeed(actor) end
        local multiplier = math.max(1, SpeedMultiplier)
        local speedOk = pcall(function() actor:SetSpeed(speedState.base * multiplier, 0.8) end)
        if not speedOk then return false end
        pcall(function() actor:SetActorTag("SpeedBoost", "1") end)
    end
    speedState.active = true
    speedState.timer = SpeedDuration
    speedState.duration = SpeedDuration
    notifySpeedChanged(actor, true, SpeedDuration)
    return true
end

restoreSpeed = function(actor)
    if not speedState.active and speedEffectHandle == nil then
        return
    end
    local provider = api.Speed ~= nil and api.Speed.provider or nil
    if provider ~= nil and type(provider.expire) == "function" then
        pcall(provider.expire, actor)
    elseif actor ~= nil then
        pcall(function()
            actor:SetSpeed(speedState.base or 4, 1)
        end)
        pcall(function()
            actor:SetActorTag("SpeedBoost", "")
        end)
    end
    speedState.active = false
    speedState.timer = 0
    releaseEffect(speedEffectHandle)
    speedEffectHandle = nil
    notifySpeedChanged(actor, false, 0)
end

local function notifyInvisibilityChanged(actor, invisible, remaining)
    if type(api.Invisibility.onChanged) == "function" then
        pcall(api.Invisibility.onChanged, actor, invisible, remaining)
    end
end

applyInvisibility = function(actor)
    if actor == nil then return false end
    local provider = api.Invisibility ~= nil and api.Invisibility.provider or nil
    if provider ~= nil and type(provider.apply) == "function" then
        local ok, applied = pcall(provider.apply, actor, InvisibilityDuration)
        if not ok or applied == false then
            logger:warnOnce("potion-invis-provider", "隐身适配器执行失败")
            return false
        end
    else
        local visibleOk = pcall(function() actor:SetVisible(false) end)
        if not visibleOk then return false end
        pcall(function() actor:SetAlpha(0) end)
        pcall(function() actor:ShowNameplate(false) end)
        pcall(function() actor:SetActorTag("Invisible", "1") end)
    end
    invisState.active = true
    invisState.timer = InvisibilityDuration
    invisState.duration = InvisibilityDuration
    notifyInvisibilityChanged(actor, true, InvisibilityDuration)
    return true
end

restoreInvisibility = function(actor)
    if not invisState.active and invisEffectHandle == nil then
        return
    end
    local provider = api.Invisibility ~= nil and api.Invisibility.provider or nil
    if provider ~= nil and type(provider.expire) == "function" then
        pcall(provider.expire, actor)
    elseif actor ~= nil then
        pcall(function()
            actor:SetVisible(true)
        end)
        pcall(function()
            actor:SetAlpha(1)
        end)
        pcall(function()
            actor:ShowNameplate(true)
        end)
        pcall(function()
            actor:SetActorTag("Invisible", "")
        end)
    end
    invisState.active = false
    invisState.timer = 0
    releaseEffect(invisEffectHandle)
    invisEffectHandle = nil
    notifyInvisibilityChanged(actor, false, 0)
end

local function completeUse(itemId, actor)
    local success = applyPotion(itemId, actor)
    pendingUse[itemId] = math.max(0, (pendingUse[itemId] or 0) - 1)
    if not success then return false end
    local count = INVENTORY[itemId] or 0
    if count <= 0 then return false end
    INVENTORY[itemId] = count - 1
    pushInventory()
    if type(api.Events.onEffectApplied) == "function" then
        pcall(api.Events.onEffectApplied, itemId, actor)
    end
    return true
end

local function beginDrink(itemId, actor)
    if actor == nil then return false end
    local position = getActorEffectPosition(actor)
    playAt(DrinkSound, position, DrinkSoundVolume, DrinkSoundMaxDistance)
    spawnHandVisual(actor, itemId)
    local delay = math.max(0, DrinkDelay)
    if delay <= 0 then return completeUse(itemId, actor) end
    drinkQueue[#drinkQueue + 1] = { itemId = itemId, actor = actor, timer = delay }
    return true
end

applyPotion = function(itemId, actor)
    if actor == nil then return false end
    local position = getActorEffectPosition(actor)
    if itemId == "health" then
        local gained = healActor(actor, HealFraction)
        if gained <= 0 then
            toast("生命值已满或当前无法恢复")
            return false
        end
        playAt(HealSound, position, HealSoundVolume, HealSoundMaxDistance)
        spawnHealEffect(actor)
        toast(string.format("恢复生命 +%d", math.floor(gained + 0.5)))
        return true
    elseif itemId == "speed" then
        if not applySpeed(actor) then return false end
        createSpeedEffect(actor)
        playAt(SpeedSound, position, SpeedSoundVolume, SpeedSoundMaxDistance)
        toast(string.format("移动速度 +%d%%（%d秒）", math.floor((math.max(1, SpeedMultiplier) - 1) * 100 + 0.5), math.floor(SpeedDuration + 0.5)))
        return true
    elseif itemId == "invisibility" then
        if not applyInvisibility(actor) then return false end
        createInvisibilityEffect(actor)
        playAt(InvisibilitySound, position, InvisibilitySoundVolume, InvisibilitySoundMaxDistance)
        toast(string.format("进入隐身（%d秒）", math.floor(InvisibilityDuration + 0.5)))
        return true
    end
    return false
end

pushInventory = function()
    local counts = getInventoryCopy()
    if ui ~= nil and type(ui.UpdateInventory) == "function" then
        pcall(ui.UpdateInventory, counts)
    end
    if type(api.Events.onInventoryChanged) == "function" then
        pcall(api.Events.onInventoryChanged, counts)
    end
end

pushHealth = function()
    local current = getHealth(localActor)
    local maxValue = getMaxHealth(localActor)
    if ui ~= nil and type(ui.SetHealth) == "function" then
        pcall(ui.SetHealth, current, maxValue)
    end
end

pushTimers = function()
    if ui == nil or type(ui.SetEffectTimer) ~= "function" then
        return
    end
    pcall(ui.SetEffectTimer, "speed", math.max(0, speedState.timer), speedState.duration)
    pcall(ui.SetEffectTimer, "invisibility", math.max(0, invisState.timer), invisState.duration)
end

toast = function(message)
    if type(message) ~= "string" or message == "" then
        return
    end
    if ui ~= nil and type(ui.ShowToast) == "function" then
        pcall(ui.ShowToast, message)
    end
    if type(api.Events.onToast) == "function" then
        pcall(api.Events.onToast, message)
    end
end

local function pushAll()
    pushInventory()
    pushHealth()
    pushTimers()
end

local function clearSpawnedItems()
    local list = {}
    for gameObject in pairs(spawnedItems) do
        list[#list + 1] = gameObject
    end
    for _, gameObject in ipairs(list) do
        spawnedItems[gameObject] = nil
        local destroyOk = pcall(function()
            Spawn.destroy(gameObject)
        end)
        if not destroyOk then
            pcall(function()
                Object.Destroy(gameObject)
            end)
        end
    end
end

local function getSpawnPointsRoot()
    local ok, root = pcall(function()
        return self.transform:Find("SpawnPoints")
    end)
    if ok then
        return root
    end
    return nil
end

local function randomItemId()
    local weights = {
        { id = "health", weight = math.max(0, HealthPotionWeight) },
        { id = "speed", weight = math.max(0, SpeedPotionWeight) },
        { id = "invisibility", weight = math.max(0, InvisibilityPotionWeight) },
    }
    local total = 0
    for _, entry in ipairs(weights) do
        total = total + entry.weight
    end
    if total <= 0 then
        return "health"
    end
    local roll = math.random(1, total)
    local accumulated = 0
    for _, entry in ipairs(weights) do
        accumulated = accumulated + entry.weight
        if roll <= accumulated then
            return entry.id
        end
    end
    return "health"
end

local function spawnOne(itemId, spawnPointsRoot)
    if spawnPointsRoot == nil then
        return
    end
    local pointCount = 0
    local countOk, countValue = pcall(function()
        return spawnPointsRoot.childCount
    end)
    if countOk and type(countValue) == "number" then
        pointCount = countValue
    end
    if pointCount <= 0 then
        return
    end
    local pointIndex = math.random(0, pointCount - 1)
    local pointOk, point = pcall(function()
        return spawnPointsRoot:GetChild(pointIndex)
    end)
    if not pointOk or point == nil then
        return
    end
    local posOk, pointPosition = pcall(function()
        return point.position
    end)
    if not posOk or pointPosition == nil then
        return
    end
    local offsetX = (math.random() * 2 - 1) * 1.0
    local offsetZ = (math.random() * 2 - 1) * 1.0
    local spawnPosition = Vector3(pointPosition.x + offsetX, pointPosition.y + 0.1, pointPosition.z + offsetZ)
    local spawnRotation = Quaternion.Euler(0, math.random(0, 359), 0)
    local path = ITEM_TEMPLATE_PATHS[itemId]
    if path == nil then
        return
    end
    local ok, result = pcall(function()
        return Spawn.spawn(self, path, {
            networked = false,
            position = spawnPosition,
            rotation = spawnRotation,
        }, function(created)
            if created == nil then
                return
            end
            pcall(function()
                created:SetActive(true)
            end)
            spawnedItems[created] = true
        end)
    end)
    if not ok then
        logger:warn("药水生成失败", tostring(result))
    end
end

local function runSpawnCycle()
    if shuttingDown or not EnableSpawner then
        return
    end
    if ClearPrevious then
        clearSpawnedItems()
    end
    local spawnPointsRoot = getSpawnPointsRoot()
    if spawnPointsRoot == nil then
        logger:warnOnce("potion-spawn-points", "未找到 SpawnPoints 分组，跳过随机刷新")
        return
    end
    local minimum = math.max(0, math.floor(SpawnCountMin))
    local maximum = math.max(minimum, math.floor(SpawnCountMax))
    local count = minimum
    if maximum > minimum then
        count = math.random(minimum, maximum)
    end
    for _ = 1, count do
        spawnOne(randomItemId(), spawnPointsRoot)
    end
    if type(api.Events.onSpawnCycle) == "function" then
        pcall(api.Events.onSpawnCycle, count)
    end
end

-- 公共接口：同资源脚本通过 GetRuntimeHostScript("runtime-host.lua") 调用。
function RegisterUI(uiTable)
    ui = uiTable
    pushAll()
    return true
end

function UnregisterUI(uiTable)
    if uiTable == nil or ui == uiTable then
        ui = nil
    end
    return true
end

function GetSnapshot()
    local maxValue = getMaxHealth(localActor)
    local current = getHealth(localActor)
    return {
        counts = getInventoryCopy(),
        health = current,
        maxHealth = maxValue,
        speed = {
            remaining = math.max(0, speedState.timer),
            duration = speedState.duration,
        },
        invisibility = {
            remaining = math.max(0, invisState.timer),
            duration = invisState.duration,
        },
    }
end

function RequestUse(itemId)
    if shuttingDown or ITEM_NAMES[itemId] == nil then return false end
    local actor = getLocalActor()
    if actor == nil then toast("玩家尚未就绪"); return false end
    local available = (INVENTORY[itemId] or 0) - (pendingUse[itemId] or 0)
    if available <= 0 then toast("没有可用的" .. ITEM_NAMES[itemId]); return false end
    pendingUse[itemId] = (pendingUse[itemId] or 0) + 1
    if not beginDrink(itemId, actor) then
        pendingUse[itemId] = math.max(0, pendingUse[itemId] - 1)
        return false
    end
    return true
end

function HandlePickup(itemId, gameObject, actor)
    if shuttingDown or ITEM_NAMES[itemId] == nil then
        return false
    end
    if actor == nil or not actor.isLocal then
        return false
    end
    local count = INVENTORY[itemId] or 0
    if count >= MAX_STACK then
        toast("背包已满")
        return false
    end
    INVENTORY[itemId] = count + 1
    local wasSpawned = gameObject ~= nil and spawnedItems[gameObject] == true
    if wasSpawned then
        spawnedItems[gameObject] = nil
    end
    local position = nil
    if gameObject ~= nil then
        local posOk, posValue = pcall(function()
            return gameObject.transform.position
        end)
        if posOk then
            position = posValue
        end
    end
    if position ~= nil then
        playAt(PickupSound, position, PickupSoundVolume, PickupSoundMaxDistance)
    end
    pushInventory()
    toast("获得 " .. ITEM_NAMES[itemId] .. " ×1")
    if gameObject ~= nil then
        if wasSpawned then
            local destroyOk = pcall(function()
                Spawn.destroy(gameObject)
            end)
            if not destroyOk then
                pcall(function()
                    Object.Destroy(gameObject)
                end)
            end
        else
            pcall(function()
                Object.Destroy(gameObject)
            end)
        end
    end
    return true
end

function AddItem(itemId, amount)
    if ITEM_NAMES[itemId] == nil then
        return 0
    end
    if type(amount) ~= "number" then
        amount = 1
    end
    amount = math.max(0, math.floor(amount))
    INVENTORY[itemId] = math.min(MAX_STACK, (INVENTORY[itemId] or 0) + amount)
    pushInventory()
    return INVENTORY[itemId]
end

function SetHealthProvider(provider)
    api.Health.provider = provider
    pushHealth()
    return true
end

function SetSpeedProvider(provider)
    api.Speed.provider = provider
    return true
end

function SetInvisibilityProvider(provider)
    api.Invisibility.provider = provider
    return true
end

function SetDrinkAnimationProvider(providerFunction)
    api.Drink.play = providerFunction
    return true
end

function ForceSpawnCycle()
    runSpawnCycle()
end

function Start()
    refreshCombatHealthProvider()
    local actor = getLocalActor()
    if actor ~= nil then
        localActor = actor
    end
    if EnableSpawner then
        local delay = SpawnOnStart and 1.5 or math.max(10, SpawnInterval)
        nextSpawnAt = Time.time + delay
    end
    if type(api.Events.onReady) == "function" then
        pcall(api.Events.onReady)
    end
    pushAll()
end

function Update()
    healthProviderTimer = healthProviderTimer + Time.deltaTime
    if healthProviderTimer >= 0.25 then
        healthProviderTimer = 0
        refreshCombatHealthProvider()
    end
    if shuttingDown then
        return
    end
    local deltaTime = Time.deltaTime
    if localActor == nil then
        local actor = getLocalActor()
        if actor ~= nil then
            localActor = actor
            if type(api.Events.onPlayerReady) == "function" then
                pcall(api.Events.onPlayerReady, actor)
            end
        end
    end

    for index = #drinkQueue, 1, -1 do
        local entry = drinkQueue[index]
        entry.timer = entry.timer - deltaTime
        if entry.timer <= 0 then
            table.remove(drinkQueue, index)
            completeUse(entry.itemId, entry.actor)
        end
    end

    if speedState.active then
        speedState.timer = speedState.timer - deltaTime
        if speedState.timer <= 0 then
            restoreSpeed(localActor)
        end
    end

    if invisState.active then
        invisState.timer = invisState.timer - deltaTime
        if invisState.timer <= 0 then
            restoreInvisibility(localActor)
        end
    end

    updateHandVisuals(deltaTime)
    followEffect(speedEffectHandle, localActor)
    followEffect(invisEffectHandle, localActor)

    uiTimer = uiTimer + deltaTime
    if uiTimer >= 0.2 then
        uiTimer = 0
        pushTimers()
    end
    healthTimer = healthTimer + deltaTime
    if healthTimer >= 0.25 then
        healthTimer = 0
        pushHealth()
    end

    if EnableSpawner then
        if nextSpawnAt <= 0 then
            nextSpawnAt = Time.time + 1.5
        end
        if Time.time >= nextSpawnAt then
            nextSpawnAt = Time.time + math.max(10, SpawnInterval)
            runSpawnCycle()
        end
    end
end

function OnActorSpawned(actor)
    if actor == nil or not actor.isLocal then
        return
    end
    localActor = actor
    if type(api.Events.onPlayerReady) == "function" then
        pcall(api.Events.onPlayerReady, actor)
    end
end

function OnActorDespawned(actor)
    if actor == nil or not actor.isLocal then
        return
    end
    restoreSpeed(actor)
    restoreInvisibility(actor)
    clearHandVisuals()
    localActor = nil
end

function OnDisable()
    if localActor ~= nil then
        restoreSpeed(localActor)
        restoreInvisibility(localActor)
    end
    clearHandVisuals()
    drinkQueue = {}
    pendingUse = { health = 0, speed = 0, invisibility = 0 }
end

function OnDestroy()
    shuttingDown = true
    if localActor ~= nil then
        restoreSpeed(localActor)
        restoreInvisibility(localActor)
    end
    clearHandVisuals()
    clearSpawnedItems()
    releaseEffect(speedEffectHandle)
    speedEffectHandle = nil
    releaseEffect(invisEffectHandle)
    invisEffectHandle = nil
    ui = nil
    api.Active = false
end

api.Version = 1
api.Active = true
api.Health.get = function(actor)
    return getHealth(actor)
end
api.Health.getMax = function(actor)
    return getMaxHealth(actor)
end
api.Health.set = function(actor, value)
    return setHealthValue(actor, value)
end
api.Health.heal = function(actor, fraction)
    return healActor(actor, fraction or HealFraction)
end
api.Speed.isActive = function()
    return speedState.active
end
api.Speed.getMultiplier = function()
    if speedState.active then
        return SpeedMultiplier
    end
    return 1
end
api.Speed.apply = function(actor)
    applySpeed(actor or localActor)
    return true
end
api.Speed.expire = function(actor)
    restoreSpeed(actor or localActor)
    return true
end
api.Invisibility.isInvisible = function(actor)
    local provider = api.Invisibility.provider
    if provider ~= nil and type(provider.isInvisible) == "function" then
        local ok, value = pcall(provider.isInvisible, actor)
        if ok then
            return value == true
        end
    end
    if actor ~= nil and localActor ~= nil and actor ~= localActor then
        return false
    end
    return invisState.active
end
api.Invisibility.apply = function(actor)
    applyInvisibility(actor or localActor)
    return true
end
api.Invisibility.expire = function(actor)
    restoreInvisibility(actor or localActor)
    return true
end
api.Pickup = function(itemId, gameObject, actor)
    return HandlePickup(itemId, gameObject, actor)
end
api.Inventory.getCount = function(itemId)
    return INVENTORY[itemId] or 0
end
api.Inventory.getAll = function()
    return getInventoryCopy()
end
api.Inventory.add = function(itemId, amount)
    return AddItem(itemId, amount)
end
api.Inventory.use = function(itemId)
    return RequestUse(itemId)
end
api.Hunter.shouldIgnore = function(actor)
    return api.Invisibility.isInvisible(actor)
end
globals.JunglePotions = api
