"""在自动人形骨架上补充翅膀骨骼、修正武器与右脚趾权重。

保留自动绑定的身体骨架与其余权重，只处理：
1. 新增 wing_root / wing_tip（左右）挂在 spine_03，并把四片翼板权重从肩部迁到翅膀骨。
2. 长柄武器全部顶点归到 hand.r。
3. 修正 foot.r / toes_01.r 骨骼位置，清理右手与其它部位上的 toes_01.r 权重。
4. 左右骨骼对称性修正（hand.l 尾端）。
"""
import bpy
import sys
import json
import math
from collections import defaultdict
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
source = argv[0]
output = argv[1]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)

arm = bpy.data.objects.get("Armature")
mesh_obj = bpy.data.objects.get("model")
assert arm is not None and mesh_obj is not None, "missing armature or model"

report = {"wingVerts": 0, "staffVerts": 0, "toesCleaned": 0, "bones": []}

# ---------- 1. 修正/新增骨骼 ----------
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
eb = arm.data.edit_bones

# 右脚链镜像左脚的尾端
if "foot.r" in eb and "foot.l" in eb:
    eb["foot.r"].tail = (-eb["foot.l"].tail.x, eb["foot.l"].tail.y, eb["foot.l"].tail.z)
if "toes_01.r" in eb and "toes_01.l" in eb:
    eb["toes_01.r"].head = (-eb["toes_01.l"].head.x, eb["toes_01.l"].head.y, eb["toes_01.l"].head.z)
    eb["toes_01.r"].tail = (-eb["toes_01.l"].tail.x, eb["toes_01.l"].tail.y, eb["toes_01.l"].tail.z)
if "hand.l" in eb and "hand.r" in eb:
    eb["hand.l"].tail = (-eb["hand.r"].tail.x, eb["hand.r"].tail.y, eb["hand.r"].tail.z)

# 翅膀骨：从胸骨向两侧延伸，分两段便于扇动
spine = eb["spine_03.x"]
WING = {
    "L": [((0.10, 0.00, 1.865), (0.62, 0.24, 1.865)), ((0.62, 0.24, 1.865), (1.48, 0.50, 1.865))],
    "R": [((-0.10, 0.00, 1.865), (-0.62, 0.24, 1.865)), ((-0.62, 0.24, 1.865), (-1.48, 0.50, 1.865))],
}
for side, segs in WING.items():
    parent = spine
    for i, (head, tail) in enumerate(segs, start=1):
        name = f"wing_{i:02d}.{side}"
        if name in eb:
            b = eb[name]
        else:
            b = eb.new(name)
        b.head = head
        b.tail = tail
        b.parent = parent
        b.use_connect = i > 1
        b.use_deform = True
        parent = b

bpy.ops.object.mode_set(mode="OBJECT")

for b in arm.data.bones:
    if b.name.startswith("wing_") or b.name in ("foot.r", "toes_01.r", "hand.l"):
        report["bones"].append({
            "name": b.name,
            "head": [round(v, 3) for v in (arm.matrix_world @ b.head_local)],
            "tail": [round(v, 3) for v in (arm.matrix_world @ b.tail_local)],
        })

# ---------- 2. 计算网格岛 ----------
me = mesh_obj.data
world = mesh_obj.matrix_world
parent = list(range(len(me.vertices)))
def find(a):
    while parent[a] != a:
        parent[a] = parent[parent[a]]
        a = parent[a]
    return a
def union(a, b):
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[rb] = ra
for e in me.edges:
    union(e.vertices[0], e.vertices[1])

islands = defaultdict(list)
for i in range(len(me.vertices)):
    islands[find(i)].append(i)

def clear_groups(indices):
    for g in mesh_obj.vertex_groups:
        g.remove(indices)

groups = {g.name: g for g in mesh_obj.vertex_groups}
for side in ("L", "R"):
    for i in (1, 2):
        name = f"wing_{i:02d}.{side}"
        if name not in groups:
            groups[name] = mesh_obj.vertex_groups.new(name=name)

wing_verts = []
staff_verts = []
foot_r_region = []
for verts in islands.values():
    cs = [world @ me.vertices[i].co for i in verts]
    xs = [c.x for c in cs]
    ys = [c.y for c in cs]
    zs = [c.z for c in cs]
    minx, maxx = min(xs), max(xs)
    miny, maxy = min(ys), max(ys)
    minz, maxz = min(zs), max(zs)
    cx, cy, cz = (minx + maxx) / 2, (miny + maxy) / 2, (minz + maxz) / 2
    sx, sy, sz = maxx - minx, maxy - miny, maxz - minz

    # 翼板：肩后侧、高度约 1.74-1.96、前后厚度大且高度薄
    if minz > 1.70 and miny > -0.22 and sz < 0.30 and sy > 0.35:
        wing_verts.extend(verts)
        continue

    # 武器：沿 x=-0.9、y=-0.52 的竖直长轴
    if math.hypot(cx + 0.90, cy + 0.52) < 0.10 and sx < 0.30:
        staff_verts.extend(verts)
        continue

    # 右脚区域（用于清理污染权重）
    if maxx < -0.05 and minz < 0.45:
        foot_r_region.extend(verts)

# 接缝处被拆分的重合顶点：与已选顶点位置一致时视为同一表面，必须共享权重
pos_map = defaultdict(list)
for i, v in enumerate(me.vertices):
    p = world @ v.co
    pos_map[(round(p.x, 4), round(p.y, 4), round(p.z, 4))].append(i)

def expand_coincident(indices):
    out = set(indices)
    for i in list(indices):
        p = world @ me.vertices[i].co
        out.update(pos_map[(round(p.x, 4), round(p.y, 4), round(p.z, 4))])
    return list(out)

wing_verts = expand_coincident(wing_verts)
staff_verts = expand_coincident(staff_verts)

report["wingVerts"] = len(wing_verts)
report["staffVerts"] = len(staff_verts)

# ---------- 3. 翅膀权重 ----------
clear_groups(wing_verts)
for i in wing_verts:
    p = world @ me.vertices[i].co
    side = "L" if p.x >= 0 else "R"
    s = 1 if side == "L" else -1
    root = Vector((s * 0.10, 0.00, 1.865))
    tip = Vector((s * 1.48, 0.50, 1.865))
    axis = tip - root
    t = (p - root).dot(axis) / axis.length_squared
    t = min(1.0, max(0.0, t))
    # 沿翅膀长度的平滑过渡：根部跟随 wing_01，外段跟随 wing_02
    blend = min(1.0, max(0.0, (t - 0.25) / 0.45))
    blend = blend * blend * (3 - 2 * blend)
    groups[f"wing_01.{side}"].add([i], 1.0 - blend, "REPLACE")
    groups[f"wing_02.{side}"].add([i], blend, "REPLACE")

# ---------- 4. 武器权重 ----------
clear_groups(staff_verts)
groups["hand.r"].add(staff_verts, 1.0, "REPLACE")

# ---------- 5. 清理 toes_01.r 污染 ----------
toe_group = groups.get("toes_01.r")
if toe_group is not None:
    allowed = set(foot_r_region)
    dirty = [i for i in range(len(me.vertices)) if i not in allowed]
    for i in dirty:
        for ge in list(me.vertices[i].groups):
            if ge.group == toe_group.index and ge.weight > 0:
                toe_group.remove([i])
                report["toesCleaned"] += 1
                break

# 归一化并限制影响数
bpy.context.view_layer.objects.active = mesh_obj
bpy.ops.object.vertex_group_limit_total(limit=4)
bpy.ops.object.vertex_group_normalize_all(lock_active=False)

# ---------- 6. 导出 ----------
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
mesh_obj.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(
    filepath=output,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_apply=False,
    export_animations=False,
    export_skins=True,
    export_materials="EXPORT",
    export_image_format="AUTO",
)

print("AUG_JSON_BEGIN")
print(json.dumps(report, ensure_ascii=False))
print("AUG_JSON_END")
