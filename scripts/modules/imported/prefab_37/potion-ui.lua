---@id ffa311cb-5cc7-4aab-b70a-744d5aa4dca4
---@sourceScriptId 323f6a01-f837-4678-988b-c9c4a0f48ecc
---@referenceName potion-ui.lua
---@displayName 药水背包界面
-- 药水背包界面：显示三种药水的数量、快捷键与状态倒计时，并把快捷栏点击转交给 Runtime Host
local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local ButtonType = typeof(CS.UnityEngine.UI.Button)
local TextType = typeof(CS.UnityEngine.UI.Text)
local ImageType = typeof(CS.UnityEngine.UI.Image)
local CanvasGroupType = typeof(CS.UnityEngine.CanvasGroup)
local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")
local uiLogger = Logger.create("potion-ui")
local runtimeScope, runtimeScopeReason = RuntimeScope.from(self)

local ROOT_PATH = "potion_backpack_root"
local TOAST_PATH = ROOT_PATH .. "/potion_toast"
local TOAST_TEXT_PATH = TOAST_PATH .. "/potion_toast_text"
local TOAST_SKIN_PATH = TOAST_PATH .. "/potionToastSkin"
local HEALTH_FILL_PATH = ROOT_PATH .. "/potion_health_bar_fill"
local HEALTH_TEXT_PATH = ROOT_PATH .. "/potion_health_text"

local TOAST_HOLD_SECONDS = 1.6
local TOAST_FADE_SECONDS = 0.25
local SLOT_DIM_ALPHA = 0.55
local HOST_RETRY_INTERVAL = 0.5
local HOST_RETRY_LIMIT = 20

local SLOTS = {
    {
        id = "health",
        slotPath = ROOT_PATH .. "/potion_health_slot",
        iconPath = ROOT_PATH .. "/potion_health_slot/potion_health_icon",
        countPath = ROOT_PATH .. "/potion_health_slot/potion_health_count"
    },
    {
        id = "speed",
        slotPath = ROOT_PATH .. "/potion_speed_slot",
        iconPath = ROOT_PATH .. "/potion_speed_slot/potion_speed_icon",
        countPath = ROOT_PATH .. "/potion_speed_slot/potion_speed_count"
    },
    {
        id = "invisibility",
        slotPath = ROOT_PATH .. "/potion_invis_slot",
        iconPath = ROOT_PATH .. "/potion_invis_slot/potion_invis_icon",
        countPath = ROOT_PATH .. "/potion_invis_slot/potion_invis_count"
    }
}

-- 状态标签与槽位倒计时使用同一组字段，SetEffectTimer 按药水 id 选择对应标签。
local EFFECTS = {
    speed = {
        id = "speed",
        label = "加速",
        groupPath = ROOT_PATH .. "/potion_effect_speed",
        textPath = ROOT_PATH .. "/potion_effect_speed/potion_effect_speed_text",
        timerPath = ROOT_PATH .. "/potion_speed_slot/potion_speed_timer"
    },
    invisibility = {
        id = "invisibility",
        label = "隐身",
        groupPath = ROOT_PATH .. "/potion_effect_invis",
        textPath = ROOT_PATH .. "/potion_effect_invis/potion_effect_invis_text",
        timerPath = ROOT_PATH .. "/potion_invis_slot/potion_invis_timer"
    }
}

local uiComponents = {}
local canvasGroups = {}
local listeners = {}
local hostScript = nil
local registeredUiTable = nil
local hostQueryReason = runtimeScopeReason
local hostRetryTimer = 0
local hostRetryCount = 0
local waitingForHost = false
local toastTimer = 0
local toastVisible = false

-- 组件按路径缓存，文本与图片只写组件属性。
local function getUiComponent(nodePath, componentType, label)
    if runtimeScope == nil or type(nodePath) ~= "string" then
        return nil
    end
    local cached = uiComponents[nodePath]
    if cached ~= nil and cached[componentType] ~= nil then
        return cached[componentType]
    end
    local gameObject, reason = runtimeScope:GetGameObjectByPath(nodePath)
    local component = gameObject ~= nil and gameObject:GetComponent(componentType) or nil
    if component == nil then
        uiLogger:warnOnce("missing-" .. label .. "-" .. nodePath,
            "potion UI component unavailable", nodePath, "reason=" .. tostring(reason or label))
    else
        uiComponents[nodePath] = cached or {}
        uiComponents[nodePath][componentType] = component
    end
    return component
end

local function setText(nodePath, value)
    local text = getUiComponent(nodePath, TextType, "Text")
    if text ~= nil then
        text.text = tostring(value)
    end
end

local function setActive(nodePath, active)
    if runtimeScope == nil then
        return
    end
    local gameObject = runtimeScope:GetGameObjectByPath(nodePath)
    if gameObject ~= nil then
        gameObject:SetActive(active)
    end
end

-- 半透明与淡出优先使用 CanvasGroup；控件缺少该组件时补一个，失败则退回图片与文字 alpha。
local function getCanvasGroup(nodePath)
    local cached = canvasGroups[nodePath]
    if cached ~= nil then
        return cached or nil
    end
    if runtimeScope == nil then
        return nil
    end
    local gameObject = runtimeScope:GetGameObjectByPath(nodePath)
    if gameObject == nil then
        canvasGroups[nodePath] = false
        return nil
    end
    local group = gameObject:GetComponent(CanvasGroupType)
    if group == nil then
        local ok, added = pcall(function()
            return gameObject:AddComponent(CanvasGroupType)
        end)
        if ok then
            group = added
        end
    end
    canvasGroups[nodePath] = group or false
    return group
end

local function setGraphicAlpha(nodePath, alpha)
    local image = getUiComponent(nodePath, ImageType, "Image")
    if image ~= nil then
        local color = image.color
        image.color = UnityEngine.Color(color.r, color.g, color.b, alpha)
    end
end

local function setToastAlpha(alpha)
    local group = getCanvasGroup(TOAST_PATH)
    if group ~= nil then
        group.alpha = alpha
        return
    end
    setGraphicAlpha(TOAST_SKIN_PATH, alpha)
    local text = getUiComponent(TOAST_TEXT_PATH, TextType, "Text")
    if text ~= nil then
        local color = text.color
        text.color = UnityEngine.Color(color.r, color.g, color.b, alpha)
    end
end

local function setSlotDim(slot, dimmed)
    local alpha = dimmed and SLOT_DIM_ALPHA or 1
    local group = getCanvasGroup(slot.slotPath)
    if group ~= nil then
        group.alpha = alpha
        return
    end
    setGraphicAlpha(slot.iconPath, alpha)
end

local function formatSeconds(remaining)
    local seconds = math.ceil(remaining)
    if seconds < 1 then
        seconds = 1
    end
    return tostring(seconds) .. "s"
end

local function applyInventoryCount(slot, value)
    local count = math.floor((tonumber(value) or 0) + 0.5)
    if count < 0 then
        count = 0
    end
    setText(slot.countPath, "x" .. tostring(count))
    local button = getUiComponent(slot.slotPath, ButtonType, "Button")
    if button ~= nil then
        button.interactable = count > 0
    end
    setSlotDim(slot, count <= 0)
end

local function applyEffect(effect, remaining)
    local remainingSeconds = tonumber(remaining) or 0
    if remainingSeconds <= 0 then
        setActive(effect.groupPath, false)
        setText(effect.timerPath, "")
        return
    end

    local seconds = formatSeconds(remainingSeconds)
    setText(effect.textPath, effect.label .. " " .. seconds)
    setText(effect.timerPath, seconds)
    setActive(effect.groupPath, true)
end

local function resolveHost()
    if hostScript ~= nil then
        return hostScript
    end
    if runtimeScope == nil then
        return nil, hostQueryReason
    end
    local resolved, reason = runtimeScope:GetRuntimeHostScript("runtime-host.lua")
    if resolved == nil then
        hostQueryReason = reason
        return nil, reason
    end
    hostScript = resolved
    return hostScript
end

local function requestUse(potionId)
    local host, reason = resolveHost()
    if host == nil or type(host.RequestUse) ~= "function" then
        uiLogger:warnOnce("potion-ui-request-missing-" .. tostring(potionId),
            "Runtime Host RequestUse unavailable", tostring(potionId), "reason=" .. tostring(reason))
        return
    end
    host.RequestUse(potionId)
end

-- 以下是交给 Host 的 UI 接口，Host 以点号调用，不使用 self。
function UpdateInventory(counts)
    counts = type(counts) == "table" and counts or {}
    for _, slot in ipairs(SLOTS) do
        applyInventoryCount(slot, counts[slot.id])
    end
end

function SetHealth(current, maxValue)
    local currentValue = tonumber(current) or 0
    local maxHealth = tonumber(maxValue) or 0
    if maxHealth <= 0 then
        maxHealth = 100
    end
    if currentValue < 0 then
        currentValue = 0
    end
    if currentValue > maxHealth then
        currentValue = maxHealth
    end

    local fill = getUiComponent(HEALTH_FILL_PATH, ImageType, "Image")
    if fill ~= nil then
        fill.fillAmount = math.max(0, math.min(1, currentValue / maxHealth))
    end
    setText(HEALTH_TEXT_PATH,
        string.format("%d / %d", math.floor(currentValue + 0.5), math.floor(maxHealth + 0.5)))
end

function SetEffectTimer(id, remaining, duration)
    local effect = EFFECTS[id]
    if effect == nil then
        return
    end
    applyEffect(effect, remaining)
end

function ShowToast(text)
    local message = tostring(text or "")
    if message == "" then
        return
    end
    setText(TOAST_TEXT_PATH, message)
    setActive(TOAST_PATH, true)
    setToastAlpha(1)
    toastTimer = 0
    toastVisible = true
end

local function bindSlotButtons()
    for _, slot in ipairs(SLOTS) do
        local button = getUiComponent(slot.slotPath, ButtonType, "Button")
        if button ~= nil then
            local handler = function()
                requestUse(slot.id)
            end
            button.onClick:AddListener(handler)
            table.insert(listeners, { button = button, handler = handler })
        end
    end
end

local function applySnapshot(snapshot)
    if type(snapshot) ~= "table" then
        return
    end
    if type(snapshot.counts) == "table" then
        UpdateInventory(snapshot.counts)
    end
    if snapshot.health ~= nil then
        SetHealth(snapshot.health, snapshot.maxHealth)
    end
    if type(snapshot.speed) == "table" then
        SetEffectTimer("speed", snapshot.speed.remaining, snapshot.speed.duration)
    end
    if type(snapshot.invisibility) == "table" then
        SetEffectTimer("invisibility", snapshot.invisibility.remaining, snapshot.invisibility.duration)
    end
end

local function syncFromHost(host)
    if host == nil or type(host.GetSnapshot) ~= "function" then
        return
    end
    local ok, snapshot = pcall(function()
        return host.GetSnapshot()
    end)
    if ok then
        applySnapshot(snapshot)
    else
        uiLogger:warnOnce("potion-ui-snapshot-failed", "Runtime Host GetSnapshot failed")
    end
end

local function registerUiWithHost()
    local host, reason = resolveHost()
    if host == nil then
        uiLogger:warnOnce("potion-ui-host-missing",
            "Runtime Host runtime-host.lua unavailable; potion UI stays empty until it is ready",
            "reason=" .. tostring(reason))
        return nil
    end

    if type(host.RegisterUI) ~= "function" then
        uiLogger:warnOnce("potion-ui-register-missing", "Runtime Host RegisterUI is missing")
        return host
    end

    local uiTable = {
        UpdateInventory = UpdateInventory,
        SetHealth = SetHealth,
        SetEffectTimer = SetEffectTimer,
        ShowToast = ShowToast
    }
    host.RegisterUI(uiTable)
    registeredUiTable = uiTable
    return host
end

function Start()
    if runtimeScope == nil then
        uiLogger:warn("potion UI resource scope unavailable", "reason=" .. tostring(runtimeScopeReason))
        return
    end

    local fill = getUiComponent(HEALTH_FILL_PATH, ImageType, "Image")
    if fill ~= nil then
        fill.type = UnityEngine.UI.Image.Type.Filled
        fill.fillMethod = UnityEngine.UI.Image.FillMethod.Horizontal
        fill.fillOrigin = UnityEngine.UI.Image.OriginHorizontal.Left
        fill.fillAmount = 1
    end

    for _, effect in pairs(EFFECTS) do
        setActive(effect.groupPath, false)
        setText(effect.timerPath, "")
    end
    setActive(TOAST_PATH, false)
    toastVisible = false
    toastTimer = 0

    UpdateInventory({})
    SetHealth(100, 100)

    bindSlotButtons()
    local host = registerUiWithHost()
    if host ~= nil then
        syncFromHost(host)
    else
        waitingForHost = true
        hostRetryTimer = 0
        hostRetryCount = 0
    end
end

function Update()
    if waitingForHost then
        hostRetryTimer = hostRetryTimer + Time.deltaTime
        if hostRetryTimer >= HOST_RETRY_INTERVAL then
            hostRetryTimer = 0
            hostRetryCount = hostRetryCount + 1
            local host = registerUiWithHost()
            if host ~= nil then
                waitingForHost = false
                syncFromHost(host)
            elseif hostRetryCount >= HOST_RETRY_LIMIT then
                waitingForHost = false
            end
        end
    end

    if not toastVisible then
        return
    end
    toastTimer = toastTimer + Time.deltaTime
    if toastTimer <= TOAST_HOLD_SECONDS then
        return
    end

    local fade = (toastTimer - TOAST_HOLD_SECONDS) / TOAST_FADE_SECONDS
    if fade >= 1 then
        toastVisible = false
        setActive(TOAST_PATH, false)
        setToastAlpha(1)
        return
    end
    setToastAlpha(1 - fade)
end

function OnDestroy()
    for _, item in ipairs(listeners) do
        if item.button ~= nil and item.handler ~= nil then
            item.button.onClick:RemoveListener(item.handler)
        end
    end
    if hostScript ~= nil and registeredUiTable ~= nil
        and type(hostScript.UnregisterUI) == "function" then
        pcall(hostScript.UnregisterUI, registeredUiTable)
    end
    listeners = {}
    uiComponents = {}
    canvasGroups = {}
    hostScript = nil
    registeredUiTable = nil
    waitingForHost = false
    toastVisible = false
end
