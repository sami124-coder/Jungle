# 童话幻想城堡大厅 · 交付说明

## 1. 实际文件

- 模型源码：`wprefabs/fairytale-castle-hall/assets/models/model-castle-hall/static/preview-module.js`
- 模型元数据：`wprefabs/fairytale-castle-hall/assets/models/model-castle-hall/meta.json`
- 准备包：`wprefabs/fairytale-castle-hall/assets/models/model-castle-hall/package/model.glb`
- 发布 URI：`hamlet-ugc/aigc_editor/dev/unity/MS4wLjABAAAAFsaWD-DWc-U43koc5uWToO3HSS9GFbsH5ug5UTVCo3TvgSKGQQVQcjBcp3rn10xi/cs6w6j7lp8t0y88s.glb`
- 设计 / 区域 / 预览 / 复核：同目录 `design.md`、`regions.md`、`preview.json`、`review.json`
- 实际复核图：`exterior-front.png`、`exterior-side-rear.png`、`entrance-gate.png`、`grand-stair.png`、`upper-stair.png`、`library.png`、`observatory.png`、`corridor.png`、`tower-spiral.png`

## 2. 局部 bounds 与入口

- 主体外轮廓：X[-13, 13]，Z[-8.5, 8.5]；圆塔与阳台使实际包围盒扩展到约 X[-13, 13]、Z[-12.7, 13.5]。
- 高度：入口完成面 Y=0；主屋檐口 12.60；主屋脊 17.60；东塔锥顶约 26.2；西塔锥顶约 17.4；北塔锥顶约 20.4。
- 入口：正面 +Z，主门中心 X=0、Z≈8.28，门槛/入口完成面 Y=0；门前石阶与阳台在 Z≈8.5–10.8。
- 主门双扇铰链：`DoorRoot/MainGateLeftPivot` 在 X=+1.7，`MainGateRightPivot` 在 X=-1.7；初始 Y 旋转 0/180°，Lua 只改 Y 轴。

## 3. 楼层与连接

| 楼层 | 完成面 | 主要空间 | 连接 |
| --- | --- | --- | --- |
| L1 | 0.00 | 入口大厅、接待、休息、客房、储藏、西塔基座、东塔基座 | 主门 +Z；中央 27 级楼梯上 L2；东塔旋梯上 L2/L3/塔顶 |
| L2 | 4.80 | 回廊、观景阳台、图书馆、会议、客房、起居、西塔书房、东塔平台 | 中央楼梯到达回廊；东侧 23 级楼梯上 L3；阳台门套通外挑阳台 |
| L3 | 8.80 | 大型观景室、连接走廊、星图室、秘密房间、东塔观景层 | 东侧楼梯到达走廊；走廊通常开门洞通观景室、星图室、秘密房间；东塔旋梯继续上塔顶 |

- 室内门洞全部常开，保留门套/门槛；仅主门保留可开合双扇。这样每个侧房和秘密房间都可直接步行进入。
- 主通道净宽 ≥2.0m；房间门洞净宽约 1.3m；主门净宽 3.4m；楼梯级高约 0.17–0.18m，踏面 0.26m。

## 4. 装配注意事项

- 模型实例根在 WPrefab 原点，`GateController` 位于 (0, 1.8, 8.8)，带内外两个 box trigger 与共享门状态脚本。
- 主门脚本只旋转 `DoorRoot` 下的两个 Pivot；门扇与门套在 `nodeMergeBlacklist` 中保留，不能被合并。
- 暖光：模型内自发光窗/烛焰 + prefab 上 6 个暖色点光源（大厅、L2、L3、图书馆、会议、入口）。
- 模型较大（约 45MB），但平台已成功归档；检查器渲染使用同几何的精简副本，不改变最终包。
- 若宿主地图需要不同尺寸，优先整体缩放实例；门交互 trigger 与 `GateController` 位置需随缩放同步检查。

## 5. 已知问题 / 未验证

- 未运行游戏：角色碰撞、楼梯步进、临空防护、主门交互、多人门状态与后进房恢复均未实机验证；`gameplayVerified=false`。
- 室内门扇改为常开是通行保证；如果后续需要室内门可开合，需为每扇门增加独立 pivot、交互 trigger 与脚本。
- 后立面比正面简单；蓝色旗帜在暖光下可能偏暗/偏橄榄，实际光照需复核。
- 渲染图来自精简 GLB 与检查器默认光照，不能替代游戏内材质、曝光和阴影表现。
