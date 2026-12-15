import fs from 'node:fs';
import path from 'node:path';

const project = 'C:/Users/Administrator/AppData/Roaming/AI World Creator/projects/project_s57syoic';
const offline = 'C:/Users/Administrator/AppData/Roaming/AI World Creator/projects/JungleOfflineDev';
const out = path.join(project, 'integration-staging/main-d4-d7/candidates');
fs.mkdirSync(path.join(out, 'hunter'), { recursive: true });
fs.mkdirSync(path.join(out, 'potion'), { recursive: true });

const healthPath = path.join(offline, 'prefab-sources/hunter-wilds/scripts/health_domain.lua');
const combatPath = path.join(offline, 'prefab-sources/hunter-wilds/scripts/player_combat.lua');
let health = fs.readFileSync(healthPath, 'utf8')
  .replace(/^---@id.*\r?\n---@referenceName.*\r?\n/, '')
  .replace(/\r?\nHealthDomain\.isFiniteNumber = finiteNumber\r?\nreturn HealthDomain\s*$/, '\nHealthDomain.isFiniteNumber = finiteNumber');
let combat = fs.readFileSync(combatPath, 'utf8');
const healthMarker = 'local HealthDomain = require("health_domain")';
if (!combat.includes(healthMarker)) throw new Error('health-domain-marker-missing');
combat = combat.replace(healthMarker, `-- D4 self-contained health domain; no custom ModuleScript registration required.\n${health}`);
if (combat.includes('require("health_domain")')) throw new Error('health-domain-require-remains');
fs.writeFileSync(path.join(out, 'hunter/player_combat.lua'), combat);

const hunterSource = path.join(offline, 'integration-candidates/hunter-wilds-d8-a2/scripts/hunter_ai.lua');
const hunter = fs.readFileSync(hunterSource, 'utf8');
if (hunter.includes('require("hunter_ai_domain")')) throw new Error('hunter-domain-require-remains');
fs.writeFileSync(path.join(out, 'hunter/hunter_ai.lua'), hunter);

const potionPath = path.join(offline, 'prefab-sources/jungle-potion-pack/scripts/runtime-host.lua');
let potion = fs.readFileSync(potionPath, 'utf8');
potion = potion.replace(
  'local INVENTORY = { health = 0, speed = 0, invisibility = 0 }',
  'local INVENTORY = { health = 0, speed = 0, invisibility = 0 }\nlocal pendingUse = { health = 0, speed = 0, invisibility = 0 }'
);
potion = potion.replace(/applySpeed = function\(actor\)[\s\S]*?\nend\n\nrestoreSpeed = function/, `applySpeed = function(actor)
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

restoreSpeed = function`);
potion = potion.replace(/applyInvisibility = function\(actor\)[\s\S]*?\nend\n\nrestoreInvisibility = function/, `applyInvisibility = function(actor)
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

restoreInvisibility = function`);
const drinkStart = potion.indexOf('local function beginDrink(itemId, actor)');
const pushStart = potion.indexOf('\npushInventory = function()', drinkStart);
if (drinkStart < 0 || pushStart < 0) throw new Error('drink-block-not-found');
const transactionBlock = `local function completeUse(itemId, actor)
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
`;
potion = potion.slice(0, drinkStart) + transactionBlock + potion.slice(pushStart);
potion = potion.replace(
  '            applyPotion(entry.itemId, entry.actor)',
  '            completeUse(entry.itemId, entry.actor)'
);
potion = potion.replace(/function RequestUse\(itemId\)[\s\S]*?\nend\n\nfunction HandlePickup/, `function RequestUse(itemId)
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

function HandlePickup`);
potion = potion.replace(
  '    drinkQueue = {}',
  '    drinkQueue = {}\n    pendingUse = { health = 0, speed = 0, invisibility = 0 }'
);
fs.writeFileSync(path.join(out, 'potion/runtime-host.lua'), potion);

console.log(JSON.stringify({
  combatBytes: Buffer.byteLength(combat),
  hunterBytes: Buffer.byteLength(hunter),
  potionBytes: Buffer.byteLength(potion)
}));
