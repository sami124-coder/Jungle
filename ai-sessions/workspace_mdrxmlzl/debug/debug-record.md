# 调试记录

## 调试目标

prefabId：fantasy-adventurer
本轮任务：在实际运行预览中验证第三人称角色控制与动画（原生仔仔隐藏、模型贴地、WASD/相机方向移动与转向、跳跃/下落/落地动画、走跑切换、相机跟随、Lua 报错与动画显示），并仅在必要时修复。保留现有模型、31 根变形骨骼与 6 段动画。

## 问题判断依据

- 用户需求：本地玩家原生形象隐藏，冒险家模型跟随 actor 位置/朝向；平台负责移动、跳跃、重力、碰撞、地面检测和第三人称相机；Lua 按输入强度与是否地面切换 Idle/Walk/Run/Jump/Fall/Land。
- docs/game-design/plan.md 不存在（docs 目录为空），以用户描述为准。
- 实现：n2 模型实例（缩放 0.48，脚底在模型原点），脚本 scripts/adventurer-controller.lua 绑定 n2，ugcAnimatorData 默认 Idle，Idle/Walk/Run/Fall 循环、Jump/Land 单次。
- 运行环境限制：预览窗口为隐藏窗口（visible=false），实测逻辑帧间隔约 0.333s（≈3 FPS），单帧位移较大；因此判断“抖动/滑步”时使用慢速采样（Time.timeScale=0.15，仅测试期间，结束即恢复 1）并区分运行时插值影响。

## 检查项

## 1. 开局画面：原生形象隐藏、冒险家模型出现且贴地

### 状态

通过（含 1 处修复）

### 结果与证据

- 修复前：`actor:SetVisible(false)` 只作用于当时的占位头像；原生头像（body/face）异步加载完成后渲染器重新启用并覆盖在冒险家外侧。截图证据：开局画面中角色轮廓明显偏宽偏暗（原生仔仔与模型重叠）；只强制关闭原生渲染器后，冒险家外观恢复为背包/武器/腿部完整可见。
- 原生头像加载完成（日志：Bundle SetResult avatar_1881369605378.unity3d，约进入 17s 后）后，修复脚本能在 0.5s 周期内关闭新渲染器；复测读取 `body`、`face` 均 `enabled=false`，`isVisible=false`，没有启用的原生渲染器。
- 冒险家出现在玩家位置：`model.position` 与 `actor.position` 完全一致（x/z 偏差 0，y 一致），模型缩放 0.48。
- 双脚贴地：侧视截图（相机 yaw=0、pitch=5、distance=2.2）显示双靴鞋底落在地面网格上，阴影在脚下；没有悬空或明显下陷。
- 背包/武器跟随：模型为单个 SkinnedMeshRenderer（32 骨骼），背包与武器属于同一蒙皮网格，没有单独挂点节点；截图中位于背部且与躯干姿态一致，无分离。

### 修改与归档

- `scripts/adventurer-controller.lua`：新增原生渲染器隐藏与恢复逻辑。`ensureNativeHidden` 同时调用 `actor:SetVisible(false)` 并禁用 `actor.gameObject` 下所有 Renderer，记录原始 enabled；监听 `actor.onActorLoaded`，头像切换后清空旧引用并重新隐藏；Update 内每 0.5s 复核一次；detach/OnDestroy 恢复。

### 待验证

- 无（头像异步加载与切换后的重新隐藏均已复测）。

## 2. WASD 移动、相机方向一致、角色随移动转向

### 状态

通过（含 1 处修复）

### 结果与证据

- 修复前：W/D 或 MoveContinuously 时角色位置逐帧大幅横向跳动（真实世界输入下每帧可达 0.5–1.2m 方向乱变），相机 yaw 在直行时从 0 漂到 250°+，模型朝向持续乱转。
- 根因：冒险家模型的子节点 `model` 在运行时自动附带 `MeshCollider`（约 0.43×0.91×0.46），与玩家胶囊体完全重叠，物理排斥把角色横向挤开；`actor.velocity` 始终是 (0,0,1.8) 而实际位置带侧移，证实是碰撞解算导致。
- 修复后（相同输入路径）：
  - W（满推）：actor 从 (0,-4) 直线前进到 (0.003,5.236)，x 漂移 0.003m；相机 yaw 保持 0；`camDist` 3.33→3.36；模型与 actor 每帧完全重合（offXZ=0）；模型 yaw=0，与移动方向（+Z，moveYaw=0）一致，朝向误差 0°。
  - D（满推）：按下瞬间相机 yaw=0、actor 向 +X 移动，模型 yaw 从 0 平滑转到 ~90°；随后平台第三人称相机自动转到角色背后（相机 yaw 递增），D 作为“相机右方向”随之形成弧线，模型持续朝实际位移方向转（稳态误差约 -16°，为相机持续旋转下的转向滞后），没有倒退或侧滑。
  - 松开按键后速度回到 0.7（WalkSpeed）并回 Idle，位置停止。
- 模型跟随：所有采样帧 `model.position` 与 `actor.position` 完全一致（水平偏移 0，y 偏移 0）。

### 修改与归档

- `scripts/adventurer-controller.lua`：新增 `disableVisualColliders`，在 Start 禁用模型节点下所有 Collider，并在 Update 的 0.5s 复核中重复执行（覆盖模型网格异步加载后补上碰撞体的情况）。不修改模型资源本身。

### 待验证

- 无（W/D 直行与转向实测通过）。

## 3. Space 起跳、Jump/Fall/Land 动画与落地回 Idle、跳跃高度与重力

### 状态

通过

### 结果与证据

- 真实空格输入后状态序列：Idle → Jump → Fall → Land → Idle（每帧读取 `currentClip`）。
- 模型竖直偏移最大 0.550m（`modelY` 0.002→0.552），与 JumpHeight=0.55 一致；actor.y 不变（该房间平台 Actor 无竖直跳跃位移），符合自建跳跃设计。
- 落地后 `jumpOffset=0`、`modelY=0.002`、`IsGrounded()=true`，没有穿地（采样中无负偏移），随后 Land 计时结束回到 Idle。
- 空中再次按空格：跳跃只发生一次，最大高度仍为 0.55m，无二段跳；落地后没有卡在空中。
- 帧率限制说明：调试窗口约 3 FPS，Jump 上升段在 2 帧内完成（dt≈0.333），因此看到 Jump→Fall→Land 各占 1–2 帧；状态顺序与实际播放逻辑一致。

### 修改与归档

- 无（保留上一轮已完成的 JumpHeight=0.55 与自建 jumpOffset/重力逻辑）。

### 待验证

- 正常 60FPS 下跳跃曲线的平滑度未能在当前低帧率窗口直接目测；逻辑与高度已实测。

## 4. 行走/奔跑切换与相机平滑跟随

### 状态

通过（含速度参数调整）

### 结果与证据

- 真实摇杆拖拽（StickBK 屏幕中心 0.207/0.797）：
  - 轻推 30px：输入强度进入 0.32–0.66 区间时 `currentClip=Walk`、`speed=1.8`（当时参数），角色按 Walk 速度移动。
  - 满推 160px：强度超过 RunThreshold=0.75 后切换 `Run`；松开后回 Idle。
- 满推 W（键盘）时 `moveMag=1`、`currentClip=Run`、`speed` 达到 RunSpeed；骨骼采样显示 Run 片段在播放（腿/臂局部欧拉角逐帧变化，非静止画面）。
- 滑步量化（慢速采样，Time.timeScale=0.15）：Run 片段单脚前后摆幅约 0.335m、支撑相约 0.25s → 动画自然速度约 1.34m/s；Walk 片段摆幅约 0.22m、支撑相约 0.35s → 自然速度约 0.63m/s。原参数 WalkSpeed=1.8、RunSpeed=3.6 时，支撑脚相对地面每帧滑动明显（约 2.7–2.9 倍速度差）。
- 调整后复测：RunSpeed=1.4 时身体每帧位移 ≈0.07m，支撑脚世界位移中位数降到 0.01–0.05m，多数帧接近贴地；WalkSpeed=0.7 与 Walk 片段 0.63m/s 匹配。复测 W 仍直线移动（x 漂移 0），速度 1.4。
- 相机跟随：W/D 过程中 `camDist` 稳定在 3.30–3.38，yaw 随角色朝向连续变化，无瞬移跳变；受调试窗口 3 FPS 限制，无法在此环境判断“逐帧平滑度”，但跟随距离与方向持续正确。

### 修改与归档

- `scripts/adventurer-controller.lua` 参数：WalkSpeed 1.8→0.7，RunSpeed 3.6→1.4（按实测动画步频匹配，减少滑步；仍为可调参数）。

### 待验证

- 高帧率下的相机插值平滑度未验证（当前调试窗口约 3 FPS）。

## 5. Lua 运行时错误、动画可见性与模型穿插/拉片

### 状态

通过

### 结果与证据

- Lua 报错：本轮运行日志（runtimeId 9beeb3bd、f80e1051）无 Lua 异常/stack traceback，也没有脚本自身的 `动画播放失败` 警告；`UGCAnimator:Play` 正常返回，`currentClip` 随状态更新。
- 动画实际显示：
  - Idle：骨骼局部旋转逐帧有细微变化（呼吸/待机）。
  - Run：W 状态下骨骼大幅摆动（腿/臂角度逐帧变化），冻结帧截图可见明显跨步姿态，背包/武器保持在背部。
  - Jump/Fall/Land：状态序列按帧切换，模型竖直偏移与动画状态同步。
- 模型穿插/拉片：正面、背面与侧视截图均未见背包/武器分离、腿部穿插或明显拉片；侧视双靴落在地面。
- 观察限制：`SetVisible`/`onActorLoaded` 的原生头像异步加载过程已在日志与渲染器状态中核对；暂停窗口 3 FPS 下无法进行流畅度主观判断。

### 修改与归档

- 无额外修改（本轮修复见检查项 1/2/4）。

### 待验证

- 高帧率下的动画流畅度与滑步观感未直接目测（已用慢速采样与步幅/步频数据替代量化）。

## 本轮修复汇总

1. `scripts/adventurer-controller.lua`
   - 原生形象：`ensureNativeHidden`（`SetVisible(false)` + 禁用 Renderer 兜底）、`onActorLoaded` 重新隐藏、0.5s 周期复核、恢复逻辑。
   - 模型碰撞：`disableVisualColliders` 禁用视觉模型自动生成的 `MeshCollider`，避免与玩家胶囊体排斥导致抖动/侧移/相机漂移。
   - 参数：WalkSpeed 0.7、RunSpeed 1.4（按 Run/Walk 片段实测步频匹配）。
2. 未修改模型网格、骨骼、动画片段、ugcAnimatorData 循环配置与绑定节点。

## 复现程序

- `wprefabs/fantasy-adventurer/debug/scripts/check-open.js`：开局原生渲染器/模型/贴地/相机状态。
- `check-open2.js`：等待头像异步加载与重新隐藏（受窗口帧率限制未单独跑完，已用 check-open 与渲染器状态复核替代）。
- `diagnose-open.js`：原生渲染器包围盒、层级与脚本 upvalue。
- `check-move2.js` / `check-move4.js`：键盘 W/D 移动、相机方向、模型朝向、走跑速度。
- `check-anim2.js`：运行中动画骨骼采样（Idle/Run）。
- `check-joystick-walk.js`：真实摇杆拖拽的 Walk/Run 阈值。
- `check-jump2.js`：起跳、高度、Jump/Fall/Land/Idle、二段跳。
- `check-run-foot.js` / `check-run-stride.js` / `check-walk-stride.js`：慢速步幅/步频与滑步量化。
- `diagnose-movement.js`：帧间隔、速度、相机 yaw、Actor/MeshCollider/Animator/刚体信息。
- `check-joystick-up.js`、`check-jump-fixed.js` 等为上一轮保留脚本，本轮未作为结论依据。

## 归档与重载回归

- `document.validate`：无诊断项。
- `archive({path:"wprefabs/fantasy-adventurer"})`：status=completed（预制体已打包）。
- 从归档包重新 start（runtimeId 247990e8）后复测：
  - 参数：WalkSpeed=0.7、RunSpeed=1.4、RunThreshold=0.75、JumpHeight=0.55。
  - 原生 `body`/`face` 渲染器 enabled=false、isVisible=false；视觉模型 `MeshCollider` enabled=false。
  - W：actor 从 (0,-4) 到 (0.001,-1.996)，x 漂移 0.001，speed 1.4，相机 yaw 0，模型与 actor 每帧重合。
  - 跳跃：Idle→Jump→Fall→Land→Idle，最大竖直偏移 0.55m，最终 Idle、grounded、modelY=actorY=0.002。
  - 截图：单一冒险家、背包/武器与身体贴合、双脚贴地、无原生仔仔覆盖。

## 未验证 / 受限

- 出生点默认位置不属检查范围；本轮直接使用默认出生点。
- 调试窗口约 3 FPS，相机平滑与动画流畅度只能通过距离/方向连续性、骨骼变化和慢速采样间接判断。
- 移动端跳跃按钮只走同一 `onJumpInputStart` 入口，本轮用空格实测；未单独点击屏幕跳跃按钮。

---

# 本轮动画优化验证（新骨骼/新动画后）

## 环境与量测方法

- runtimeId：`b77cc651-9445-41ae-9803-1f1fa27a8c1e`（首次复测）、`b342f5f9-4395-423f-9e35-9bd91a481302`（归档重载后）。
- 预览窗约 1 秒/帧，`Time.deltaTime` 被 `maximumDeltaTime=0.333` 截断；为覆盖完整步态，测试期把 `Time.timeScale` 降到 0.1（游戏内 dt≈0.0333）或 0.05，结束后恢复 1。
- Walk 需要轻推输入，键盘 W 为满推；沿用上轮做法在运行内临时把 `RunThreshold` 设为 5 以隔离 Walk 片段（不修改源码，结束恢复 0.75）。
- 采样指标：`wprefabs/fantasy-adventurer/debug/scripts/anim.js`
  - 支撑脚踝世界位移 = 相邻帧中世界水平位移更小的脚（上一轮同口径）；
  - 位移比 = 支撑脚位移 / 身体位移；贴地帧 = 比值 < 0.5；
  - 步幅 = 脚相对身体的前后行程；前倾 = Chest.forward 与水平面的夹角。

## 检查项 A：行走（Walk）

### 操作与预期

真实 W 输入 + 临时 `RunThreshold=5` 进入 Walk，慢速采样 43 帧（约 1.4 个 1.0s 步态）；预期支撑脚贴地、摆动腿抬起、滑移小、步幅与速度协调。

### 实际结果

- 优化前（WalkSpeed 0.85）：身体速度 0.835 m/s；支撑脚踝位移 中位 0.0058 / 均值 0.0078 / 最大 0.0241 m（每 33ms 帧）；位移比中位 0.219；贴地帧 78.6%。
- 优化后（WalkSpeed 0.80）：身体速度 0.797 m/s；中位 0.0069 / 均值 0.0082 / 最大 0.0201 m；位移比 0.276；贴地帧 78.6%。
- 两次步幅均为 0.366 m；摆动腿踝抬升 0.075→0.076 m（脚尖离地约 0.026 m）；前倾 3.1–4.9°；摆臂前后行程 0.177 m。
- 侧视截图（冻结在摆动腿最高点）：支撑脚全脚掌落地并投影，摆动脚抬起，无漂浮/穿地。
- 结论：通过。0.80 与 0.85 的差异在 1mm 级噪声内，均明显小于上一轮 0.05m 参考上限；保留 0.80（更接近按步幅 0.366m / 支撑 0.53s 估算的 0.69 m/s 自然速度）。

## 检查项 B：奔跑（Run）

### 操作与预期

真实 W 满推，慢速采样 37–38 帧（约 2 个 0.62s 步态）；预期身体前倾、摆臂、腿部幅度明显，滑步不刺眼，优先用步幅匹配速度。

### 实际结果

- 优化前（RunSpeed 1.8，thigh 0.68）：身体速度 1.72 m/s；支撑脚踝位移中位 0.020 / 最大 0.0628 m；位移比 0.366；贴地帧 75.7%；步幅 0.507 m；前倾 15.8–18.3°（均 17.0）；摆臂前后 0.200 m；**无腾空相**（最低脚尖最高 0.041 < 0.042 阈值，`animation.js` 里 `flight` 项因 `min(kneeR,kneeL)` 恒 ≥0.18、阈值 0.55 不可达而恒为 0）。
- 优化后（RunSpeed 1.65，thigh 0.86、knee 0.20+1.05）：身体速度 1.59 m/s；支撑脚踝位移中位 0.0358 / 最大 0.083 m；位移比 0.673；贴地帧 37.8%；步幅 0.580 m（+14%）；摆动腿踝抬升 0.249 m；前倾均 17.1°；摆臂 0.200 m；**腾空相 29.7%**（双脚最低脚尖最高 0.049，约 2.3cm 世界）；胸腔垂直起伏 0.054→0.087（模型单位）。
- 滑移指标上升的构成：加长步幅后蹬地阶段踝关节绕脚尖前滚，踝位移接近身体速度（如 f1078：身体 0.0549、踝 0.0551），但同帧脚尖仍在低位；该中位 0.036m 仍在上一轮 0.01–0.05m 参考区间内。
- 侧视冻结帧：支撑脚贴地有阴影，摆动腿抬起，前倾与摆臂保持；步幅明显大于优化前。
- 结论：通过（速度按步幅调到 1.65，步幅 +14%，腾空相出现；滑步指标见上文说明）。

## 检查项 C：转向（Turn）

### 操作与预期

W 直行后突然按 A（复用 W+A 斜向输入），再按 D；预期触发 TurnL/TurnR，平滑转身，动作结束回到走/跑，无原地打转/抖动/卡住。

### 实际结果

- 优化前：片段序列 `Idle→Run→Idle`，**从未播放 TurnL/TurnR**。原因：W 与 A 同按的输入夹角为 45°，而旧阈值 `TURN_TRIGGER_ANGLE=50`，且触发依据是“模型朝向与移动方向差”，WASD 斜向输入达不到阈值。
- 修复：转向改为检测**移动输入方向突变**（`onMovePerform` 的 vec 方向差 ≥35°），只有输入本身突变才触发，相机自动旋转不会误触发；W 保持时按 A 即 45° 突变。
- 优化后：`Idle→Run→TurnL(9 帧≈0.45s)→Run`；W+D：`TurnR(12 帧)→Run`；松开 D 回直行时按 45° 反向变化再播一次 TurnL（预期内的“回正”动作）。
- 扭转方向：TurnL 时 hipTwist −11.2°、chestTwist −24.9°，与角色左转方向一致；动作结束自然回到 Run，无卡帧或重复触发。
- 结论：通过（含修复）。

## 检查项 D：跳跃与落地

### 操作与预期

真实 Space 起跳，Idle→Jump→Fall→Land→Idle，高度 0.55m，落地回地面，空中再按 Space 不二段跳。

### 实际结果

- 片段序列 `Idle→Jump→Fall→Land→Idle`；最大竖直偏移 0.550m（modelY 0.5522），最小偏移 0；落地后 `jumpOffset=0`、`modelY=actorY=0.002`、`IsGrounded()=true`、回到 Idle。
- 空中第二次 Space 未产生二段跳，最大高度仍 0.55m。
- 归档重载后复测：最大偏移 0.549m，最终 Idle、modelY=actorY=0.002、grounded。
- 冻结截图的最高点：双腿收起、背包不离体、阴影与地面分离。
- 结论：通过（新动画未破坏原跳跃逻辑）。

## 检查项 E：背包惯性/分离

### 操作与预期

行走、奔跑、落地时观察背包是否轻微滞后摆动，是否出现肉眼可见的背包与身体分离、穿模或抖动。

### 实际结果

- 静态扫描（`inspect-model.mjs --scan-animation`，Run）：最大接缝分离 0.0930（背包顶点 vs Hips 顶点，位于腰背下缘）→ 加反向补偿后 0.0716（−23%）；Walk 0.0451 不变。
- 补偿内容：`R('Backpack', -1.10*(chestX-0.07) + 0.03cos, ...)`，让背包在胸口前倾时反向跟随腰部；仍保留原有轻微滞后摆动。
- 视觉：优化前最大前倾的背面近景（相机 1.15m）在背包下缘与腰部之间可见一条背景透出的亮缝；优化后同角度距离 1.25m 的背面近景缝隙变细，正常第三人称距离 3.3m 下不可辨；侧视/跳跃帧未见背包脱离、抖动或穿模。
- 尝试过的其他方案：三轴（含 yaw）反向补偿使最大分离升到 0.158（背包转入头颈），已回退；背包骨整体位移补偿使分离升到 0.079，已回退。
- 结论：通过（有保留）。剩余缝隙只在 ≤1.5m 近景可辨；若需彻底消除，需要调整背包下缘蒙皮权重（用户允许但本轮未做，避免影响网格外观）。

## 检查项 F：回归

### 实际结果（归档重载后）

- 原生形象：`loading`、`ParaAvatar001_body`、`ParaAvatar001_eye` 渲染器全部 `enabled=false`、`isVisible=false`；冒险家模型完整可见。
- 模型视觉碰撞体：1 个 Collider，启用数 0。
- 模型跟随：`model.position` 与 actor 水平/竖直偏移均为 0。
- WASD 与相机方向：W/S/A/D 各按 4 帧，实际位移方向与相机 yaw 期望方向夹角均为 0°；D 测试时相机 yaw 已转到 330.9°，位移仍与当时相机方向一致。
- 相机跟随：距离 3.33m，角色转向后持续跟随。
- Lua：本轮运行日志无 Lua 异常、无 `动画播放失败` 警告。
- 结论：通过。

## 本轮修改

1. `scripts/adventurer-controller.lua`
   - `WalkSpeed` 0.85→0.80；`RunSpeed` 1.8→1.65。
   - 转向触发改为输入方向突变：新增 `lastInputYaw`/`pendingTurn`，`onMovePerform` 比较 vec 方向差（阈值 35°），`Update` 在落地且移动时消费；删除原“模型朝向-移动方向差 >50°”触发。
   - `attachLocalActor`/`detachLocalActor` 清理新增状态。
2. `assets/models/model-fantasy-adventurer/topology/animation.js`
   - Run 步幅：thigh 0.68→0.86、knee 0.18+0.95→0.20+1.05；步幅 0.507→0.580m。
   - Run 背包：按胸髋前倾差反向补偿 `-1.10*(chestX-0.07)`，并保留 ±0.03/-0.04/0.026 滞后摆动。
3. 实例 `n3`：更新 `aigcModelData.uri` 与 `ugcAnimatorData.animationAssets[0].assetData.uri` 为新归档 URI；动作名/循环/默认动作保持不变。
4. 未修改网格、材质、贴图、骨骼数量与比例；未修改 `official/**`。

## 归档与重载

- 模型归档：`archive(wprefabs/fantasy-adventurer/assets/models/model-fantasy-adventurer)` → `hamlet-ugc/.../4u16tsrcnfppr79t.glb`（回退实验性位移后再次归档得到同一 URI，确认实例与源文件一致）。
- 实例更新：components 2 项（aigcModelData、ugcAnimatorData），动作 8 段与循环配置保留。
- `document.validate`：无诊断。
- WPrefab 归档：`archive(wprefabs/fantasy-adventurer)` status=completed。
- 重载：`reload` → runtimeId `b342f5f9-4395-423f-9e35-9bd91a481302`，参数 0.80/1.65/0.75/0.55，模型 URI 为新归档地址；重载后复测 Run（1.65）、TurnL、跳跃（0.549m）与回归均通过。

## 未验证 / 受限

- 运行截图只能通过调试工具的图片附件查看，工具不提供写入工作区文件的接口，因此未能把截图保存到 `docs/animation-compare/`；该目录下的 `README.md` 记录了取景方式、时间点、实测内容，并列出了可打开的静态多视角渲染路径（`.animation-inspections/check-E6O2Ft`、`check-6bIlNb`）。
- 预览窗口约 1 秒/帧，无法直接目测 60FPS 下的流畅度；平滑度通过骨骼逐帧变化、位移比和慢速采样间接判断。
- Run 的滑步指标受踝关节蹬地滚动影响，缺少接触点压力/滑动轨迹证据；已补充脚尖位移参考，但脚尖最低点会随摆动脚切换，仍属近似量测。
- 背包下缘剩余约 0.072（模型单位，约 3.5cm 世界）的最大接缝分离只在近景可见；彻底消除需要调整蒙皮权重，本轮未做。
- Run 的 `flight` 项仍是不可达表达式，本轮腾空相来自步幅/髋部补偿的几何效果，未重写该分支。

---

# 本轮验证：36 骨骼重绑 + 9 段动画（Sprint/Turn/装备摆动）

## 加载阶段（先于运行时验证）

- 首次 `start` 失败：`HTTP 500 preview_prefab_import_failed`；日志（runtimeId `a226ee2c`）为
  `[C# Bridge] Caught Exception: UGC controller graph is missing: __ugc_external__/creator-animation-set-da06f22b76aaf95f at UGCAnimationConfiguration.ValidateDefinition`。
- 静态核对：GLB `package/model.glb` 正常（9 段动画 Idle/Walk/Run/Sprint/Jump/Fall/Land/TurnL/TurnR，36 joints，27 channels）；上一版动画集由手写脚本写入，沿用旧 guid `creator-animation-set-da06f22b76aaf95f` 与旧 assetId，与上一轮已编译的控制器身份冲突。
- 修复方式：用 prefab-edit 官方生成器 `generate-animation-config.mjs`（9 个 localClips，loop 与需求一致，默认 Idle）重新生成整份 `ugcAnimatorData`，经 `scene_execute` 保存。新身份 `creator-animation-set-46176b1df8109bf1` / `__ugc_local__/97f94be5c0d7da99`，动作名、循环、默认动作与模型 URI 保持不变。
- 复测：`start` 成功（runtimeId `6fe6546f-ff69-47a4-a8a9-9d9705c990cd`），日志无 UGC 异常；binding `adventurer-controller.lua` 已附加。**后续所有结论均来自该运行。**

## 检查点

| # | 检查点 | 状态 |
| --- | --- | --- |
| 1 | 开局：冒险家可见、原生形象隐藏、无开场穿模 | 通过 |
| 2 | 手臂与躯干间距（Idle/Walk/Run/Sprint）与肩肘腕形态 | 通过（数值口径见下） |
| 3 | WASD 四向移动、Walk/Run 实测速度、动画名与阈值 | 通过 |
| 4 | Q 冲刺：按键可用性、Sprint 动画、约 2.4 m/s、松开回落 | 修复后通过 |
| 5 | 装备动态：背包起伏/惯性、两侧挂件独立摆动、剑柄位置与跟随 | 通过 |
| 6 | 跳跃 0.55m、Jump→Fall→Land→Idle、W→A/W→D 触发 TurnL/TurnR 并回 Run | 通过 |
| 7 | 明显穿模专项（手臂-背包/挂件、剑-背包、背包-背部）截图 | 通过（含模型材质观察项） |
| 8 | 临时状态还原与本地重载回归（不归档 WPrefab） | 通过 |

### 1. 开局（截图：正面/背面/侧面 Idle 近景）

- `runtimeId 6fe6546f` 开局：原生渲染器 `loading`、`ParaAvatar001_body`、`ParaAvatar001_eye` 全部 `enabled=false`/`isVisible=false`（启用数 0）；视觉模型 Collider 1 个、启用数 0。
- 模型与 Actor 位置一致 (0, 0.002, -4)，缩放 0.48；SkinnedMeshRenderer 36 骨骼、12402 顶点；动画 clip=Idle。
- 画面：角色单人出现在地面网格上，摇杆/跳跃/动作按钮在屏幕下方，不遮挡角色；背包、剑柄、挂件可见，无原生仔仔叠加。

### 2. 手臂与躯干（截图：Idle 正面/背面/侧面，Walk/Run/Sprint 正面近景）

- 数值（BakeMesh 取当前姿态蒙皮顶点，按主导骨骼分组，模型局部距离×0.48×100 转 cm，取每组降采样后的最近点）：
  - 前臂+手 vs 躯干（Hips/Spine/Chest/Neck）：Idle 0.2/0.1、Walk 0.2–0.3、Run 0.1–0.3、Sprint 0.1–0.2 cm；
  - 前臂+手 vs 背包/挂件：Idle 0.4–0.5、Walk 0.1–1.4、Run 0.1–1.1、Sprint 0.1–0.4 cm；
  - 最近点位置：局部 y≈0.45–0.53、x≈±0.09–0.17（腰/髋与背包侧缘高度，点坐标示例 Idle 手臂端 [-0.093,0.47,0.059] 对躯干端 [-0.091,0.466,0.063]）。
- 解读：全臂“最近表面距离”只有 1–5mm，最近处是手腕/手套经过髋部衣物、以及 Run/Sprint 屈肘摆臂时手掌经过腰腹前方和背包侧缘；**未复现“前臂处 6–9cm”这一口径的间隙**（该数值应指上臂外展后的上臂/前臂中段与胸侧）。从正面/背面截图看，双臂轮廓与躯干有明显分离，肩-肘-腕外轮廓连续，没有拉片、尖刺或袖口插入身体。
- 截图（近景）另见马甲右前缘白色锯齿亮边、右髋一条细长深色垂带；两者在 Idle 与 Walk 均存在，形态不随骨骼动作拉伸，属模型/贴图/材质表现，本轮不允许改模型网格与材质，未处理。

### 3. WASD 与 Walk/Run

- 真实按键 6 帧（当前相机 yaw）：W 位移方向 0°（相机期望 0°，误差 0）；D 99.1°（期望 90°，误差 9.1°，相机在 D 过程中自行转向 0→25.6°）；S 225°（期望 225°，误差 0）；A −52.6°（期望 −45°，误差 7.6°）。四向均 `Idle→Run`，`moveMag` 0→1。
- Run 位移速度（W 满推逐帧）：1.652/1.647/1.652/1.652/1.652/1.652，中位 **1.652 m/s**（RunSpeed=1.65）。
- Walk 位移速度（临时 `RunThreshold=5` 隔离，结束已恢复 0.75）：0.799–0.801，中位 **0.800 m/s**（WalkSpeed=0.8），clip=Walk。
- 摇杆真实拖拽：轻推 30px → moveMag 0.324、clip=Walk、speed 字段 0.8；满推 160px → moveMag 1、clip=Run、speed 字段 1.65（隐藏窗口下拖拽耗时被拉长，采样只覆盖到推杆瞬间，故速度以键盘逐帧位移为准）。

### 4. Q 冲刺（含修复）

- `CS.UnityEngine.Input.GetKey(KeyCode.Q)` **可用**：按住 Q 的 6 帧采样中 5 帧返回 true（首帧为按下前），无异常。
- 修复前：W+Q 10 帧 `sprintHeld` 全程 false、clip 仅 `Idle→Run`、速度 1.65；根因是脚本中 `sprintKeyAvailable` 声明在 `isSprintKeyHeld` 之后，函数读取的是全局 nil，直接 `return false`。
- 修复后（真实 W+Q）：clip `Idle→Run→Sprint→Run`，Sprint 6 帧、`sprintHeld=true`、speed 字段 2.4、逐帧位移 2.405 m/s。
- 松开 Q：首个采样（0.333s 后）已回到 Run 且速度 1.65；持续 4.9s 保持 Run 1.65 无抖动。隐藏窗口 3 FPS 下时间分辨率为 0.333s，满足 0.3–0.5s 回落要求。
- 冲刺仅需移动输入强度 ≥0.2（SPRINT_MIN_INPUT），原地按 Q 不移动、不切 Sprint。

### 5. 装备动态（timeScale=0.1 采样）

| 姿态 | 背包 localY 幅度 | Gear.R/Gear.L 相对首帧转角 | Sword 转角 | Sword↔Backpack 距离 | Gear↔Backpack |
| --- | --- | --- | --- | --- | --- |
| Idle | 1.7mm | 1.2° | 0.4° | 0.1764–0.1765 | 0.1462/0.2105 |
| Walk | 9.2mm | 2.7° | 1.0° | 0.1764–0.1765 | 0.1463/0.2104 |
| Run | 21.9mm | 3.9° | 1.5° | 0.1764–0.1765 | 0.1462/0.2105 |
| Sprint | 35.7mm | 5.2° | 2.0° | 0.1764–0.1765 | 0.1462/0.2105 |

- 背包随速度增加上下起伏（1.7→35.7mm），并带双频摆动；两侧挂件有各自旋转（与背包转角不同幅），未脱离背包（距离恒定）；剑带轻微跟随（0.4→2.0°），剑与背包距离变化 ≤0.1mm，说明剑柄保持在原装备位置、无脱离。
- 截图：Run/Sprint 近景，剑柄始终在右肩上方，未插入背包或身体；背包背面贴合，无明显缝隙。

### 6. 跳跃与转向

- 跳跃（真实 Space）：clip `Idle→Jump→Fall→Land→Idle`；模型竖直偏移最大 **0.550m**、最小 0；落地后 `jumpOffset=0`、`grounded=true`、回 Idle。空中第二次 Space 未产生二段跳（最大仍 0.550）。
- 转向（真实 W→A、W→D）：clip 序列 `Idle→Run→TurnL→Run→TurnR→Run`（松开方向键回到 W 时又各触发一次回正 TurnR/TurnL，符合“输入方向突变 ≥35°”这一设计）；`turnTimer` 0.45→0，动作结束自然回 Run，无卡帧。

### 7. 明显穿模（截图证据）

- 正面/背面/侧面 Idle、Walk、Run、Sprint 近景：手臂未穿入背包/躯干，剑未穿背包，背包与背部贴合；无骨骼拉扯形成的尖刺。
- 近景可见白色锯齿亮边（马甲右前缘）与细长深色垂带（右髋，模型自带带子）；属模型/贴图/材质表现，非骨骼/权重问题，本轮不修改，待用户决定是否允许改材质/贴图。

### 8. 还原与重载回归

- 临时状态：`Time.timeScale` 1→0.1/0.02→1；注入的 `moveMag`、`isSprintKeyHeld` 通过 `reload` 清除；`RunThreshold` 临时 5 → 0.75。`verifyNoTempHooks` 返回 `residues=[]`。
- 重载（runtimeId `35ace928`）后回归：原生渲染器启用 0、视觉碰撞体启用 0、36 骨骼、模型与 Actor 重合；W→Q→松开：`Idle→Run→Sprint(2.4)→Run→Idle`，结束 Idle/grounded，timeScale=1。
- 日志：该运行无 Lua 异常、无 `动画播放失败`、无 Q 键降级警告、无 UGC 控制器错误。
- 未归档 WPrefab（按要求只做本地修复/验证）；修改已保存到 `prefab.json` 与 `scripts/adventurer-controller.lua`。

## 本轮修改

1. `scripts/adventurer-controller.lua`：把 `SPRINT_MIN_INPUT`、`sprintHeld`、`sprintKeyAvailable` 三个 local 移到 `isSprintKeyHeld` 之前声明（原来函数读到全局 nil，冲刺恒不触发）。已 `document.validate`、热替换（expected=1/replaced=1/verified=1）并在重载后复测。
2. 实例 `n3` 的 `ugcAnimatorData`：用官方 `generate-animation-config.mjs` 重新生成整份配置（9 个 localClips，loop 与需求一致，默认 Idle，模型 URI 不变），替换导入时报 `UGC controller graph is missing` 的旧 guid/controllerKey/assetId（`creator-animation-set-da06f22b76aaf95f` → `creator-animation-set-46176b1df8109bf1`，`__ugc_local__/36cc482c29975008` → `__ugc_local__/97f94be5c0d7da99`）。
3. 未修改模型网格/骨骼/权重/贴图/材质，未修改 `official/**`。

## 未验证 / 受限

- 隐藏预览窗 3 FPS，动画流畅度与相机插值平滑度无法主观判断；已用逐帧位移速度、骨骼转角与慢速采样替代。
- 前臂“最近表面距离”与用户描述的 6–9cm 口径不同，按最近点测得 1–5mm（位于手腕/髋部与背包侧缘），需确认是否需要按“上臂/前臂中段 vs 胸侧”重测。
- 未验证移动端跳跃按钮（与 Space 同一 `onJumpInputStart` 入口）。
- 36 骨骼中未参与动画的其余骨骼（如手指）姿态未逐项检查，本轮只覆盖动画脚本使用的 25 个骨骼。

---

# 追加任务：动画过渡（CrossFade）能力探测 —— 阻塞

## 目标

探测 `ModularAnim.Runtime.UGCAnimator` 是否支持片段间淡入淡出；支持则把 `playClip` 改为 0.15s 过渡，不支持则保持现状并记录。

## 现场与阻塞

- 上一轮结束时已 `stop`（`leaseReleased=true`，随后 `status` 为 `not_started`）。
- 本轮所有运行调用均失败：`start`（含/不含 `pauseOnReady`）、`status`、`reload(35ace928)`、`stop(35ace928)` 一律返回
  `HTTP 500: internal-runtime-owner-ended`。
- `debug/runtime.log` 最后一条仍是上一轮 runtimeId `35ace928` 的日志（05:01:31Z），本轮没有任何新的 runtime 记录，说明请求在创建运行宿主前即被拒绝，不是预制体构建或脚本错误。
- 因此**未进行任何运行时接口探测**，也没有修改 `scripts/adventurer-controller.lua`（避免无法验证的热替换）。

## 计划（恢复运行宿主后按此执行）

1. 用 `puer.$typeof(CS.ModularAnim.Runtime.UGCAnimator)` 取类型并 `GetComponent`（注意：`typeof(...)` 是 JS 运算符，上一轮曾因此取不到组件）。
2. 逐个 pcall 探测：
   - `Play(name)`（基线，记录返回值）；
   - `Play(name, 0.15)`（第二个参数是否被接受、返回什么、是否报错）；
   - `CrossFade(name, 0.15)`、`CrossFadeInFixedTime(name, 0.15)`、`SetSpeed`/`speed`、`PlayInFixedTime`、`Rebind` 等候选；
   - 记录属性存在性（`typeof ugc.Xxx`）与调用结果，不使用反射枚举。
3. 若 `Play(name, fade)` 被接受：改 `playClip` 为 0.15s 过渡（文件工具编辑，保留注解），`document.validate` + 热替换（核对 1/1/1），再实测 Idle→Walk→Run→Sprint→Run→Walk→Idle 与 Jump/Land 的切换，记录骨骼/位移连续性与首帧姿态差。
4. 若只有单参数 `Play`：保持现状，报告“运行时不提供片段混合接口”，并说明当前为瞬时切换。
5. 收尾：timeScale=1、RunThreshold=0.75、清理注入状态；不归档。

