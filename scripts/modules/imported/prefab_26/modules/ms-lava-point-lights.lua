---@id 29c685e5-bc94-4e6b-bea7-ab239eea57a8
---@referenceName ms-lava-point-lights.lua
-- 为火山熔岩巨人添加红、橙、黄三组点光源，强化岩浆发光氛围。
---@start
---@var LightIntensity:number=3.5
---@name 光源强度
---@desc 红橙黄点光源的基础亮度。
---@group 熔岩光源
---@var LightRange:number=4.5
---@name 光源范围
---@desc 点光源照亮周围的距离，单位为米。
---@group 熔岩光源
---@var EnableFlicker:boolean=true
---@name 岩浆闪烁
---@desc 开启后点光源会轻微明暗跳动，模拟岩浆脉动。
---@group 熔岩光源
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local GameObject = UnityEngine.GameObject
local LightType = UnityEngine.LightType
local Color = UnityEngine.Color
local Vector3 = UnityEngine.Vector3
local Object = UnityEngine.Object

local createdLights = {}

local lightConfigs = {
  {
    name = "LavaPoint_Orange_Core",
    color = Color(1.0, 0.32, 0.04, 1.0),
    localPosition = Vector3(0.0, 1.12, 0.08),
    intensityScale = 1.15,
    rangeScale = 1.0,
    phase = 0.0
  },
  {
    name = "LavaPoint_Red_Left",
    color = Color(1.0, 0.05, 0.02, 1.0),
    localPosition = Vector3(-0.48, 0.86, 0.06),
    intensityScale = 0.85,
    rangeScale = 0.82,
    phase = 1.7
  },
  {
    name = "LavaPoint_Yellow_Head",
    color = Color(1.0, 0.78, 0.12, 1.0),
    localPosition = Vector3(0.26, 1.45, 0.04),
    intensityScale = 0.72,
    rangeScale = 0.72,
    phase = 3.1
  }
}

local function setLightsEnabled(enabled)
  for i = 1, #createdLights do
    local item = createdLights[i]
    if item ~= nil and item.light ~= nil then
      item.light.enabled = enabled
    end
  end
end

local function cleanupLights()
  for i = #createdLights, 1, -1 do
    local item = createdLights[i]
    if item ~= nil and item.gameObject ~= nil then
      Object.Destroy(item.gameObject)
    end
    createdLights[i] = nil
  end
end

local function createLight(config)
  local root = self.transform
  if root == nil then return end

  local lightGo = GameObject(config.name)
  if lightGo == nil then return end

  lightGo.transform:SetParent(root, false)
  lightGo.transform.localPosition = config.localPosition

  local light = lightGo:AddComponent(typeof(UnityEngine.Light))
  if light == nil then
    Object.Destroy(lightGo)
    return
  end

  light.type = LightType.Point
  light.color = config.color
  light.range = LightRange * config.rangeScale
  light.intensity = LightIntensity * config.intensityScale
  light.bounceIntensity = 0.35

  createdLights[#createdLights + 1] = {
    gameObject = lightGo,
    light = light,
    baseIntensity = light.intensity,
    phase = config.phase
  }
end

local function createLights()
  cleanupLights()
  for i = 1, #lightConfigs do
    createLight(lightConfigs[i])
  end
end

function Start()
  createLights()
end

function OnEnable()
  setLightsEnabled(true)
end

function OnDisable()
  setLightsEnabled(false)
end

function OnDestroy()
  cleanupLights()
end

function Update()
  if not EnableFlicker then
    for i = 1, #createdLights do
      local item = createdLights[i]
      if item ~= nil and item.light ~= nil then
        item.light.intensity = item.baseIntensity
      end
    end
    return
  end

  local t = Time.time
  for i = 1, #createdLights do
    local item = createdLights[i]
    if item ~= nil and item.light ~= nil then
      local pulse = 0.88 + 0.10 * math.sin(t * 2.3 + item.phase) + 0.05 * math.sin(t * 5.1 + item.phase * 1.4)
      item.light.intensity = item.baseIntensity * pulse
    end
  end
end