// 公共调试辅助：定位本地玩家、读取药水/库存状态、朝目标世界坐标移动并逐帧采样。
// 仅用于调试，不属于正式玩法代码。

const UE = CS.UnityEngine;

const PATHS = {
  health: 'previewGameRoot/PotionSystemHost/PlaceableItems/HealthPotion',
  speed: 'previewGameRoot/PotionSystemHost/PlaceableItems/SpeedPotion',
  invisibility: 'previewGameRoot/PotionSystemHost/PlaceableItems/InvisibilityPotion',
};

const BINDINGS = {
  host: '-3930:022f25e5-bfd2-4b72-a851-37fcb7a75fd8',
  health: '-4868:44315962-c254-488c-aff2-4c00bfef4d97',
  speed: '-5018:44315962-c254-488c-aff2-4c00bfef4d97',
  invisibility: '-5168:44315962-c254-488c-aff2-4c00bfef4d97',
  ui: '-5386:323f6a01-f837-4678-988b-c9c4a0f48ecc',
};

// 按目标路径解析本轮运行的 binding key（重载后实例 id 会变化，不能写死）
async function resolveBindings() {
  const list = await lua.bindings();
  const out = {};
  for (const b of list) {
    const p = b.targetPath || '';
    if (p.endsWith('/PotionSystemHost') && b.referenceName === 'runtime-host.lua') out.host = b.bindingKey;
    if (p.endsWith('/PlaceableItems/HealthPotion')) out.health = b.bindingKey;
    if (p.endsWith('/PlaceableItems/SpeedPotion')) out.speed = b.bindingKey;
    if (p.endsWith('/PlaceableItems/InvisibilityPotion')) out.invisibility = b.bindingKey;
    if (p.endsWith('/ui-potion-backpack')) out.ui = b.bindingKey;
  }
  return out;
}

// 读取底部快捷栏计数与 Toast 实际文本（直接读 Runtime UI 的 Text 组件）
function readUi() {
  const base = 'previewGameRoot/PotionSystemHost/ui-potion-backpack/potion_backpack_root/';
  const readText = (rel) => {
    const go = UE.GameObject.Find(base + rel);
    if (go == null) return null;
    const t = go.GetComponent(puer.$typeof(UE.UI.Text));
    return t == null ? null : t.text;
  };
  const toast = UE.GameObject.Find(base + 'potion_toast');
  const speedGroup = UE.GameObject.Find(base + 'potion_effect_speed');
  const invisGroup = UE.GameObject.Find(base + 'potion_effect_invis');
  return {
    healthCount: readText('potion_health_slot/potion_health_count'),
    speedCount: readText('potion_speed_slot/potion_speed_count'),
    invisCount: readText('potion_invis_slot/potion_invis_count'),
    healthText: readText('potion_health_text'),
    toastActive: toast == null ? null : toast.activeInHierarchy,
    toastText: readText('potion_toast/potion_toast_text'),
    speedTimer: readText('potion_speed_slot/potion_speed_timer'),
    speedGroupActive: speedGroup == null ? null : speedGroup.activeInHierarchy,
    speedEffectText: readText('potion_effect_speed/potion_effect_speed_text'),
    invisTimer: readText('potion_invis_slot/potion_invis_timer'),
    invisGroupActive: invisGroup == null ? null : invisGroup.activeInHierarchy,
    invisEffectText: readText('potion_effect_invis/potion_effect_invis_text'),
  };
}

function getActor() {
  const actor = CS.DouyinActorService.GetLocalActor();
  if (actor == null) return null;
  return actor;
}

function actorPos(actor) {
  const p = actor.position;
  return { x: p.x, y: p.y, z: p.z };
}

// 药水节点是否仍存在/激活
function potionState() {
  const out = {};
  for (const id of Object.keys(PATHS)) {
    const go = UE.GameObject.Find(PATHS[id]);
    out[id] = go == null
      ? { exists: false }
      : { exists: true, active: go.activeInHierarchy };
  }
  return out;
}

// Host 侧库存与 _G 表状态
async function hostState(bindingKey) {
  return await lua.eval(bindingKey || BINDINGS.host, `
local api = _G.JunglePotions
local out = { hasApi = api ~= nil, pickupType = type(api and api.Pickup), active = api and api.Active }
if api and api.Inventory and api.Inventory.getAll then
  local c = api.Inventory.getAll()
  out.health = c.health
  out.speed = c.speed
  out.invisibility = c.invisibility
end
return out`);
}

// 某一瓶药水脚本的私有状态：picked 标记与 Trigger 组件
async function itemState(bindingKey) {
  return await lua.eval(bindingKey, `
local go = self.gameObject
local picked = { found = false }
if type(OnActorTriggerEnter) == 'function' then
  for i = 1, 20 do
    local n, v = debug.getupvalue(OnActorTriggerEnter, i)
    if n == nil then break end
    if n == 'picked' then picked = { found = true, valueType = type(v), value = v } end
  end
end
local pos = self.transform.position
return { name = go.name, active = go.activeInHierarchy, itemId = ItemId, picked = picked,
  pos = { x = pos.x, y = pos.y, z = pos.z } }`);
}

// 玩家胶囊是否与药水 Trigger 球体重叠（仅用于解释触发条件，不代替真实触发）
function overlapTrigger(actor, triggerCenter, triggerRadius) {
  const p = actor.position;
  const capsuleRadius = 0.16;
  const capsuleLow = p.y;
  const capsuleHigh = p.y + 0.9;
  const clampedY = Math.max(capsuleLow, Math.min(capsuleHigh, triggerCenter.y));
  const dx = p.x - triggerCenter.x;
  const dy = clampedY - triggerCenter.y;
  const dz = p.z - triggerCenter.z;
  const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return { distance: d, horizontal: Math.hypot(p.x - triggerCenter.x, p.z - triggerCenter.z), inside: d <= triggerRadius + capsuleRadius };
}

// 持续朝世界 XZ 目标移动，逐帧采样；stopDistance 为水平停止距离
async function walkTo(actor, target, options) {
  const opts = options || {};
  const stopDistance = opts.stopDistance == null ? 0.2 : opts.stopDistance;
  const speedScale = opts.speedScale == null ? 0.25 : opts.speedScale;
  const maxSteps = opts.maxSteps == null ? 120 : opts.maxSteps;
  const frameStep = opts.frameStep == null ? 2 : opts.frameStep;
  const samples = opts.samples;
  let reached = false;
  let steps = 0;
  try {
    for (let i = 0; i < maxSteps; i++) {
      const p = actor.position;
      const dx = target.x - p.x;
      const dz = target.z - p.z;
      const distance = Math.hypot(dx, dz);
      if (distance <= stopDistance) { reached = true; break; }
      if (!actor.CanMove()) { break; }
      actor.MoveContinuously(new UE.Vector2(dx / distance * speedScale, dz / distance * speedScale));
      await awaitFrames(frameStep);
      steps++;
      if (samples) {
        const q = actor.position;
        samples.push({ frame: UE.Time.frameCount, pos: { x: q.x, y: q.y, z: q.z }, distance: Math.hypot(target.x - q.x, target.z - q.z) });
      }
    }
  } finally {
    actor.StopMove();
  }
  return { reached, steps, position: actorPos(actor) };
}

// 记录并恢复玩家 pose 的小工具
function savePose(actor) {
  const p = actor.position;
  const r = actor.rotation;
  return { pos: { x: p.x, y: p.y, z: p.z }, rot: { x: r.x, y: r.y, z: r.z, w: r.w } };
}

async function restorePose(actor, pose) {
  actor.Teleport(new UE.Vector3(pose.pos.x, pose.pos.y, pose.pos.z));
  await awaitFrames(10);
  return actorPos(actor);
}

module.exports = {
  UE, PATHS, BINDINGS,
  getActor, actorPos, potionState, hostState, itemState, readUi, resolveBindings,
  overlapTrigger, walkTo, savePose, restorePose,
};
