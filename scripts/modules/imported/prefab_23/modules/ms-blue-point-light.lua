---@id 16399289-10cc-42b4-a30c-481e448f2477
---@referenceName ms-blue-point-light.lua
-- 为亡灵骑士模型增加可调节的蓝色点光源。
---@start
---@var LightOffset:Vector3=(0,1.25,0.05)
---@name 光源位置偏移
---@desc 相对模型根节点的位置，默认靠近骑士胸口与镰刀区域
---@group 蓝色点光源
---@var LightColor:Color=(0.05,0.35,1,1)
---@name 光源颜色
---@desc 点光源的蓝色光照颜色
---@group 蓝色点光源
---@var LightIntensity:number=3.5
---@name 光源强度
---@desc 蓝色点光源的亮度
---@group 蓝色点光源
---@var LightRange:number=3
---@name 光源范围
---@desc 蓝色点光源影响范围，单位米
---@group 蓝色点光源
---@end

local UnityEngine = CS.UnityEngine

local lightObject = nil
local pointLight = nil

local function destroyLight()
  if lightObject ~= nil then
    UnityEngine.Object.Destroy(lightObject)
    lightObject = nil
    pointLight = nil
  end
end

function Start()
  destroyLight()

  lightObject = UnityEngine.GameObject("BluePointLight")
  if lightObject == nil or self == nil or self.transform == nil then
    return
  end

  lightObject.transform:SetParent(self.transform, false)
  lightObject.transform.localPosition = LightOffset
  lightObject.transform.localRotation = UnityEngine.Quaternion.identity
  lightObject.transform.localScale = UnityEngine.Vector3(1, 1, 1)

  pointLight = lightObject:AddComponent(typeof(UnityEngine.Light))
  if pointLight == nil then
    return
  end

  pointLight.type = UnityEngine.LightType.Point
  pointLight.color = LightColor
  pointLight.intensity = LightIntensity
  pointLight.range = LightRange
  pointLight.shadows = UnityEngine.LightShadows.Soft
end

function OnDisable()
  destroyLight()
end

function OnDestroy()
  destroyLight()
end