---@id 3e97bd5c-0a93-43bd-87d3-a0294af1e117
---@sourceScriptId 44315962-c254-488c-aff2-4c00bfef4d97
---@referenceName potion-item.lua
-- 药水拾取：旋转与上下浮动 PotionVisualPivot，把进入范围的本地玩家交给 Runtime Host 结算。
-- 摆放药水依靠 Trigger 回调；运行时随机刷新的药水收不到引擎的 Actor Trigger 分发，
-- 因此额外用“玩家胶囊到触发球中心的距离”兜底，两条路径共用同一结算入口。
---@displayName 药水拾取
---@start
---@var ItemId:string="health"
---@name 药水类型
---@desc 该道具对应的药水种类，决定拾取后由 Runtime Host 发放的效果
---@enum health=治疗药水,speed=加速药水,invisibility=隐身药水
---@var SpinSpeed:number=35
---@name 旋转速度
---@desc 视觉组每秒绕 Y 轴旋转的角度
---@var BobAmplitude:number=0.04
---@name 浮动幅度
---@desc 视觉组上下浮动的最大高度，单位米
---@var PickupRadius:number=0.6
---@name 拾取半径
---@desc 玩家胶囊到药水触发球中心的最大距离，默认覆盖 0.45 触发球与玩家胶囊半径
---@end

local Logger = require("official.core.logger")
local UnityEngine = CS.UnityEngine
local Vector3 = UnityEngine.Vector3
local Time = CS.UnityEngine.Time
local Mathf = CS.UnityEngine.Mathf

local logger = Logger.create("potion-item")

-- 与实例 triggerData 保持一致：球半径 0.45、中心 (0, 0.12, 0)。
local TRIGGER_OFFSET = Vector3(0, 0.12, 0)
local TRIGGER_RADIUS = 0.45
local CAPSULE_HEIGHT = 0.9
local CHECK_INTERVAL = 0.1

-- visualPivot 指向模型内的 PotionVisualPivot，只旋转这一组；basePosition 是根节点的原始局部坐标。
local visualPivot = nil
local basePosition = nil
local spinAngle = 0
local bobTime = 0
local picked = false
local localActor = nil
local checkTimer = 0

-- 模型实例可能多一层 GLB 根，递归查找保留下来的视觉组。
local function findVisualPivot(current)
    if current == nil then
        return nil
    end
    local direct = current:Find("PotionVisualPivot")
    if direct ~= nil then
        return direct
    end
    local count = current.childCount
    for index = 0, count - 1 do
        local child = current:GetChild(index)
        local found = findVisualPivot(child)
        if found ~= nil then
            return found
        end
    end
    return nil
end

function Start()
    visualPivot = findVisualPivot(self.transform)
    basePosition = self.transform.localPosition
    picked = false
    checkTimer = 0
end

local function getLocalActor()
    if localActor ~= nil then
        return localActor
    end
    local ok, actor = pcall(function()
        return DouyinActorService.GetLocalActor()
    end)
    if ok and actor ~= nil and actor.isLocal then
        localActor = actor
        return actor
    end
    return nil
end

-- 统一结算入口：摆放药水的 Trigger 回调与刷新生药水的距离检测都走这里。
local function tryPickup(actor)
    if picked or actor == nil or not actor.isLocal then
        return
    end

    -- 生成的物品会挂在场景根，使用 Host 暴露的共享接口，避免依赖物品自身的资源作用域。
    local potionApi = _G.JunglePotions
    if potionApi == nil or type(potionApi.Pickup) ~= "function" then
        logger:warnOnce("potion-host-unavailable", "药水拾取无法结算：JunglePotions.Pickup 尚未就绪")
        return
    end

    local ok, handled = pcall(potionApi.Pickup, ItemId, self.gameObject, actor)
    picked = (ok and handled == true)
end

-- 运行时生成的药水不会收到 OnActorTriggerEnter，用玩家胶囊到触发球中心的距离判断是否可拾取。
local function isActorInRange(actor)
    local radius = PickupRadius
    if type(radius) ~= "number" or radius <= 0 then
        radius = TRIGGER_RADIUS
    end
    local ok, feet = pcall(function()
        return actor.position
    end)
    if not ok or feet == nil then
        return false
    end
    local center = self.transform:TransformPoint(TRIGGER_OFFSET)
    local top = feet.y + CAPSULE_HEIGHT
    local closestY = center.y
    if closestY < feet.y then
        closestY = feet.y
    elseif closestY > top then
        closestY = top
    end
    local dx = center.x - feet.x
    local dy = center.y - closestY
    local dz = center.z - feet.z
    return (dx * dx + dy * dy + dz * dz) <= (radius * radius)
end

function Update()
    local delta = Time.deltaTime
    if delta == nil then
        return
    end

    if basePosition ~= nil then
        if visualPivot ~= nil then
            spinAngle = spinAngle + SpinSpeed * delta
            visualPivot.localEulerAngles = Vector3(0, spinAngle, 0)
        end

        bobTime = bobTime + delta
        local offset = Mathf.Sin(bobTime * 2) * BobAmplitude
        self.transform.localPosition = Vector3(basePosition.x, basePosition.y + offset, basePosition.z)
    end

    if picked then
        return
    end

    checkTimer = checkTimer + delta
    if checkTimer < CHECK_INTERVAL then
        return
    end
    checkTimer = 0

    local actor = getLocalActor()
    if actor ~= nil and isActorInRange(actor) then
        tryPickup(actor)
    end
end

function OnActorTriggerEnter(actor)
    if picked or actor == nil or not actor.isLocal then
        return
    end
    tryPickup(actor)
end
