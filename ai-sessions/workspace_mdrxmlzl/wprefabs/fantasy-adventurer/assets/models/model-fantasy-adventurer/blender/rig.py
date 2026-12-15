# -*- coding: utf-8 -*-
"""ä¸ºå½“å‰å¥‡å¹»å†’é™©å®¶æ¨¡åž‹æ–°å¢žäººå½¢éª¨æž¶ä¸Žè’™çš®æƒé‡ã€‚

ä¿ç•™åŽŸç½‘æ ¼ã€UVã€æè´¨å’Œå†…åµŒè´´å›¾ï¼Œä»…æ–°å¢ž Armature ä¸Žè’™çš®ï¼š
- éª¨æž¶ï¼šRoot -> Hips -> Spine -> Chest -> Neck -> Headï¼›
  Chest -> Shoulder/UpperArm/LowerArm/Hand/Finger1-5ï¼›Hips -> UpperLeg/LowerLeg/Foot/Toe
- æƒé‡ï¼šæŒ‰éƒ¨ä½åˆ†åŒºçš„éª¨æ®µè·ç¦»æƒé‡ + ç›¸é‚»é¡¶ç‚¹å¹³æ»‘ï¼ŒèƒŒåŒ…/æ­¦å™¨ç­‰åˆšæ€§è·Ÿéšèƒ¸éª¨ã€‚
- å¯¼å‡º GLBï¼ˆå«è’™çš®ã€ä¸å«åŠ¨ç”»ï¼‰å¹¶ä¿å­˜ .blendã€‚

ç”¨æ³•ï¼š
blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python rig.py -- --source <source.glb> --output <rigged.glb> --blend <rig.blend>
"""

import bpy
import json
import sys
from mathutils import Vector

# ---------------------------------------------------------------- å‚æ•°


def parse_args():
    argv = sys.argv
    if "--" not in argv:
        raise SystemExit("ç¼ºå°‘ -- ä¹‹åŽçš„å‚æ•°")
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
            raise SystemExit("ç¼ºå°‘å‚æ•° --" + need)
    return out


ARGS = parse_args()

# ---------------------------------------------------------------- æ¸…ç†ä¸Žå¯¼å…¥

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=ARGS["source"])

mesh_objects = [ob for ob in bpy.data.objects if ob.type == "MESH"]
if len(mesh_objects) != 1:
    raise SystemExit("æœŸæœ› 1 ä¸ªç½‘æ ¼å¯¹è±¡ï¼Œå®žé™… %d ä¸ª" % len(mesh_objects))
mesh = mesh_objects[0]
print("[rig] mesh=%s vertices=%d" % (mesh.name, len(mesh.data.vertices)))

bpy.ops.object.select_all(action="DESELECT")
mesh.select_set(True)
bpy.context.view_layer.objects.active = mesh
mesh.parent = None
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

for ob in list(bpy.data.objects):
    if ob.type == "EMPTY":
        bpy.data.objects.remove(ob, do_unlink=True)

# ---------------------------------------------------------------- åæ ‡
# æ¨¡åž‹ç©ºé—´ (X å³, Y ä¸Š, Z å‰) -> Blender ä¸–ç•Œ (X, -Z, Y)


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

# ---------------------------------------------------------------- éª¨æž¶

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
print("[rig] bones=%d deform=%d" % (len(arm_data.bones), len(deform_bones)))

# ---------------------------------------------------------------- çˆ¶çº§ä¸Žç©ºç»„

bpy.ops.object.select_all(action="DESELECT")
mesh.select_set(True)
arm_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.parent_set(type="ARMATURE_NAME")

for g in list(mesh.vertex_groups):
    mesh.vertex_groups.remove(g)
groups = {bn: mesh.vertex_groups.new(name=bn) for bn in deform_bones}

# ---------------------------------------------------------------- éƒ¨ä½åˆ†åŒº

FINGERS = ["Finger1.%s", "Finger2.%s", "Finger3.%s", "Finger4.%s", "Finger5.%s"]

# è¿žé€šå—åˆ’åˆ†ï¼šæœè£…ä¸Žé…ä»¶å¤šä¸ºç‹¬ç«‹å£³ä½“ï¼ŒæŒ‰æ•´å—å½’å±žå¯é¿å…è…°å¸¦ã€èƒŒå¿ƒè¢«æ‰‹è‡‚éª¨æ‹‰æ‰¯
parent = list(range(len(mesh.data.vertices)))


def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i


def union(a, b):
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[rb] = ra


for edge in mesh.data.edges:
    union(edge.vertices[0], edge.vertices[1])

components = {}
for v in mesh.data.vertices:
    components.setdefault(find(v.index), []).append(v.index)

ARM_SAMPLES = {
    "R": [(0.255, 1.20, 0.03), (0.278, 1.095, 0.035), (0.268, 0.85, 0.08), (0.262, 0.71, 0.10)],
    "L": [(-0.255, 1.20, 0.03), (-0.292, 1.095, 0.032), (-0.300, 0.85, 0.08), (-0.296, 0.70, 0.095)],
}


def arm_hits(minx, maxx, miny, maxy, minz, maxz, side):
    """统计手臂骨链采样点是否落在该连通块包围盒内（用于区分袖子与贴身的背心片）。"""
    hits = 0
    for x, y, z in ARM_SAMPLES[side]:
        if minx - 0.02 <= x <= maxx + 0.02 and miny - 0.02 <= y <= maxy + 0.02 and minz - 0.05 <= z <= maxz + 0.05:
            hits += 1
    return hits


vertex_region = [None] * len(mesh.data.vertices)
region_counts = {}
for indices in components.values():
    xs, ys, zs = [], [], []
    for idx in indices:
        co = mesh.data.vertices[idx].co
        xs.append(co.x)
        ys.append(co.z)      # 模型 Y
        zs.append(-co.y)     # 模型 Z
    minx, maxx = min(xs), max(xs)
    miny, maxy = min(ys), max(ys)
    minz, maxz = min(zs), max(zs)
    cx = (minx + maxx) * 0.5

    if maxy > 1.78 and miny > 1.5 and maxz < 0.05:
        region = "backpack"                       # 背后的长柄武器
    elif miny > 1.45:
        region = "head"
    elif maxy > 1.70 and miny > 1.30 and abs(cx) < 0.18 and minz > -0.12:
        region = "head"                           # 头盔垂带
    elif (maxy - miny) > 0.05 and minz > -0.02 and arm_hits(minx, maxx, miny, maxy, minz, maxz,
                                           "R" if cx > 0 else "L") >= 2:
        region = "arm.R" if cx > 0 else "arm.L"
    elif maxy < 1.02:
        region = "legs"
    elif maxz < -0.085 and maxy < 1.66 and miny > 0.85:
        region = "backpack"                       # 背包、睡袋、挂壶、绳索
    else:
        region = "torso"

    region_counts[region] = region_counts.get(region, 0) + 1
    for idx in indices:
        vertex_region[idx] = region

print("[rig] è¿žé€šå—åˆ†åŒº %s" % json.dumps(region_counts, ensure_ascii=False))

TORSO_BONES = ["Hips", "Spine", "Chest", "Neck", "Head", "Shoulder.L", "Shoulder.R"]
LEG_BONES = ["Hips", "UpperLeg.L", "LowerLeg.L", "Foot.L", "Toe.L",
             "UpperLeg.R", "LowerLeg.R", "Foot.R", "Toe.R"]


def region_bones(region):
    if region == "backpack":
        return ["Chest"]
    if region == "head":
        return ["Head", "Neck", "Chest"]
    if region in ("arm.R", "arm.L"):
        side = region[-1]
        bones = ["Shoulder." + side, "UpperArm." + side, "LowerArm." + side,
                 "Hand." + side, "Chest"]
        bones += [f % side for f in FINGERS]
        return bones
    if region == "legs":
        return LEG_BONES
    return TORSO_BONES


# éª¨æ®µï¼ˆæ¨¡åž‹ç©ºé—´ï¼‰
segments = {}
for bn in deform_bones:
    bone = arm_data.bones[bn]
    h = Vector((bone.head_local.x, -bone.head_local.y, bone.head_local.z))
    t = Vector((bone.tail_local.x, -bone.tail_local.y, bone.tail_local.z))
    segments[bn] = (h, t)


def seg_distance(p, h, t):
    d = t - h
    L2 = d.length_squared
    u = 0.0 if L2 < 1e-12 else max(0.0, min(1.0, (p - h).dot(d) / L2))
    return (p - (h + d * u)).length


# æ¯é¡¶ç‚¹åˆå§‹æƒé‡
vertex_weights = []
allowed_sets = []
for v in mesh.data.vertices:
    co = v.co
    p = Vector((co.x, co.z, -co.y))  # æ¨¡åž‹ç©ºé—´
    allow = region_bones(vertex_region[v.index])
    allowed_sets.append(set(allow))
    scored = []
    for bn in allow:
        h, t = segments[bn]
        scored.append((bn, seg_distance(p, h, t)))
    scored.sort(key=lambda item: item[1])
    chosen = scored[:4]
    weights = {}
    total = 0.0
    for bn, dist in chosen:
        w = 1.0 / (dist + 0.015) ** 3
        weights[bn] = w
        total += w
    if total <= 0:
        weights = {chosen[0][0]: 1.0}
        total = 1.0
    vertex_weights.append({k: val / total for k, val in weights.items()})

# 极小连通块整体刚性绑定到最近的候选骨骼，避免零散小片飞出
rigid_components = 0
for indices in components.values():
    if len(indices) > 16:
        continue
    rigid_components += 1
    cx = sum(mesh.data.vertices[i].co.x for i in indices) / len(indices)
    cy = sum(mesh.data.vertices[i].co.z for i in indices) / len(indices)
    cz = -sum(mesh.data.vertices[i].co.y for i in indices) / len(indices)
    c = Vector((cx, cy, cz))
    allow = region_bones(vertex_region[indices[0]])
    best = None
    for bn in allow:
        h, t = segments[bn]
        d = seg_distance(c, h, t)
        if best is None or d < best[1]:
            best = (bn, d)
    for i in indices:
        vertex_weights[i] = {best[0]: 1.0}

print("[rig] rigid small components=%d" % rigid_components)

# ---------------------------------------------------------------- é‚»æŽ¥å¹³æ»‘

adjacency = [set() for _ in mesh.data.vertices]
for edge in mesh.data.edges:
    a, bv = edge.vertices
    adjacency[a].add(bv)
    adjacency[bv].add(a)

SMOOTH_ITER = 5
SMOOTH_FACTOR = 0.55
for _ in range(SMOOTH_ITER):
    new_weights = []
    for idx, weights in enumerate(vertex_weights):
        acc = {}
        for bn, w in weights.items():
            acc[bn] = acc.get(bn, 0.0) + w * (1.0 - SMOOTH_FACTOR)
        neighbors = adjacency[idx]
        if neighbors:
            share = SMOOTH_FACTOR / len(neighbors)
            for nb in neighbors:
                for bn, w in vertex_weights[nb].items():
                    acc[bn] = acc.get(bn, 0.0) + w * share
        allow = allowed_sets[idx]
        filtered = {bn: w for bn, w in acc.items() if bn in allow and w > 1e-6}
        if not filtered:
            filtered = dict(weights)
        total = sum(filtered.values())
        new_weights.append({bn: w / total for bn, w in filtered.items()})
    vertex_weights = new_weights

# æŽ¥ç¼å…±äº«ï¼šä½ç½®è¿‘ä¼¼é‡åˆçš„é¡¶ç‚¹ï¼ˆUV/æ³•çº¿æ‹†åˆ†ï¼‰ä½¿ç”¨åŒä¸€ç»„æƒé‡
position_groups = {}
for v in mesh.data.vertices:
    co = v.co
    key = (round(co.x, 4), round(co.y, 4), round(co.z, 4))
    position_groups.setdefault(key, []).append(v.index)

for indices in position_groups.values():
    if len(indices) < 2:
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

# é™åˆ¶ 4 ä¸ªå½±å“å¹¶å½’ä¸€åŒ–ï¼Œå†™å…¥é¡¶ç‚¹ç»„
# 诊断：统计各连通块对手臂骨的权重，定位误绑
arm_bones = set()
for side in ("R", "L"):
    arm_bones.update(["Shoulder." + side, "UpperArm." + side, "LowerArm." + side, "Hand." + side])
    arm_bones.update([f % side for f in FINGERS])

diag = []
for indices in components.values():
    wsum = 0.0
    for i in indices:
        for bn, w in vertex_weights[i].items():
            if bn in arm_bones:
                wsum += w
    if wsum <= 0:
        continue
    xs = [mesh.data.vertices[i].co.x for i in indices]
    ys = [mesh.data.vertices[i].co.z for i in indices]
    zs = [-mesh.data.vertices[i].co.y for i in indices]
    diag.append({
        "n": len(indices),
        "region": vertex_region[indices[0]],
        "armWeight": round(wsum, 1),
        "min": [round(min(xs), 3), round(min(ys), 3), round(min(zs), 3)],
        "max": [round(max(xs), 3), round(max(ys), 3), round(max(zs), 3)],
    })
diag.sort(key=lambda d: d["armWeight"], reverse=True)
print("[rig] ARM_WEIGHT_DIAG " + json.dumps(diag[:15], ensure_ascii=False))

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

print("[rig] weights unweighted=%d maxInfluences=%d" % (unweighted, max_influences))

# ---------------------------------------------------------------- å¯¼å‡º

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
    print("[rig] å¯¼å‡ºå‚æ•°ä¸å…¼å®¹ï¼š%s" % exc)
    bpy.ops.export_scene.gltf(
        filepath=ARGS["output"],
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_animations=False,
    )

bpy.ops.wm.save_as_mainfile(filepath=ARGS["blend"])

summary = {
    "mesh": mesh.name,
    "vertices": len(mesh.data.vertices),
    "bones": len(arm_data.bones),
    "deformBones": len(deform_bones),
    "unweighted": unweighted,
    "maxInfluences": max_influences,
    "output": ARGS["output"],
}
print("RIG_RESULT_JSON " + json.dumps(summary, ensure_ascii=False))
