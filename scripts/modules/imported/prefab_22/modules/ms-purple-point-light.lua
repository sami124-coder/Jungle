---@id 758a1c0e-745b-4903-b5dd-e55eadca1d2a
---@referenceName ms-purple-point-light.lua
-- 为骷髅战士创建紫色点光源，强化亡灵魔法氛围
---@start
---@var PurpleLightColor:Color=(0.45,0.05,1,1)
---@name 点光源颜色
---@desc 骷髅战士周围散发的魔法光颜色
---@group 紫色点光源
---@var LightIntensity:number=2.8
---@name 光源强度
---@desc 紫色点光源的亮度
---@group 紫色点光源
---@var LightRange:number=2.4
---@name 光照范围
---@desc 紫色点光源照亮周围的半径
---@group 紫色点光源
---@var LightLocalOffset:Vector3=(0,1.25,0.12)
---@name 光源位置偏移
---@desc 相对骷髅战士根节点的位置，默认靠近胸口和头部
---@group 紫色点光源
---@end

local UnityEngine = CS.UnityEngine

local lightObject = nil
local pointLight = nil

local function getLightColor()
  if PurpleLightColor ~= nil then
    return PurpleLightColor
  end
  return UnityEngine.Color(0.45, 0.05, 1, 1)
end

local function getLightOffset()
  if LightLocalOffset ~= nil then
    return LightLocalOffset
  end
  return UnityEngine.Vector3(0, 1.25, 0.12)
end

local function applyLightSettings()
  if pointLight == nil then return end
  pointLight.type = UnityEngine.LightType.Point
  pointLight.color = getLightColor()
  pointLight.intensity = LightIntensity or 2.8
  pointLight.range = LightRange or 2.4
  pointLight.enabled = true
end

function Start()
  if self == nil or self.transform == nil then return end

  lightObject = UnityEngine.GameObject("PurpleMagicPointLight")
  if lightObject == nil then return end

  lightObject.transform:SetParent(self.transform, false)
  lightObject.transform.localPosition = getLightOffset()
  lightObject.transform.localRotation = UnityEngine.Quaternion.identity
  lightObject.transform.localScale = UnityEngine.Vector3(1, 1, 1)

  pointLight = lightObject:AddComponent(typeof(UnityEngine.Light))
  applyLightSettings()
end

function OnEnable()
  if pointLight ~= nil then
    applyLightSettings()
  end
end

function OnDisable()
  if pointLight ~= nil then
    pointLight.enabled = false
  end
end

function OnDestroy()
  if lightObject ~= nil then
    UnityEngine.Object.Destroy(lightObject)
    lightObject = nil
    pointLight = nil
  end
end