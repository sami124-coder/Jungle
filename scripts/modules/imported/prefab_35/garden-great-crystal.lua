---@id 6220db6a-b4a2-4124-a095-6dda9742e673
---@referenceName garden-great-crystal.lua
-- 让浮空巨晶缓慢上下悬浮，并带动外圈金环持续旋转
---@displayName 浮空巨晶动效
---@start
---@var RingSpinSpeed:number=14
---@name 金环转速
---@desc 金环每秒绕竖直轴旋转的角度
---@group 动效
---@var BobAmplitude:number=0.1
---@name 悬浮幅度
---@desc 晶体上下浮动的高度，单位米
---@var BobPeriod:number=5
---@name 悬浮周期
---@desc 完成一次上下浮动所需秒数
---@end
local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local RuntimeScope = require("official.core.runtime_scope")

local runtimeScope = RuntimeScope.from(self)
local rings = nil
local baseLocalY = 0
local elapsed = 0
local spinSpeed = 0
local bobAmplitude = 0
local bobPeriod = 0

function Start()
  local rootTransform = self.transform
  if rootTransform == nil then return end
  baseLocalY = rootTransform.localPosition.y
  elapsed = 0
  spinSpeed = RingSpinSpeed or 0
  bobAmplitude = BobAmplitude or 0
  bobPeriod = BobPeriod or 0
  if runtimeScope == nil then return end
  local ringTransform = runtimeScope:GetTransformByPath("RingsPivot")
  rings = ringTransform
end

function Update()
  local rootTransform = self.transform
  if rootTransform == nil then return end
  local dt = Time.deltaTime
  elapsed = elapsed + dt
  if bobPeriod > 0 and bobAmplitude ~= 0 then
    local p = rootTransform.localPosition
    local offset = math.sin(elapsed * 6.28318530718 / bobPeriod) * bobAmplitude
    rootTransform.localPosition = UnityEngine.Vector3(p.x, baseLocalY + offset, p.z)
  end
  if rings ~= nil and spinSpeed ~= 0 then
    local e = rings.localEulerAngles
    rings.localEulerAngles = UnityEngine.Vector3(e.x, e.y + spinSpeed * dt, e.z)
  end
end
