---@id 04c6a464-0bc0-4f29-9707-92bacb86f89a
---@referenceName ms-launch-scale.lua
-- 炮台发射时播放整体缩放反馈动画
---@start
---@var ShrinkSeconds:number=1.0
---@name 缩小时长
---@desc 点击发射后缩小阶段持续秒数
---@range 0.1,3,0.1
---@group 发射动画
---@var ExpandSeconds:number=1.0
---@name 膨胀时长
---@desc 缩小后恢复到正常大小的持续秒数
---@range 0.1,3,0.1
---@group 发射动画
---@var ShrinkScale:number=0.7
---@name 缩小倍率
---@desc 发射蓄力时炮台缩到原尺寸的比例
---@range 0.3,1,0.05
---@group 发射动画
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time

local target = nil
local baseScale = nil
local playing = false
local elapsed = 0

local function makeScaledVector(source, factor)
  return UnityEngine.Vector3(source.x * factor, source.y * factor, source.z * factor)
end

function Start()
  target = self.transform
  if target ~= nil then
    baseScale = target.localScale
  end
end

function PlayLaunchScale()
  if target == nil then
    target = self.transform
  end
  if target == nil then
    return
  end
  if baseScale == nil then
    baseScale = target.localScale
  end

  target.localScale = baseScale
  elapsed = 0
  playing = true
end

function Update()
  if not playing or target == nil or baseScale == nil then
    return
  end

  elapsed = elapsed + Time.deltaTime
  local shrinkDuration = math.max(0.01, ShrinkSeconds)
  local expandDuration = math.max(0.01, ExpandSeconds)
  local totalDuration = shrinkDuration + expandDuration
  local factor = 1

  if elapsed <= shrinkDuration then
    local t = elapsed / shrinkDuration
    factor = 1 + (ShrinkScale - 1) * t
  elseif elapsed <= totalDuration then
    local t = (elapsed - shrinkDuration) / expandDuration
    factor = ShrinkScale + (1 - ShrinkScale) * t
  else
    target.localScale = baseScale
    playing = false
    return
  end

  target.localScale = makeScaledVector(baseScale, factor)
end