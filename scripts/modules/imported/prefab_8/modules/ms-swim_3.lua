---@id 7722ddfe-5a48-46a6-99e8-5129c8ae9fcf
---@referenceName ms-swim.lua
-- 让拓扑锦鲤沿更大的前方 S 形路线平滑游动。
---@start
---@var EnableSwim:boolean=true
---@name 启用游动
---@desc 关闭后锦鲤会回到起始位置并停止游动。
---@group 游动
---@var LoopDuration:number=9.0
---@name 往返一趟时间
---@desc 锦鲤完成一次向前游出并折返的秒数，数值越小游得越快。
---@group 游动
---@var ForwardDistance:number=2.40
---@name 前进往返距离
---@desc 锦鲤沿前方水道游动的总距离。
---@group 游动
---@var SwayWidth:number=0.35
---@name 左右游动幅度
---@desc 锦鲤前进时左右摆出的 S 形幅度。
---@group 游动
---@var BobHeight:number=0.06
---@name 上下浮动高度
---@desc 锦鲤游动时的轻微上下起伏高度。
---@group 姿态
---@var NosePitchAngle:number=3.0
---@name 抬头俯仰角
---@desc 锦鲤上下浮动时头部俯仰的最大角度。
---@group 姿态
---@var VisualYawOffset:number=-90.0
---@name 朝向补偿角
---@desc 用于匹配拓扑鱼身朝向的补偿角；若头尾方向不对可调整为 90 或 0。
---@group 姿态
---@end

local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local Mathf = CS.UnityEngine.Mathf

local targetTransform = nil
local originPosition = nil
local originEuler = nil
local elapsed = 0
local wasSwimming = false

local TWO_PI = 6.283185307179586
local HALF_PI = 1.5707963267948966
local RAD_TO_DEG = 57.29577951308232

local function cacheOrigin()
  if targetTransform == nil then return end
  originPosition = targetTransform.localPosition
  originEuler = targetTransform.localEulerAngles
end

local function restoreOrigin()
  if targetTransform == nil or originPosition == nil or originEuler == nil then return end
  targetTransform.localPosition = originPosition
  targetTransform.localEulerAngles = originEuler
end

function Start()
  targetTransform = self.transform
  cacheOrigin()
end

function Update()
  if targetTransform == nil then return end

  if EnableSwim ~= true then
    if wasSwimming then
      restoreOrigin()
      wasSwimming = false
    end
    return
  end

  if not wasSwimming then
    cacheOrigin()
    elapsed = 0
    wasSwimming = true
  end

  if originPosition == nil or originEuler == nil then return end

  elapsed = elapsed + Time.deltaTime

  local loopDuration = math.max(LoopDuration, 0.5)
  local travelDistance = math.max(ForwardDistance, 0.1)
  local swayWidth = math.max(SwayWidth, 0.0)
  local routeAngle = (elapsed / loopDuration) * TWO_PI + HALF_PI

  local offsetX = math.sin(routeAngle * 2.0) * swayWidth
  local offsetZ = -math.cos(routeAngle) * travelDistance * 0.5
  local offsetY = math.sin(routeAngle * 2.0 + 0.7) * BobHeight

  targetTransform.localPosition = UnityEngine.Vector3(
    originPosition.x + offsetX,
    originPosition.y + offsetY,
    originPosition.z + offsetZ
  )

  local tangentX = math.cos(routeAngle * 2.0) * 2.0 * swayWidth
  local tangentZ = math.sin(routeAngle) * travelDistance * 0.5
  if math.abs(tangentX) + math.abs(tangentZ) < 0.001 then
    tangentZ = 1.0
  end

  local pathYaw = Mathf.Atan2(tangentX, tangentZ) * RAD_TO_DEG
  local pitch = math.cos(routeAngle) * NosePitchAngle

  targetTransform.localEulerAngles = UnityEngine.Vector3(
    originEuler.x + pitch,
    originEuler.y + pathYaw + VisualYawOffset,
    originEuler.z
  )
end

function OnDisable()
  restoreOrigin()
  wasSwimming = false
end

function OnDestroy()
  restoreOrigin()
  wasSwimming = false
end