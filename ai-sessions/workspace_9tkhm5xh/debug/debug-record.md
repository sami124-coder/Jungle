# 调试记录

## 调试目标

prefabId：jungle-potion-pack
本轮任务：定位“玩家走近药水后没有自动拾取（药水不消失、快捷栏数量保持 0）”的原因。仅诊断：不提交正式修改、不归档、不改玩法文档。

## 问题判断依据

用户需求（原话要点）：
- 玩家走入药水一定范围后自动拾取，药水消失并进入底部快捷栏（治疗/加速/隐身三种），之后点击快捷栏使用。
- 复现：走到 PlaceableItems 下 3 瓶药水附近（世界原点附近，x=-1.2/0/1.2，y=0.35，间隔 1.2m），玩家胶囊进入药水节点上半径 0.45 的 Trigger。
- 预期：药水消失、“获得 治疗药水 ×1”之类提示、底部快捷栏对应数量 +1。
- 实际：走近后没有任何反应，药水不消失，数量保持 x0。

已知结构（当前保存版本，已核对的真实句柄）：
- `PotionSystemHost`（scopeRole=host）绑定 `scripts/runtime-host.lua`；全局 `_G.JunglePotions`（Version=1，`Pickup` 为 function）。
- `ItemTemplates/{HealthPotion,SpeedPotion,InvisibilityPotion}`（父节点未激活）：`triggerData` sphere 半径 0.45、中心 y=0.12；绑定 `scripts/potion-item.lua`；`physicsColliderData` enableCollision=true/enableRigidBody=false。
- `PlaceableItems/{HealthPotion,SpeedPotion,InvisibilityPotion}`（激活）：同上配置，世界坐标 (-1.2,0.35,0)/(0,0.35,0)/(1.2,0.35,0)。
- `ui-potion-backpack` 绑定 `scripts/potion-ui.lua`，槽位计数文本路径 `potion_backpack_root/potion_*_slot/potion_*_count`。

## 检查项清单

## 1. 运行时加载与 binding 完整性

### 状态

已完成

### 结果与证据

runtimeId f9245f9e-7cbe-44ed-946b-5808a15bf754（start，package/prefab.wprefab）与后续 reload 均正常加载。
`targets`/`lua.bindings()` 返回 8 个 attached 实例：`runtime-host.lua`(host)、6×`potion-item.lua`（3 个 ItemTemplates + 3 个 PlaceableItems）、`potion-ui.lua`。
加载后 Runtime UI 正常：血条 “100 / 100”，底部 3 格计数均为 “x0”，`potion_toast` 未激活。

### 修改与归档

无

### 待验证

无

## 2. 真实操作接近 PlaceableItems 三瓶药水是否触发 OnActorTriggerEnter

### 状态

已完成（通过）

### 结果与证据

runtimeId f9245f9e...：玩家出生 (0, 0.002, -4)，真实 `MoveContinuously` 走向 (-1.2, 0)。
结果：`PlaceableItems/HealthPotion` 节点被销毁，Host 库存 `health=1`（调试程序在 `after` 读取该实例 binding 时报 `runtime-binding-not-found`，即实例已随销毁移除）。

runtimeId 78c52e3d-967a-4452-8c08-ab2f8305f7af（干净 reload 后、未加探针）：
- 加速药水 (0,0)：最近水平距离 0.042m → 节点消失，`speed=1`，UI `potion_speed_count="x1"`，Toast 文本 `获得 加速药水 ×1`。
- 隐身药水 (1.2,0)：最近水平距离 0.046m → 节点消失，`invisibility=1`，UI `potion_invis_count="x1"`，Toast 文本 `获得 隐身药水 ×1`。
- 治疗药水另一次真实接近（temp 探针版本，见检查项 4）：`x1` + Toast `获得 治疗药水 ×1`。

结论：当前构建里 **PlaceableItems 的三瓶药水拾取链路正常**，与用户“走近无反应”的描述不一致。

### 修改与归档

无

### 待验证

用户实际观察到的“无反应”对应的具体那瓶药水（见检查项 3、4 的随机刷新药水）。

## 3. potion-item 是否取到 _G.JunglePotions（跨脚本全局表）

### 状态

已完成（假设不成立）

### 结果与证据

在 host binding 与 PlaceableItems/HealthPotion binding 内分别读取：两者 `_G` 为同一表地址 `table: 0x17e6c210`，`_G.JunglePotions ~= nil`、`Pickup` 为 function。
临时探针（仅热替换，未保存）在 PlaceableItems 与全部随机刷新克隆上打印的 `host=table: 0x17e6c210 apiReady=true pickupType=function` 完全一致。
运行日志中从未出现 `药水拾取无法结算：JunglePotions.Pickup 尚未就绪`。

### 修改与归档

无

### 待验证

无

## 4. actor 判定与 HandlePickup 结算/销毁链路（含随机刷新药水）

### 状态

已完成（随机刷新药水未通过）

### 结果与证据

临时探针（`wprefab_runtime.replace`，未写入源文件，结束后已 reload 清除）在 `potion-item.lua` 的 `OnActorTriggerEnter` 首行与 `Pickup` 调用后打印日志，关键原文：
- `[potion-item-dbg] enter name=HealthPotion item=health host=table: 0x17e6c210 apiReady=true pickupType=function actorNil=false isLocal=true`
- `[potion-item-dbg] pickup name=HealthPotion item=health host=table: 0x17e6c210 apiReady=true pickupType=function ok=true handled=true`

即摆放药水：回调到达、actor.isLocal=true、结算 ok/handled=true，随后节点销毁、库存 +1、Toast 正确。

随机刷新药水（Host `SpawnOnStart` 在 1.5s 后刷 8~15 瓶 `ItemTemplates` 克隆，本次 11~13 瓶）：
- 真实走向出生点附近一只 `InvisibilityPotion(Clone)`：玩家停在距克隆中心 0.253m（触发球半径 0.45 + 胶囊半径 0.16，物理上已重叠），药水不消失、库存不变、无 Toast、无任何 `enter` 日志。
- `ForceSpawnCycle` 重新刷一轮（新克隆带探针）后穿过 `SpeedPotion(Clone)` 圆心：逐帧最小距离 **0.207m**，仍然零 `enter`、零 `pickup` 日志，药水仍在，`speed` 计数不变。
- 克隆的 `potion-item.lua` 脚本确实在运行：`[potion-item-dbg] start name=SpeedPotion(Clone) ... apiReady=true`，且克隆的 `PotionVisualPivot` 逐帧旋转、上下浮动正常。
- 克隆与摆放药水的组件构成基本一致（SphereCollider(isTrigger, r=0.45)、RuntimeScriptBinding×2、DouyinScript×2、PhysicsColliderCacheLifetime 等），唯一差异是网络 Spawn 附加的 NetworkBehaviour。
- 隔离实验：把克隆 `SetParent(PotionSystemHost)` 后再穿过（最小距离 0.211m）→ 仍无回调；用“已激活克隆”再 `Object.Instantiate` 出主动激活的副本并穿过（最小距离 0.206m）→ 仍无回调。

结论：问题表现为 **运行时通过 Instantiate 生成的药水收不到 `OnActorTriggerEnter`（引擎 actor-trigger 分发未覆盖运行时实例）**；不是全局表不可用、不是 actor 判定失败、也不是 HandlePickup 结算/销毁失败。摆放药水走的是加载期注册的真实体，所以正常。

### 修改与归档

无（临时探针已清除，`verifyNoTempHooks` 返回 `residues: []`；`scripts/potion-item.lua` 源文件无任何临时标记）

### 待验证

引擎侧为何不给运行时实例分发 Trigger（无引擎源码）；若改用其它生成方式（如平台 NetSpawn）是否能被注册，需另行验证。

## 5. Trigger 是否生成、是否被实体碰撞/位置尺度影响

### 状态

已完成

### 结果与证据

- 三瓶摆放药水与克隆均存在 `SphereCollider`：`isTrigger=true`、`enabled=true`、`radius=0.45`、`center=(0,0.12,0)`，`lossyScale=1`；触发球世界中心 y≈0.47（摆放）/0.75（克隆，因 y=0.6 刷新高度）。
- 玩家胶囊：`CapsuleCollider` 尺寸 (0.32, 0.9, 0.32)，中心 y≈0.452，玩家根节点带 `Rigidbody`，与触发球在垂直方向重叠；实测穿越克隆时最小水平距离 0.207m，仍在球内。
- 药水自带实体 MeshCollider（约 0.1m），会挡住玩家，但不阻止进入 0.45m 触发球。
- 未发现“Trigger 未生成 / 被实体碰撞挡在触发范围外 / 缩放导致范围不足”的情况；摆放药水的 Trigger 正常触发。

### 修改与归档

无

### 待验证

无

## 6. 清理与现场恢复

### 状态

已完成

### 结果与证据

- 探针只通过 `wprefab_runtime.replace` 生效，未写入 `scripts/potion-item.lua`；随后 `reload` 从作者内容重建，`verifyNoTempHooks` 返回 `residues: []`。
- 重新加载后（runtimeId 03503390-f9ff-48aa-8061-17b363c9c5e9）核对：出生点 (0, 0.002, -4)；首轮刷新 13 瓶克隆（最近 5.39m），三瓶摆放药水仍在 (dist≈4m)。
- 可重放程序保留在 `wprefabs/jungle-potion-pack/debug/scripts/`（helpers.js、check-walk-health.js、check-placeables.js、check-clone-pickup.js、check-clone-respawn.js、check-placeable-control.js、check-clone-passthrough.js、check-clone-reparent.js、check-clone-from-active.js）。

### 修改与归档

无正式源码修改；未归档 WPrefab（本轮仅诊断）。

### 待验证

若按最小修复建议改动 `runtime-host.lua`，需要复测：随机刷新药水真实走近拾取、摆放药水回归、快捷栏计数/Toast、刷新清理（ClearPrevious）与重开。

## 第二轮（修复后真实运行验证）

### 本轮任务

用户已在 `scripts/potion-item.lua` 增加每 0.1s 的距离兜底（玩家胶囊 feet~feet+0.9 到 `TransformPoint(0,0.12,0)` 距离 ≤ `PickupRadius`（默认 0.6）后走同一个 `tryPickup` → `_G.JunglePotions.Pickup`），并已重新打包 `package/prefab.wprefab`。本轮从新包加载，验证修复是否生效及受影响分支，仅允许在 `potion-item.lua` 内做最小修正。

## 7. 从新包加载与 binding 完整性

### 状态

已完成（通过）

### 结果与证据

运行时 runtimeId `65bc510e-fd5e-4d61-bbd7-b066816729c2`，`source.uri=.../wprefabs/jungle-potion-pack/package/prefab.wprefab`，即本轮实际加载的是刚打好的新包。
`sources` 指向 package；`targets`/`lua.bindings()` 返回 8 个 attached：`runtime-host.lua`(host)、6×`potion-item.lua`（3 个 ItemTemplates + 3 个 PlaceableItems）、`potion-ui.lua`。
开局状态（frame 151）：玩家 (0, 0.002, -4)，canMove=true；首轮刷新 8 瓶克隆（health×5、speed×3，含 speed 于 (-0.897,-2.078)）；Host `health=0/speed=0/invisibility=0`；UI 三格 `x0`，血条 `100 / 100`，Toast 未激活。
截图：HUD 血条、底部三格快捷栏齐全可见，无面板遮挡。

### 修改与归档

无（仅加载，未改任何正式源码）

### 待验证

无

## 8. 随机刷新药水（speed）真实走近拾取

### 状态

已完成（通过）

### 结果与证据

程序 `wprefabs/jungle-potion-pack/debug/scripts/check-fix-spawn-speed.js`，runtimeId `65bc510e...`。
- 目标 `SpeedPotion(Clone)` id=-11100 (-0.897, 0.63, -2.078)；仅用一次传送建立空间前置到 (-0.051, -3.890)，距目标 2.0m，此时未结算（speed 仍 0、克隆仍在）。
- 真实 `MoveContinuously` 走近，采样：frame189 dist=2.0 → 191 1.7 → 193 1.1 → 195 0.5，随后 `stopReason=picked`。
- 拾取后（frame 199）：克隆消失（8→7），Host `speed=1`，UI `speedCount="x1"`、`toastActive=true`、`toastText="获得 加速药水 ×1"`。
- 再等 20 帧：`speed` 仍为 1，未重复结算。

### 修改与归档

无

### 待验证

无

## 9. 随机刷新药水（invisibility）真实走近拾取

### 状态

已完成（通过）

### 结果与证据

程序 `check-fix-spawn-invis.js`，runtimeId `65bc510e...`。
- 调用 host 的正式入口 `ForceSpawnCycle()` 一次：旧 7 个克隆全部消失（`oldIdsSurviving=[]`），新刷 10 个。
- 刷新后有 1 瓶隐身克隆恰好刷在站立玩家 0.6m 内，被距离兜底自动拾取：`invisibility 0→1`、UI `x1`、Toast `获得 隐身药水 ×1`（说明刷新药水的自动拾取链路已生效）。
- 随后对另一瓶 `InvisibilityPotion(Clone)` id=-13486（当时距玩家 0.686m、尚未被拾取，说明 0.6 阈值未误触）建立 2m 前置，真实走近：dist 2.0 → 1.7 → 1.254 → 0.794 后 `picked`。
- 结果：该克隆消失，`invisibility 1→2`，UI `invisCount="x2"`、Toast `获得 隐身药水 ×1`；再等 20 帧稳定为 2。

### 修改与归档

无

### 待验证

无

## 10. 摆放药水（PlaceableItems/HealthPotion）回归，只结算一次

### 状态

已完成（通过）

### 结果与证据

程序 `check-fix-placeable-health.js`，runtimeId `65bc510e...`。
- 先确认接近路线（stage (-1.2,1.8) → (-1.2,0)）1.2m 内无刷新克隆（nearCount=0，无需重刷）。
- 传送建立前置后真实从北侧走近：dist 1.8 → 1.5 → 0.9 后节点消失（`stopReason=picked`），玩家最终 z=0.3。
- 结果：`PlaceableItems/HealthPotion` 节点消失，`health 0→1`，UI `healthCount="x1"`，Toast `获得 治疗药水 ×1`。
- 再等 30 帧：`health` 仍为 1，UI 仍 x1，无重复结算。

### 修改与归档

无

### 待验证

无

## 11. 端到端喝药（快捷栏按钮 → 效果）

### 状态

已完成（通过）

### 结果与证据

程序 `check-fix-drink-speed.js`，runtimeId `65bc510e...`。
- 前置：`potion_speed_slot` 的 Button 存在、`interactable=true`、库存 speed=1。
- 操作：对 UI 实际 `Button.onClick.Invoke()`（源码中 `bindSlotButtons` 注册的同一入口），并逐帧采样。
- 结果：`speed 1→0`、UI `speedCount="x0"`；约 0.55s（DrinkDelay）后 Toast `移动速度 +50%（10秒）`，`GetSnapshot().speed.remaining≈9.67/10`、`actor.speed 3→4.5`，UI `potion_effect_speed` 激活并显示 `加速 10s`/槽位计时 `10s→6s`。
- 截图：角色旁显示 `加速 4s` 药效标签，血条 100/100，底栏 x1/x0/x2，与状态一致。

### 修改与归档

无

### 待验证

无（任务只要求加速或隐身其一；本次验证加速）

## 12. 刷新清理（ForceSpawnCycle）与新一轮克隆可拾取

### 状态

已完成（通过）

### 结果与证据

程序 `check-fix-respawn-cleanup.js`，runtimeId `65bc510e...`。
- 触发前 9 个未拾取克隆（含 check 9/10 遗留）；调用 `ForceSpawnCycle()` 后 `survivors=[]`（旧 ID 全部消失），新刷 14 个，库存未被这次清理改动。
- 对新刷 `SpeedPotion(Clone)` id=-15528 建立 2m 前置，真实走近：dist 2.0 → 1.901 → 1.301 → 0.855 后 `picked`。
- 结果：克隆消失（14→13），`speed 0→1`（delta=1），UI `x1`，Toast `获得 加速药水 ×1`；再等 20 帧稳定。

### 修改与归档

无（无正式源码修改）

### 待验证

无

## 本轮补充说明

- 首次 `start` 传入 `uri:"package/prefab.wprefab"` 被导入器拒绝（`preview_prefab_import_failed`，未创建 runtime）；改用不带 uri 的本地构建后 `source.uri` 即指向 `package/prefab.wprefab`，实际加载的是新包，全部检查在该 runtime 完成。
- 全程未修改 `scripts/potion-item.lua` 或其它正式文件；未使用临时探针/热替换，`verifyNoTempHooks` 返回 `residues: []`。
- 结论：距离兜底修复已随新包生效；speed/invisibility 刷新克隆可真实走近拾取，摆放治疗药水回归正常且只结算一次，喝药链路与刷新清理均正常。无需重新归档。

## 根因结论（供交付摘要）

- 摆放药水（PlaceableItems）拾取正常；“走近药水没有反应”可稳定复现在 **随机刷新生成的药水克隆** 上：脚本正常运行、全局表共享、actor.isLocal 与结算逻辑均无问题，但 `OnActorTriggerEnter` 从未被调用（玩家胶囊已在 0.45m 触发球内，最小距离 0.207m），因此不会销毁药水、不会加库存、不会弹 Toast。
- 受影响位置：`scripts/runtime-host.lua` 的 `spawnOne()`（`Spawn.spawn` 复制 `ItemTemplates/*`）与 `spawnedItems` 跟踪；`scripts/potion-item.lua` 的 `OnActorTriggerEnter` 依赖节点自身 Trigger。
- 最小修复建议（未实施）：
  1. `runtime-host.lua` 中把 `spawnedItems[created] = true` 改为记录 `{ id = itemId }`；在 `Update()`（或 0.1s 计时器）里对每个已生成药水计算本地玩家胶囊到触发球中心（`transform:TransformPoint(Vector3(0,0.12,0))`）的距离，≤0.45+胶囊半径（或 `Physics.OverlapSphere` 命中玩家）时直接调用既有 `HandlePickup(id, go, actor)`，并在其中按“表项存在”判断 `wasSpawned` 以走 `Spawn.destroy`。
  2. 不要把拾取职责迁进 Module/UI；摆放药水继续使用现有 `OnActorTriggerEnter`，两条路径共用 `HandlePickup`。
  3. 若希望继续依赖引擎事件，需要先验证“运行时生成对象能被 actor-trigger 分发”的生成方式（本轮的重新挂载到 PotionSystemHost / 用已激活源再 Instantiate 均无效，说明仅靠激活或挂载层级不能解决）。
