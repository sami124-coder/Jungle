// 修复验证公共模块：刷新克隆枚举、玩家胶囊到触发球距离、真实走近、Host/UI 读取。
const H = require('./helpers.js');
const UE = H.UE;

function itemIdFromName(name) {
  if (name.indexOf('HealthPotion') === 0) return 'health';
  if (name.indexOf('SpeedPotion') === 0) return 'speed';
  if (name.indexOf('InvisibilityPotion') === 0) return 'invisibility';
  return null;
}

// 运行时刷新的药水克隆：根节点、名字含 Potion、带 Trigger 球。
function listClones() {
  const arr = UE.Object.FindObjectsOfType(puer.$typeof(UE.SphereCollider), true);
  const out = [];
  for (let i = 0; i < arr.Length; i++) {
    const c = arr.get_Item(i);
    const go = c.gameObject;
    if (go.transform.parent != null) continue;
    if (go.name.indexOf('Potion') < 0) continue;
    const p = go.transform.position;
    out.push({
      name: go.name,
      id: go.GetInstanceID(),
      itemId: itemIdFromName(go.name),
      pos: { x: p.x, y: p.y, z: p.z },
      trigger: c.isTrigger,
      radius: c.radius,
      active: go.activeInHierarchy,
    });
  }
  return out;
}

// 与 potion-item.lua isActorInRange 相同的几何：玩家胶囊 [feet, feet+0.9] 到 trigger 中心 (0,0.12,0)。
function capsuleDistance(actor, rootPos) {
  const p = actor.position;
  const center = { x: rootPos.x, y: rootPos.y + 0.12, z: rootPos.z };
  const closestY = Math.max(p.y, Math.min(p.y + 0.9, center.y));
  const dx = center.x - p.x;
  const dy = center.y - closestY;
  const dz = center.z - p.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// 选择目标附近的落脚点：距目标约 2m，且与其它克隆保持 >=1m，位于世界边界内。
function chooseStage(actor, target, clones) {
  const p = actor.position;
  let baseDir = { x: p.x - target.pos.x, z: p.z - target.pos.z };
  let len = Math.hypot(baseDir.x, baseDir.z);
  if (len < 0.01) { baseDir = { x: 0, z: -1 }; len = 1; }
  baseDir = { x: baseDir.x / len, z: baseDir.z / len };
  const starts = [0, 45, -45, 90, -90, 135, -135, 180];
  for (const deg of starts) {
    const rad = (deg * Math.PI) / 180;
    const dir = {
      x: baseDir.x * Math.cos(rad) - baseDir.z * Math.sin(rad),
      z: baseDir.x * Math.sin(rad) + baseDir.z * Math.cos(rad),
    };
    const stage = { x: target.pos.x + dir.x * 2.0, z: target.pos.z + dir.z * 2.0, y: p.y };
    // 本项目场景以世界原点为中心（出生点 z=-4，刷新点含负坐标），仅拒绝非有限值与远离场地范围的点。
    if (!Number.isFinite(stage.x) || !Number.isFinite(stage.z) || Math.abs(stage.x) > 200 || Math.abs(stage.z) > 200) continue;
    let clear = true;
    for (const c of clones) {
      if (c.id === target.id) continue;
      if (Math.hypot(c.pos.x - stage.x, c.pos.z - stage.z) < 1.0) { clear = false; break; }
    }
    if (clear) return { stage, angle: deg, dir };
  }
  return null;
}

// 朝目标持续移动，直到目标克隆 ID 从场景中消失（拾取）或达到上限。
async function walkUntilCloneGone(actor, targetId, targetPos, options) {
  const opts = options || {};
  const maxFrames = opts.maxFrames == null ? 240 : opts.maxFrames;
  const speedScale = opts.speedScale == null ? 0.3 : opts.speedScale;
  const samples = opts.samples || [];
  let stopReason = 'max-frames';
  const startFrame = UE.Time.frameCount;
  try {
    for (let i = 0; i < maxFrames; i++) {
      const alive = listClones().some((c) => c.id === targetId);
      if (!alive) { stopReason = 'picked'; break; }
      const p = actor.position;
      const dx = targetPos.x - p.x;
      const dz = targetPos.z - p.z;
      const d = Math.hypot(dx, dz);
      if (i % 2 === 0) {
        samples.push({
          frame: UE.Time.frameCount,
          dist: Math.round(d * 1000) / 1000,
          x: Math.round(p.x * 1000) / 1000,
          z: Math.round(p.z * 1000) / 1000,
        });
      }
      if (d <= 0.02) { stopReason = 'reached-center'; break; }
      if (!actor.CanMove()) { stopReason = 'cannot-move'; break; }
      actor.MoveContinuously(new UE.Vector2((dx / d) * speedScale, (dz / d) * speedScale));
      await awaitFrames(1);
    }
  } finally {
    actor.StopMove();
  }
  // 让销毁与结算在后续帧完成
  await awaitFrames(3);
  return { stopReason, startFrame, endFrame: UE.Time.frameCount, lastPos: H.actorPos(actor), samples };
}

async function hostCounts(bindingKey) {
  return await H.hostState(bindingKey);
}

function uiState() {
  return H.readUi();
}

function cloneIds(list) {
  return list.map((c) => c.id);
}

async function forceSpawnCycle(hostKey) {
  return await lua.eval(hostKey, 'ForceSpawnCycle(); return { ok = true }');
}

function findById(list, id) {
  return list.find((c) => c.id === id) || null;
}

module.exports = {
  ...H,
  listClones, capsuleDistance, chooseStage, walkUntilCloneGone,
  hostCounts, uiState, cloneIds, forceSpawnCycle, findById,
};
