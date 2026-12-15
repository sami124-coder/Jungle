# 交付说明（阶段 4）

## 实际文件
- 模型源码：`wprefabs/royal-castle/assets/models/model-royal-castle/static/preview-module.js`
- 准备产物：`wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb`（约 30.0 MB，< 32 MiB 检查上限）
- 资源描述：`wprefabs/royal-castle/assets/models/model-royal-castle/meta.json`
- 设计/区域/复核：`wprefabs/royal-castle/docs/indoor/model-royal-castle/{design.md,regions.md,preview.json,review.json}`
- 复核图：`wprefabs/royal-castle/docs/indoor/model-royal-castle/shots/*.png`

## 局部尺寸与入口
- 主体外包约 36m(X) × 26m(Z)；四角塔外缘约 43m × 33m。
- 局部 Y：入口完成面 0；层高 3.6；四层楼板顶面 0 / 3.6 / 7.2 / 10.8；檐口 14.4；中央屋脊 19.6；前塔顶 26.6。
- 正门中心 (0,0,12.7)，朝 +Z；门洞净宽 3.0m、净高 3.3m。
- 前庭铺装顶面 -0.6；入口石阶 4 级 × 0.15m。装配时建议实例整体抬高 0.6m，使前庭与外部地面齐平，入口自然高出地面。
- 模型局部边界约 X[-21.9, 21.9]、Z[-16.9, 24.6]、Y[-1.8, 26.6]（含前庭与基础）。

## 楼层与通路
- 一层：入口大厅、接待大厅、餐厅、客厅、书房、厨房、卫兵室、储藏室、后部服务间。
- 二层：大型图书馆、会议室、主卧、休息室、更衣室、小客厅、侍从室、正立面阳台。
- 三层：皇家大厅、观景室（侧阳台）、晨间起居、画廊、音乐室、密室前廊、秘密房间、后廊厅。
- 四层：瞭望大厅、隐藏阁楼、阁楼储藏/书房/暗室；四角塔室各层可进入；前部两塔螺旋梯至 17.1m 瞭望室与环形观景廊。
- 主楼梯：每层两跑 × 12 级、级高 0.15m、踏面 0.30m，梯宽 4.0m，休息平台 1.8m 深；楼板洞口与临空面设石栏杆。
- 室内门洞统一净宽 1.8m、净高 2.8m；家具避让门洞与楼梯上下端。

## 装配注意
- 正门铰链节点：`RoyalCastle/Exterior/Entrance/GateDoors/LeftPivot`、`.../RightPivot`，初始旋转为 0（关闭）；运行时绕 Y 轴旋转开合。已在 `meta.json` 的 `nodeMergeBlacklist` 保护。
- 模型含大量独立网格，依赖引擎的碰撞生成；实例需启用碰撞，并验证楼板、踏步、门扇与栏杆。
- 模型内没有实际灯光节点；暖光由 emissive 玻璃、火焰与窗龛表现，建议实例中在主要大厅补 4–8 盏低强度暖色点光。

## WPrefab 实例装配（最终）
- 模型实例：`童话城堡`，根节点 `n1`，局部位置 `(0, 0.6, 0)`，无旋转、无缩放；前庭落在世界 Y=0，入口完成面 Y=0.6，基础埋入地面以下，不悬空。
- 碰撞：实例内静态合并网格（约 32 个材质片）与门扇网格均带实体碰撞，Layer 0；未添加刚体，门扇碰撞体随 `LeftPivot` / `RightPivot` 旋转。
- 室内暖光：8 盏暖色点光（RGB 1.0/0.83/0.6），位置在入口大厅、接待厅、餐厅、西客厅、图书室、皇家大厅、瞭望室与门廊；强度 1.4–2.2，范围 8–12m。
- 正门交互：根节点 `n1` 上的 Box Trigger，中心 `(0, 1.2, 12.7)`、尺寸 `7 × 3.2 × 6.4`，覆盖门内外与前庭台阶顶部；靠近后出现「开门 / 关门」按钮。
- 正门脚本：`scripts/castle-gate.lua`，`isOpen` 为同步变量；点击按钮先按 `isNetworkSettled → HasOwnership → RequestOwnership` 顺序取得主权再切换，所有端通过 `OnValueChange` 同步；迟进房在 `OnNetSpawned` 读取当前状态恢复。门扇以 0.8s 平滑向内打开至 85°（左/右合页反向），状态为关闭时不阻挡脚本初始化。
- 门铰链实际路径：`Exterior/Entrance/GateDoors/LeftPivot`、`.../RightPivot`（场景节点 `n176` / `n202`），脚本按完整路径查找。

## 已知问题
- 查看器顶光偏强导致石面/地面偏白；游戏光照下需复核。
- 塔身窗为发光窗龛而非真实洞口；主楼窗与门洞为真实拱形洞口。
- 栏板柱采用简化方柱。
- 尚未实际运行验证：角色在楼板/楼梯上的步进与防坠、门扇开关时的碰撞、多人同步与迟进房表现；静态装配与 `document.validate` 已通过。
- 未生成十字架、宗教雕像或宗教符号；窗棂只保留竖向分格。
