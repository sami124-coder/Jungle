---@id ca91b67a-32ca-415f-9b83-b2aec78967f2
---@sourceScriptId 85f5b050-935c-4ec4-ad20-011957e8f87e
---@referenceName hunter_hud.lua
-- 读取玩家战斗状态并刷新生命条、警戒提示、受击闪屏与死亡面板
---@displayName 猎杀者战斗界面
---@start
---@end

local UnityEngine = CS.UnityEngine
local Color = UnityEngine.Color
local UI = UnityEngine.UI
local Time = UnityEngine.Time
local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")
local logger = Logger.create("hunter-hud")

local runtimeScope = RuntimeScope.from(self)
local hostScript = nil
local hostRetryAt = 0
local refreshAt = 0

local fillImage = nil
local hurtImage = nil
local healthText = nil
local alertText = nil
local stateText = nil
local hintText = nil
local deathPanel = nil
local deathCountdown = nil
local deathHint = nil
local deathTitle = nil
local ready = false

local function getComponent(path, componentType)
  if runtimeScope == nil then return nil end
  local go = runtimeScope:GetGameObjectByPath(path)
  if go == nil then return nil end
  return go:GetComponent(componentType)
end

local function getGameObject(path)
  if runtimeScope == nil then return nil end
  return runtimeScope:GetGameObjectByPath(path)
end

local function setText(path, value)
  local text = getComponent(path, typeof(UI.Text))
  if text ~= nil then
    text.text = value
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

function Start()
  if runtimeScope == nil then
    logger:warnOnce("hud-scope-missing", "战斗界面无法取得资源作用域")
    return
  end

  fillImage = getComponent("hudRoot/healthBarFill", typeof(UI.Image))
  hurtImage = getComponent("hudRoot/hurtFlash", typeof(UI.Image))
  healthText = getComponent("hudRoot/healthText", typeof(UI.Text))
  alertText = getComponent("hudRoot/alertText", typeof(UI.Text))
  stateText = getComponent("hudRoot/stateText", typeof(UI.Text))
  hintText = getComponent("hudRoot/hintText", typeof(UI.Text))
  deathPanel = getGameObject("deathPanel")
  deathCountdown = getComponent("deathPanel/deathCountdown", typeof(UI.Text))
  deathHint = getComponent("deathPanel/deathHint", typeof(UI.Text))
  deathTitle = getComponent("deathPanel/deathTitle", typeof(UI.Text))

  if fillImage ~= nil then
    fillImage.type = UI.Image.Type.Filled
    fillImage.fillMethod = UI.Image.FillMethod.Horizontal
    fillImage.fillOrigin = UI.Image.OriginHorizontal.Left
    fillImage.fillAmount = 1
  end
  if hurtImage ~= nil then
    hurtImage.enabled = true
    hurtImage.color = Color(1, 1, 1, 0)
  end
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
  local t = Time.time
  if t < refreshAt then return end
  refreshAt = t + 0.1

  local h = host()
  if h == nil or type(h.GetHudState) ~= "function" then return end
  local data = h.GetHudState()
  if type(data) ~= "table" then return end

  local maxHp = data.maxHp or 100
  local hp = data.hp or 0
  local ratio = 0
  if maxHp > 0 then
    ratio = math.max(0, math.min(1, hp / maxHp))
  end
  if fillImage ~= nil then
    fillImage.fillAmount = ratio
  end
  if healthText ~= nil then
    healthText.text = string.format("%.0f / %.0f", hp, maxHp)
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
  if hurtImage ~= nil then
    local alpha = data.hurtAlpha or 0
    hurtImage.color = Color(1, 1, 1, alpha)
  end

  if deathPanel ~= nil then
    local dead = data.dead == true
    if deathPanel.activeSelf ~= dead then
      deathPanel:SetActive(dead)
    end
    if dead then
      if deathCountdown ~= nil then
        deathCountdown.text = string.format("%.0f", math.ceil(data.respawnIn or 0))
      end
      if deathHint ~= nil then
        deathHint.text = "即将在草甸重生"
      end
      if deathTitle ~= nil then
        deathTitle.text = "你已被猎杀者击败"
      end
    end
  end
end
