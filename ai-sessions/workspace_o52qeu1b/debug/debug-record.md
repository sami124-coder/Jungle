# 调试记录

## 调试目标

prefabId：forest-walk

本轮任务：按用户描述复现“角色被植物/树木/岩石/地形卡住”，检查碰撞与移动系统，修复根因，并复测 WASD、Shift 奔跑、Space 跳跃及森林各区域的通行性。

## 问题判断依据

用户原始要求：
1. 小花、紫色灌木、草丛、蕨类等低矮植物应能直接穿过。
2. 树木只保留树干碰撞，树根/树冠碰撞不应过大，树与树之间可通过。
3. 地形不得有隐藏碰撞障碍，能正常走上山坡、斜坡和不平地面。
4. 检查玩家 Capsule Collider / Character Controller，Step Offset、Slope Limit 合理；WASD、Shift 跑步、Space 跳跃始终可用。
5. 在紫色花丛、密集树林、树根、岩石和坡地区域实际走动，确认没有看不见的障碍卡住玩家。

硬性限制：不删除/重新生成地图，不改变森林布局、地形形状与现有资产摆放，不修改角色模型/动画/外观/移动速度（保留 RunMultiplier=1.75 与基础速度 3）。

## 0. 运行环境与初始检查

### 状态

已完成

### 结果与证据

- 加载后先遇到本地 Actor 从占位 Avatar 替换为真实 Avatar 的竞态：首次输入测试期间 Actor 被销毁，程序报 `player-cancelled-or-timed-out`（runtime 3bb8fd42 / 5fe292d8）。等待真实 Avatar 加载且实例 ID 稳定后重测，排除该竞态。属于调试环境问题，不是玩法失败。
- 最终验证 runtimeId：`2188fa3e-53a5-4d97-96fd-6edf8ee761c7`（本地构建并重载后）。
- 运行态仅有 1 个 Terrain MeshCollider、60 个 Trunk MeshCollider、22 个 Rock MeshCollider，另有玩家 CapsuleCollider。RootFlare / Canopy / Branch / TrailSurface / Grass / Fern / Bush / Pebble 均无运行态 Collider（inventory.js）。
- 玩家对象为 `Player_1`：CapsuleCollider radius 0.16、height 0.9、center (0,0.45,0)，Rigidbody isKinematic=true、useGravity=false；场景内没有 CharacterController，也没有可编辑的 stepOffset/slopeLimit/capsule 场景组件（components.listTypes 无对应类型）。Actor 暴露 `minSlopeAngleLimit=70`、`gravityScale=2.1`、`speed=3`；DouyinWorldRoot：MoveSpeed=3、JumpHeight=1。
- 编辑器预览场景 `PreviewScene01` 含 `PreviewFloor01`（200×200，y=0）和 4 个 Cube 围墙；这些对象不在 `package/prefab.wprefab` 内（包内 SerializePcgData.json 检索 PreviewScene/PreviewFloor/Cube 均为 0）。本机调试时它会在低洼地形上方形成可见白板/隐形地面，测试中仅临时禁用其碰撞与渲染，不作为正式修改。
- 地形网格 84×84m、28561 顶点、56448 三角形；地形坡度最大 64.4°，但 >45° 的三角形集中在边界陡坎/山脊，主路径与出生区域为缓坡。主路径中心线最大相邻地面高差约 0.12m。

### 修改与归档

无正式修改。

### 待验证

无（环境竞态已排除）。

## 1. 低矮植物穿越

### 状态

已完成

### 结果与证据

- 对 Fern_19、Grass_14、Bush_19（场景中无名为“紫色花/花”的独立节点；现有低矮植被为 40 草、40 蕨、20 灌木，均为绿色系）分别从中心一侧 1.5m 外走到另一侧，8 帧 × 0.5 速度，全部 `crossed=true`，角色逐帧位移正常、`float=0`（始终贴合地形）、最近实体碰撞体距 >5m（check-forest-passage.js，runtime 2188fa3e，frame 2855–2884）。
- 灌木/蕨/草节点在运行态没有 Collider，符合“可直接穿过”。

### 修改与归档

无。

### 待验证

场景中不存在独立“紫色花”资产；若用户指的是其他视觉资产，需要先确认具体节点。

## 2. 树干、树根与树缝

### 状态

已完成

### 结果与证据

- 运行态 60 个 Trunk 的 MeshCollider 与视觉树干网格一致（世界 bounds 约 0.34–0.73m 宽、2.8–5.9m 高）；RootFlare 1–5、Canopy、CanopyLayer、Branch 均为 visual-only，无 Collider（inventory.js / probe-extras2.js）。
- 正面走向 Birch_1 树干：角色在 trunk 表面外停住并沿表面滑开，最小间隙 0.159m（约 Capsule 半径 0.16m），没有穿入树干，也没有永久卡死（check-solid-contact.js，runtime 604e14e4，frame 792–805）。
- 树缝：全场景树干/岩石成对表面间隙 <0.8m 的只有 Rock_12 与树干重叠 -0.18m、Rock_15 与树干 0.34m 两处，均在北部边界森林；没有树干-树干 <0.8m 的夹缝。实际测试 Rock_5 与树干 1.02m 的缝隙，角色从中间穿过，最小间隙 0.18m，`crossed=true`（check-forest-passage.js，frame 2899–2906）。
- 树根区：在 Broadleaf_5 根部一侧（避开树干中心线）穿越 RootFlare 视觉范围，角色通过，最近树干间隙最小 0.25m，没有树根碰撞阻挡（frame 2888–2895）。

### 修改与归档

无。

### 待验证

无。

## 3. 地形与坡地

### 状态

已完成

### 结果与证据

- 关闭编辑器预览地板后，从主路径 (0.28,-0.28) 沿路径向西南行走 20.8m：逐帧 `float=0`，Y 随地形从 0.10 降到 -0.33，没有悬空、隐形台阶或停滞（check-trail-terrain.js，runtime 604e14e4，frame 686–714）。末尾“停滞”是航点过密造成的折返振荡，不是碰撞卡死。
- 14° 上坡实测：从 (-4.365,1.45) 走到 (-7.39,3.12)，Y 从 0.12 升到 0.55，`crossed=true`、`float=0`（check-forest-passage.js，frame 2910–2917）。
- 运行态地形只有 Terrain MeshCollider，没有额外隐形墙体；包内也不含 PreviewFloor。

### 修改与归档

无。

### 待验证

边界 45°–64° 陡坎未作为必经路线测试；主路径和出生区域为缓坡。

## 4. 岩石带

### 状态

已完成（存在平台控制器导致的残余视觉风险）

### 结果与证据

- 22 个 Rock 的 MeshCollider 与视觉网格完全一致（世界 bounds = Renderer bounds，例如 Rock_2 2.206×1.266×2.084m，Rock_12 7.101×3.843×6.967m）。
- 正面走向 Rock_2：角色没有穿过岩石继续前进，而是被岩石表面承接；在低帧率调试环境下角色会沿岩石斜面爬到顶部再翻过（contact trace y 0.063→0.816→-0.048），在岩石表面时头像躯干会与石体视觉重叠（截图已查看）。角色能继续移动/离开，没有被隐形障碍锁死。
- 将 `minSlopeAngleLimit` 从 70 改为 45 后重复撞 Rock_2，攀爬行为不变（probe-slope-rock.js，runtime c368d77b，frame 1406–1419）；该属性不是攀爬限制，且降低它可能影响陡坡站立，因此未保留修改，重载后恢复 70。
- 结论：岩石没有“看不见的碰撞”或把玩家锁死的夹缝；角色能绕行/通过。残余风险是当前平台 kinematic Actor 控制器缺少可访问的 stepOffset/CharacterController 攀爬限制，低矮岩石可能被爬过并出现视觉穿模。

### 修改与归档

无正式修改。

### 待验证

如果要求“岩石绝对不可攀爬”，需要平台提供 CharacterController/stepOffset/slope 攀爬限制接口；仅靠现有场景碰撞体无法在不引入隐形墙的前提下实现。

## 5. 玩家控制器、WASD、Shift 与跳跃

### 状态

已完成（Space 跳跃已修复）

### 结果与证据

- WASD（真实键盘，runtime 2188fa3e，frame 2780–2804）：
  - W：z -4 → -1，水平位移 3.0m
  - S：z -4 → -6.973，水平位移 2.973m
  - A：x 0 → -2.978，水平位移 2.985m
  - D：x 0 → 2.870，水平位移 2.985m
  - 四方向均 `grounded=true`，速度保持 3。
- Shift：W 行走速度 3；按住 Shift 后速度 5.25（3×1.75），每帧位移由 1m 增至 1.75m；松开 Shift 后速度恢复 3（check-wasd-post.js，frame 2808–2816）。
- 跳跃根因（runtime 604e14e4 / c368d77b）：
  - DouyinWorldRoot.JumpHeight=1、MoveSpeed=3；Actor.jumpHeight 初始为 -1（哨兵），`Jump()` 无报错但无位移、`onJump` 事件 0 次。
  - 真实按 Space 会触发官方 `onJumpInputStart/Perform/Cancel`（各 1 次），但平台仍不产生跳跃。
  - JS 与 Lua 两种方式设置 `jumpHeight` 都会被读回负值（1→-1、10→-10），`Jump()` 仍无效；因此原生 Jump 在当前运行时不可用。
  - `LaunchCharacter(Vector3(0,6,0))` 可产生稳定起跳弧线（Lua 直接调用升高 2.344m，正常落地）。
- 修复：在已登记 `scripts/player-movement.lua` 中保留 RunMultiplier=1.75 与基础速度逻辑，新增 Space 起跳：`Input.GetKeyDown(KeyCode.Space)` → `actor:LaunchCharacter(Vector3(0, JumpSpeed, 0))`；`JumpSpeed` 默认 6、冷却 0.35s；仅当 `IsGrounded()`、`CanMove()` 且非 Busy/Flying/Swimming/Sitting/Immobilize 时触发；参数缺失时回落到注解默认值 6。
- 重载后真实 Space 复测（runtime 2188fa3e，frame 2722–2735）：起跳升高 0.911m、airborne 3 帧、正常落地；连续第二次起跳也成功。
- 奔跑中跳跃（热替换验证，runtime c368d77b，frame 2176–2183）：Shift 速度 5.25 保持不变，起跳峰值 2.397m（低帧率环境），水平继续前进，落地后速度恢复 3。

### 修改与归档

- 修改文件：`wprefabs/forest-walk/scripts/player-movement.lua`（scriptId 93c7e831-34aa-4533-9b5c-96fd05c4c523，绑定 PlayerMovementTuning）。
- `document.validate`：无诊断。
- 热替换：expectedBindingCount=1、replacedBindingCount=1、verifiedBindingCount=1。
- 正式保存后 `reload` 本地构建：package/prefab.wprefab 更新为 77490 字节（22:14），包内 SerializePcgData.json 含 JumpSpeed 与 LaunchCharacter；重载 runtime 2188fa3e 复测通过。
- 未调用 archive 打包最终交付（按用户要求由外层核验后统一归档）。

### 待验证

原生 Jump 与官方跳跃输入在当前运行时无效，修复使用 `LaunchCharacter`；若平台后续修复原生 Jump，可能出现双重起跳，需要在平台升级后复核。

## 6. 开局画面与 UI

### 状态

已完成

### 结果与证据

- 开局截图（runtime 2188fa3e）：角色、土路、草地、蕨/灌木、岩石、树木正常可见；HUD 为左下摇杆、右下两个圆形按钮、底部聊天/输入条，未遮挡角色或主路径。
- 隐藏编辑器预览地板后的截图确认场景本身无白板/隐形地面；交付包内也不含预览场景。
- 视觉资产（树木、花/灌木、岩石、石子、地形、角色外观）未改动。

### 修改与归档

无。

### 待验证

无。

## 总体结论

- 植物穿越、树干/树根碰撞、树缝通行、真实地形行走、坡地上下坡、WASD、Shift 均通过。
- Space 跳跃缺失已定位为平台原生 Jump 不生效，并在移动脚本中用可用的 `LaunchCharacter` 通道修复；重载后真实 Space 复测通过。
- 正式修改：仅 `scripts/player-movement.lua`；未修改地图、资产摆放、角色模型/动画/外观或基础移动速度。
- 残余风险：低矮岩石可被 kinematic 控制器爬过并出现视觉穿模，当前平台没有可访问的 CharacterController/stepOffset/slope 攀爬限制；编辑器预览地板仅存在于本机调试窗口，不在 WPrefab 包内。
