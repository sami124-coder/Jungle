---@id ebdbe434-4eec-499e-93db-568c5d0329a9
---@sourceScriptId 85f5b050-935c-4ec4-ad20-011957e8f87e
---@referenceName hunter_hud.lua
-- 读取玩家战斗状态并刷新角落生命/警戒图标、小地图点位、提示文字与死亡面板
---@displayName 猎杀者战斗界面
---@start
---@end

local UnityEngine = CS.UnityEngine
local Color = UnityEngine.Color
local Vector2 = UnityEngine.Vector2
local UI = UnityEngine.UI
local Time = UnityEngine.Time
local TextType = typeof(UI.Text)
local ImageType = typeof(UI.Image)
local RectTransformType = typeof(UnityEngine.RectTransform)
local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")
local logger = Logger.create("hunter-hud")

local runtimeScope = RuntimeScope.from(self)
local hostScript = nil
local hostRetryAt = 0
local refreshAt = 0

-- 小地图：网格直径 224px 对应 320m 场地，点位父节点为 248x248 的 minimapField。
local WORLD_SIZE = 320
local MINIMAP_GRID_SIZE = 224
local MINIMAP_CLAMP = 106

-- 警戒三角配色：安全绿、搜寻黄、危险红（危险时脉冲）。
local COLOR_SAFE = Color(0.45, 0.98, 0.32, 1)
local COLOR_SEARCH = Color(1, 0.82, 0.22, 1)
local COLOR_DANGER = Color(1, 0.28, 0.22, 1)
local COLOR_HURT = Color(1, 0.24, 0.18, 0)

local fillImage = nil
local hurtImage = nil
local healthText = nil
local healthMaxText = nil
local alertIcon = nil
local alertText = nil
local stateText = nil
local hintText = nil
local minimapPlayerGo = nil
local minimapPlayerRect = nil
local minimapHunterGo = nil
local minimapHunterRect = nil
local minimapDistanceText = nil
local deathPanel = nil
local deathCountdown = nil
local deathHint = nil
local deathTitle = nil
local ready = false

local function getGameObject(path, label)
  if runtimeScope == nil then return nil end
  local go = runtimeScope:GetGameObjectByPath(path)
  if go == nil then
    logger:warnOnce("hud-missing-go-" .. label, "战斗界面缺少控件", path)
  end
  return go
end

local function getComponent(path, componentType, label)
  local go = getGameObject(path, label)
  if go == nil then return nil end
  local component = go:GetComponent(componentType)
  if component == nil then
    logger:warnOnce("hud-missing-component-" .. label, "战斗界面控件缺少组件", path)
  end
  return component
end

local function clampNumber(value, minValue, maxValue)
  if value < minValue then return minValue end
  if value > maxValue then return maxValue end
  return value
end

-- 世界坐标（-160..160）转换为小地图点位坐标（网格半径 112px，限制在 ±106 内）。
local function toMinimapPoint(worldX, worldZ)
  local px = (tonumber(worldX) or 0) / WORLD_SIZE * MINIMAP_GRID_SIZE
  local py = (tonumber(worldZ) or 0) / WORLD_SIZE * MINIMAP_GRID_SIZE
  return clampNumber(px, -MINIMAP_CLAMP, MINIMAP_CLAMP),
    clampNumber(py, -MINIMAP_CLAMP, MINIMAP_CLAMP)
end

local function setupCenteredDot(rect)
  if rect == nil then return end
  rect.anchorMin = Vector2(0.5, 0.5)
  rect.anchorMax = Vector2(0.5, 0.5)
  rect.pivot = Vector2(0.5, 0.5)
  rect.anchoredPosition = Vector2(0, 0)
end

local function setActiveSafe(go, active)
  if go ~= nil and go.activeSelf ~= active then
    go:SetActive(active)
  end
end

local function host()
  if hostScript ~= nil then return hostScript end
  local t = Time.time
  if t < hostRetryAt then return nil end
  hostRetryAt = t + 1
  if runtimeScope == nil then return nil end
  hostScript = runtimeScope:GetRuntimeHostScript("player_combat.lua")
  return hostScript
end

local function alertColor(threat, now)
  if threat >= 2 then
    local pulse = 0.55 + 0.45 * math.abs(math.sin(now * 6))
    return Color(COLOR_DANGER.r, COLOR_DANGER.g, COLOR_DANGER.b, pulse)
  end
  if threat >= 1 then
    return COLOR_SEARCH
  end
  return COLOR_SAFE
end

function Start()
  if runtimeScope == nil then
    logger:warnOnce("hud-scope-missing", "战斗界面无法取得资源作用域")
    return
  end

  fillImage = getComponent("hudRoot/healthPanel/healthBarFill", ImageType, "healthBarFill")
  hurtImage = getComponent("hudRoot/healthPanel/hurtIcon", ImageType, "hurtIcon")
  healthText = getComponent("hudRoot/healthPanel/healthText", TextType, "healthText")
  healthMaxText = getComponent("hudRoot/healthPanel/healthMaxText", TextType, "healthMaxText")
  alertIcon = getComponent("hudRoot/alertPanel/alertIcon", ImageType, "alertIcon")
  alertText = getComponent("hudRoot/alertPanel/alertText", TextType, "alertText")
  stateText = getComponent("hudRoot/alertPanel/stateText", TextType, "stateText")
  hintText = getComponent("hudRoot/hintText", TextType, "hintText")

  minimapPlayerGo = getGameObject("hudRoot/minimap/minimapField/minimapPlayer", "minimapPlayer")
  minimapPlayerRect = minimapPlayerGo ~= nil
    and minimapPlayerGo:GetComponent(RectTransformType) or nil
  minimapHunterGo = getGameObject("hudRoot/minimap/minimapField/minimapHunter", "minimapHunter")
  minimapHunterRect = minimapHunterGo ~= nil
    and minimapHunterGo:GetComponent(RectTransformType) or nil
  minimapDistanceText = getComponent("hudRoot/minimap/minimapDistance", TextType, "minimapDistance")

  deathPanel = getGameObject("deathPanel", "deathPanel")
  deathCountdown = getComponent("deathPanel/deathCountdown", TextType, "deathCountdown")
  deathHint = getComponent("deathPanel/deathHint", TextType, "deathHint")
  deathTitle = getComponent("deathPanel/deathTitle", TextType, "deathTitle")

  if fillImage ~= nil then
    fillImage.type = UI.Image.Type.Filled
    fillImage.fillMethod = UI.Image.FillMethod.Horizontal
    fillImage.fillOrigin = UI.Image.OriginHorizontal.Left
    fillImage.fillAmount = 1
  end
  if hurtImage ~= nil then
    hurtImage.enabled = true
    hurtImage.color = COLOR_HURT
  end
  if alertIcon ~= nil then
    alertIcon.color = COLOR_SAFE
  end
  setupCenteredDot(minimapPlayerRect)
  setupCenteredDot(minimapHunterRect)
  if deathPanel ~= nil then
    deathPanel:SetActive(false)
  end

  ready = fillImage ~= nil and healthText ~= nil
  if not ready then
    logger:warnOnce("hud-controls-missing", "战斗界面缺少关键控件")
  end
end

function Update()
  if not ready then return end
  local now = Time.time
  if now < refreshAt then return end
  refreshAt = now + 0.1

  local h = host()
  if h == nil or type(h.GetHudState) ~= "function" then return end
  local data = h.GetHudState()
  if type(data) ~= "table" then return end

  -- 生命数值与细血条
  local maxHp = tonumber(data.maxHp) or 100
  if maxHp <= 0 then maxHp = 100 end
  local hp = math.max(0, tonumber(data.hp) or 0)
  if fillImage ~= nil then
    fillImage.fillAmount = clampNumber(hp / maxHp, 0, 1)
  end
  if healthText ~= nil then
    healthText.text = string.format("%.0f", hp)
  end
  if healthMaxText ~= nil then
    healthMaxText.text = string.format("/ %.0f", maxHp)
  end

  -- 受击：只让生命图标旁的血滴闪红，不做全屏闪屏
  if hurtImage ~= nil then
    local hurtAlpha = clampNumber(tonumber(data.hurtAlpha) or 0, 0, 1)
    hurtImage.color = Color(COLOR_HURT.r, COLOR_HURT.g, COLOR_HURT.b, hurtAlpha)
  end

  -- 警戒三角配色与文案
  local threat = tonumber(data.threat) or 0
  if alertIcon ~= nil then
    alertIcon.color = alertColor(threat, now)
  end
  if alertText ~= nil and data.alertText ~= nil then
    alertText.text = data.alertText
  end
  if stateText ~= nil and data.stateText ~= nil then
    stateText.text = data.stateText
  end
  if hintText ~= nil and data.hintText ~= nil then
    hintText.text = data.hintText
  end

  -- 小地图点位（北朝上，+Z 在上方）
  local playerVisible = data.playerVisible ~= false
  setActiveSafe(minimapPlayerGo, playerVisible)
  if minimapPlayerRect ~= nil then
    local px, py = toMinimapPoint(data.playerX, data.playerZ)
    minimapPlayerRect.anchoredPosition = Vector2(px, py)
  end

  local hunterVisible = data.hunterVisible == true
  setActiveSafe(minimapHunterGo, hunterVisible)
  if minimapHunterRect ~= nil then
    local hx, hy = toMinimapPoint(data.hunterX, data.hunterZ)
    minimapHunterRect.anchoredPosition = Vector2(hx, hy)
  end
  if minimapDistanceText ~= nil then
    if hunterVisible and data.distance ~= nil then
      minimapDistanceText.text = string.format("距离 %.0f m", tonumber(data.distance) or 0)
    else
      minimapDistanceText.text = "距离 -- m"
    end
  end

  -- 死亡面板（沿用原显隐与倒计时逻辑）
  if deathPanel ~= nil then
    local dead = data.dead == true
    setActiveSafe(deathPanel, dead)
    if dead then
      if deathCountdown ~= nil then
        deathCountdown.text = string.format("%.0f", math.ceil(tonumber(data.respawnIn) or 0))
      end
      if deathHint ~= nil then
        deathHint.text = "即将重生"
      end
      if deathTitle ~= nil then
        deathTitle.text = "你已被猎杀者击败"
      end
    end
  end
end
