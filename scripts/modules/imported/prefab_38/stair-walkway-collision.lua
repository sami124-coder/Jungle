---@id 1d3948a3-887c-4ef6-a3bc-0cdde887c378
---@referenceName stair-walkway-collision.lua
-- 为皇家山崖石阶补充可站立的台阶与平台碰撞，修正模型顶面朝向反置导致的卡台阶
---@displayName 石阶行走碰撞
---@start
---@var EnableWalkway:boolean=true
---@name 启用石阶行走碰撞
---@desc 关闭后不生成补充的台阶与平台碰撞，玩家将无法正常登阶
---@end

local UnityEngine = CS.UnityEngine
local Vector3 = UnityEngine.Vector3
local BoxColliderType = typeof(CS.UnityEngine.BoxCollider)

-- 补充碰撞层厚度：薄板贴合可见踏面，避免遮挡下方拱洞
local THICKNESS = 0.18
-- 每块踏面前后各外扩 2cm，盖住模型踢面，避免脚在接缝处被卡住
local OVERLAP = 0.02

-- 行走面（模型局部坐标，单位米）：{xMin, xMax, zMin, zMax, 顶面高度}
-- A 段向 -Z 上行 12 级 → A 平台 → B 段向 +Z 上行 7 级 → B 平台（桥面）
-- → C 段向 -Z 上行 11 级 → 顶部平台
local WALKWAY = {
  -- A 段台阶
  { 0.98, 2.86, 4.36, 4.66, 0.115 },
  { 0.98, 2.86, 4.08, 4.38, 0.235 },
  { 0.98, 2.86, 3.80, 4.10, 0.355 },
  { 0.98, 2.86, 3.52, 3.82, 0.455 },
  { 0.98, 2.86, 3.24, 3.54, 0.575 },
  { 0.98, 2.86, 2.96, 3.26, 0.675 },
  { 0.98, 2.86, 2.68, 2.98, 0.775 },
  { 0.98, 2.86, 2.40, 2.70, 0.895 },
  { 0.98, 2.86, 2.12, 2.42, 1.015 },
  { 0.98, 2.86, 1.84, 2.14, 1.115 },
  { 0.98, 2.86, 1.56, 1.86, 1.235 },
  { 0.98, 2.86, 1.28, 1.58, 1.335 },
  -- A 平台
  { -1.00, 2.90, -0.14, 1.32, 1.390 },
  -- B 段台阶
  { -0.98, 0.92, 1.28, 1.58, 1.435 },
  { -0.98, 0.92, 1.56, 1.86, 1.555 },
  { -0.98, 0.92, 1.84, 2.14, 1.655 },
  { -0.98, 0.92, 2.12, 2.42, 1.775 },
  { -0.98, 0.92, 2.40, 2.70, 1.895 },
  { -0.98, 0.92, 2.68, 2.98, 1.995 },
  { -0.98, 0.92, 2.96, 3.26, 2.095 },
  -- B 平台（桥面）
  { -2.92, 0.94, 3.22, 4.68, 2.170 },
  -- C 段台阶
  { -2.88, -0.98, 2.96, 3.26, 2.215 },
  { -2.88, -0.98, 2.68, 2.98, 2.315 },
  { -2.88, -0.98, 2.40, 2.70, 2.435 },
  { -2.88, -0.98, 2.12, 2.42, 2.535 },
  { -2.88, -0.98, 1.84, 2.14, 2.655 },
  { -2.88, -0.98, 1.56, 1.86, 2.775 },
  { -2.88, -0.98, 1.28, 1.58, 2.875 },
  { -2.88, -0.98, 1.00, 1.30, 2.995 },
  { -2.88, -0.98, 0.72, 1.02, 3.095 },
  { -2.88, -0.98, 0.44, 0.74, 3.215 },
  { -2.88, -0.98, 0.16, 0.46, 3.315 },
  -- 顶部平台
  { -2.92, -0.94, -2.44, 0.20, 3.370 }
}

local walkwayRoot = nil

local function removeWalkway()
  if walkwayRoot ~= nil then
    UnityEngine.Object.Destroy(walkwayRoot)
    walkwayRoot = nil
  end
end

local function buildWalkway(parent)
  if parent == nil then return false end
  if parent:Find("StairWalkwayCollision") ~= nil then return false end

  local root = UnityEngine.GameObject("StairWalkwayCollision")
  root.layer = 0
  local rootTransform = root.transform
  rootTransform:SetParent(parent, false)
  rootTransform.localPosition = Vector3(0, 0, 0)
  rootTransform.localRotation = UnityEngine.Quaternion.identity
  rootTransform.localScale = Vector3(1, 1, 1)

  for _, box in ipairs(WALKWAY) do
    local xMin, xMax, zMin, zMax, topY = box[1], box[2], box[3], box[4], box[5]
    local slab = UnityEngine.GameObject("WalkwaySlab")
    slab.layer = 0
    local slabTransform = slab.transform
    slabTransform:SetParent(rootTransform, false)
    slabTransform.localPosition = Vector3(
      (xMin + xMax) * 0.5,
      topY - THICKNESS * 0.5,
      (zMin + zMax) * 0.5
    )
    slabTransform.localRotation = UnityEngine.Quaternion.identity
    slabTransform.localScale = Vector3(1, 1, 1)

    local collider = slab:AddComponent(BoxColliderType)
    collider.isTrigger = false
    collider.center = Vector3(0, 0, 0)
    collider.size = Vector3(xMax - xMin, THICKNESS, (zMax - zMin) + OVERLAP * 2)
  end

  walkwayRoot = root
  return true
end

function Start()
  if not EnableWalkway then return end
  buildWalkway(self.transform)
end

function OnDestroy()
  removeWalkway()
end
