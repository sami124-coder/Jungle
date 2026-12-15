---@id 75828c6e-679c-4b62-afbd-4d8c7e6ed652
---@referenceName ui_character_hud.lua
-- 角色切换 HUD：显示当前角色并响应切换按钮
---@displayName 角色切换界面

local UnityEngine = CS.UnityEngine
local ButtonType = typeof(CS.UnityEngine.UI.Button)
local TextType = typeof(CS.UnityEngine.UI.Text)
local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")

local logger = Logger.create("character-hud")
local runtimeScope, scopeReason = RuntimeScope.from(self)

local HOST_SCRIPT_ID = "switch_controller.lua"
local listeners = {}
local cachedHost = nil
local nameText = nil
local statusText = nil
local lastModeName = nil
local refreshAt = 0

local function getComponent(path, componentType, label)
  if runtimeScope == nil then return nil end
  local ok, go, reason = pcall(function()
    return runtimeScope:GetGameObjectByPath(path)
  end)
  if not ok or go == nil then
    logger:warnOnce("missing-" .. label, "UI 控件未找到: " .. tostring(path))
    return nil
  end
  local found = nil
  pcall(function()
    found = go:GetComponent(componentType)
  end)
  if found == nil then
    logger:warnOnce("component-" .. label, "UI 组件未找到: " .. tostring(path))
  end
  return found
end

local function getHost()
  if cachedHost ~= nil then return cachedHost end
  if runtimeScope == nil then return nil end
  local ok, host = pcall(function()
    return runtimeScope:GetRuntimeHostScript(HOST_SCRIPT_ID)
  end)
  if ok and host ~= nil then
    cachedHost = host
  end
  return cachedHost
end

local function refresh()
  local host = getHost()
  local modeName = "主角"
  if host ~= nil and type(host.GetModeName) == "function" then
    local ok, value = pcall(function() return host.GetModeName() end)
    if ok and value ~= nil then modeName = value end
  end
  if nameText ~= nil and lastModeName ~= modeName then
    nameText.text = modeName
    lastModeName = modeName
  end
  if statusText ~= nil then
    if modeName == "Ghost Knight" then
      statusText.text = "持剑行走，持续移动 1 秒后奔跑"
    else
      statusText.text = "可自由移动"
    end
  end
end

local function onSwitchClicked()
  local host = getHost()
  if host == nil or type(host.ToggleCharacter) ~= "function" then
    logger:warnOnce("host-missing", "角色切换 Host 不可用")
    return
  end
  pcall(function() host.ToggleCharacter() end)
  refreshAt = 0
  refresh()
end

function Start()
  if runtimeScope == nil then
    logger:warn("HUD 作用域不可用", tostring(scopeReason))
    return
  end
  nameText = getComponent("Root/CharacterPanel/CharacterNameLabel", TextType, "name")
  statusText = getComponent("Root/CharacterPanel/CharacterStatusLabel", TextType, "status")
  local button = getComponent("Root/SwitchButton", ButtonType, "switch")
  if button ~= nil then
    local handler = function() onSwitchClicked() end
    pcall(function() button.onClick:AddListener(handler) end)
    table.insert(listeners, { button = button, handler = handler })
  end
  refresh()
end

function Update()
  if UnityEngine.Time.time < refreshAt then return end
  refreshAt = UnityEngine.Time.time + 0.3
  refresh()
end

function OnDestroy()
  for _, item in ipairs(listeners) do
    if item.button ~= nil and item.handler ~= nil then
      pcall(function() item.button.onClick:RemoveListener(item.handler) end)
    end
  end
  listeners = {}
end
