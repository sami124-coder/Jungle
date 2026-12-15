---@id 3c251117-c681-4f2a-95a2-cb8e6bdb25f2
---@referenceName ms-glow.lua
-- 让南瓜灯持续散发温暖火光，并在运行时为灯芯挂上点光源
---@displayName 南瓜灯火光
---@start
---@var EnablePointLight:boolean=true
---@name 启用点光源
---@desc 关闭后只保留灯芯自发光，不再照亮周围地面
---@var LightIntensity:number=2.4
---@name 照亮强度
---@var LightRange:number=3
---@name 照亮范围
---@desc 点光源能够照亮的距离，单位米
---@var FlickerStrength:number=0.2
---@name 闪烁幅度
---@desc 0 表示稳定常亮，数值越大火光跳动越明显
---@var GlowColor:Color=(1,0.58,0.22,1)
---@name 火光颜色
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local Color = UnityEngine.Color
local RuntimeScope = require("official.core.runtime_scope")
local Logger = require("official.core.logger")

local logger = Logger.create("ms-jack-o-lantern")
local runtimeScope = RuntimeScope.from(self)

-- 节点路径与模型源码保持一致，修改模型结构时同步更新。
local LIGHT_ANCHOR_PATH = "ModelRoot/GlowLightAnchor"
local GLOW_NODE_PATH = "ModelRoot/GlowInterior/GlowCore"
-- 灯芯自发光的最高亮度倍数，让雕花孔洞在白天也看得出火光。
local EMISSION_GAIN = 2.6

local glowMaterials = {}
local lightAnchor = nil
local lightComponent = nil
local elapsed = 0
local started = false

-- 缓存灯芯材质，只保留支持自发光的材质实例。
local function cacheGlowMaterials()
  if runtimeScope == nil then return end

  local glowTransform = runtimeScope:GetTransformByPath(GLOW_NODE_PATH)
  if glowTransform == nil then
    logger:warnOnce("glow-node-missing", "glow node not found:", GLOW_NODE_PATH)
    return
  end

  local renderer = glowTransform.gameObject:GetComponent(typeof(UnityEngine.Renderer))
  if renderer == nil then
    logger:warnOnce("glow-renderer-missing", "glow renderer not found")
    return
  end

  local material = renderer.material
  if material == nil or not material:HasProperty("_EmissionColor") then
    logger:warnOnce("glow-emission-missing", "glow material has no emission property")
    return
  end

  material:EnableKeyword("_EMISSION")
  glowMaterials[#glowMaterials + 1] = material
end

-- 在光源锚点上创建（或复用）点光源，关闭阴影以避免穿墙照明被遮挡。
local function attachLight()
  if not EnablePointLight then
    if lightComponent ~= nil then
      lightComponent.enabled = false
    end
    return
  end

  if lightComponent == nil then
    if runtimeScope == nil then return end

    if lightAnchor == nil then
      lightAnchor = runtimeScope:GetTransformByPath(LIGHT_ANCHOR_PATH)
      if lightAnchor == nil then
        logger:warnOnce("light-anchor-missing", "light anchor not found:", LIGHT_ANCHOR_PATH)
        return
      end
    end

    local existing = lightAnchor.gameObject:GetComponent(typeof(UnityEngine.Light))
    if existing ~= nil then
      lightComponent = existing
    else
      local createdOk, created = pcall(function()
        return lightAnchor.gameObject:AddComponent(typeof(UnityEngine.Light))
      end)
      if not createdOk or created == nil then
        logger:warnOnce("light-create-failed", "point light could not be created")
        return
      end
      lightComponent = created
    end

    lightComponent.type = UnityEngine.LightType.Point
    lightComponent.shadows = UnityEngine.LightShadows.None
    lightComponent.renderMode = UnityEngine.LightRenderMode.Auto
  end

  lightComponent.enabled = true
  lightComponent.range = math.max(0.1, LightRange)
  lightComponent.intensity = math.max(0, LightIntensity)
  lightComponent.color = Color(GlowColor.r, GlowColor.g, GlowColor.b, 1)
end

-- 叠加多段不同频率的抖动，得到不规则的火焰跳动。
local function flickerFactor(time)
  return 1
    + FlickerStrength * 0.55 * math.sin(time * 9.3)
    + FlickerStrength * 0.30 * math.sin(time * 16.9 + 1.7)
    + FlickerStrength * 0.15 * math.sin(time * 4.1 + 0.6)
end

local function applyGlow(factor)
  if lightComponent ~= nil then
    lightComponent.intensity = math.max(0, LightIntensity * factor)
  end

  local gain = EMISSION_GAIN * math.max(0.05, factor)
  local emission = Color(GlowColor.r * gain, GlowColor.g * gain, GlowColor.b * gain, 1)
  for i = 1, #glowMaterials do
    glowMaterials[i]:SetColor("_EmissionColor", emission)
  end
end

function Start()
  if runtimeScope == nil then
    logger:warnOnce("scope-unavailable", "runtime scope unavailable:", tostring(runtimeScopeReason))
    return
  end

  started = true
  cacheGlowMaterials()
  attachLight()
  applyGlow(1)
end

function OnEnable()
  if started then
    attachLight()
  end
end

function OnDisable()
  if lightComponent ~= nil then
    lightComponent.enabled = false
  end
end

function Update()
  if not started then return end

  elapsed = elapsed + Time.deltaTime
  applyGlow(flickerFactor(elapsed))
end