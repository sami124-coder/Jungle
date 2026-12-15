# 交付说明 — model-citizen-house

## 实际文件

| 文件 | 说明 |
| --- | --- |
| `assets/models/model-citizen-house/static/preview-module.js` | Three.js 作者源码，含全部建筑、室内与家具生成逻辑 |
| `assets/models/model-citizen-house/package/model.glb` | 最终 GLB（约 31.4MB，约 1100 个保留节点） |
| `assets/models/model-citizen-house/package/resource.json` | 发布 URI：`hamlet-ugc/aigc_editor/dev/unity/MS4wLjABAAAAFsaWD-DWc-U43koc5uWToO3HSS9GFbsH5ug5UTVCo3TvgSKGQQVQcjBcp3rn10xi/cyfipsn718hbtm32.glb` |
| `docs/indoor/model-citizen-house/design.md` | 设计、尺寸、洞口与材料计划 |
| `docs/indoor/model-citizen-house/regions.md` | 各区域家具组合、使用面与通行净宽 |
| `docs/indoor/model-citizen-house/preview.json` | 10 个实际渲染视角与检查项 |
| `docs/indoor/model-citizen-house/review.json` | 当前采集的复核结论与限制 |
| `docs/indoor/model-citizen-house/lighting.md` | 室内 8 盏、室外 4 盏点光的位置、颜色、强度、范围与调参限制 |
| `scripts/main-door.lua` | 主入口双扇门交互脚本：门口 Trigger、交互按钮、同步开关与门扇旋转 |
| `docs/indoor/model-citizen-house/main-door.md` | 主门开关行为、Trigger 范围、门轴角度与验证限制 |
| `docs/indoor/model-citizen-house/cutaway-ground.glb` / `cutaway-upper.glb` | 仅用于检查的剖视副本，不是交付模型；最终模型保留完整屋顶与外墙 |

## 局部坐标与尺寸

- 单位米，`+Y` 向上，语义正面 `+Z`。
- 外部占地约 `10.4 (X) × 8.0 (Z)`；含出檐与门前台阶的局部包围盒约 `X[-6.33, 5.65]`、`Y[-0.45, 9.9]`、`Z[-4.45, 5.62]`。
- 主入口：`X=0, Z=+4.0`，门槛完成面 `Y=0`；门前 3 级石阶降至室外地坪 `Y=-0.45`。
- 一层完成面 `Y=0.02`，二层完成面 `Y=3.27`；层间结构板厚 0.30；一层净高约 2.95，二层净高约 2.95。
- 楼梯：沿东墙直跑，宽 1.35，18 级，级高约 0.181，踏面约 0.247；起步 `Z=+1.65`，上端接 `Z=-2.55` 的二层平台；墙面木扶手与二层石柱木扶手护栏同在模型内。
- 主要门洞：主门 1.45×2.35 拱形，双扇木门默认关闭、可交互开启；室内门 1.0–1.4×2.2，门扇保持开启；所有门洞为真实墙体开洞，无隐形挡墙。
- 楼梯下储藏门 0.8×1.9；二层主卧、次卧、步入式衣柜门均为真实洞口。

## 装配建议

1. 通过 `assets.instantiateModel` 使用 `package/resource.json` 的 URI，在当前 WPrefab 中创建一个实例；模型根为 `CitizenHouse`。
2. 世界内建议实例缩放 **0.70**：主门净高约 1.65m、层高约 2.07m，适配约 0.84m 的玩家；保持均匀缩放，不要单独压扁楼梯或墙体。
3. 将模型放在平整地面上，使门前台阶底部落在地形完成面；`+Z` 朝向道路或院落入口。若地形高度不同，整体抬高/降低实例，不要单独移动楼层。
4. 每个网格在引擎侧会生成碰撞；门洞、楼梯洞口、楼板开洞均为真实几何。运行时需确认角色 step offset 能覆盖约 0.18×0.70≈0.13m 的踏步，并确认门洞无额外阻挡。
5. 已配置 8 盏室内点光与 4 盏室外点光，灯具网格的自发光材质保留；灯光挂在 `CitizenHouse → Lighting` 下，随房屋整体移动。点光不投射实时阴影，亮度和范围按当前 0.7 缩放调校，详见 `lighting.md`。

## 实际装配记录（WPrefab `medieval-citizen-house`）

- 实例根：`CitizenHouse`，直接挂在场景根。
- 局部变换：`position (0, 0.315, 0)`、`rotation (0,0,0,1)`、`scale 0.7`；即台阶底部落在世界 `Y=0`，一层完成面在 `Y=0.315`，语义正面朝 `+Z`。
- 实例化后共 707 个节点，每个实体网格带静态碰撞（`enableRigidBody=false`）。
- 照明：新增 `Lighting → InteriorLighting / ExteriorLighting` 分组，共 12 个点光节点；节点总数 722。
- 主门交互：`scripts/main-door.lua` 绑定 `CitizenHouse` 根；根节点 Box Trigger 覆盖门前区域；两扇门初始 0°，目标开启角 ±108.9°，状态由同步变量 `isOpen` 维护。
- `document.validate` 无报错；归档产物 `package/prefab.wprefab` 内含远程模型 URI、722 个节点切片、12 个 `lightData`、门口 Trigger 与主门脚本；模型资源已单独发布，包体约 37KB，不是模型二进制内嵌包。

## 已知问题与未验证项

- 未在运行时实际控制角色走入门洞、上下楼梯或让 NPC 寻路；本次验证覆盖几何开洞、楼板洞口、楼梯级高/踏面/净宽与家具通行空间，不覆盖引擎碰撞与寻路结果。
- 主门交互只完成脚本编译、Trigger 保存、绑定与门扇初始姿态的静态校验，未实际点击按钮或观察双扇动画；需在运行时确认按钮出现、主权写入、同步状态与门扇碰撞。
- GLB 约 31.4MB，节点约 1100；作为单栋英雄建筑可用，若移动端大量复制建议后续做减面、合并房间静态小物或 LOD。
- 衣柜与楼梯下储藏间没有独立窗，已放自发光壁烛；本次未在这两个小空间单独加点光，主要房间与通行面已有照明。
- 12 盏点光均未在引擎内做夜景实拍或亮度实测；点光无实时阴影，墙体与门洞会有一定溢光，实际观感需在目标世界环境光下微调。
- 12 盏实时点光对移动端有一定开销；同屏实例较多时可先降低室外灯强度或关闭 `ExteriorLighting` 组。
- 外观为程序化几何风格，石墙没有逐块浮雕/贴图；床品与部分软包偏盒状。以上为风格化取舍，不影响房间用途与主通路。
- 剖视检查副本只改节点可见性，未删除最终模型屋顶或墙体；最终交付包为完整建筑。
