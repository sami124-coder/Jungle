# clay-adventurer 冒险家角色控制系统调试记录

目标：WPrefab `clay-adventurer`，模型根节点 `previewGameRoot/黏土风冒险家`，控制脚本 `scripts/adventurer-control.lua`（参数 WalkSpeed=0.62、RunSpeed=1.16、TurnSharpness=12、HeightOffset=0）。
最终运行：WPrefab Runtime `57a1b80c-d6e4-4a5e-ac41-645a5d15c275`（由最终 package 重载，windowId 34）。未新增测试地面，使用场景自带默认地面。

## 检查点与结果

| # | 检查点 | 结果 | 实际证据 |
| --- | --- | --- | --- |
| 1 | 进入运行预览：内置仔仔隐藏、冒险家出现在玩家位置且贴地 | 通过 | 开局截图只有黏土冒险家；`check-startup.js`：actor/model 位置同为 `(0, 0.0021, -4)`，模型碰撞体 `enabled=false`，actor 碰撞体 `bounds.min.y=0.002`、`IsGrounded=true`、clip=Idle。 |
| 2 | WASD 移动、镜头跟随、松开回 Idle | 通过 | `check-walk.js` / `check-final.js`：actor 与 model 同步位移、水平间距 0；相机随角色移动；clip 序列 `Idle→Walk→Idle`（修复后不再夹 Run）。 |
| 3 | Shift 跑步、松开回走路，动画与移动速度匹配 | 通过 | `check-run-release.js`（重载前热替换）与 `check-speed-displacement.js`（重载后）：Walk clip/speed=0.62、Run clip/speed=1.16；逐帧位移 Walk 0.2067、Run 0.3867（约 0.62/1.16 × 0.333s）。松开 Shift 回 Walk，松开 W 后无伪 Run，最终 Idle。 |
| 4 | Space 起跳：Jump→Air→Land，脚不穿地、不卡空中动作 | 通过（含补偿） | `check-smoke-reload.js`（重载后）：Space 触发 clip 序列 `Idle→Jump→Air→Land→Idle`，峰值 y=0.974（起跳高度 0.972），模型与 actor 高度差 0，最低模型 y=0.0021，落地后 grounded=true。起跳/空中无水平漂移。原生 `actor:Jump()` 在本运行时无效，脚本在 0.15s 内未收到 onJump 时启用补偿上升，随后由平台重力落地（详见修复 3）。 |
| 5 | 转向：平滑转身，不平移、不抖动 | 通过 | `check-final.js`：按 A 后 actor yaw 5.1→275.1→263.1，model yaw 5.1→276.7→263.1，最终 yaw 差 0；转身过程中模型与 actor 位置始终重合。3fps 预览下 Slerp 每帧接近目标，未出现反向抖动。 |
| 6 | 装备随身体运动、无分离/漂浮 | 通过 | 正面/背面截图显示背包、背部武器、衣物、腰带、靴子均随同一模型一起转动；模型只有 1 个 SkinnedMeshRenderer，装备与身体共用同一骨架蒙皮，无独立漂浮节点。 |
| 7 | 销毁/退出不永久隐藏仔仔 | 通过 | 运行时销毁模型后截图显示内置“仔仔”重新出现；`actor.speed` 从 0.62 还原为 3，说明 OnDestroy 的 detach/SetVisible/速度还原生效。脚本同时恢复被禁用的展示模型碰撞体。 |

## 发现的问题与修复

1. **模型 GLB 自带 MeshCollider 与玩家胶囊体重合**
   - 现象：角色水平移动时被推挤；跳跃/从高处下落出现 0.55m 左右横向漂移；逐帧位移与 `actor.speed` 不匹配（Walk/Run 都接近同一速度），造成滑步与跑步无效的假象。
   - 修复：脚本 `Start()` 中禁用 `self.gameObject` 下所有启用的 Collider（记录原状态，`OnDestroy()` 恢复）；纯展示模型不参与实体碰撞。
   - 验证：重载后 `colliderState=[{enabled:false}]`；垂直起落横向漂移 0；Walk/Run 逐帧位移分别 0.2067/0.3867，与 0.62/1.16 速度一致。
2. **松开键盘移动键时误触发一帧跑步**
   - 原因：Unity 键盘抬起与 `DouyinInputService.onMoveInputCancel` 之间存在一帧延迟，满摇杆值仍为 1，旧逻辑把键盘松开瞬间当成触屏满摇杆跑步。
   - 修复：记录最近键盘移动时间，`wantsRun()` 在 0.6s 键盘宽限期内不把满摇杆当跑步（`KEYBOARD_RUN_GRACE`，原 0.3 小于预览单帧 0.333s）。
   - 验证：W 松开、Shift 松开后 clip 序列均为 Walk→Idle，无 Run 帧。
3. **本运行时平台原生跳跃不生效**
   - 现象：Space 能驱动 InputSystem `JumpInputAction`（phase=Pressed、triggered=true），但 `actor:Jump()`、`actor.jumpHeight`、跳跃按钮 onClick 均不使 actor 离地；`actor.onJump` 不触发。
   - 修复：保留原生 `actor:Jump()` 为首选；请求后 0.15s 内若仍在地面且状态未变为 jump，则启用脚本补偿。补偿按自适应上升时间（至少 0.45s，低帧率按 2.4 帧）写入 `actor.position.y`，随后停止写入交给平台重力落地；现有 onFallingGround 驱动 Land。
   - 验证：重载后 Space 实测峰值 0.972m，Jump/Air/Land/Idle 完整，模型跟随、不穿地。若正式环境原生跳跃可用，onJump 会先置为 jump，补偿不会触发。
4. **速度重复写入**
   - 修复：`applyMoveSpeed` 使用 0.001 容差，避免 float32 与 Lua double 比较导致每帧重复写 `actor.speed`。
5. **场景配置实验**
   - 曾尝试 `physicsColliderData.enableCollision=false`，实测不改动 GLB MeshCollider 的 enabled/推挤行为，已移除该组件；最终改为脚本运行时禁用展示碰撞体。最终场景配置无残留新增组件。

## 可重放程序

- `wprefabs/clay-adventurer/debug/scripts/helpers.js`：状态、动画状态名、位移、采样公共函数。
- `check-startup.js`、`check-walk.js`、`check-run.js`、`check-run-release.js`、`check-jump-fallback.js`、`check-final.js`、`check-smoke-reload.js`、`check-speed-displacement.js`。
- 诊断程序：`check-speed-propagation.js`、`check-move-speed.js`、`check-setspeed.js`、`check-networkactor-speed.js`、`check-move-magnitude.js`、`check-combine-move.js`、`check-vertical-position.js`、`check-jump*.js`、`check-post-reload.js` 等，仅用于定位，不是正式交付内容。
- 所有临时状态、upvalue patch、运行时禁用碰撞等均在最终 reload 后清除；`verifyNoTempHooks` 返回 `residues:[]`。

## 本轮：内置仔仔与冒险家重叠（2026-11-22）

### 调试目标

prefabId：`clay-adventurer`。用户反馈编辑器预览中冒险家位置上有两个角色重叠：前面是黏土冒险家，后面仍能看到内置仔仔（浅色四肢）。用户怀疑内置形象资源晚于脚本加载（日志中 `LocalActor spawned` 与形象 bundle 加载相隔约 30 秒），Start/OnActorSpawned 时的一次性隐藏失效。本轮验证当前脚本的 `SetVisible(false)` + 渲染器遍历 + 0.25 秒周期补隐藏 + `onActorLoaded` 监听是否真正有效，并验证移动、跑步、跳跃及销毁恢复。

### 问题判断依据

用户截图（编辑器预览）显示重叠；`debug/runtime.log` 旧运行 `57a1b80c...`：09:18:02.470 `[ModulePreview] LocalActor spawned.`，09:18:31.988 形象 bundle `avatar_1881369605378.unity3d` 加载成功，间隔约 29.5 秒。

### 1. 启动后约 5 秒：画面只有冒险家、无仔仔残留

状态：已完成（通过）

前置/操作/预期：冷缓存首次进入（runtime `b924b09f-bb93-4752-97e1-39bdb50123a9`），加载完成后先等待 5.008 秒（frame 151→156，游戏内时间约 6 秒）再截图，预期只有黏土冒险家。

实际：截图（Runtime 截图附件，未落盘）只显示冒险家及其单一影子，无仔仔四肢。层级诊断：actor 子节点为 `AvatarPlaceHolder(Clone)(Clone)`，其 3 个渲染器均 `enabled=false`、`activeInHierarchy=false`；玩家附近启用渲染器只有 `previewGameRoot/黏土风冒险家/Armature/model`（SkinnedMeshRenderer，`isVisible=true`）。程序 `debug/scripts/probe-overlap.js`。

### 2. 启动后 ≥45 秒（跨过形象 bundle 加载）：画面仍只有冒险家

状态：已完成（通过）

前置/操作/预期：同一冷缓存运行，再等待 45.05 秒（frame 175→223，启动后累计约 51 秒），预期内置形象加载后仍不可见。

实际：运行日志 `runtime.log` 该 runtime 记录 `LocalActor spawned` 09:49:32.330、`Bundle SetResult avatar_1881369605378.unity3d` 09:49:47.255（间隔约 14.9 秒；用户环境约 30 秒，机制相同）。45 秒采样时 actor 子节点已变为 `Avatar_1881369605378(Clone)`，其 `body`/`face` 两个 SkinnedMeshRenderer 均 `enabled=false, isVisible=false`；玩家 3m 内启用渲染器只有冒险家模型（distance 0.495）。45 秒后截图（Runtime 截图附件，未落盘）仍只有冒险家和一个影子。脚本日志 `[adventurer] 冒险家已接管本地玩家` 09:49:32.329。

### 3. 跨过形象加载后：WASD 移动、Shift 跑步、Space 跳跃正常

状态：已完成（通过）

前置/操作/预期：形象已加载（`Avatar_1881369605378(Clone)` 存在），用真实 `input.keyboard` 依次 W、Shift+W、松 Shift、松 W、Space。

实际：`debug/scripts/check-post-avatar.js`（runtime 同 #1）结果：clip 序列 Walk→Run→Walk→Idle；Jump→Air→Land→Idle；walk/resume 位移正常（walkTravel 0.413，runTravel 1.547），Jump 峰值 y=0.974（高度 0.972），落地 `grounded=true`；模型与 Actor 水平间距 0；相机随角色移动 3.587；逐帧 `avatarVisible` 最大值为 0。日志 09:51:46 记录 `平台跳跃未生效，已启用脚本跳跃补偿`，与上一轮已知环境一致，补偿后跳跃序列完整。

### 4. 销毁/退出后：内置仔仔恢复显示，周期隐藏未破坏恢复

状态：已完成（通过）

前置/操作/预期：分别在“形象已加载后销毁”和“形象加载前销毁”两种时点销毁冒险家模型，预期仔仔恢复可见且之后不被隐藏。

实际：
- 形象已加载后销毁（`check-destroy-restore.js`，runtime #1）：销毁后 1 帧内 `speed` 由 0.62 恢复为 3，body/face `enabled=true, isVisible=true`，连续 8 帧保持；截图（Runtime 附件，未落盘）显示仔仔。
- 形象加载前销毁（`check-destroy-very-early.js`，runtime `9fbd5020-0a03-43e1-bf6f-3ec99d11ab3d`）：脚本启动时仍为 `AvatarPlaceHolder(Clone)(Clone)`（3 个渲染器均不可见），立即销毁模型；等待 13.4 秒后晚加载的 `Avatar_1881369605378(Clone)` body/face 为 `enabled=true, isVisible=true`，speed=3；截图（Runtime 附件，未落盘）显示仔仔。说明 detach 会移除 `onActorLoaded` 监听并置 actor=nil，周期隐藏不会在退出后继续压住晚加载形象。

### 5. 归档、重载并复测受影响的第 2/3/4 项

状态：已完成（通过）

实际：归档前核对 package 内 Lua 与 `scripts/adventurer-control.lua` 逐字节一致（SHA256 均为 `7B59F01B81D2F895C6FA0E9A271626A60AD4B96EEDB597C87BA8B53892E15567`，13438 字符），本轮验证对象即当前源码。`archive({path:"wprefabs/clay-adventurer"})` 返回 completed；`reload` 得到 runtime `cb533283-7b14-4dc8-b97b-f11fb72ff98f`，`check-post-archive.js`：等待 13.1 秒后 `Avatar_1881369605378(Clone)` 已加载但 body/face 仍 `enabled=false`，全程 `avatarVisible=0`；Run/Walk/Idle 与 Jump→Air→Land 正常，模型间距 0，落地 grounded。截图（Runtime 附件，未落盘）只有冒险家。补测 `check-walk-post-archive.js`：Walk clip、位移 0.529、模型间距 0、松键回 Idle；同一 runtime 再跑 `check-destroy-restore.js`：销毁后 body/face 恢复 `enabled=true, isVisible=true`、speed 由 0.62 还原为 3，连续 8 帧保持。`verifyNoTempHooks` 返回 `residues:[]`。

### 本轮结论与改动

- 问题原因已由运行数据确认：内置形象在 `LocalActor spawned` 后约 15–30 秒才实例化出新的 `Avatar_...` 根节点；Start/OnActorSpawned 的一次性隐藏只覆盖当时的占位对象，晚加载的新根节点默认可见，造成重叠。
- 待验证的修复有效：`SetVisible(false)` + 渲染器遍历 + 0.25 秒补隐藏 + `onActorLoaded` 使晚加载形象在采样中始终 `enabled=false/isVisible=false`，且不影响移动、跑步、跳跃、镜头、碰撞与退出恢复。
- 本轮未再修改 `scripts/adventurer-control.lua`（验证的源码与 package 哈希一致）；未修改模型外观、模型资源或动画。新增的可重放程序：`probe-overlap.js`、`check-post-avatar.js`、`check-destroy-restore.js`、`check-destroy-before-avatar.js`、`check-destroy-very-early.js`、`check-post-archive.js`、`check-walk-post-archive.js`。
- 截图说明：Runtime 截图以工具图片附件返回，工具未提供可保存的本地路径，因此记录以 runtimeId/帧号/时间与对应观察为准。
- 已知限制：预览逻辑帧率约 1–3fps，0.25 秒轮询在此帧率下等价于每帧补隐藏；未能在 60fps 环境下测量“形象实例化→下一次补隐藏”之间是否存在极短同帧闪现。退出/销毁恢复与晚加载隐藏均已覆盖。

## 本轮：角色移动提速（Walk 0.84 / Run 1.74 + 动画倍率 1.35/1.5）

### 调试目标

prefabId：`clay-adventurer`。用户要求真实验证「角色移动提速」改动：WalkSpeed 0.62→0.84（+35%）、RunSpeed 1.16→1.74（+50%）；`ugcAnimatorData` 控制器 Walk 状态 speed=1.35、Run=1.5；`applyMoveSpeed` 按下 Shift 立即提速、松开按 5.0 m/s² 回落。允许改 `scripts/adventurer-control.lua`、实例参数与 `ugcAnimatorData` 状态倍率，禁止修改 GLB/骨骼/动作片段（`topology/animation.js`）。

静态核对（开始运行前）：`scripts/adventurer-control.lua` 参数默认 WalkSpeed=0.84、RunSpeed=1.74；实例 `paramsJson={"WalkSpeed":0.84,"RunSpeed":1.74,...}`；控制器 JSON `state:External/1`(Walk) speed=1.35、`state:External/2`(Run) speed=1.5，其余状态 speed=1；`applyMoveSpeed` 含 SPEED_RAMP_DOWN=5.0 与 0.001 容差。

### 问题判断依据

用户本轮明确要求。动作片段时长（只读）：Walk 1.0s/循环、Run 0.72s/循环，均无前向 root motion，属于原地动画。因此零滑步条件为：脚相对身体的向后速度 ≈ 身体前进速度。

本轮主运行：WPrefab Runtime `09e1ed90-939f-43e6-93d6-347fe35b9120`（windowId 38，从当前 package 加载）。另有两个启动实例 `f76aba61...`、`87eb58b7...` 因测试程序 finally 重复释放 W 键触发客户端错误而终止，未用于任何结论。

## 1. 走路速度

### 状态

已完成（通过）

### 结果与证据

`check-speed-all.js`：真实键盘按下 W，进入 Walk 后取 frame 52→75 的稳定窗口（游戏时间 15.3792→23.0459s，7.6667s，水平位移 6.44m）→ **0.840 m/s**；23 个逐帧区间均为 0.840，`actor.speed=0.84`，`UGCAnimator.CurrentState.Speed=1.35`，clip 始终 Walk。在 0.84±5%（0.798–0.882）内。

### 修改与归档

无

### 待验证

无

## 2. 奔跑速度

### 状态

已完成（通过）

### 结果与证据

同一程序按 W+Shift：frame 81→104（6.3621s，11.0701m）→ **1.740 m/s**，逐帧 1.739–1.740，`actor.speed=1.74`，`CurrentState.Speed=1.5`，clip 始终 Run；为走路速度的 2.071 倍（+74% 位移率），明显快于走路。在 1.74±5%（1.653–1.827）内。

### 修改与归档

无

### 待验证

无

## 3. 步频同步（关键）

### 状态

已完成（通过，含 Run 片段固有残余说明）

### 结果与证据

播放倍率运行值：Walk `CurrentState.Speed` 读回 1.3500000238、Run 1.5；Idle/Jump/Air/Land/Fall 为 1（控制器 JSON 与运行值一致）。

循环周期（`check-slide2.js`，临时 `Time.timeScale=0.15` 使 dt=0.05，测后已还原 1）：
- Walk：foot.l 高度相邻最小值间隔 0.75s、0.75s（均值 0.750s）；理论 1.0/1.35=0.7407s，误差 +1.25%。
- Run：间隔均值 0.468s（0.4576/0.4784）；理论 0.72/1.5=0.48s，误差 −2.5%。
- 若 1.35/1.5 未生效，周期应分别为 1.0s/0.72s。实测证明倍率确实驱动了动作播放速率。

支撑脚滑移（脚相对身体向后速度 / 身体前进速度，比值 1=不滑步）：
- Walk（`check-slide2.js`）：37 个支撑相样本中，剔除落地过渡后“脚踝贴地且世界速度 ≤0.25 m/s”的平踩样本 21 个，比值 **均值 1.066 / 中位数 1.052**；脚踝世界滑移中位约 0.17 m/s（约为身体 0.84 m/s 的 20%），最小 0.02–0.05 m/s。属于原地动作接触期的正常脚踝滚动范围。
- Run（`check-run-stride.js`，临时 `Time.timeScale=0.05`，dt≈0.0167）：58 帧≈2 个循环，身体速度 1.7386 m/s。Run 触地很短（每个循环仅约 2–3 帧），满足“脚踝 y≤0.105 且世界速度 ≤0.6 m/s”的清洁平踩样本 4 个：比值 0.797 / 1.021 / 1.182 / 1.183（**均值 1.046，中位数 1.182**），世界滑移约 0.24×身体速度。蹬离瞬间（脚趾仍接近地面）比值可升到 2.0–2.4，是片段蹬地扫腿的自带表现。
- 说明：RunSpeed 与播放倍率相对旧值（1.16 / 1.0×）同为 ×1.5，脚相对速度与身体速度同比例放大，因此上述 Run 比值与改动前的旧构建在数学上一致，本次改动没有新增滑步；残余来自 Run 片段本身的跨步几何（`topology/animation.js` 只读，未修改）。Walk 的 1.35 与 0.84/0.62=1.3548 也基本一致。

### 修改与归档

无（未为迎合测量改动动作片段或倍率）

### 待验证

若要求 Run 接触期比值严格等于 1，只能调整 RunSpeed 与播放倍率的比例（例如保持 1.74 m/s 时把 Run 倍率降到约 1.0，或保持 1.5× 时显著提高 RunSpeed），二者都会偏离本次“+50% 速度 + 1.5× 步频”的要求，因此未改动，仅记录可选折中。

## 4. 松开 Shift 平滑回落

### 状态

已完成（通过）

### 结果与证据

`check-slide.js`（timeScale=0.15，dt=0.05，测后还原 1）：松开 Shift 后逐帧 `actor.speed` 为 **1.74 → 1.49 → 1.24 → 0.99 → 0.84**，之后稳定 0.84；落差 0.90 m/s ÷ 5.0 m/s² = 0.18s，实测恰好 4×0.05s=0.20s（含采样量化），不是瞬间跳变。clip 在松开当帧由 Run→Walk 并保持 Walk；位移/朝向连续，无抖动。

注意：本预览正常时间步 dt≈0.333s，0.18s 的斜坡不足一帧，正常帧率截图/单次采样会看起来像瞬时完成；慢动作下可清楚看到中间速度档。按用户指定的 5.0 m/s²，这是帧率量化而非逻辑问题。

### 修改与归档

无

### 待验证

真实 60fps 环境下的视觉平滑度未在该预览验证（逻辑按 deltaTime 计算，预期 11 帧完成）。

## 5. 斜向不加速

### 状态

已完成（通过）

### 结果与证据

`check-diag-jumps.js` 逐帧 `actor.velocity` 水平模长（与方向无关）：
- 仅 W：稳定帧 **0.84**（Walk）；W+D：12 帧全部 **0.84**。
- W+Shift：稳定帧 **1.74**；W+Shift+D：12 帧全部 **1.74**。
- 路径长度/时间：走斜向 0.8392 m/s、跑斜向 1.7384 m/s，与正向稳定 0.84/1.74 相同（比值 1.00）。斜向没有加速，且 clip 在斜向时正确保持 Walk/Run。

### 修改与归档

无

### 待验证

无

## 6. 跳跃与待机不受影响

### 状态

已完成（通过，Air 分支受预览环境限制）

### 结果与证据

`check-diag-jumps.js` 从 Idle 连续 3 次按 Space：
- 起跳高度峰值 y=0.974/0.978/1.001（离地约 0.97–1.00m），最终都回到 y=0.0022、`grounded=true`、clip=Idle；最低 y=0.0021，未穿地。
- 状态序列：第 2、3 次为 `Idle→Jump→Air→Land→Idle`；第 1 次为 `Idle→Jump→Land→Idle`（Air 被跳过）。
- 第 1 次跳过头顶帧时平台 `IsGrounded()` 在 1.0m 高处返回 true，脚本补偿跳跃在落地前后仅剩一帧，Air 未被置入；这是本预览原生跳跃不可用 + 脚本补偿的已知环境抖动，跳跃逻辑本轮未改动，2/3 次可观察到 Air。
- Idle：`velocity=(0,0,0)`、y 稳定 0.0021、clip=Idle，模型与 Actor 高度差 0（`modelMaxGap=0`）。

### 修改与归档

无

### 待验证

预览原生跳跃修复后，Jump→Air→Land 的真实节奏需在正常帧率环境复核（历史记录同一限制）。

## 7. 内置仔仔保持隐藏

### 状态

已完成（通过）

### 结果与证据

`check-speed-all.js` 结束时 actor 子节点已从启动时的 `AvatarPlaceHolder(Clone)(Clone)` 变为晚加载的 `Avatar_1881369605378(Clone)`；其 `body`、`face` 两个 SkinnedMeshRenderer 均为 `enabled=false, isVisible=false`。运行截图（runtime 09e1ed90，工具图片附件）中只有黏土冒险家及单一影子，无内置仔仔，也没有 UI 遮挡角色/地面路线。

### 修改与归档

无

### 待验证

无

### 本轮结论、归档与未解决项

- 七项检查点全部完成，六项通过；第 3 项确认倍率生效、Walk 比值≈1，Run 接触期比值均值≈1.05（中位 1.18），残余滑移与旧构建等比一致，来自 Run 动作片段本身（禁止修改）。
- 本轮**未修改**任何正式源码、实例参数或资源：开始运行前源码与 `prefab.json` 已包含目标值。核对当前 package：`SerializePcgData.json` 中 `paramsJson={"WalkSpeed":0.84,"RunSpeed":1.74,...}`；控制器 Walk speed=1.35、Run=1.5、其余=1；包内 Lua 与 `scripts/adventurer-control.lua` 逐字节一致（SHA256 `193D7818974B67B8B8565DD875F5DC3C713E9F334B90FE549281729CD5605924`，13939 字符）。本轮验证对象即当前 package，未调用 archive，`needsWPrefabArchive=false`。
- 可重放程序：`check-speed-all.js`（1/2/4/7）、`check-slide.js`（4+脚部采样）、`check-slide2.js`（周期与走步支撑相）、`check-run-stride.js`（Run 细采样）、`check-diag-jumps.js`（5/6）、`check-diagonal-jump.js`（早期 6），诊断 `inspect-bones.js`、`debug/scripts/inspect-anim.lua`。
- 清理：临时 `Time.timeScale` 已还原为 1（程序返回值 `restoredTimeScale=1`）；所有按键已释放；`verifyNoTempHooks` 返回 `residues:[]`。未修改 GLB、`topology/animation.js`、骨骼或动作片段。
- 未解决/环境限制：① 预览正常帧步 dt≈0.333s，0.18s 的 Shift 回落不足一帧，只有慢动作能观察到中间档；② 预览原生跳跃不可用，脚本补偿导致 Air 在 3 次尝试中有 1 次被跳过；③ Run 片段触地极短且蹬地扫腿较快，若强制零滑步需改倍率/速度比例或动作片段（超出本轮约束）。

## 归档与未解决项

## 归档与未解决项

- 最终修改仅 `scripts/adventurer-control.lua`（Lua）和临时场景实验（已回滚）；未修改模型 GLB、`topology/animation.js`、动画动作、`meta.json` 或其它资源。
- WPrefab 已归档：`archive({path:"wprefabs/clay-adventurer"})` 返回 completed；重载后以最终 package 复测通过。
- 未解决/环境差异：
  - 本预览运行时原生跳跃不生效（InputSystem 收到了按键），因此依赖脚本补偿；真实环境若原生跳跃恢复，补偿路径不会执行，但未在真实环境验证。
  - 预览渲染约 3fps，跳跃上升/下落被压缩为少量采样帧；Jump/Air/Land 的逐帧视觉节奏无法在正常帧率下细看，但状态序列与落点已确认。
  - 未测试多人远端 Actor、重开/跨回合（本 WPrefab 无回合流程）。
