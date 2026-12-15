# 调试记录

## 2026-11-23 本轮（地图改造后实机验收）

### 背景

- 地图资源 `map-hunter-wilds` 已改为 320×320 m 单面平面（顶面 y=0，单一 `terrain` 网格，无树/岩/水/墙），WPrefab 8 节点：n1 GameplayHost / n18 ui-hunter-hud / n19 猎杀者 (0,0,55, PatrolRadius=14) / n20 map-hunter-wilds / n21 Environment（碰撞关） / n22 战斗测试场 / n23 战斗测试场环境 / n24 terrain（唯一启用碰撞）。
- 三个脚本本轮未改；预置件已临时 archive 后从 package 构建。
- 运行环境：WPrefab Runtime 窗口隐藏，约 1 帧/秒真实推进，`Time.deltaTime` 被钳到 0.333（`hunter_ai` 内部再钳到 0.05）。

### 检查点清单

| # | 检查点 | 前置 | 玩家操作 | 预期可观测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| A | 保存/构建/重载基线 | archive + start | 无 | runtimeId/inputSha 记录，3 绑定 attached，节点=新地图 8 节点、无旧地图残留 | 通过 |
| B | 出生贴地 | 重载首帧 | 无（观察 60 帧） | groundGap≈0、grounded=true、不悬空/下陷/抖动 | 通过 |
| C | 移动/奔跑 | 中心平坦区 | 键盘/MoveContinuously 四方向 + 奔跑 | 水平位移稳定、y=0、grounded，无隐形阻挡 | 通过（行走/自由移动）；奔跑=平台无冲刺入口 |
| D1 | 猎杀者巡逻 | 玩家 59 m 外 | 观察 | 贴地 y=groundY、步长稳定、无上升漂移 | 通过 |
| D2 | 猎杀者发现→追击 | 玩家进入 30 m | 观察/移动 | detect→chase，贴地步长正常，无绕障抖动 | 通过 |
| D3 | 近战攻击 | 进入 3.2 m | 观察 | attack 扣血、特效、冷却/无敌正常 | 通过 |
| D4 | 脱离→搜索→回归巡逻 | 拉开 >50 m | 观察 | search→return→patrol，贴地 | 通过 |
| E | 死亡与重生 | HP→0 | 观察 | 死亡面板/倒计时、重生 (0,-4) 贴地、HP 满、猎杀者回起点 | 通过 |
| F | 碰撞审计 | 运行态 | 枚举 Collider | 只有 terrain + 玩家/猎杀者，无隐形障碍；terrain 命名匹配脚本 | 通过（±160 边缘受运行时预览墙体限制，见 F） |
| G | 视觉（草地/天空/光照/阴影/HUD/模型） | 运行态 | 截图 | 草地+泥土、正常天空光照阴影、HUD 可见、猎杀者模型动画正常 | 通过 |
| H | 跳跃 | 平台能力 | Space / Jump / actor:Jump() | 若 `jumpMaxHeight=0` 仍禁用则如实记录 | 未通过（平台世界设置禁用，非本轮代码问题） |
| I | 最终保存/重载复测 | 正式修改后 | 重放 A~F | 重载后通过、无临时调试残留 | 通过 |

### 结果与证据（runtime `5b190256` → 重载 `4aed04cd`）

**A 基线**

- 临时 `archive({path:"wprefabs/hunter-wilds"})` → completed；`start` source = `package/prefab.wprefab`。
- runtimeId `5b190256-1c95-441d-a797-9bc13a89c14c`，inputSha `1f9524b227475334b45cf25ba592c9670ce5c7476af119c2536b69424bdaedea`；3 个绑定 attached（player_combat / hunter_hud / hunter_ai，PatrolRadius=14、HitEffect 保留）。
- 作者文档：8 节点 n1 GameplayHost / n18 ui-hunter-hud / n19 猎杀者 / n20 map-hunter-wilds / n21 Environment / n22 战斗测试场 / n23 战斗测试场环境 / n24 terrain；`document.validate` 无诊断；无 tree-trunks / rock-formations / water 等旧地图节点。
- 运行态层级仅 `previewGameRoot/GameplayHost/map-hunter-wilds/Environment/战斗测试场/战斗测试场环境/terrain` 一个地面渲染器/碰撞体；无树/岩/水/墙节点（`suspectNodes=[]`）。

**B 出生贴地**

- 60 帧（f93–f152）：actor 恒 `(0, 0.0022, -4)`，`IsGrounded()=true` 全帧，同 XZ `terrain` 高度 0，脚底间隙 0.0022（胶囊 skin），`maxDy=0`，相机 y 恒 1.6818（`maxCamDy=0`），无悬空/下陷/抖动。
- 重载首帧 f1258：`y=0`、`IsGrounded()=false`、`terrainY=0`（胶囊 bounds 尚未初始化，footMin=0.5）；下一帧即 `y=0.0022 / grounded`，无 0.5 m 下落。

**C 移动**

- 真实键盘 W/S/A/D 各 10 帧：位移 8.32 / 9.00 / 7.46 / 7.46 m，稳定 1 m/帧（speed 3 × dt 0.333），y 恒 0.0022、`grounded=true`、`maxDy=0`；相机随动 y 单帧 ≤0.18 m。
- 5 点区域行走（(40,-40)、(-40,0)、(0,-60)、(60,-60)、(-60,60)）：0.79–1.0 m/帧、y 恒 0.0021–0.0022、全部 grounded、无阻挡。
- `Shift+W` 与 W 步长相同（1 m/帧），`actor.speed=3`，运行态无冲刺按钮/接口（GDD 也把玩家速度归平台），故“奔跑”无独立入口。

**D 猎杀者**

- D1 巡逻（f452–471）：state `patrol` / `Walk`，y 恒 0 = `groundY`，步长中位 0.12 m/帧，`maxDy=0`，HP 100。
- D2 发现→追击（f476–529）：`detect` 8 帧 → `chase`，Sprint 0.575 → Run 0.34 m/帧，hdist 22.4→2.6 m，y 恒 0 = groundY，无飞行/抖动；f530 进入 `attack`。
- D3 命中（f540）：HP 100→82（18），单次攻击只扣一次（attack 内后续 7 帧无二次扣血）；f592、f617 再各扣 18；两次命中间隔约 25 猎杀者帧（AttackDuration+冷却，3 fps 下 `Time.time` 与 dt 比例导致 8 s 实时，60 fps 下为设计 2.5 s 周期）。
- 命中特效：真实攻击命中帧 f889 观察 `EffectSystem/__EffectPool/猎杀者能量冲击#0` 激活、7 个粒子系统存活，位置 (-8.95, 0.9, 57.83)（双方之间）；另用同一 `HitEffect` 引用单独 spawn 返回 active=true、7 粒子。
- D4 脱离（f916–1008）：瞬移玩家到 (0,-2) 后 `chase→search`（f927），search 约 13 帧，`return` 以 0.12 m/帧回巡逻中心（f940–1007），f1008 恢复 `patrol`；全程 y=0=groundY、`maxDy=0`，未再锁定。
- 平坦地图未触发 `fly/aerial`（highGround=0），符合“平坦地图不需要俯冲”；本轮未构造飞行分支。

**E 死亡与重生**

- 真实近战打到 HP 0：f668 HP=0、`defeated`；死亡面板 `panelActive=true`，`healthText=0 / 100`、`fill=0`、alert=你已被击败、stateText=猎杀者：目标已击倒、deathTitle=你已被猎杀者击败、deathHint=即将在草甸重生，倒计时 3→2→1。
- f676 重生：HP 100、面板关闭、hunter `patrol`；`epoch=1`。
- 重生后实测 actor `(0, 0.0021, -4)`、`grounded=true`、同 XZ terrain=0、脚底间隙 0.0022；HUD 100/100、探索中、猎杀者：巡逻、面板隐藏。

**F 碰撞**

- `previewGameRoot` 子树只有 3 个 Collider：`ui-hunter-hud`（UI 宿主 MeshCollider）、`猎杀者/Armature/model`、`.../terrain`（MeshCollider，bounds ±160、y=0，enabled、非 trigger）。
- 中心区网格 289 点（x −70…90，z −80…80，每 10 m，OverlapBox 于 y=1）仅命中猎杀者模型 1 点，其余全是地面；无树/岩/水/墙/空气墙。
- terrain GameObject 名称 = `terrain`，与 `player_combat.lua:68` 的 `hit.collider.gameObject.name == "terrain"` 匹配；各点向下射线均命中 terrain y=0。
- 边缘：向 +Z 走到 z=88.839 被挡、向 −X 走到 x=−78.839 被挡。阻挡来自运行时预览场景 `PreviewScene01/col/Cube*`（x=−80/100、z=±90 的 100 m 高 BoxCollider，另有 `PreviewScene01/PreviewFloor01` 200×200 y=0 MeshCollider）；它们不属于 WPrefab 内容，因此本 Runtime 内无法走到 ±160 验证地图边缘，地图本身在 ±160 内只有 terrain。

**G 视觉**

- 截图（出生、追击/攻击近景、重载后远景）：天空盒 `Sky01_Daytime01`（蓝天+云）、方向光 1.4 暖色、软阴影（QualitySettings shadows=Soft，shadowDistance=40）、雾开启；角色与猎杀者都有落地投影。
- 地面为无贴图的草绿色/泥土色平面，可见轻微色块变化，没有白网格、没有纹理拉伸；地图 GLB 仅 `terrain` 一个网格。
- HUD：生命值 100/100 与绿色条、探索中/猎杀者：巡逻、提示文字；受击时红屏 alpha、发现时“猎杀者已发现你”。猎杀者模型（白甲、角、武器、能量翼）、跑/攻击骨骼动画、命中时模型可见。
- 观察项：居中提示板横跨画面中部并覆盖角色上半身区域，10–20 m 正前方目标会被半透明板部分遮挡；属 UI 资源布局，本轮无修改权限，仅记录。
- 补充：天空/光/阴影由 Runtime 预览环境提供（WPrefab 内无 Light/Skybox 节点）；实际发布端灯光依赖平台默认环境。

**H 跳跃**

- `jumpHeight=-1`；Space 10+ 帧与 `actor:Jump()` 调用均无任何 y 变化（0.0022 恒定）；原生 `Jump` 按钮存在且 active（OnScreenButton + Button），但平台未提供起跳高度。世界设置 `jumpMaxHeight=0` 属平台/文档配置，未伪造跳跃、未改玩家控制。

**I 重载复测**

- 以作者内容本地构建 `reload`（无 uri）：runtimeId `4aed04cd-e423-488c-9056-17707e160c54`，inputSha `8cef3caef33f7f684e5c011c8fa766492597a157d3225b6d0baa1fe43f1ee6cc`；3 个绑定重新 attached（instanceId -7728 / -7740 / -7918）。
- 重放：出生 20 帧（首帧 y=0 → 次帧 y=0.0022 grounded，之后恒定）；猎杀者 15 帧 `patrol/Walk`、y=0=groundY、`maxYVsGround=0`；`previewGameRoot` 仍仅 3 个 Collider（UI/猎杀者/terrain）；HUD 100/100、探索中、猎杀者：巡逻、面板隐藏；`EffectSystem/__EffectPool` 子节点 0（临时特效副本已清）。
- `verifyNoTempHooks` 返回 `residues: []`；本轮未修改任何正式脚本/资源，无 `__AWC_TEMP_DEBUG` 块；测试传送/伤害/相机临时朝向均由重载清除。

**本轮修改**

- 无。地图改造后未发现需要修复的地面/贴地/出生/碰撞缺陷，未改 `player_combat.lua` / `hunter_ai.lua` / `hunter_hud.lua`，未改 Map/UI/Model/Effect。
- 临时 `archive({path:"wprefabs/hunter-wilds"})` 仅用于以最新作者内容构建验证；最终 WPrefab 归档由父任务负责。

**未解决/平台限制**

- 玩家跳跃：世界设置 `jumpMaxHeight=0`，运行时 `jumpHeight=-1`，Space / 原生 Jump / `actor:Jump()` 均无位移；Scene SDK 不可写该文档设置，未改玩法代码。
- 奔跑：运行态无冲刺按钮或速度接口，`actor.speed=3` 固定；Shift 修饰键无效。
- 地图边缘 ±160：Runtime 预览场景的 4 面 BoxCollider 墙（x=−80/100、z=±90）与 200×200 预览地板阻止继续行走；它们不在 WPrefab 内，未删除或绕过。中心区与 ±70/±80 范围内已实测无隐形阻挡。
- 高频抖动：Runtime 窗口隐藏时约 1 帧/秒、dt≈0.333，只能证明逐游戏帧无位置/相机跳变，不能证明 60 fps 帧内无残留抖动。
- 猎杀者飞行/俯冲：平坦地图上未触发（highGround=0），本轮未验证飞行分支（用户说明平坦地图不需要）。


### 目标与原始场景确认

- prefabId：`hunter-wilds`（唯一原始世界，未新建 WPrefab / Map，未复制世界）
- 原始 Map 实例：`map-hunter-wilds`（n2；根下 Environment n3 / terrain n6 / tree-trunks n10 / rock-formations n13 等）
- 场景根：`GameplayHost`（n1，Host + `scripts/player_combat.lua`）；`ui-hunter-hud` n18；`猎杀者` n19（`scripts/hunter_ai.lua`）
- 文档设置（prefab.json 只读核对）：`moveMaxSpeed=0`、`jumpMaxHeight=0`、`respawnHeightY=0`、`spawnPointData={}`；Scene SDK 不支持写文档设置。
- 所有修改仅落在 `wprefabs/hunter-wilds/` 现有脚本；地形、树木、岩石、模型、动画、UI、特效、相机未改动。

### 检查点清单

| # | 检查点 | 前置 | 玩家操作 | 预期可观测结果 | 状态 |
| --- | --- | --- | --- | --- | --- |
| A | 出生落点 | 重载完成首帧 | 无（观察） | 出生在有效地面，grounded=true，与脚下地形间隙≈0，不下陷/悬空/坠落 | 通过 |
| B | 重生落点 | 触发死亡→重生 | 无/等待倒计时 | 重生位置与落地状态有效，不卡住 | 通过 |
| C | 前进/后退 | 草甸平坦区 | MoveContinuously ±Z / 键盘 | 连续水平位移，无卡顿、无异常 y 抖动、贴地 | 通过 |
| D | 左右移动/转向 | 草甸平坦区 | MoveContinuously ±X | 连续位移，转向正常，无卡顿/抖动 | 通过 |
| E | 跳跃 | 玩家在地面 | Space / Jump / jumpHeight 运行时值 | 能起跳、有上升下降、落地贴地不穿地不回弹 | 未通过（世界设置关闭，平台限制） |
| F | 地形碰撞 | 草甸/坡地/湖岸 | 走向坡地与湖岸 | 坡地可走、湖岸不穿入水面以下、不异常阻挡 | 通过（坡地）；湖岸受运行时预览地板限制 |
| G | 树干/岩石碰撞 | 已知树/岩附近 | 走向树干/岩石 | 被实体阻挡、不穿过、不无故弹开 | 通过 |
| H | 静止/行走抖动 | 相机跟随 | 静止采样、行走采样 | 静止位置/相机不抖，行走逐帧步长稳定 | 通过（3 fps 采样） |
| I | 猎杀者回归 | 上一轮修复 | 观察巡逻/追击/飞行 | y 恒贴 groundY、不爬树干/岩石、飞/俯冲/落地正常 | 修复后通过 |
| J | 保存+构建+重载 | 正式修改后 | 重放 A~I | 重载后仍通过 | 通过（runtime 81597e85） |

### 1. 原始场景与运行环境

- 场景查询节点与绑定：`GameplayHost` 挂 `player_combat.lua`（scriptId `75a853ab-2564-426b-bf15-07e4d5191036`）；`猎杀者` 挂 `hunter_ai.lua`（scriptId `00211a05-c76c-4f69-b88c-8755329d8d77`，PatrolRadius 14）；`Environment` 下只有 terrain / tree-trunks / rock-formations 三个实际 Collider，其余装饰节点无碰撞。
- WPrefab Runtime 窗口隐藏时约 1 帧/秒真实推进，`Time.deltaTime` 为 0.333；因此以下逐帧数据是游戏帧数据，不是 60 fps 真实手感采样。该限制对静止/行走/碰撞断言可用，但无法观察帧内高频抖动。

### 2. 玩家出生与重生（修复前后对照）

- 修复前（runtime `30834586-586b-4967-9ef3-dfbd3356a1a6`）：重载首帧 actor `(0, 0.5, -4)`，`IsGrounded()=false`，同 XZ terrain 高度 0；约 5 帧后落到 `y=0.00215` 才 grounded。`player_combat.lua` 在 Start 捕获的出生点为平台初始的 `(0,0.5,-4)`。
- 修复前重生（同 runtime 帧 900-930）：帧 909 Teleport 到 `y=0.5`（maxY=0.5），下一帧才到 `y=0.002`，即每次重生都有 0.5 m 的“先悬空再落下”。
- 修复后（runtime `81597e85-6502-454d-acc9-bbf20925d7c0`）：重载后首帧 actor `(0,0,-4)`，随后连续 60 帧 `y=0.00215`、`grounded=true`、`maxDy=0`；重生时帧 1974 起 `y=0.002` 恒定，`maxY=0.002`，无 0.5 m 落差，HP 恢复 100。
- 结论：默认出生点 `(0, -4)` 本身位于原始草甸有效地形上（terrain y=0，33 m 内无树干/岩石三角形），无需新增 BornPoint 节点；问题在于脚本捕获了落点前的悬空 pose，已改为按原始 terrain 高度吸附。

### 3. 移动、地面跟随与抖动数据

- 修复后四方向（runtime `81597e85`，帧 2002-2070）：前进/后退/右/左分别位移 2.75 / 2.12 / 2.42 / 2.75 m，稳定步长 0.25 m/帧，`maxDy=0`，全程 `grounded=true`；相机 y 单帧最大变化 0.039 m（第三人称跟随起步/停止的平滑，不是来回抖动）。
- 静止（runtime `30834586` 与 `81597e85`）：60 帧位置不变，`maxDy=0`，`maxDh=0`；相机 y 60 帧内最大变化 0（修复后重载首帧 0.0067 的进入误差）。
- 上坡（runtime `30834586` 帧 358-384，x -15→-20.1，terrain 2.216→5.754）：逐帧 y 2.235→5.81，水平步长 0.187-0.226 m，groundGap 0.019→0.056 m，无跳变。
- 下坡（同 runtime 帧 973-997，x -20→-15.3，terrain 5.655→2.373）：y 5.711→2.398，步长 0.187-0.22 m，groundGap 0.024-0.056 m，未离地/回弹。
- 树干（同 runtime 帧 395-421，走向 (7,36) 树干）：z 31.5→35.413 后停止，距树干中心约 0.59 m；y 0.032→0.15 随地形，groundGap 0.002-0.003，未穿过、未爬树干。
- 岩石（同 runtime 帧 1060-1090，x 26.4→30.9，岩石顶约 2.2-2.4 m）：接近时被岩石侧向挤出并沿边缘滑动绕过，最终球体重叠检测只有 terrain，未穿入岩体。
- 湖岸（同 runtime 帧 506-531，x 24→28.6，z 8）：terrain 从 0.253 降到 -1.937，water 水面 y=-0.32，但玩家维持在 `y=0.002`，脚下命中 `PreviewFloor01`（`PreviewScene01` 注入的 200×200 y=0 MeshCollider）。该对象不在 prefab 源中，属于 WPrefab Runtime 预览场景，不是原始地图内容；因此湖面以下的原生地形行走无法在当前 Runtime 中如实验证。没有通过禁用或隐藏碰撞来绕过。

### 4. 跳跃

- `jumpHeight` 默认 -1；按 Hamlet 文档设置运行时 `jumpHeight=1.3` 读回 -1.3，设置 10 读回 -10；`Space`、原生 `Jump`、`actor:Jump()` 三种入口均无垂直位移（runtime `30834586` 帧 806-1148、1116-1148）。
- 根因：WPrefab 文档设置 `jumpMaxHeight=0`，平台在运行时把跳跃高度压为负值并拒绝起跳；Scene SDK 不支持写文档设置。该项属于平台/文档配置限制，未改玩家移动控制劣化成“假跳跃”。

### 5. 猎杀者回归

- 巡逻（runtime `81597e85` 帧 2081-2140）：`patrol/Walk`，水平步长中位数 0.12 m/帧，y 0→0.4307 与 groundY 完全一致，groundGap=0，无上升漂移。
- 追击（同 runtime 帧 2475-2576）：从 (2.8,37.3) 追到 (6.0,31.7)，y 0→0.19 随地形，groundGap=0；经过 (7,36) 树干附近（水平约 0.8 m）时未爬到树干顶（顶高 7.3 m），随后进入攻击。
- 发现→飞行→俯冲→落地→攻击（同 runtime 帧 1899-1958，玩家位于 x=-20、terrain 5.655 的高坡）：`chase→fly` 爬升到 y 8.473，`fly→aerial` 后 `Dive` 命中玩家并 `land` 到玩家同高地面 `y=5.655`，再 `chase→attack`；玩家 HP 54→26（俯冲 28）→8（近战 18），无 fly/land 逐帧切换。
- 修复前同条件（runtime `ac4f5052-0043-4a80-a628-df962371bba4` 帧 1600-1614）出现 `fly→land→chase→fly` 每 1-3 帧循环，无法接近高处玩家。已修 `hunter_ai.lua` 飞行分支。
- 树干/岩石地面探测逻辑（`probeGround` 排除自身/玩家、只接受参考高度附近表面）本轮未改；沿用上一轮归档后重载验证结论，本轮的巡逻/追击/高坡飞行数据未复现爬顶或悬空。

### 6. 正式修改

- `scripts/player_combat.lua`
  - 新增 `terrainHeightAt`：从玩家位置上方向下 `Physics.RaycastAll(..., 1)`，只接受原始地图 `terrain` 的非 trigger 命中，取最高点。
  - 新增 `footOffset`：用角色 Collider bounds 计算 `actor.position` 与脚底差值。
  - `captureSpawn` 改为 `Vector3(pos.x, terrainY + footOffset, pos.z)`；`Start` 捕获后立即 `Teleport` 到该落点；`Update` 在 actor 首次可用时同样落位。
  - 目的：去掉平台初始/重生 pose 的 0.5 m 悬空落差，不改文档设置、不改地图、不新增 BornPoint 节点。
- `scripts/hunter_ai.lua`
  - 飞行分支：俯冲高度判定从 `above > 3.5` 调整为 `above > 2.6`（原阈值高于悬停高度 py+3.2，实际不可达）。
  - 删除“水平距离 ≤ MeleeRange*1.4 立即落地”的逐帧分支，改为近距离且 `stateTime > 6` 的超时落地兜底。
  - 目的：玩家站在高处时先爬升到可俯冲高度并俯冲，再落到玩家同高地面攻击，避免 fly/land 每帧切换。

### 7. 保存、构建、重载复测

- 两处 Lua 均已写入已登记文件并通过 `document.validate`（无诊断）。
- 最终以保存后的源码本地构建重载：runtime `81597e85-6502-454d-acc9-bbf20925d7c0`，inputSha `3142ac985d7fa9b6952b0e9a47f8ce74f313cab434f048713657c01f5e25dbe8`。
- 重载后复测：出生连续 10 帧 `y=0.0022/grounded`；四方向移动 0.25 m/帧、`maxDy=0`；死亡→重生 `maxY=0.002`；猎杀者巡逻 y 贴地、`fly→Dive→land` 高处落地、追击攻击正常。
- `verifyNoTempHooks` 返回空；正式源码无 `__AWC_TEMP_DEBUG` 块；测试传送/伤害均已结束或由重载清除。可重放程序保留在 `wprefabs/hunter-wilds/debug/scripts/`。
- 本轮未调用 `archive`：正式修改仅 Lua，已通过本地构建重载验证；最终 WPrefab 归档由主任务负责。

### 8. 未解决/受限项

- 玩家跳跃：世界文档 `jumpMaxHeight=0` 且 Scene SDK 不可写，运行时 `jumpHeight` 被压成负值，Jump 无效；未验证可起跳，未改。
- 湖岸原生地形：WPrefab Runtime 注入的 `PreviewScene01/PreviewFloor01`（y=0 全图 MeshCollider）遮住湖面以下地形，无法在本 Runtime 验证湖床行走；该对象不属于 prefab 源，未修改。
- 高频抖动：隐藏窗口 1 帧/秒、dt=0.333，只能证明逐游戏帧无位置/相机跳变，不能证明 60 fps 帧内无残留抖动。
- 猎杀者树干/岩石贴地：本轮只复测到树干附近追击 groundGap=0、未爬顶；岩石附近贴地沿用上一轮重载证据，本轮未单独重跑。

## 调试目标

prefabId：`hunter-wilds`
上一轮任务：复现并修复角色抖动/异常晃动；要求站立完全稳定，行走/奔跑平滑，起跳、落地、转向不抖，正确贴地；保留模型、比例、动画与移动控制。

## 问题判断依据

用户反馈角色抖动/震颤（视频未提供）。GDD：`wprefabs/hunter-wilds/docs/game-design/plan.md`。
当前实现：`scripts/hunter_ai.lua` 每帧写 `root.position`/`root.rotation`；地面探测取 `RaycastAll` 命中最高点；阻挡时逐帧翻转 `steerSign`；角色 collider 关闭、无 Rigidbody；动画为模型本地骨骼动作。

运行环境说明：WPrefab Runtime 窗口隐藏时约 1 帧/秒真实推进，`Time.deltaTime` 被钳到 0.333，而 `hunter_ai` 内部把 dt 再钳到 0.05。因此复测以“逐帧采样 + 与 dt 期望步长比较”为准；帧间角度变化在 3 fps 采样下会放大（真实 60 fps 约为记录值的 1/3）。

## 1. 复现基线与 Idle 站立稳定性

### 状态

已完成（未通过 → 修复后通过）

### 结果与证据

基线（runtime `1da618eb...` / `b05ac7c3...`）：
- 帧 57 猎杀者根节点 `y=0.544`（地形高度），随后持续升高：帧 141 `y=91.48`，帧 290 `y=301.93`，约 1.7 m/帧；状态 `patrol/Walk`，`groundY` 同步升到 385.07。
- 直接探测：`root.position` 处向下射线 `RaycastAll` 只命中自身子节点 `model` 的已启用 `MeshCollider`（bounds 395.36..397.80），`probeGround` 取该命中点作为“地面”，于是每帧把角色抬到自己的网格上，形成持续上升（悬空漂移）。
- 动画根骨 `root.x` 的 translation 只有竖直起伏（Idle 恒定 1.1802，Walk/Run 1.18~1.27），首末关键帧一致；无水平 root motion。

复测（runtime `fbd0a6c2...`，归档后重载）：Start 后 `root=(0, -0.000006, 55)`，`groundY=0`；45 帧 patrol 采样（含 Idle/Walk）根节点 y 恒为 0（`maxVerticalDelta=0`），`pos.y-groundY=0`，Idle 帧位移/旋转均为 0；近距离截图确认脚踩地面并带地面阴影。

### 修改与归档

修改 `scripts/hunter_ai.lua`：地面/阻挡探测排除自身与玩家层级碰撞体；限制“可踏上高度”，不再取任意最高命中；逐帧高度变化限速。归档见第 8 节。

### 待验证

无。

## 2. Walk 巡逻行走平滑性

### 状态

已完成（修复后通过）

### 结果与证据

runtime `fbd0a6c2...` 45 帧 patrol：`Walk` 水平步长稳定 0.12 m/帧（WalkSpeed 2.4 × dt 0.05），`maxVerticalDelta=0`，`pos.y-groundY=0`，`blockedCount=0`；转向 yaw 单帧最大 31.3°（3 fps 采样下的 slerp 首帧，60 fps 约为 1/3），无来回摆动；末段 y 仍为 0。runtime `d2057889...` 斜坡巡逻（x=-14→-9，地形 1.78→0.28）y 逐帧贴合 `groundY`，无跳变。

### 修改与归档

`stepToward` 改为沿目标方向判断阻挡，阻挡时保持同一侧移方向（SteerHoldTime），不再逐帧翻转；增加 `faceMovement` 朝实际移动方向转身。

### 待验证

无。

## 3. Run/Sprint 追击平滑性

### 状态

已完成（修复后通过）

### 结果与证据

runtime `b05ac7c3...` 追击：`Sprint` 0.575 m/帧（11.5×0.05），`Run` 0.34 m/帧（6.8×0.05），均与期望一致；y 与 `groundY` 全程相等；`blockedCount` 0。runtime `bf20f53b...` 长距离追击：从 (5,45) 直线逼近玩家 (18,57)，y 随地形 0→0.19 逐帧贴合；攻击前停在约 2 m 外，无贴身穿插。

### 修改与归档

同第 2 项；追击加入 `MeleeStandoff=2.2`，避免与玩家重叠。

### 待验证

无。

## 4. 转向（含急转）

### 状态

已完成（修复后通过）

### 结果与证据

- 发现→追击急转：runtime `bf20f53b...` 帧 1196-1222，yaw 0→180°，逐帧变化 0→63°→…→0.01°（slerp 单调收敛），位置不动，无振荡。
- 近距离攻击：修复前 runtime `bf20f53b...` 帧 1047-1051 在 0.24 m 距离出现 yaw 103.9→14.3→342.6 的快速旋转；修复后 runtime `d2057889...` 40 帧攻击采样 `maxYaw=0`（停在 2 m，朝向稳定），无贴身自旋。

### 修改与归档

- `faceToward` 增加 0.35 m 死区，距离过近时保持朝向。
- 追击在 `hdist <= 2.2` 时停止位移，仅朝向目标；攻击距离 3.2 m 不变。

### 待验证

无。

## 5. 贴地（平地、树根/岩石附近、坡地）

### 状态

已完成（修复后通过）

### 结果与证据

- 平地：runtime `fbd0a6c2...` 根节点 y 恒 0，`groundY=0`。
- 树干附近：runtime `bf20f53b...` 帧 1816-1826，猎杀者从 (16.3,55.6) 跑到 (20.5,54.8)，距树干 (20,55.25) 最近 0.35 m；`y` 0→0.38 与 `groundY` 完全一致，未跳到树干顶部（树干顶部 5.3 m），证明不再取“最高命中”。
- 坡地：runtime `d2057889...` 猎杀者沿 x≈-14→-9 的坡面行走，y 1.78→0.28 逐帧等于 `groundY`；另一段 z=58→67 平地/缓坡 y 恒 0，无悬空/下陷。
- 岩石附近：runtime `d2057889...` 玩家走到岩石底部 (24.57,64.29)，猎杀者在 (22.65,63.74) 以 y=0.607 贴地攻击，`maxVerticalDelta=0.0119`，未爬上岩石。
- 动画根骨：所有 clip 的 `root.x` 水平 translation 恒定，无 root motion；角色根节点与模型 Armature 世界位置一致。

### 修改与归档

- `probeGround`：从 `refY+3` 向下探测，忽略 trigger、自身和玩家碰撞体；只在 `y <= refY + 0.9` 的可行走表面中取最高点；不再无条件取“最高命中”。
- `applyGroundY`：单帧上升限 0.9 m、下降限 10 m/s，避免瞬移式弹跳。
- `choosePatrolPoint` 只用水平坐标，高度由逐帧探测决定。

### 待验证

无。

## 6. 起跳与落地（玩家跳跃；猎杀者飞行/俯冲落地）

### 状态

已完成（猎杀者分支通过；玩家跳跃不可用，见待验证）

### 结果与证据

- 猎杀者起飞：runtime `fbd0a6c2...` 玩家上坡后状态 `fly`，y 逐帧 +0.275（5.5×0.05），`Fly` 动画，无抖动；runtime `bf20f53b...` 爬升到玩家上方 3.2 m 后保持。
- 俯冲：runtime `bf20f53b...` 帧 2048-2059 `fly→aerial(Dive)→land`，y 9.18→1.20 逐帧 -0.79（16×0.05），yaw 平滑转向目标；落地后 `chase/attack`。
- 落地：runtime `bf20f53b...` 帧 1948-1965 `land` y 6.93→0.43 逐帧 -0.4（8×0.05），到地面后 `chase`，不悬空不下陷；runtime `d2057889...` 飞行悬停在玩家上方 3.202 m 时 `fly→land→chase`，y 3.20→0 逐帧 -0.4，修复了“2.2~3.5 m 悬空僵持”死锁。
- 玩家坠落落地：runtime `d2057889...` 从 y=4.2 自然下落到 0.642 并停稳（两帧到位，无回弹），第三人称相机高度最大单帧变化 0.046 m。
- 玩家跳跃：`Space` 按下、原生 `Jump` 按钮 `onClick:Invoke()`、`actor:Jump()` 三种正式入口均无位移；`actor.jumpHeight=-1`，WPrefab 文档设置 `jumpMaxHeight=0`（Scene SDK 报告 `document settings` 不支持），本 WPrefab 内玩家无法起跳。该限制与本次抖动修复无关，未改动玩家移动控制。

### 修改与归档

`land` 改为朝新位置下方的真实地面下降（不再用玩家高度，避免玩家跳跃时悬空）；`fly` 在近距离、高差不足以俯冲时直接进入 `land`。

### 待验证

玩家起跳/跳跃落地无法在本 WPrefab Runtime 中验证：跳跃入口无效果，文档设置不在可写范围。

## 7. 重生/重开分支（受影响路径）

### 状态

已完成（通过）

### 结果与证据

runtime `bf20f53b...`：玩家生命归零后 `respawnEpoch` 增加，猎杀者进入 `defeated` 后回到巡逻起点 (0,0,54.9)，y=0；随后继续正常巡逻，未复现上升或 y 跳变。runtime `d2057889...` 再次验证同路径。

### 修改与归档

无（保持原有重生与巡逻重置逻辑）。

### 待验证

无。

## 8. 保存、归档、重载复测

### 状态

已完成

### 结果与证据

- `scripts/hunter_ai.lua` 修改后 `document.validate` 无问题（revision `d9971795...`）。
- `archive({path:"wprefabs/hunter-wilds"})` 返回 `status=completed`。
- 归档后 `reload` 从最新作者内容本地构建（runtime `fbd0a6c2...`，inputSha `8b923ce0...`），重新查询绑定后复测：初始位置贴地、45 帧巡逻（y 恒 0、groundGap 0）、40 帧追击（y 恒 0、步长 0.34）、起飞→俯冲→落地→攻击全链路通过。
- 未执行 `replace` 热替换：脚本已保存并通过 validate，直接以正式本地重建+重载验证已保存源码（比临时热替换更接近交付状态），运行实例没有遗留临时脚本（`verifyNoTempHooks` 返回空）。
- 临时调试程序保存在 `wprefabs/hunter-wilds/debug/scripts/`（可重放）；未在正式源码中留下 `__AWC_TEMP_DEBUG` 块；测试期间的传送/状态写入均通过重载清除。

### 修改与归档

正式修改仅 `scripts/hunter_ai.lua`；资源、模型、动画、UI、Map 未改动。WPrefab 已打包。

### 待验证

无。

## 修改摘要（保留项）

- 保留：猎杀者模型 `model-hunter`、比例、9 段动画与播放配置、巡逻/警戒/脱离/近战/俯冲数值、玩家移动与相机控制、地图与 UI。
- 修改：`scripts/hunter_ai.lua`
  - 新增碰撞体归属判断（自身/玩家层级）与 `highestGroundBelow`、`applyGroundY`。
  - `probeGround` 仅接受参考高度附近的可行走表面，排除自身/玩家碰撞体。
  - `isBlocked` 改为沿目标方向探测，按法线过滤可行走坡面；侧移方向持有 `SteerHoldTime`，不再逐帧翻转。
  - `faceToward` 近距离死区；追击 2.2 m 站位；`land` 用真实地面高度；`fly` 近距离落地判定。

## 补充验证：整片 320×320 地面可达性（运行时预览墙/地板临时禁用）

### 目标

- 仅运行时、不保存：临时禁用 `PreviewScene01/col/Cube*`（x=−80/100、z=±90 的 BoxCollider）与 `PreviewScene01/PreviewFloor01`（200×200 y=0 MeshCollider），验证玩家能否在 terrain 上走到 ±140，并采样 ±150~±160 的地面覆盖；结束后重载恢复。

### 状态

未执行（阻塞：WPrefab Runtime 无法启动）

### 结果与证据

- 上一轮结束后已正常 `stop`（leaseReleased=true）。本轮按相同 prefabId 连续尝试 `start` 4 次（含 `pauseOnReady:true` 与默认参数），全部在启动阶段返回：
  `WPrefab runtime failed: HTTP 500: internal-runtime-owner-ended`。
- 另调用一次 `status` 复核，返回相同错误；`debug/runtime.log` 末尾仍是上一轮 runtime `4aed04cd...` 的日志，没有本轮新 runtime 的加载记录，说明失败发生在 Runtime 宿主/owner 建立阶段，尚未进入 WPrefab 构建。
- 因 Runtime 不可用，以下检查均**未进行运行时验证**：
  - 临时禁用预览墙/地板及其内存态恢复；
  - 中心 (0,0) 向 ±X/±Z 行走至 ±140 的逐帧位置/y/grounded/terrain 高度/groundGap；
  - ±150~±160 每方向 ≥5 点的 terrain 射线命中与高度；
  - 地图边缘是否存在墙体 Collider；
  - 重载后预览墙/地板恢复与 `verifyNoTempHooks` 复核。
- 静态/上一轮运行证据（仅作线索，不能代替本轮验证）：运行态层级中 `PreviewScene01/PreviewFloor01` 为 200×200、y=0 MeshCollider；`PreviewScene01/col/Cube*` 为 4 面 BoxCollider（x=−80/100、z=±90，y −16.6~83.4）；它们不在 `previewGameRoot` 下，不属于 WPrefab 内容。地图 `terrain` MeshCollider bounds 为 (−160,0,−160)~(160,0,160)。

### 未完成的临时方案（未落盘）

- 计划仅在 JS 调试程序中把上述 Collider `enabled=false`（不 SetActive、不保存、不写 prefab.json / 正式 Lua），结束后 `reload` 清除；未执行，因此工作区没有任何临时改动。

### 本轮修改

- 无。未修改 prefab.json、scripts、Map/UI/Model/Effect，未 archive，未留下临时回调/全局状态。

### 待验证

- 上述 1~5 项全部待运行时恢复后重做；当前不能宣称 ±140 可达或 ±150~160 地面连续。


## 补充：整块地面静态校验（父任务）
- 地图 GLB：16,641 顶点、32,768 三角面，x/z 范围 ±160，**所有顶点 y=0（nonZeroYVertices=0）**，顶点色 3 分量，实际尺寸 320.0 × 320.0 m。
- 补充的“走到 ±140”运行测试在 Runtime 构建阶段失败（wprefab-runtime-build-failed），未产生运行证据；主实机验收的中心区与 ±70/80 范围已通过。
- Runtime 预览场景的 200×200 地板与 x=-80/100、z=±90 预览墙不属于 WPrefab，限制本地运行走到地图边缘；地图本身在 ±160 内只有 terrain，无墙。
