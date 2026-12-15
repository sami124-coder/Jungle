---@id 915887a6-48b3-4f90-bbe3-e61e544b9a8c
---@referenceName ms-petal-fall.lua
-- 让红色梅花花瓣从石盆红梅的枝冠范围持续缓慢飘落
---@displayName 梅花飘落
---@start
---@var PetalCount:int=32
---@name 花瓣数量
---@desc 同时飘落的花瓣数量
---@var FallSpeed:number=0.15
---@name 飘落速度
---@desc 花瓣每秒下落的距离，单位米
---@var SwayAmount:number=0.13
---@name 飘摆幅度
---@desc 花瓣横向轻摆的最大距离，单位米
---@var FlutterAmount:number=0.014
---@name 悬浮起伏
---@desc 花瓣上下轻浮的幅度，单位米
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")

local runtimeScope, scopeReason = RuntimeScope.from(self)
local logger = Logger.create("ms-petal-fall")

-- 模型局部坐标下的整体高度与枝冠范围，枝冠从石盆上方开始。
local TREE_HEIGHT = 0.998047
local CROWN_BOTTOM = 0.38
local CROWN_TOP = 0.985
local CROWN_RADIUS_X = 0.34
local CROWN_RADIUS_Z = 0.21
local PETAL_COLORS = {
  { 0.98, 0.16, 0.20 },
  { 0.99, 0.34, 0.38 },
  { 0.98, 0.52, 0.55 },
  { 0.90, 0.09, 0.13 },
}
local TEXTURE_PROPERTY_FALLBACKS = {
  "_BaseMap",
  "_MainTex",
  "_BaseColorMap",
  "baseColorTexture",
  "_BumpMap",
  "_NormalMap",
  "normalTexture",
  "_MetallicGlossMap",
  "_SpecGlossMap",
  "_MaskMap",
  "_OcclusionMap",
  "_EmissionMap",
  "_DetailMask",
  "_ParallaxMap",
  "metallicRoughnessTexture",
  "occlusionTexture",
  "emissiveTexture",
}

local rootTransform = nil
local petalMaterials = {}
local petals = {}
local initialized = false
local elapsed = 0
local petalWidth = 0.03
local petalThickness = 0.004
local petalDepth = 0.019
local randomState = 20261020

local function nextRandom()
  randomState = (randomState * 48271) % 2147483647
  return randomState / 2147483647
end

local function clearInheritedTextures(material)
  local clearedProperties = {}
  local queried, textureNames = pcall(function()
    return material:GetTexturePropertyNames()
  end)
  if queried and textureNames ~= nil then
    for i = 0, textureNames.Length - 1 do
      local propertyName = textureNames[i]
      if propertyName ~= nil then
        clearedProperties[propertyName] = true
        material:SetTexture(propertyName, nil)
      end
    end
  end

  for i = 1, #TEXTURE_PROPERTY_FALLBACKS do
    local propertyName = TEXTURE_PROPERTY_FALLBACKS[i]
    if clearedProperties[propertyName] ~= true and material:HasProperty(propertyName) then
      material:SetTexture(propertyName, nil)
    end
  end
end

local function setFloatIfPresent(material, propertyName, value)
  if material:HasProperty(propertyName) then
    material:SetFloat(propertyName, value)
  end
end

local function buildPetalMaterial(sourceMaterial, rgb)
  if sourceMaterial == nil then
    return nil
  end

  local material = UnityEngine.Material(sourceMaterial)
  clearInheritedTextures(material)

  local color = UnityEngine.Color(rgb[1], rgb[2], rgb[3], 1)
  if material:HasProperty("_BaseColor") then
    material:SetColor("_BaseColor", color)
  elseif material:HasProperty("_Color") then
    material:SetColor("_Color", color)
  elseif material:HasProperty("baseColorFactor") then
    material:SetColor("baseColorFactor", color)
  else
    logger:warnOnce("petal-color-property-missing", "花瓣材质没有可识别的颜色属性，将保留原有外观")
  end

  setFloatIfPresent(material, "_Metallic", 0)
  setFloatIfPresent(material, "_Glossiness", 0.12)
  setFloatIfPresent(material, "_Smoothness", 0.12)
  setFloatIfPresent(material, "_BumpScale", 0)
  setFloatIfPresent(material, "_OcclusionStrength", 0)
  setFloatIfPresent(material, "_AlphaClip", 0)
  setFloatIfPresent(material, "_Cutoff", 0)

  return material
end

local function findSourceMaterial()
  local renderer = nil
  local modelTransform = runtimeScope:GetTransformByPath("model")
  if modelTransform ~= nil then
    renderer = modelTransform:GetComponent(typeof(UnityEngine.Renderer))
  end
  if renderer == nil and rootTransform ~= nil then
    renderer = rootTransform:GetComponentInChildren(typeof(UnityEngine.Renderer), true)
  end
  if renderer == nil then
    return nil
  end

  local sharedMaterials = renderer.sharedMaterials
  if sharedMaterials ~= nil and sharedMaterials.Length > 0 then
    return sharedMaterials[0]
  end
  return renderer.sharedMaterial
end

local function resetPetal(petal, initial)
  local yFraction = 0
  if initial then
    yFraction = nextRandom()
  else
    yFraction = 0.82 + nextRandom() * 0.18
  end

  local taper = 0.35 + 0.65 * math.sin(math.pi * yFraction)
  local angle = nextRandom() * math.pi * 2
  local radial = math.sqrt(nextRandom())

  petal.baseX = math.cos(angle) * CROWN_RADIUS_X * taper * radial
  petal.baseZ = math.sin(angle) * CROWN_RADIUS_Z * taper * radial
  petal.y = CROWN_BOTTOM + yFraction * (CROWN_TOP - CROWN_BOTTOM)
  petal.speed = (FallSpeed * (0.65 + nextRandom() * 0.7)) / math.max(0.01, petal.scaleY)
  petal.sway = (SwayAmount * (0.55 + nextRandom() * 0.95)) / math.max(0.01, petal.scaleY)
  petal.swaySpeed = 0.35 + nextRandom() * 0.55
  petal.flutter = (FlutterAmount * (0.6 + nextRandom() * 0.8)) / math.max(0.01, petal.scaleY)
  petal.flutterSpeed = 1.1 + nextRandom() * 0.9
  petal.phase = nextRandom() * math.pi * 2
  petal.spinX = 12 + nextRandom() * 40
  petal.spinY = 18 + nextRandom() * 58
  petal.spinZ = 8 + nextRandom() * 30

  if petal.transform ~= nil then
    petal.transform.localPosition = UnityEngine.Vector3(petal.baseX, petal.y, petal.baseZ)
    petal.transform.localEulerAngles = UnityEngine.Vector3(
      nextRandom() * 360,
      nextRandom() * 360,
      nextRandom() * 360
    )
  end
end

local function createPetal(index, scaleY)
  local petalObject = UnityEngine.GameObject.CreatePrimitive(UnityEngine.PrimitiveType.Sphere)
  if petalObject == nil then
    return nil
  end

  petalObject.name = string.format("BonsaiPetal_%02d", index)
  local transform = petalObject.transform
  transform:SetParent(rootTransform, false)

  local collider = petalObject:GetComponent(typeof(UnityEngine.Collider))
  if collider ~= nil then
    collider.enabled = false
    UnityEngine.Object.Destroy(collider)
  end

  local material = petalMaterials[((index - 1) % #petalMaterials) + 1]
  local renderer = petalObject:GetComponent(typeof(UnityEngine.MeshRenderer))
  if renderer ~= nil and material ~= nil then
    renderer.sharedMaterial = material
    renderer.receiveShadows = false
  end

  local sizeScale = 0.7 + nextRandom() * 0.55
  transform.localScale = UnityEngine.Vector3(
    petalWidth * sizeScale,
    petalThickness * (0.8 + nextRandom() * 0.4),
    petalDepth * sizeScale
  )

  local petal = {
    gameObject = petalObject,
    transform = transform,
    scaleY = scaleY,
    baseX = 0,
    baseZ = 0,
    y = 0,
    speed = 0.1,
    sway = 0.03,
    swaySpeed = 1,
    flutter = 0.008,
    flutterSpeed = 1.2,
    phase = 0,
    spinX = 30,
    spinY = 40,
    spinZ = 20,
  }
  resetPetal(petal, true)
  return petal
end

local function cleanupPetals()
  for i = 1, #petals do
    local petal = petals[i]
    if petal ~= nil and petal.gameObject ~= nil then
      UnityEngine.Object.Destroy(petal.gameObject)
    end
  end
  petals = {}

  for i = 1, #petalMaterials do
    if petalMaterials[i] ~= nil then
      UnityEngine.Object.Destroy(petalMaterials[i])
    end
  end
  petalMaterials = {}
  initialized = false
end

local function setupPetals()
  if initialized then
    return
  end
  if runtimeScope == nil then
    logger:warnOnce("petal-scope-missing", "无法取得资源上下文，花瓣效果未启动", scopeReason)
    return
  end

  local rootObject = runtimeScope:GetResourceRoot()
  if rootObject == nil then
    logger:warnOnce("petal-root-missing", "找不到盆景根节点，花瓣效果未启动")
    return
  end
  rootTransform = rootObject.transform

  local sourceMaterial = findSourceMaterial()
  if sourceMaterial == nil then
    logger:warnOnce("petal-material-missing", "盆景没有可用材质，花瓣效果未启动")
    return
  end

  for i = 1, #PETAL_COLORS do
    local material = buildPetalMaterial(sourceMaterial, PETAL_COLORS[i])
    if material ~= nil then
      petalMaterials[#petalMaterials + 1] = material
    end
  end
  if #petalMaterials == 0 then
    logger:warnOnce("petal-material-build-failed", "无法为花瓣创建材质，花瓣效果未启动")
    return
  end

  local scaleY = rootTransform.lossyScale.y
  if scaleY < 0.0001 then
    scaleY = 1
  end
  petalWidth = 0.03 / scaleY
  petalThickness = 0.004 / scaleY
  petalDepth = 0.019 / scaleY

  local count = math.max(0, math.min(64, PetalCount))
  for i = 1, count do
    local petal = createPetal(i, scaleY)
    if petal ~= nil then
      petals[#petals + 1] = petal
    end
  end
  initialized = true

  if #petals > 0 then
    logger:info("梅花飘落已启动，花瓣数量", #petals)
  else
    logger:warnOnce("petal-create-failed", "花瓣实例创建失败")
  end
end

function OnEnable()
  setupPetals()
end

function Start()
  setupPetals()
end

function Update()
  if not initialized then
    return
  end

  local deltaTime = Time.deltaTime
  if deltaTime <= 0 then
    return
  end
  elapsed = elapsed + deltaTime

  for i = 1, #petals do
    local petal = petals[i]
    if petal.transform ~= nil then
      local flutterWave = math.sin(elapsed * petal.flutterSpeed + petal.phase)
      local descent = petal.speed * (0.8 + 0.2 * flutterWave)
      petal.y = petal.y - descent * deltaTime
      if petal.y < TREE_HEIGHT * 0.015 then
        resetPetal(petal, false)
      else
        local swayX = math.sin(elapsed * petal.swaySpeed + petal.phase) * petal.sway +
          math.sin(elapsed * petal.swaySpeed * 0.47 + petal.phase * 1.7) * petal.sway * 0.32
        local swayZ = math.cos(elapsed * petal.swaySpeed * 0.77 + petal.phase) * petal.sway * 0.65 +
          math.cos(elapsed * petal.swaySpeed * 0.39 + petal.phase * 1.3) * petal.sway * 0.2
        local flutterY = flutterWave * petal.flutter
        petal.transform.localPosition = UnityEngine.Vector3(
          petal.baseX + swayX,
          petal.y + flutterY,
          petal.baseZ + swayZ
        )

        local tumble = math.sin(elapsed * petal.flutterSpeed * 0.75 + petal.phase) * 18
        petal.transform.localEulerAngles = UnityEngine.Vector3(
          petal.spinX * elapsed + petal.phase * 57.2958 + tumble,
          petal.spinY * elapsed,
          petal.spinZ * elapsed + tumble * 0.6
        )
      end
    end
  end
end

function OnDisable()
  cleanupPetals()
end

function OnDestroy()
  cleanupPetals()
end