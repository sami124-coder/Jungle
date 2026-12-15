---@id fa4a1a5d-d0ef-40fd-85b9-d7a2da504b73
---@referenceName ms-hell-lights.lua
-- 为地狱三头犬添加火焰氛围点光源。
---@start
---@var EnableLights:boolean=true
---@name 启用点光源
---@desc 开启后在三张犬口和熔岩基座附近生成暖色点光源
---@group 光源
---@var FlameLightColor:Color=(1,0.28,0.04,1)
---@name 火焰光颜色
---@desc 三头犬喷火与地面熔岩的暖色光
---@group 光源
---@var MouthLightIntensity:number=2.2
---@name 犬口光强度
---@desc 三个犬口附近点光源的亮度
---@group 光源
---@var MouthLightRange:number=2.4
---@name 犬口光范围
---@desc 三个犬口附近点光源的照亮范围
---@group 光源
---@var GroundLightIntensity:number=1.4
---@name 地面光强度
---@desc 熔岩基座附近点光源的亮度
---@group 光源
---@var GroundLightRange:number=2.8
---@name 地面光范围
---@desc 熔岩基座附近点光源的照亮范围
---@group 光源
---@end

local UnityEngine = CS.UnityEngine
local GameObject = CS.UnityEngine.GameObject
local Light = CS.UnityEngine.Light
local LightType = CS.UnityEngine.LightType
local Vector3 = CS.UnityEngine.Vector3
local Object = CS.UnityEngine.Object

local lightObjects = {}

local function createPointLight(name, localPosition, intensity, range)
  if self == nil or self.transform == nil then return end

  local go = GameObject(name)
  if go == nil then return end

  go.transform:SetParent(self.transform, false)
  go.transform.localPosition = localPosition
  go.transform.localRotation = UnityEngine.Quaternion.identity
  go.transform.localScale = Vector3(1, 1, 1)

  local light = go:AddComponent(typeof(Light))
  if light ~= nil then
    light.type = LightType.Point
    light.color = FlameLightColor
    light.intensity = intensity
    light.range = range
    light.shadows = UnityEngine.LightShadows.Soft
  end

  table.insert(lightObjects, go)
end

local function destroyLights()
  for i = #lightObjects, 1, -1 do
    local go = lightObjects[i]
    if go ~= nil then
      Object.Destroy(go)
    end
    lightObjects[i] = nil
  end
end

function Start()
  if not EnableLights then return end

  -- 模型归档后约为宽 1.33m、高 1.86m、深 2.45m；以下位置按根节点局部空间设置。
  createPointLight("Cerberus_LeftMouth_PointLight", Vector3(-0.42, 1.33, 0.42), MouthLightIntensity, MouthLightRange)
  createPointLight("Cerberus_CenterMouth_PointLight", Vector3(0, 1.48, 0.48), MouthLightIntensity * 1.15, MouthLightRange)
  createPointLight("Cerberus_RightMouth_PointLight", Vector3(0.42, 1.33, 0.42), MouthLightIntensity, MouthLightRange)
  createPointLight("Cerberus_LavaBase_PointLight", Vector3(0, 0.18, 0), GroundLightIntensity, GroundLightRange)
end

function OnDisable()
  destroyLights()
end

function OnDestroy()
  destroyLights()
end