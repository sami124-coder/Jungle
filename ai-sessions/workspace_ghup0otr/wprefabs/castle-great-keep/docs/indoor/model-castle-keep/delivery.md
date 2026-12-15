# 交付说明：童话城堡 大型主楼（可进入）

## 实际文件

- 模型源：`wprefabs/castle-great-keep/assets/models/model-castle-keep/static/preview-module.js`
- 模型元数据：`wprefabs/castle-great-keep/assets/models/model-castle-keep/meta.json`
- 打包 GLB：`wprefabs/castle-great-keep/assets/models/model-castle-keep/package/model.glb`
- 已发布 URI：`hamlet-ugc/aigc_editor/dev/unity/MS4wLjABAAAAFsaWD-DWc-U43koc5uWToO3HSS9GFbsH5ug5UTVCo3TvgSKGQQVQcjBcp3rn10xi/v3f6ppe723e7w64s.glb`
- 预制体：`wprefabs/castle-great-keep/prefab.json`，包含城堡实例与 10 盏室内点光。

## 局部尺寸与坐标

- 模型空间：+Y 向上，+Z 为正面（主入口方向），入口完成面局部 Y=0。
- 主楼：13.6（X）× 10.4（Z），檐口 7.6m，屋脊 10.4m。
- 四角塔：半径 1.55m，塔身 10.4m，锥顶至约 13.0m。
- 门楼：4.8m 宽，凸出 1.7m，顶高 8.4m，望楼至约 10.6m。
- 东侧楼梯翼：3.4m 宽 × 6.8m 深，檐口 7.6m，屋脊 9.4m。
- 总包围盒约 17.0（X）× 13.3（Z）× 13.3（Y）m（含门楼雨棚与旗帜）。
- 入口位置：局部 (0, 0, 6.9) 门洞，向 +Z 进入；内门在 (0, 0, 4.9)。
- 楼层：地面 0、上层 4.4m（上层房间净高约 3.0m）。楼梯 24 级，级高约 0.182m、踏面 0.30m，转向平台 2.21m。

## 装配注意

- 实例当前位于预制体根原点、单位旋转与缩放；世界位置/朝向按原场景节点应用一次。若编辑器宿主沿用原节点缩放（原节点为 40/40/25），请把实例缩放重置为 1，否则会放大到不可通行。
- 模型实例的根与全部合并网格已有 `physicsColliderData`：`enableCollision=true`、`enableRigidBody=false`、Layer 0；所有墙体、楼板、屋顶、楼梯、柱、家具与门窗均参与碰撞。
- 模型合并为按材质切片的网格；不要对其祖先启用 Rigidbody，否则 MeshCollider 会凸包化并填平门洞与楼梯。
- 原 10 盏室内点光（大厅吊灯 A/B、壁炉火光、门楼前厅、楼梯上/下段、上层走廊、领主卧房、起居室、书库）已按用户要求全部删除，室内亮度完全依赖环境光与模型自发光烛焰/炉火。
- 预制体不含 Runtime UI、Lua、Map 或玩家出生点；建筑为静态可探索场景。

## 童话风改造（2026-11-26）

- 体量、位置、内部空间、楼梯、碰撞与可探索动线全部沿用；仅更换材质配色并调整装饰。
- 配色：墙身象牙白（0xede6d6 / 0xf6f0e3），屋顶蓝灰石板（0x5a7692 / 0x66839d / 0x4b657f），门窗套与线脚银灰白（0xc8c3b7 / 0x9a958a），金属与织物点缀银白。
- 移除全部十字与宗教纹样：门楼盾徽改为银色圆环门徽 + 天蓝圆盘；旗帜十字纹改成银环纹样；窗棂变为三道竖向银条（拱窗另加顶部圆环），不再构成十字；东翼盾徽改为圆形楼梯窗；王座饰件改为银环。
- 织物由深红/深蓝改为天蓝 0x7a9bc0、深蓝 0x4e7099 与银白 0xd8dde2；窗帘、床幔、地毯、坐垫、挂毯同步换色，不再出现红色旗帜。
- 造型优化：外窗统一白色拱套、加宽灰白窗台与双托座、蓝灰百叶；门楼保留尖拱白罩与白柱，新增银色门徽；四角塔与山墙尖顶改为银白圆球尖饰。
- 材质与节点数量有变化，因此已用新 GLB 重新装配实例：根节点、10 盏点光位置/色温与全网格碰撞按原配置恢复，`document.validate` 无诊断。

## 入口通行修复（2026-11-26）

- 问题：南墙基座（高 0.42m，压在门洞地面 0–0.37m）与两道腰线（0.86–0.98m、1.26–1.38m）整条横跨大门和内门洞口，门洞内形成台阶和横杆，玩家无法进入。
- 修复：南墙基座拆成门洞两侧两段（洞口 ±1.55m 断开）；南墙两道腰线同样拆分（±1.6m 断开）；东侧楼梯门处的基座按门洞 ±2.1–3.9m 断开，并去掉会横穿楼梯门的前东角楼最低石带。
- 门扇保持全开贴内墙；铁闸整体上移 0.95m，完全收进拱顶以上，不再垂在门洞里。
- 几何探测结果：门洞通道（x ±1.2m、y 0.02–2.3m）内只剩地面石板（0.03m）、门槛（0.1m）、门廊地坪（0.08m）与带真实洞口的墙体/拱环；无横杆、无基座、无门扇。
- 模型已重新打包并替换实例，10 盏点光与全网格碰撞按原配置恢复，`document.validate` 无诊断。

## 实拍核对

- 外观总览：`.animation-inspections/check-HQN4jF/0-mesh.png`
- 门楼近景（通行修复后）：`.animation-inspections/check-2GYYZw/0-mesh.png`
- 门楼正视图（通行修复后）：`.animation-inspections/check-UKfIOP/0-mesh.png`
- 屋顶与角塔：`.animation-inspections/check-2uhxtO/0-mesh.png`
- 大厅：`.animation-inspections/check-AC6zkv/0-mesh.png`
- 领主卧房：`.animation-inspections/check-L2bApo/0-mesh.png`
- 书库：`.animation-inspections/check-CLNVdG/0-mesh.png`
- 起居室：`.animation-inspections/check-zLaHhH/0-mesh.png`

> `docs/indoor/.../preview.json` 与 `review.json` 记录的是改造前的室内复核批次（深色石砌配色）。上面的图片为改造后的当前 GLB 实拍，颜色与装饰以本页和 `design.md` 为准。

## 已知限制与未验证项

- 未运行游戏内角色碰撞、踏步、门洞净空、寻路与坠落测试；上述几何按玩家 0.84m 身高与 0.182m 踏步设计。
- 室内点光强度与色温未在实际渲染器校色。
- 原场景的森林、地形、树木、NPC 与其它建筑未包含、未修改；本交付仅为所选建筑的可替换预制体。
- 屋顶老虎窗与阁楼不设可通行路线；探索范围为地面层与上层全部房间。
