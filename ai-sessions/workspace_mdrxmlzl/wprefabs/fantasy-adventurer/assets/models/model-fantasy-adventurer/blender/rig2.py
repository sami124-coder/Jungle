# -*- coding: utf-8 -*-
"""ä¸ºå½“å‰å¥‡å¹»å†’é™©å®¶æ¨¡åž‹æ–°å¢žäººå½¢éª¨æž¶ä¸Žè’™çš®ï¼ˆç©ºé—´è¿žç»­æƒé‡ç‰ˆï¼‰ã€‚

æ€è·¯ï¼šç½‘æ ¼ç”±å¤§é‡é‡å ç‹¬ç«‹çš„è¡£ç‰‡å£³ä½“ç»„æˆï¼ŒæŒ‰è¿žé€šå—ç¡¬åˆ†åŒºä¼šæŠŠåŒä¸€è¡¨é¢æ‹†å¼€ã€‚
æ”¹ä¸ºåœ¨éª¨æ®µè·ç¦»æƒé‡åŸºç¡€ä¸Šåšç©ºé—´é‚»åŸŸå¹³æ»‘ï¼Œä½¿ç›¸é‚»ä½ç½®çš„é¡¶ç‚¹ï¼ˆæ— è®ºæ˜¯å¦åŒä¸€å£³ä½“ï¼‰
èŽ·å¾—æŽ¥è¿‘çš„æƒé‡ï¼Œä»Žè€Œåªå‘ç”Ÿå¹³æ»‘å¼¯æ›²ã€ä¸ä¼šå‡ºçŽ°æ’•å¼€çš„æ‹‰ç‰‡ã€‚

ç”¨æ³•ï¼š
blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python rig2.py -- --source <source.glb> --output <rigged.glb> --blend <rig.blend>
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

# ---------------------------------------------------------------- å¯¼å…¥

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=ARGS["source"])

mesh_objects = [ob for ob in bpy.data.objects if ob.type == "MESH"]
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

# ---------------------------------------------------------------- éª¨æ®µä¸Žå€™é€‰è§„åˆ™

segments = {}
for bn in deform_bones:
    bone = arm_data.bones[bn]
    h = Vector((bone.head_local.x, bone.head_local.z, -bone.head_local.y))
    t = Vector((bone.tail_local.x, bone.tail_local.z, -bone.tail_local.y))
    segments[bn] = (h, t)

TORSO = ["Hips", "Spine", "Chest", "Neck"]
FINGERS = ["Finger1.%s", "Finger2.%s", "Finger3.%s", "Finger4.%s", "Finger5.%s"]


def candidates(p):
    """æŒ‰ä½ç½®è¿”å›žå¯ç”¨éª¨éª¼ï¼Œåªåšæœ€ä½Žé™åº¦çš„è§£å‰–çº¦æŸã€‚"""
    x, y, z = p.x, p.y, p.z
    bones = list(TORSO)
    if y > 1.42:
        bones += ["Head", "Neck"]
    # æ‰‹è‡‚åªå½±å“å¤–ä¾§ä¸Žå‰ä¾§ï¼Œé¿å…èƒŒéƒ¨è¡£ç‰‡è¢«æ‰‹è‡‚éª¨æ‹‰æ‰¯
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


# åˆå§‹æƒé‡ï¼šéª¨æ®µè·ç¦»
vertex_weights = []
positions = []
for v in mesh.data.vertices:
    co = v.co
    p = Vector((co.x, co.z, -co.y))
    positions.append(p)
    scored = []
    for bn in candidates(p):
        h, t = segments[bn]
        d = seg_distance(p, h, t)
        # 手臂骨只影响贴近袖管的顶点，超过 13cm 不再参与
        if bn not in TORSO and bn.startswith(("Shoulder", "UpperArm", "LowerArm", "Hand", "Finger")) and d > 0.13:
            continue
        # 靠近身体中线的裤裆与躯干侧缝降低四肢影响，避免跨腿/跨身的拉伸面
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
    vertex_weights.append({k: val / total for k, val in weights.items()})

# ---------------------------------------------------------------- ç©ºé—´å¹³æ»‘
# æŒ‰ 5cm ç½‘æ ¼æ”¶é›†é‚»è¿‘é¡¶ç‚¹ï¼Œè·¨å£³ä½“å¹³æ»‘ï¼Œä¿è¯é‡å è¡£ç‰‡ä¸ŽåŒä¸€è¡¨é¢æƒé‡è¿žç»­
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
                    if j != idx and (positions[j] - p).length <= RADIUS:
                        near.append(j)
    neighbors.append(near)

for _ in range(3):
    smoothed = []
    for idx, weights in enumerate(vertex_weights):
        acc = {bn: w * 0.45 for bn, w in weights.items()}
        near = neighbors[idx]
        if near:
            share = 0.55 / len(near)
            for j in near:
                for bn, w in vertex_weights[j].items():
                    acc[bn] = acc.get(bn, 0.0) + w * share
        else:
            acc = {bn: w * 0.45 + w * 0.55 for bn, w in weights.items()}
        total = sum(acc.values())
        smoothed.append({bn: w / total for bn, w in acc.items()})
    vertex_weights = smoothed

# æŽ¥ç¼å…±äº«ï¼šä½ç½®é‡åˆçš„é¡¶ç‚¹ä½¿ç”¨åŒä¸€ç»„æƒé‡
position_groups = {}
for idx, p in enumerate(positions):
    key = (round(p.x, 4), round(p.y, 4), round(p.z, 4))
    position_groups.setdefault(key, []).append(idx)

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

# é™åˆ¶ 4 ä¸ªå½±å“å¹¶å†™å…¥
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

print("RIG_RESULT_JSON " + json.dumps({
    "mesh": mesh.name,
    "vertices": len(mesh.data.vertices),
    "bones": len(arm_data.bones),
    "deformBones": len(deform_bones),
    "unweighted": unweighted,
    "maxInfluences": max_influences,
    "output": ARGS["output"],
}, ensure_ascii=False))



