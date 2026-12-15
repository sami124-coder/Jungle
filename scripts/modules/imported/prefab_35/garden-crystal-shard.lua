---@id 3cc22e0b-c492-4ce2-ab27-bfe54c8fbbf2
---@referenceName garden-crystal-shard.lua
-- 让浮空小晶缓慢自转并上下浮动，相位错开避免同步
---@displayName 浮空小晶动效
---@start
---@var ShardSpinSpeed:number=20
---@name 自转速度
---@desc 每秒绕竖直轴旋转的角度
---@group 动效
---@var BobAmplitude:number=0.07
---@name 悬浮幅度
---@desc 上下浮动高度，单位米
---@var BobPeriod:number=3.6
---@name 悬浮周期
---@desc 完成一次上下浮动所需秒数
---@var PhaseOffset:number=0
---@name 相位偏移
---@desc 0 到 1 之间的相位，用于错开多枚水晶的浮动节奏
---@end
local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time

local baseLocalY = 0
local baseYaw = 0
local elapsed = 0
local spinSpeed = 0
local amplitude = 0
local period = 0
local phase = 0

function Start()
  local rootTransform = self.transform
  if rootTransform == nil then return end
  baseLocalY = rootTransform.localPosition.y
  baseYaw = rootTransform.localEulerAngles.y
  elapsed = 0
  spinSpeed = ShardSpinSpeed or 0
  amplitude = BobAmplitude or 0
  period = BobPeriod or 0
  phase = PhaseOffset or 0
end

function Update()
  local rootTransform = self.transform
  if rootTransform == nil then return end
  local dt = Time.deltaTime
  elapsed = elapsed + dt
  rootTransform.localEulerAngles = UnityEngine.Vector3(0, baseYaw + elapsed * spinSpeed, 0)
  if period > 0 and amplitude ~= 0 then
    local p = rootTransform.localPosition
    local offset = math.sin((elapsed / period + phase) * 6.28318530718) * amplitude
    rootTransform.localPosition = UnityEngine.Vector3(p.x, baseLocalY + offset, p.z)
  end
end
