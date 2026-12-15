# -*- coding: utf-8 -*-
"""为奇幻冒险家模型生成带背包惯性骨骼的人形蒙皮（保留原网格外观）。

在上一版人形骨架基础上新增 Backpack 骨（父级 Chest），把背包主体、睡袋、
挂壶、绳索与背后长柄武器刚性绑定到该骨，便于做轻微惯性摆动。

用法：
blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python rig3.py -- --source <source.glb> --output <rigged.glb> --blend <rig.blend>
"""

import bpy
import json
import sys
from mathutils import Vector

# ---------------------------------------------------------------- 参数


def parse_args():
    argv = sys.argv
    if "--" not in argv:
        raise SystemExit("缺少 -- 之后的参数")
    argv = argv[argv.index("--") + 1:]
    out = {}
    i = 0
    while i < len(argv):
        if argv[i].startswith("--"):
            out[argv[i][2:]] = argv[i + 1]
            i += 2
        else:
            i += 1
    for need in ("source", "output", "blend"):
        if need not in out:
            raise SystemExit("缺少参数 --" + need)
    return out


ARGS = parse_args()

# ---------------------------------------------------------------- 导入

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=ARGS["source"])

mesh = next(ob for ob in bpy.data.objects if ob.type == "MESH")
print("[rig3] mesh=%s vertices=%d" % (mesh.name, len(mesh.data.vertices)))

bpy.ops.object.select_all(action="DESELECT")
mesh.select_set(True)
bpy.context.view_layer.objects.active = mesh
mesh.parent = None
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

for ob in list(bpy.data.objects):
    if ob.type == "EMPTY":
        bpy.data.objects.remove(ob, do_unlink=True)

# ---------------------------------------------------------------- 坐标
# 模型空间 (X 右, Y 上, Z 前) -> Blender 世界 (X, -Z, Y)


def b(x, y, z):
    return Vector((x, -z, y))


J = {
    "hips":       (0.0, 0.95, 0.0),
    "spine":      (0.0, 1.10, 0.0),
    "chest":      (0.0, 1.28, 0.0),
    "neck":       (0.0, 1.45, 0.0),
    "head":       (0.0, 1.56, 0.012),
    "head_top":   (0.0, 1.745, 0.02),
    "shoulder_r": (0.065, 1.395, 0.005),
    "arm_r":      (0.245, 1.375, 0.02),
    "elbow_r":    (0.278, 1.095, 0.035),
    "wrist_r":    (0.268, 0.805, 0.085),
    "hand_r":     (0.262, 0.690, 0.10),
    "shoulder_l": (-0.065, 1.395, 0.005),
    "arm_l":      (-0.245, 1.375, 0.02),
    "elbow_l":    (-0.292, 1.095, 0.032),
    "wrist_l":    (-0.300, 0.805, 0.080),
    "hand_l":     (-0.296, 0.680, 0.095),
    "hip_r":      (0.105, 0.945, 0.0),
    "knee_r":     (0.135, 0.520, 0.02),
    "ankle_r":    (0.165, 0.150, 0.0),
    "ball_r":     (0.180, 0.060, 0.135),
    "toe_r":      (0.182, 0.052, 0.215),
    "hip_l":      (-0.105, 0.945, 0.0),
    "knee_l":     (-0.160, 0.520, 0.02),
    "ankle_l":    (-0.185, 0.150, 0.0),
    "ball_l":     (-0.192, 0.060, 0.135),
    "toe_l":      (-0.194, 0.052, 0.215),
}

# ---------------------------------------------------------------- 骨架

arm_data = bpy.data.armatures.new("AdventurerRig")
arm_obj = bpy.data.objects.new("AdventurerRig", arm_data)
scene.collection.objects.link(arm_obj)
bpy.ops.object.select_all(action="DESELECT")
arm_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode="EDIT")
eb = arm_data.edit_bones


def add_bone(name, head, tail, parent=None, connected=False, deform=True):
    bone = eb.new(name)
    bone.head = b(*head)
    bone.tail = b(*tail)
    bone.use_deform = deform
    if parent is not None:
        bone.parent = eb[parent]
        bone.use_connect = connected
    return bone


add_bone("Root", (0, 0, 0), (0, 0.22, 0), deform=False)
add_bone("Hips", J["hips"], J["spine"], "Root")
add_bone("Spine", J["spine"], J["chest"], "Hips", connected=True)
add_bone("Chest", J["chest"], J["neck"], "Spine", connected=True)
add_bone("Neck", J["neck"], J["head"], "Chest", connected=True)
add_bone("Head", J["head"], J["head_top"], "Neck", connected=True)
# 背包惯性骨：位于背包中上部，向背后延伸
add_bone("Backpack", (0.0, 1.30, -0.13), (0.0, 1.30, -0.30), "Chest")

for side, s in (("R", "r"), ("L", "l")):
    add_bone("Shoulder." + side, J["shoulder_" + s], J["arm_" + s], "Chest")
    add_bone("UpperArm." + side, J["arm_" + s], J["elbow_" + s], "Shoulder." + side, connected=True)
    add_bone("LowerArm." + side, J["elbow_" + s], J["wrist_" + s], "UpperArm." + side, connected=True)
    add_bone("Hand." + side, J["wrist_" + s], J["hand_" + s], "LowerArm." + side, connected=True)
    hx, hy, hz = J["hand_" + s]
    sign = 1.0 if side == "R" else -1.0
    finger_offsets = ((-0.045, 0.01), (-0.016, 0.006), (0.013, 0.002), (0.04, -0.004), (0.06, -0.03))
    for fi, (fx, fy) in enumerate(finger_offsets):
        head = (hx + fx * sign, hy - 0.004, hz + fy)
        tip = (hx + fx * 1.12 * sign, hy - 0.082, hz + fy + 0.022)
        add_bone("Finger%d.%s" % (fi + 1, side), head, tip, "Hand." + side)

    add_bone("UpperLeg." + side, J["hip_" + s], J["knee_" + s], "Hips")
    add_bone("LowerLeg." + side, J["knee_" + s], J["ankle_" + s], "UpperLeg." + side, connected=True)
    add_bone("Foot." + side, J["ankle_" + s], J["ball_" + s], "LowerLeg." + side, connected=True)
    add_bone("Toe." + side, J["ball_" + s], J["toe_" + s], "Foot." + side, connected=True)

bpy.ops.object.mode_set(mode="OBJECT")
deform_bones = [bn.name for bn in arm_data.bones if bn.use_deform]
print("[rig3] bones=%d deform=%d" % (len(arm_data.bones), len(deform_bones)))

# ---------------------------------------------------------------- 父级与空组

bpy.ops.object.select_all(action="DESELECT")
mesh.select_set(True)
arm_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.parent_set(type="ARMATURE_NAME")

for g in list(mesh.vertex_groups):
    mesh.vertex_groups.remove(g)
groups = {bn: mesh.vertex_groups.new(name=bn) for bn in deform_bones}

# ---------------------------------------------------------------- 连通块识别背包

parent = list(range(len(mesh.data.vertices)))


def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i


for edge in mesh.data.edges:
    a, bv = edge.vertices
    ra, rb = find(a), find(bv)
    if ra != rb:
        parent[rb] = ra

components = {}
for v in mesh.data.vertices:
    components.setdefault(find(v.index), []).append(v.index)

pack_indices = set()
for indices in components.values():
    xs, ys, zs = [], [], []
    for idx in indices:
        co = mesh.data.vertices[idx].co
        xs.append(co.x)
        ys.append(co.z)
        zs.append(-co.y)
    miny, maxy = min(ys), max(ys)
    minz, maxz = min(zs), max(zs)
    is_pack = (maxz < -0.085 and maxy < 1.66 and miny > 0.85)
    is_weapon = (maxy > 1.78 and miny > 1.5 and maxz < 0.05)
    if is_pack or is_weapon:
        pack_indices.update(indices)

print("[rig3] backpack vertices=%d" % len(pack_indices))

# ---------------------------------------------------------------- 骨段与候选

segments = {}
for bn in deform_bones:
    bone = arm_data.bones[bn]
    h = Vector((bone.head_local.x, bone.head_local.z, -bone.head_local.y))
    t = Vector((bone.tail_local.x, bone.tail_local.z, -bone.tail_local.y))
    segments[bn] = (h, t)

TORSO = ["Hips", "Spine", "Chest", "Neck"]
FINGERS = ["Finger1.%s", "Finger2.%s", "Finger3.%s", "Finger4.%s", "Finger5.%s"]


def candidates(p):
    x, y, z = p.x, p.y, p.z
    bones = list(TORSO)
    if y > 1.42:
        bones += ["Head", "Neck"]
    if 0.55 < y < 1.52 and abs(x) > 0.12 and not (z < 0.0 and abs(x) < 0.235):
        side = "R" if x > 0 else "L"
        bones += ["Shoulder." + side, "UpperArm." + side, "LowerArm." + side, "Hand." + side]
        bones += [f % side for f in FINGERS]
    if y < 0.94:
        bones += ["UpperLeg.L", "LowerLeg.L", "Foot.L", "Toe.L",
                  "UpperLeg.R", "LowerLeg.R", "Foot.R", "Toe.R"]
    return bones


def seg_distance(p, h, t):
    d = t - h
    L2 = d.length_squared
    u = 0.0 if L2 < 1e-12 else max(0.0, min(1.0, (p - h).dot(d) / L2))
    return (p - (h + d * u)).length


# 背包顶点直接绑定背包骨
for idx in pack_indices:
    groups["Backpack"].add([idx], 1.0, "REPLACE")

# ---------------------------------------------------------------- 初始权重

vertex_weights = [None] * len(mesh.data.vertices)
positions = []
for v in mesh.data.vertices:
    co = v.co
    p = Vector((co.x, co.z, -co.y))
    positions.append(p)

for v in mesh.data.vertices:
    idx = v.index
    if idx in pack_indices:
        vertex_weights[idx] = {"Backpack": 1.0}
        continue
    p = positions[idx]
    scored = []
    for bn in candidates(p):
        h, t = segments[bn]
        d = seg_distance(p, h, t)
        if bn.startswith(("Shoulder", "UpperArm", "LowerArm", "Hand", "Finger")) and d > 0.13:
            continue
        lateral = 1.0
        if bn.startswith(("UpperLeg", "LowerLeg", "Foot", "Toe")):
            lateral = max(0.0, min(1.0, (abs(p.x) - 0.02) / 0.07))
        elif bn not in TORSO:
            lateral = max(0.0, min(1.0, (abs(p.x) - 0.16) / 0.05))
        if lateral <= 0.0:
            continue
        scored.append((bn, d, lateral))
    scored.sort(key=lambda item: item[1])
    chosen = scored[:6]
    weights = {}
    total = 0.0
    for bn, dist, lateral in chosen:
        w = lateral / (dist + 0.02) ** 3
        weights[bn] = w
        total += w
    if total <= 0:
        weights = {chosen[0][0]: 1.0}
        total = 1.0
    vertex_weights[idx] = {k: val / total for k, val in weights.items()}

# ---------------------------------------------------------------- 空间平滑（跳过背包）

CELL = 0.05
RADIUS = 0.05
grid = {}
for idx, p in enumerate(positions):
    key = (int(p.x // CELL), int(p.y // CELL), int(p.z // CELL))
    grid.setdefault(key, []).append(idx)

neighbors = []
for idx, p in enumerate(positions):
    cx, cy, cz = int(p.x // CELL), int(p.y // CELL), int(p.z // CELL)
    near = []
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for j in grid.get((cx + dx, cy + dy, cz + dz), ()):
                    if j != idx and j not in pack_indices and (positions[j] - p).length <= RADIUS:
                        near.append(j)
    neighbors.append(near)

for _ in range(3):
    smoothed = []
    for idx, weights in enumerate(vertex_weights):
        if idx in pack_indices:
            smoothed.append(weights)
            continue
        acc = {bn: w * 0.45 for bn, w in weights.items()}
        near = neighbors[idx]
        if near:
            share = 0.55 / len(near)
            for j in near:
                for bn, w in vertex_weights[j].items():
                    acc[bn] = acc.get(bn, 0.0) + w * share
        else:
            acc = {bn: w for bn, w in weights.items()}
        total = sum(acc.values())
        smoothed.append({bn: w / total for bn, w in acc.items()})
    vertex_weights = smoothed

# 接缝共享（跳过包含背包顶点的组）
position_groups = {}
for idx, p in enumerate(positions):
    key = (round(p.x, 4), round(p.y, 4), round(p.z, 4))
    position_groups.setdefault(key, []).append(idx)

for indices in position_groups.values():
    if len(indices) < 2:
        continue
    if any(idx in pack_indices for idx in indices):
        continue
    acc = {}
    for idx in indices:
        for bn, w in vertex_weights[idx].items():
            acc[bn] = acc.get(bn, 0.0) + w
    total = sum(acc.values())
    if total <= 0:
        continue
    shared = {bn: w / total for bn, w in acc.items()}
    for idx in indices:
        vertex_weights[idx] = dict(shared)

# ---------------------------------------------------------------- 写入

max_influences = 0
unweighted = 0
for idx, weights in enumerate(vertex_weights):
    items = sorted(weights.items(), key=lambda kv: kv[1], reverse=True)[:4]
    total = sum(w for _, w in items)
    if total <= 0:
        unweighted += 1
        continue
    max_influences = max(max_influences, len(items))
    for bn, w in items:
        groups[bn].add([idx], w / total, "REPLACE")

print("[rig3] weights unweighted=%d maxInfluences=%d" % (unweighted, max_influences))

# ---------------------------------------------------------------- 导出

bpy.ops.object.select_all(action="DESELECT")
mesh.select_set(True)
arm_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj

try:
    bpy.ops.export_scene.gltf(
        filepath=ARGS["output"],
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_animations=False,
        export_skins=True,
        export_morph=False,
        export_extras=False,
    )
except TypeError as exc:
    print("[rig3] 导出参数不兼容：%s" % exc)
    bpy.ops.export_scene.gltf(
        filepath=ARGS["output"],
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_animations=False,
    )

bpy.ops.wm.save_as_mainfile(filepath=ARGS["blend"])

print("RIG_RESULT_JSON " + json.dumps({
    "mesh": mesh.name,
    "vertices": len(mesh.data.vertices),
    "bones": len(arm_data.bones),
    "deformBones": len(deform_bones),
    "backpackVertices": len(pack_indices),
    "unweighted": unweighted,
    "maxInfluences": max_influences,
    "output": ARGS["output"],
}, ensure_ascii=False))
