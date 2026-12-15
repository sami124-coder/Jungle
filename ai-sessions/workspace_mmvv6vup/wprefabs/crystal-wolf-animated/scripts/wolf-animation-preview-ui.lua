---@id 3110805b-610f-4d40-b501-d92156b3ebef
---@referenceName wolf-animation-preview-ui.lua
-- 连接动作预览面板按钮与水晶狼动画控制器
---@displayName 水晶狼动作预览界面

local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")
local logger = Logger.create("wolf-anim-ui")
local runtimeScope, runtimeScopeReason = RuntimeScope.from(self)

local HOST_SCRIPT_ID = "wolf-animation-controller.lua"
local BUTTONS = {
  { path = "previewPanel/actionGrid/idleBtn", name = "Idle" },
  { path = "previewPanel/actionGrid/walkBtn", name = "Walk" },
  { path = "previewPanel/actionGrid/runBtn", name = "Run" },
  { path = "previewPanel/actionGrid/sprintBtn", name = "Sprint" },
  { path = "previewPanel/actionGrid/lookAroundBtn", name = "LookAround" },
  { path = "previewPanel/actionGrid/howlBtn", name = "Howl" },
  { path = "previewPanel/actionGrid/alertBtn", name = "Alert" },
  { path = "previewPanel/actionGrid/growlBtn", name = "Growl" },
  { path = "previewPanel/actionGrid/biteBtn", name = "Bite" },
  { path = "previewPanel/actionGrid/pounceBtn", name = "Pounce" },
  { path = "previewPanel/actionGrid/jumpBtn", name = "Jump" },
  { path = "previewPanel/actionGrid/hitReactionBtn", name = "HitReaction" },
  { path = "previewPanel/actionGrid/defeatBtn", name = "Defeat" },
  { path = "previewPanel/actionGrid/sleepBtn", name = "Sleep" },
}

local listeners = {}
local statusText = nil
local hostScript = nil
local pollTimer = 0
local lastShownState = nil

local function getHost()
  if hostScript ~= nil then return hostScript end
  if runtimeScope == nil then return nil end
  local script, reason = runtimeScope:GetRuntimeHostScript(HOST_SCRIPT_ID)
  if script == nil then
    logger:warnOnce("host-missing", "未找到水晶狼动画控制器", reason or runtimeScopeReason)
    return nil
  end
  hostScript = script
  return hostScript
end

local function setStatus(text)
  if statusText == nil then return end
  statusText.text = text
end

local function refreshStatus()
  local host = getHost()
  if host == nil or type(host.GetState) ~= "function" then return end
  local state = host.GetState()
  if state == nil or state == lastShownState then return end
  lastShownState = state
  setStatus("当前动作：" .. tostring(state))
end

local function requestAction(name)
  local host = getHost()
  if host == nil or type(host.PlayState) ~= "function" then
    setStatus("控制器不可用")
    return
  end
  -- 预览面板使用强制切换，便于在倒地状态下继续逐个测试其它动作。
  local played = host.PlayState(name, true)
  if played then
    lastShownState = name
    setStatus("当前动作：" .. name)
  else
    setStatus("无法播放：" .. name)
  end
end

local function bindButton(path, actionName)
  if runtimeScope == nil then return end
  local node = runtimeScope:GetGameObjectByPath(path)
  if node == nil then
    logger:warnOnce("button-missing-" .. actionName, "未找到预览按钮", path)
    return
  end
  local button = node:GetComponent(typeof(CS.UnityEngine.UI.Button))
  if button == nil then
    logger:warnOnce("button-component-" .. actionName, "预览控件不是按钮", path)
    return
  end
  local handler = function()
    requestAction(actionName)
  end
  button.onClick:AddListener(handler)
  listeners[#listeners + 1] = { button = button, handler = handler }
end

function Start()
  if runtimeScope == nil then
    logger:warnOnce("scope-missing", "无法取得界面作用域", runtimeScopeReason)
    return
  end
  local statusNode = runtimeScope:GetGameObjectByPath("previewPanel/previewStatus")
  if statusNode ~= nil then
    statusText = statusNode:GetComponent(typeof(CS.UnityEngine.UI.Text))
  end
  for _, item in ipairs(BUTTONS) do
    bindButton(item.path, item.name)
  end
  refreshStatus()
end

function Update()
  pollTimer = pollTimer + CS.UnityEngine.Time.deltaTime
  if pollTimer < 0.25 then return end
  pollTimer = 0
  refreshStatus()
end

function OnDestroy()
  for _, item in ipairs(listeners) do
    if item.button ~= nil and item.handler ~= nil then
      item.button.onClick:RemoveListener(item.handler)
    end
  end
  listeners = {}
end
