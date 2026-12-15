---@id a8163594-d488-4032-b8cb-27f26c496cab
---@referenceName ms-moonlight-points.lua
-- 为月夜狼人模型创建随模型移动的点光源氛围。
local UnityEngine = CS.UnityEngine

local createdLights = {}

local function addPointLight(name, localPosition, color, intensity, range)
  if self == nil or self.transform == nil then return nil end

  local lightObject = UnityEngine.GameObject(name)
  if lightObject == nil then return nil end

  lightObject.transform:SetParent(self.transform, false)
  lightObject.transform.localPosition = localPosition
  lightObject.transform.localRotation = UnityEngine.Quaternion.identity

  local light = lightObject:AddComponent(typeof(UnityEngine.Light))
  if light ~= nil then
    light.type = UnityEngine.LightType.Point
    light.color = color
    light.intensity = intensity
    light.range = range
    light.shadows = UnityEngine.LightShadows.Soft
  end

  createdLights[#createdLights + 1] = lightObject
  return lightObject
end

function Start()
  -- 冷蓝主光从上后方打出月光轮廓，突出狼首、肩背和毛发边缘。
  addPointLight(
    "MoonBlue_Rim_PointLight",
    UnityEngine.Vector3(-0.45, 1.75, -0.85),
    UnityEngine.Color(0.34, 0.55, 1.0, 1.0),
    2.4,
    3.2
  )

  -- 血红低位光靠近利爪与胸腹，强化狂暴和失控感。
  addPointLight(
    "BloodRed_Claw_PointLight",
    UnityEngine.Vector3(0.48, 0.88, 0.72),
    UnityEngine.Color(1.0, 0.13, 0.07, 1.0),
    1.45,
    2.1
  )

  -- 微弱琥珀补光让破损皮甲与兽骨饰品更容易被看见。
  addPointLight(
    "Amber_Detail_PointLight",
    UnityEngine.Vector3(0.0, 1.22, 0.42),
    UnityEngine.Color(1.0, 0.58, 0.2, 1.0),
    0.65,
    1.6
  )
end

function OnDestroy()
  for i = #createdLights, 1, -1 do
    local lightObject = createdLights[i]
    if lightObject ~= nil then
      UnityEngine.Object.Destroy(lightObject)
    end
    createdLights[i] = nil
  end
end