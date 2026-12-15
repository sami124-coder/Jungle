---@id 9893d5c6-29c8-4ea4-979b-634b38ea708e
---@referenceName adventurer_pack.lua
-- 冒险者背包交互：开合背包、取放绳索与药水、喝药回血、抛绳固定到锚点
---@displayName 冒险者背包交互
---@start
---@var HealAmount:int=30
---@name 药水回复量
---@desc 喝下一瓶药水恢复的生命值
---@var MaxHealth:int=100
---@name 生命上限
---@var RopeRange:number=6
---@name 抛绳距离
---@desc 冒险者能把绳索固定到锚点的最远距离，单位米
---@varSync isOpen:bool=false
---@hidden
---@varSync heldItem:int=0
---@hidden
---@varSync potions:int=3
---@hidden
---@varSync health:int=55
---@hidden
---@varSync ropeTarget:int=0
---@hidden
---@end

local UnityEngine = CS.UnityEngine
local Vector3 = UnityEngine.Vector3
local Quaternion = UnityEngine.Quaternion
local Time = UnityEngine.Time
local RuntimeScope = require("official.core.runtime_scope")
local Logger = require("official.core.logger")

local logger = Logger.create("adventurer-pack")
local runtimeScope, scopeReason = RuntimeScope.from(self)

-- 手持物品状态：0 空手，1 绳索，2 药水，3 正在喝药
local HELD_NONE = 0
local HELD_ROPE = 1
local HELD_POTION = 2
local HELD_DRINKING = 3

local CLIP_TIME = {
  Idle = 2.4,
  BackpackOpen = 1.2,
  BackpackClose = 0.9,
  TakeRope = 1.5,
  HoldRope = 1.2,
  TakeMedicine = 1.3,
  DrinkMedicine = 1.7,
  ReturnItem = 1.0,
}

local modelRoot = nil
local coilGo, coilTf = nil, nil
local lineGo, lineTf = nil, nil
local bottleGo, bottleTf = nil, nil
local anchorA, anchorB = nil, nil
local handBone = nil
local bagBone = nil
local animator = nil
local localActor = nil
local buttons = {}
local busyUntil = 0
local drinkDeadline = nil
local holdDeadline = nil
local lastHeld = HELD_NONE
local lastOpen = false
local refsReady = false
local refsAttempted = 0

local function setButtonText(button, text)
  if button == nil then
    return
  end
  local label = button:GetComponentInChildren(typeof(CS.UnityEngine.UI.Text), true)
  if label ~= nil then
    label.text = text
  end
end

local function toast(message)
  CS.DouyinUtility.Toast(message)
end

local function findBone(rootTransform, candidates)
  if rootTransform == nil then
    return nil
  end
  local all = rootTransform:GetComponentsInChildren(typeof(CS.UnityEngine.Transform), true)
  if all == nil then
    return nil
  end
  for i = 0, all.Length - 1 do
    local name = string.lower(all[i].name)
    for index = 1, #candidates do
      if name == candidates[index] then
        return all[i]
      end
    end
  end
  return nil
end

local function getAnimator()
  if animator ~= nil and animator.enabled then
    return animator
  end
  if modelRoot == nil then
    return nil
  end
  local ok, ugcType = pcall(function()
    return typeof(CS.ModularAnim.Runtime.UGCAnimator)
  end)
  if not ok or ugcType == nil then
    return nil
  end
  local component = modelRoot:GetComponentInChildren(ugcType, true)
  if component ~= nil and component.enabled and component.Controller ~= nil then
    animator = component
    return animator
  end
  return nil
end

local function playClip(name)
  local player = getAnimator()
  if player == nil then
    logger:warnOnce("animator-missing", "找不到模型动画播放器")
    return false
  end
  local played = player:Play(name)
  if played then
    busyUntil = Time.time + (CLIP_TIME[name] or 0.8)
  else
    logger:warnOnce("clip-" .. name, "动作播放失败", name)
  end
  return played
end

local function resolveRefs()
  if runtimeScope == nil then
    return false
  end
  local modelGo = runtimeScope:GetGameObjectByPath("冒险者")
  if modelGo == nil then
    return false
  end
  modelRoot = modelGo
  local modelTransform = modelGo.transform
  handBone = findBone(modelTransform, { "hand.r", "hand_r", "handr" })
  bagBone = findBone(modelTransform, { "spine_03.x", "spine_03", "spine02.x", "spine_02.x" })

  coilGo = runtimeScope:GetGameObjectByPath("绳圈")
  lineGo = runtimeScope:GetGameObjectByPath("绳索")
  bottleGo = runtimeScope:GetGameObjectByPath("药瓶")
  coilTf = coilGo ~= nil and coilGo.transform or nil
  lineTf = lineGo ~= nil and lineGo.transform or nil
  bottleTf = bottleGo ~= nil and bottleGo.transform or nil

  local anchorATf = runtimeScope:GetTransformByPath("锚点A")
  local anchorBTf = runtimeScope:GetTransformByPath("锚点B")
  anchorA = anchorATf
  anchorB = anchorBTf

  if handBone == nil then
    logger:warnOnce("hand-bone-missing", "没有找到右手骨骼，手持物品将停留在初始位置")
  end
  refsReady = true
  return true
end

local function applyOwned(action)
  if not CS.DouyinNetService.isNetworkSettled then
    action()
    return
  end
  if self:HasOwnership() then
    action()
    return
  end
  self:RequestOwnership(function(success)
    if success then
      action()
    else
      logger:warnOnce("ownership-denied", "申请背包控制权失败")
    end
  end)
end

local function refreshButtons()
  local open = isOpen:GetValue()
  local held = heldItem:GetValue()
  local target = ropeTarget:GetValue()

  setButtonText(buttons.open, open and "关闭背包" or "打开背包")

  if held == HELD_ROPE then
    setButtonText(buttons.rope, target > 0 and "收起绳索" or "抛出绳索")
  else
    setButtonText(buttons.rope, "取绳索")
  end

  if held == HELD_POTION then
    setButtonText(buttons.potion, "喝下药水")
  else
    setButtonText(buttons.potion, "取药水")
  end

  setButtonText(buttons.back, "放回物品")
end

local function nearestAnchorIndex()
  if anchorA == nil or anchorB == nil then
    return 0
  end
  local origin = self.transform.position
  local distanceA = (anchorA.position - origin).magnitude
  local distanceB = (anchorB.position - origin).magnitude
  local best = 0
  local bestDistance = RopeRange
  if distanceA <= bestDistance then
    best = 1
    bestDistance = distanceA
  end
  if distanceB <= bestDistance then
    best = 2
  end
  return best
end

local function toggleBackpack()
  local open = isOpen:GetValue()
  if open and heldItem:GetValue() ~= HELD_NONE then
    toast("先把手里的物品放回背包")
    return
  end
  applyOwned(function()
    isOpen:SetValue(not open)
  end)
end

local function ropeAction()
  local held = heldItem:GetValue()
  if held == HELD_ROPE then
    if ropeTarget:GetValue() > 0 then
      applyOwned(function()
        ropeTarget:SetValue(0)
        toast("已收起绳索")
      end)
      return
    end
    local index = nearestAnchorIndex()
    if index == 0 then
      toast("附近没有可以固定的锚点")
      return
    end
    applyOwned(function()
      ropeTarget:SetValue(index)
      toast("绳索已固定")
    end)
    return
  end

  if held ~= HELD_NONE then
    toast("手里已经有物品了")
    return
  end
  if not isOpen:GetValue() then
    toast("先打开背包")
    return
  end
  applyOwned(function()
    heldItem:SetValue(HELD_ROPE)
  end)
end

local function potionAction()
  local held = heldItem:GetValue()
  if held == HELD_POTION then
    if potions:GetValue() <= 0 then
      toast("背包里没有药水了")
      return
    end
    if health:GetValue() >= MaxHealth then
      toast("生命值已满")
      return
    end
    applyOwned(function()
      heldItem:SetValue(HELD_DRINKING)
    end)
    return
  end

  if held ~= HELD_NONE then
    toast("手里已经有物品了")
    return
  end
  if not isOpen:GetValue() then
    toast("先打开背包")
    return
  end
  if potions:GetValue() <= 0 then
    toast("背包里没有药水了")
    return
  end
  applyOwned(function()
    heldItem:SetValue(HELD_POTION)
  end)
end

local function returnAction()
  local held = heldItem:GetValue()
  if held == HELD_NONE or held == HELD_DRINKING then
    toast("手里没有可以放回的物品")
    return
  end
  applyOwned(function()
    ropeTarget:SetValue(0)
    heldItem:SetValue(HELD_NONE)
    toast("物品已放回背包")
  end)
end

local function finishDrink()
  drinkDeadline = nil
  local function heal()
    local healed = math.min(MaxHealth, health:GetValue() + HealAmount)
    health:SetValue(healed)
    potions:SetValue(math.max(0, potions:GetValue() - 1))
    heldItem:SetValue(HELD_NONE)
    toast(string.format("生命值 %d/%d，剩余药水 %d 瓶", healed, MaxHealth, potions:GetValue()))
  end
  if self:HasOwnership() then
    heal()
  else
    self:RequestOwnership(function(success)
      if success then
        heal()
      else
        heldItem:SetValue(HELD_NONE)
      end
    end)
  end
end

local function onHeldChanged(value)
  if value == lastHeld then
    refreshButtons()
    return
  end
  local previous = lastHeld
  lastHeld = value
  if value == HELD_ROPE then
    playClip("TakeRope")
    holdDeadline = Time.time + (CLIP_TIME.TakeRope or 1.5)
  elseif value == HELD_POTION then
    playClip("TakeMedicine")
    holdDeadline = Time.time + (CLIP_TIME.TakeMedicine or 1.3)
  elseif value == HELD_DRINKING then
    holdDeadline = nil
    playClip("DrinkMedicine")
    drinkDeadline = Time.time + (CLIP_TIME.DrinkMedicine or 1.7) + 0.1
  elseif value == HELD_NONE then
    if previous == HELD_ROPE or previous == HELD_POTION then
      playClip("ReturnItem")
    end
    holdDeadline = nil
  end
  refreshButtons()
end

local function onOpenChanged(value)
  if value == lastOpen then
    refreshButtons()
    return
  end
  lastOpen = value
  if value then
    playClip("BackpackOpen")
  else
    playClip("BackpackClose")
  end
  refreshButtons()
end

local function attachTo(transform, bone, offset, scaleValue)
  if transform == nil or bone == nil then
    return
  end
  transform.position = bone.position + bone.rotation * offset
  transform.rotation = bone.rotation
  local size = scaleValue or 1
  transform.localScale = Vector3(size, size, size)
end

local function setVisible(target, visible)
  if target == nil then
    return
  end
  if target.activeSelf ~= visible then
    target:SetActive(visible)
  end
end

local function updateProps()
  if not refsReady then
    return
  end
  local held = heldItem:GetValue()
  local target = ropeTarget:GetValue()

  -- 绳圈：平时挂在背包侧面，拿在手里时跟随右手骨骼
  if coilTf ~= nil then
    setVisible(coilGo, true)
    if held == HELD_ROPE and handBone ~= nil then
      attachTo(coilTf, handBone, Vector3(0, 0.02, 0.03), 0.75)
    elseif bagBone ~= nil then
      attachTo(coilTf, bagBone, Vector3(-0.12, 0.02, -0.13), 0.75)
    end
  end

  -- 药瓶：只在手持或喝药时出现，跟随右手骨骼
  if bottleTf ~= nil then
    if (held == HELD_POTION or held == HELD_DRINKING) and handBone ~= nil then
      setVisible(bottleGo, true)
      attachTo(bottleTf, handBone, Vector3(0, 0.03, 0.03), 1)
    else
      setVisible(bottleGo, false)
    end
  end

  -- 绳索：抛出后从右手连到锚点，按距离拉伸
  if lineTf ~= nil then
    local anchor = nil
    if target == 1 then
      anchor = anchorA
    elseif target == 2 then
      anchor = anchorB
    end
    if anchor ~= nil and handBone ~= nil then
      local from = handBone.position
      local delta = anchor.position - from
      local distance = delta.magnitude
      if distance > 0.05 then
        setVisible(lineGo, true)
        lineTf.position = from
        lineTf.rotation = Quaternion.LookRotation(delta, Vector3.up)
        lineTf.localScale = Vector3(1, 1, distance)
      else
        setVisible(lineGo, false)
      end
    else
      setVisible(lineGo, false)
    end
  end
end

function Start()
  if runtimeScope == nil then
    logger:warn("没有取得资源作用域，背包交互不可用", scopeReason)
    return
  end
  lastHeld = heldItem:GetValue()
  lastOpen = isOpen:GetValue()
  heldItem:OnValueChange(onHeldChanged)
  isOpen:OnValueChange(onOpenChanged)
  resolveRefs()
end

function Update()
  if not refsReady then
    refsAttempted = refsAttempted + 1
    if refsAttempted % 120 == 1 then
      resolveRefs()
    end
    return
  end

  local now = Time.time
  if drinkDeadline ~= nil and now >= drinkDeadline then
    finishDrink()
  end
  if holdDeadline ~= nil and now >= holdDeadline then
    holdDeadline = nil
    if heldItem:GetValue() == HELD_ROPE or heldItem:GetValue() == HELD_POTION then
      playClip("HoldRope")
    end
  end

  updateProps()
end

function OnActorTriggerEnter(actor)
  if actor == nil or not actor.isLocal then
    return
  end
  localActor = actor
  self:EnableInteraction()
end

function OnActorTriggerExit(actor)
  if actor == nil or not actor.isLocal then
    return
  end
  self:DisableInteraction()
  localActor = nil
end

function OnFocus(handType)
  buttons.open = self:AddInteractorButton()
  buttons.rope = self:AddInteractorButton()
  buttons.potion = self:AddInteractorButton()
  buttons.back = self:AddInteractorButton()
  refreshButtons()
end

function OnLostFocus(handType)
  self:RemoveAllInteractorButtons()
  buttons = {}
end

function OnInteractorButtonClick(index)
  if localActor == nil then
    return
  end
  if Time.time < busyUntil then
    toast("动作进行中")
    return
  end
  if index == 1 then
    toggleBackpack()
  elseif index == 2 then
    ropeAction()
  elseif index == 3 then
    potionAction()
  elseif index == 4 then
    returnAction()
  end
end

function OnDestroy()
  drinkDeadline = nil
  holdDeadline = nil
  animator = nil
  refsReady = false
end
