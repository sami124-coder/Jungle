---@id 44315962-c254-488c-aff2-4c00bfef4d97
---@referenceName potion-item.lua
-- 药水拾取：旋转与上下浮动 PotionVisualPivot，把触发进入的本地玩家交给 Runtime Host 结算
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
---@end

local Logger = require("official.core.logger")
local UnityEngine = CS.UnityEngine
local Time = CS.UnityEngine.Time
local Mathf = CS.UnityEngine.Mathf

local logger = Logger.create("potion-item")

-- visualPivot 指向模型内的 PotionVisualPivot，只旋转这一组；basePosition 是根节点的原始局部坐标。
local visualPivot = nil
local basePosition = nil
local spinAngle = 0
local bobTime = 0
local picked = false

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
end

function Update()
    if basePosition == nil then
        return
    end

    local delta = Time.deltaTime
    if delta == nil then
        return
    end

    if visualPivot ~= nil then
        spinAngle = spinAngle + SpinSpeed * delta
        visualPivot.localEulerAngles = UnityEngine.Vector3(0, spinAngle, 0)
    end

    bobTime = bobTime + delta
    local offset = Mathf.Sin(bobTime * 2) * BobAmplitude
    self.transform.localPosition = UnityEngine.Vector3(basePosition.x, basePosition.y + offset, basePosition.z)
end

function OnActorTriggerEnter(actor)
    if picked then
        return
    end
    if actor == nil or not actor.isLocal then
        return
    end

    -- 生成的物品会挂在场景根，使用 Host 暴露的共享接口，避免依赖物品自身的资源作用域。
    local potionApi = _G.JunglePotions
    if potionApi == nil or type(potionApi.Pickup) ~= "function" then
        picked = false
        logger:warnOnce("potion-host-unavailable", "药水拾取无法结算：JunglePotions.Pickup 尚未就绪")
        return
    end

    local ok, handled = pcall(potionApi.Pickup, ItemId, self.gameObject, actor)
    if ok and handled == true then
        picked = true
    else
        picked = false
    end
end
