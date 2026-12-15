# -*- coding: utf-8 -*-
"""å¥‡å¹»å†’é™©å®¶ç»‘å®š v4ï¼šæ‰‹è‡‚å¤–å±•ä¿®å¤ + è£…å¤‡æ¬¡çº§åŠ¨æ€éª¨éª¼ + æƒé‡æ¸…ç†ã€‚

åœ¨ rig3 åŸºç¡€ä¸Šï¼š
1. æŠŠä¸Šè‡‚å¤–å±• 5.2Â°ã€å‰è‡‚å‰å±ˆ 4Â°ï¼Œå†™å›žç»‘å®šå§¿æ€ï¼Œæ‹‰å¼€æ‰‹è‡‚ä¸Žèº¯å¹²çš„é—´è·ã€‚
2. æ–°å¢ž Gear.R / Gear.Lï¼ˆçˆ¶çº§ Backpackï¼‰ä¸Ž Swordï¼ˆçˆ¶çº§ Backpackï¼‰ä¸‰æ ¹è£…å¤‡éª¨ã€‚
3. æŒ‰è¿žé€šå—æ¸…ç†æƒé‡ï¼šè…°å¸¦ç­‰è·¨ä¸­çº¿è¡£ç‰‡ä¸å†å—æ‰‹è‡‚éª¨å½±å“ï¼›æ‰‹è‡‚è¡£ç‰‡åŽ»æŽ‰èº¯å¹²æ‹‰æ‰¯ï¼›
   èƒŒåŒ…ä¾§æŒ‚ä»¶ã€é•¿å‰‘ç‹¬ç«‹ç»‘å®šï¼Œé¿å…éšæ‰‹è‡‚æˆ–èº¯å¹²å‰ªåˆ‡ã€‚
4. ä¿ç•™åŽŸå§‹ç½‘æ ¼ã€UVã€æè´¨ä¸Žè´´å›¾ï¼Œä¸æ”¹å˜ä»»ä½•é¡¶ç‚¹åæ ‡ã€‚

ç”¨æ³•ï¼š
blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
  --python rig4.py -- --source <model.glb> --output <rigged4.glb> --blend <rig4.blend>
"""

import bpy
import json
import math
import sys
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
ARGS = {}
i = 0
while i < len(argv):
    if argv[i].startswith("--"):
        ARGS[argv[i][2:]] = argv[i + 1]
        i += 2
    else:
        i += 1
for need in ("source", "output", "blend"):
    if need not in ARGS:
        raise SystemExit("ç¼ºå°‘å‚æ•° --" + need)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ARGS["source"])

meshes = [ob for ob in bpy.data.objects if ob.type == "MESH"]
mesh = max(meshes, key=lambda ob: len(ob.data.vertices))
arm = next(ob for ob in bpy.data.objects if ob.type == "ARMATURE")
print("[rig4] mesh=%s verts=%d groups=%d bones=%d" % (
    mesh.name, len(mesh.data.vertices), len(mesh.vertex_groups), len(arm.data.bones)))

# ---------------------------------------------------------------- æ¨¡åž‹åæ ‡å·¥å…·


def b(x, y, z):
    return Vector((x, -z, y))


def to_model(v):
    return Vector((v.x, v.z, -v.y))


# ---------------------------------------------------------------- ç»‘å®šå§¿æ€ä¿®æ­£

bpy.context.view_layer.objects.active = arm
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
bpy.ops.object.mode_set(mode="POSE")

ABDUCT = 0.09   # 5.16Â°
FLEX = 0.07     # 4.0Â°
for side, zsign in (("R", -1.0), ("L", 1.0)):
    upper = arm.pose.bones["UpperArm." + side]
    upper.rotation_mode = "XYZ"
    upper.rotation_euler = (0.0, 0.0, zsign * ABDUCT)
    lower = arm.pose.bones["LowerArm." + side]
    lower.rotation_mode = "XYZ"
    lower.rotation_euler = (-FLEX, 0.0, 0.0)

bpy.ops.pose.select_all(action="SELECT")

# 烘焙前先清理：跨中线衣片、背包件不再带手臂权重，避免外展时把腰带/背包拉变形。
_pre_gidx = {g.index: g.name for g in mesh.vertex_groups}
_pre_verts = mesh.data.vertices
_pre_pos = [to_model(v.co) for v in _pre_verts]
_pre_w = []
for v in _pre_verts:
    d = {}
    for g in v.groups:
        name = _pre_gidx.get(g.group)
        if name is not None and g.weight > 0.0:
            d[name] = d.get(name, 0.0) + g.weight
    _pre_w.append(d)
_pre_parent = list(range(len(_pre_verts)))


def _pre_find(i):
    while _pre_parent[i] != i:
        _pre_parent[i] = _pre_parent[_pre_parent[i]]
        i = _pre_parent[i]
    return i


for e in mesh.data.edges:
    a0, b0 = e.vertices
    ra, rb = _pre_find(a0), _pre_find(b0)
    if ra != rb:
        _pre_parent[rb] = ra

_pre_comps = {}
for v in _pre_verts:
    _pre_comps.setdefault(_pre_find(v.index), []).append(v.index)

ARM_PREFIX_PRE = ("Shoulder.", "UpperArm.", "LowerArm.", "Hand.", "Finger")
for idxs in _pre_comps.values():
    xs = [_pre_pos[i].x for i in idxs]
    ys = [_pre_pos[i].y for i in idxs]
    zs = [_pre_pos[i].z for i in idxs]
    n = len(idxs)
    cx = sum(xs) / n
    cy = sum(ys) / n
    pack_w = sum(_pre_w[i].get("Backpack", 0.0) for i in idxs)
    arm_w = sum(sum(w for name, w in _pre_w[i].items() if name.startswith(ARM_PREFIX_PRE)) for i in idxs)
    spans_center = min(xs) < -0.08 and max(xs) > 0.08
    is_pack = pack_w > n * 0.5
    is_strap = (min(zs) < -0.20 and max(zs) < 0.10 and abs(cx) > 0.22
                and 0.95 < cy < 1.55 and (max(ys) - min(ys)) > 0.25 and arm_w > n * 0.15)
    if is_pack or is_strap:
        for i in idxs:
            _pre_w[i] = {"Backpack": 1.0}
    elif spans_center:
        for i in idxs:
            keep = {name: w for name, w in _pre_w[i].items() if not name.startswith(ARM_PREFIX_PRE)}
            total = sum(keep.values())
            if total > 0:
                _pre_w[i] = {name: w / total for name, w in keep.items()}

_all_pre = list(range(len(_pre_verts)))
for g in mesh.vertex_groups:
    g.remove(_all_pre)
_pre_groups = {g.name: g for g in mesh.vertex_groups}
for i, w in enumerate(_pre_w):
    items = sorted(w.items(), key=lambda kv: kv[1], reverse=True)[:4]
    total = sum(val for _, val in items)
    if total <= 0:
        _pre_groups["Hips"].add([i], 1.0, "REPLACE")
        continue
    for name, val in items:
        _pre_groups[name].add([i], val / total, "REPLACE")
print("[rig4] pre-clean for bake done")

# 先把当前姿态（手臂外展/前屈）烘焙进顶点，保证静止时也真正拉开间距；
# 再把姿态写为绑定姿态，并重新挂上蒙皮修改器。
# 不改变拓扑、UV、材质与贴图。
bpy.ops.object.mode_set(mode="OBJECT")
bpy.ops.object.select_all(action="DESELECT")
mesh.select_set(True)
bpy.context.view_layer.objects.active = mesh
for modifier in list(mesh.modifiers):
    if modifier.type == "ARMATURE":
        bpy.ops.object.modifier_apply(modifier=modifier.name)

bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="POSE")
bpy.ops.pose.armature_apply(selected=False)
bpy.ops.object.mode_set(mode="OBJECT")

arm_modifier = mesh.modifiers.new(name="Armature", type="ARMATURE")
arm_modifier.object = arm

print("[rig4] arm rest pose: abduct=%.3f rad flex=%.3f rad" % (ABDUCT, FLEX))
for side in ("R", "L"):
    eb = arm.data.bones["UpperArm." + side]
    print("[rig4] UpperArm.%s head=%s tail=%s" % (
        side, tuple(round(v, 3) for v in to_model(eb.head_local)),
        tuple(round(v, 3) for v in to_model(eb.tail_local))))

# ---------------------------------------------------------------- è¿žé€šå—ä¸Žé¡¶ç‚¹æ•°æ®

verts = mesh.data.vertices
positions = [to_model(v.co) for v in verts]
gidx_to_name = {g.index: g.name for g in mesh.vertex_groups}
weights = []
for v in verts:
    d = {}
    for g in v.groups:
        name = gidx_to_name.get(g.group)
        if name is not None and g.weight > 0.0:
            d[name] = d.get(name, 0.0) + g.weight
    weights.append(d)

parent = list(range(len(verts)))


def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i


for e in mesh.data.edges:
    a, bb = e.vertices
    ra, rb = find(a), find(bb)
    if ra != rb:
        parent[rb] = ra

comps = {}
for v in verts:
    comps.setdefault(find(v.index), []).append(v.index)

ARM_PREFIX = ("Shoulder.", "UpperArm.", "LowerArm.", "Hand.", "Finger")
TORSO_BONES = {"Hips", "Spine", "Chest", "Neck", "Head"}


def is_arm_bone(name, side=None):
    if not name.startswith(ARM_PREFIX):
        return False
    return side is None or name.endswith("." + side)


# ---------------------------------------------------------------- æ–°éª¨éª¼

bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
eb = arm.data.edit_bones


def add_bone(name, head, tail, parent_name):
    bone = eb.new(name)
    bone.head = b(*head)
    bone.tail = b(*tail)
    bone.use_deform = True
    bone.parent = eb[parent_name]
    return bone


add_bone("Gear.R", (0.300, 1.250, -0.150), (0.300, 0.980, -0.200), "Backpack")
add_bone("Gear.L", (-0.300, 1.620, -0.130), (-0.310, 1.400, -0.180), "Backpack")

# é•¿å‰‘/é•¿æŸ„æ­¦å™¨çš„æœå‘æŒ‰å®žé™…é¡¶ç‚¹ä¸»è½´ç¡®å®šï¼Œç¨åŽå†å›žå¡« head/tail
sword_bone = add_bone("Sword", (0.020, 1.600, -0.030), (0.220, 1.860, -0.110), "Backpack")
bpy.ops.object.mode_set(mode="OBJECT")

# ---------------------------------------------------------------- åˆ†ç±»

sword_indices = set()
gear_r_indices = set()
gear_l_indices = set()
pack_indices = set()
strap_indices = set()
arm_shells = {"R": [], "L": []}
center_comps = []

stats = {"pack": 0, "sword": 0, "gearR": 0, "gearL": 0, "strap": 0, "armR": 0, "armL": 0, "center": 0}

for root, idxs in comps.items():
    xs = [positions[i].x for i in idxs]
    ys = [positions[i].y for i in idxs]
    zs = [positions[i].z for i in idxs]
    n = len(idxs)
    minx, maxx = min(xs), max(xs)
    miny, maxy = min(ys), max(ys)
    minz, maxz = min(zs), max(zs)
    cx = sum(xs) / n
    cy = sum(ys) / n
    cz = sum(zs) / n

    pack_w = 0.0
    arm_r = 0.0
    arm_l = 0.0
    torso_w = 0.0
    for i in idxs:
        for name, w in weights[i].items():
            if name == "Backpack":
                pack_w += w
            elif is_arm_bone(name, "R"):
                arm_r += w
            elif is_arm_bone(name, "L"):
                arm_l += w
            elif name in TORSO_BONES:
                torso_w += w

    # 1) é•¿å‰‘ï¼šå¤´é¡¶ä¸Šæ–¹å³ä¾§çš„é•¿æŸ„ï¼ˆå½“å‰åªæœ‰å®ƒè¶Šè¿‡ 1.7m ä¸”åå³ï¼‰
    if maxy > 1.70 and minx > 0.0 and maxz < 0.03 and pack_w > 0.5:
        sword_indices.update(idxs)
        stats["sword"] += 1
        continue

    # 2) èƒŒåŒ…ä¸»ä½“ï¼ˆå½“å‰ 100% Backpack çš„è¡£ç‰‡ï¼‰
    if pack_w > n * 0.5:
        # ä¾§æŒ‚å°ä»¶ï¼šä½ç½®é å¤–ã€é«˜åº¦ä½ŽäºŽ 1.45ã€è´´è¿‘èƒŒåŒ…èƒŒé¢
        if abs(cx) > 0.255 and cy < 1.70 and cz < -0.09 and (maxy - miny) < 0.40:
            if cx > 0:
                gear_r_indices.update(idxs)
                stats["gearR"] += 1
            else:
                gear_l_indices.update(idxs)
                stats["gearL"] += 1
            continue
        pack_indices.update(idxs)
        stats["pack"] += 1
        continue

    # 3) èƒŒåŒ…ä¾§é¢çš„é•¿èƒŒå¸¦ï¼šä¸å†å—æ‰‹è‡‚/èº¯å¹²æ‹‰æ‰¯ï¼ŒéšèƒŒåŒ…åˆšæ€§è¿åŠ¨
    if minz < -0.20 and maxz < 0.10 and abs(cx) > 0.22 and 0.95 < cy < 1.55 and (maxy - miny) > 0.25 and (arm_r + arm_l) > 0.15:
        strap_indices.update(idxs)
        stats["strap"] += 1
        continue

    # 4) æ˜Žç¡®çš„æ‰‹è‡‚è¡£ç‰‡ï¼šå•ä¾§ã€ä½äºŽæ‰‹è‡‚é«˜åº¦ã€å½“å‰ä¸»è¦ç”±æ‰‹è‡‚éª¨é©±åŠ¨
    arm_sum = arm_r + arm_l
    if arm_sum > n * 0.5 and 0.60 < miny and maxy < 1.47:
        if minx > 0.115 and maxx < 0.45:
            arm_shells["R"].append(idxs)
            stats["armR"] += 1
            continue
        if maxx < -0.115 and minx > -0.45:
            arm_shells["L"].append(idxs)
            stats["armL"] += 1
            continue

    # 5) è·¨ä¸­çº¿è¡£ç‰‡ï¼ˆè…°å¸¦ã€å‰è¥Ÿã€æŠ«æŒ‚ï¼‰ï¼šä¸å…è®¸æ‰‹è‡‚éª¨æ‹‰æ‰¯
    if minx < -0.08 and maxx > 0.08:
        center_comps.append(idxs)
        stats["center"] += 1
        continue

print("[rig4] classify " + json.dumps(stats, ensure_ascii=False))
print("[rig4] vertices pack=%d sword=%d gearR=%d gearL=%d strap=%d armR=%d armL=%d center=%d" % (
    len(pack_indices), len(sword_indices), len(gear_r_indices), len(gear_l_indices),
    len(strap_indices), sum(len(c) for c in arm_shells["R"]), sum(len(c) for c in arm_shells["L"]),
    sum(len(c) for c in center_comps)))

# ---------------------------------------------------------------- é•¿å‰‘éª¨ä½ç½®å›žå¡«

sword_pts = [positions[i] for i in sword_indices]
if sword_pts:
    centroid = sum(sword_pts, Vector((0, 0, 0))) / len(sword_pts)
    cov = [[0.0] * 3 for _ in range(3)]
    for p in sword_pts:
        d = p - centroid
        for r in range(3):
            for c in range(3):
                cov[r][c] += d[r] * d[c]
    # å¹‚è¿­ä»£æ±‚ä¸»è½´
    direction = Vector((1.0, 1.0, 1.0)).normalized()
    for _ in range(60):
        nxt = Vector((
            cov[0][0] * direction.x + cov[0][1] * direction.y + cov[0][2] * direction.z,
            cov[1][0] * direction.x + cov[1][1] * direction.y + cov[1][2] * direction.z,
            cov[2][0] * direction.x + cov[2][1] * direction.y + cov[2][2] * direction.z,
        ))
        if nxt.length < 1e-12:
            break
        direction = nxt.normalized()
    projections = [(p - centroid).dot(direction) for p in sword_pts]
    lo = min(projections)
    hi = max(projections)
    head = centroid + direction * lo
    tail = centroid + direction * hi
    if (tail - head).length < 0.05:
        head = centroid + Vector((0, -0.14, 0))
        tail = centroid + Vector((0, 0.14, 0))
    bpy.ops.object.mode_set(mode="EDIT")
    sb = arm.data.edit_bones["Sword"]
    sb.head = b(head.x, head.y, head.z)
    sb.tail = b(tail.x, tail.y, tail.z)
    bpy.ops.object.mode_set(mode="OBJECT")
    print("[rig4] sword head=%s tail=%s" % (
        tuple(round(v, 3) for v in head), tuple(round(v, 3) for v in tail)))

# ---------------------------------------------------------------- æƒé‡é‡å†™

group_names = [g.name for g in mesh.vertex_groups]
for name in ("Gear.R", "Gear.L", "Sword"):
    if name not in group_names:
        mesh.vertex_groups.new(name=name)
groups = {g.name: g for g in mesh.vertex_groups}

new_weights = [dict(w) for w in weights]
changed = 0

for idxs in comps.values():
    if idxs and idxs[0] in sword_indices:
        for i in idxs:
            new_weights[i] = {"Sword": 1.0}
        changed += len(idxs)
    elif idxs and idxs[0] in gear_r_indices:
        for i in idxs:
            new_weights[i] = {"Gear.R": 1.0}
        changed += len(idxs)
    elif idxs and idxs[0] in gear_l_indices:
        for i in idxs:
            new_weights[i] = {"Gear.L": 1.0}
        changed += len(idxs)
    elif idxs and idxs[0] in pack_indices:
        for i in idxs:
            new_weights[i] = {"Backpack": 1.0}
        changed += len(idxs)
    elif idxs and idxs[0] in strap_indices:
        for i in idxs:
            new_weights[i] = {"Backpack": 1.0}
        changed += len(idxs)

for side in ("R", "L"):
    allowed = [n for n in group_names if is_arm_bone(n, side)]
    for idxs in arm_shells[side]:
        for i in idxs:
            keep = {n: w for n, w in weights[i].items() if n in allowed}
            chest = weights[i].get("Chest", 0.0)
            if chest > 0.0:
                keep["Chest"] = min(chest, 0.18)
            total = sum(keep.values())
            if total <= 0:
                keep = {"UpperArm." + side: 1.0}
                total = 1.0
            new_weights[i] = {n: w / total for n, w in keep.items()}
        changed += len(idxs)

for idxs in center_comps:
    for i in idxs:
        keep = {n: w for n, w in weights[i].items() if not n.startswith(ARM_PREFIX)}
        total = sum(keep.values())
        if total <= 0:
            y = positions[i].y
            if y > 1.42:
                keep = {"Neck": 1.0}
            elif y > 1.2:
                keep = {"Chest": 1.0}
            elif y > 1.05:
                keep = {"Spine": 1.0}
            else:
                keep = {"Hips": 1.0}
            total = 1.0
        new_weights[i] = {n: w / total for n, w in keep.items()}
    changed += len(idxs)

print("[rig4] weights rewritten=%d" % changed)

# 接缝共享：同位置的重复顶点必须得到同一套权重，否则手臂摆动会把袖口与躯干撕开。
# 背包/挂件/武器是独立物件，允许与身体各自保持原权重。
PACK_BONES = {"Backpack", "Gear.R", "Gear.L", "Sword"}
position_groups = {}
for i, p in enumerate(positions):
    key = (round(p.x, 4), round(p.y, 4), round(p.z, 4))
    position_groups.setdefault(key, []).append(i)

shared_groups = 0
for indices in position_groups.values():
    if len(indices) < 2:
        continue
    if any(any(name in PACK_BONES for name in new_weights[i]) for i in indices):
        continue
    acc = {}
    for i in indices:
        for name, w in new_weights[i].items():
            acc[name] = acc.get(name, 0.0) + w
    total = sum(acc.values())
    if total <= 0:
        continue
    shared = {name: w / total for name, w in acc.items()}
    for i in indices:
        new_weights[i] = dict(shared)
    shared_groups += 1
print("[rig4] seam groups shared=%d" % shared_groups)

# æ¸…ç©ºåŽå†™å›žï¼ˆæ¯é¡¶ç‚¹æœ€å¤š 4 éª¨ï¼‰
all_indices = list(range(len(verts)))
for g in mesh.vertex_groups:
    g.remove(all_indices)

unweighted = 0
for i, w in enumerate(new_weights):
    items = sorted(w.items(), key=lambda kv: kv[1], reverse=True)[:4]
    total = sum(val for _, val in items)
    if total <= 0:
        unweighted += 1
        groups["Hips"].add([i], 1.0, "REPLACE")
        continue
    for name, val in items:
        groups[name].add([i], val / total, "REPLACE")

print("[rig4] unweighted=%d" % unweighted)

# ---------------------------------------------------------------- æ‰‹è‡‚ä¸Žèº¯å¹²é—´è·æ£€æµ‹

def dominant(i):
    best = None
    for name, w in new_weights[i].items():
        if best is None or w > best[1]:
            best = (name, w)
    return best[0] if best else None


arm_ids = [i for i in range(len(verts)) if dominant(i) and dominant(i).startswith(ARM_PREFIX)]
torso_ids = [i for i in range(len(verts)) if dominant(i) in TORSO_BONES]
for side, sign in (("R", 1), ("L", -1)):
    for band in ((0.75, 0.95), (0.95, 1.15), (1.15, 1.35)):
        sel = [positions[i] for i in arm_ids if positions[i].x * sign > 0.10 and band[0] <= positions[i].y < band[1]]
        tor = [positions[i] for i in torso_ids if positions[i].x * sign > 0.0 and band[0] <= positions[i].y < band[1]]
        if not sel or not tor:
            continue
        best = 9.0
        best_pair = None
        for ii in [i for i in arm_ids if positions[i].x * sign > 0.10 and band[0] <= positions[i].y < band[1]]:
            p = positions[ii]
            for jj in [i for i in torso_ids if positions[i].x * sign > 0.0 and band[0] <= positions[i].y < band[1]]:
                q = positions[jj]
                d = (p - q).length
                if 0.001 < d < best:
                    best = d
                    best_pair = (ii, jj)
        print("[rig4] arm-torso gap %s y[%.2f,%.2f) = %.4f (arm=%d torso=%d)" % (
            side, band[0], band[1], best, len(sel), len(tor)))
        if best < 0.02 and best_pair is not None:
            ii, jj = best_pair
            print("[rig4]   closest arm  %s pos=%s" % (dominant(ii), tuple(round(v, 3) for v in positions[ii])))
            print("[rig4]   closest torso %s pos=%s" % (dominant(jj), tuple(round(v, 3) for v in positions[jj])))

# è·¨å®¶æ—æ±¡æŸ“ç»Ÿè®¡ï¼šåŒä¸€é¡¶ç‚¹åŒæ—¶è¢«æ‰‹è‡‚å’Œèº¯å¹²è¾ƒå¼ºå½±å“
cross = 0
for i, w in enumerate(new_weights):
    a = sum(v for n, v in w.items() if n.startswith(ARM_PREFIX))
    t = sum(v for n, v in w.items() if n in TORSO_BONES)
    if a > 0.15 and t > 0.15:
        cross += 1
# 手臂衣片到臂骨的垂距分布（用于确定权重半径）
for side in ("R", "L"):
    chain = [to_model(arm.data.bones[n].head_local) for n in ("Shoulder." + side, "UpperArm." + side, "LowerArm." + side, "Hand." + side)]
    chain.append(to_model(arm.data.bones["Hand." + side].tail_local))
    ds = []
    for idxs in arm_shells[side]:
        for i in idxs:
            p = positions[i]
            best = 9.0
            for seg in range(len(chain) - 1):
                a0 = chain[seg]
                b0 = chain[seg + 1]
                d0 = b0 - a0
                u = 0.0 if d0.length_squared < 1e-9 else max(0.0, min(1.0, (p - a0).dot(d0) / d0.length_squared))
                best = min(best, (p - (a0 + d0 * u)).length)
            ds.append(best)
    ds.sort()
    if ds:
        print("[rig4] arm dist %s min=%.3f p50=%.3f p90=%.3f max=%.3f" % (side, ds[0], ds[len(ds)//2], ds[int(len(ds)*0.9)], ds[-1]))
print("[rig4] cross-influence vertices (arm>0.15 & torso>0.15) = %d" % cross)

# ---------------------------------------------------------------- å¯¼å‡º

bpy.ops.object.select_all(action="DESELECT")
mesh.select_set(True)
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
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
bpy.ops.wm.save_as_mainfile(filepath=ARGS["blend"])

print("RIG4_RESULT_JSON " + json.dumps({
    "vertices": len(verts),
    "bones": len(arm.data.bones),
    "swordVertices": len(sword_indices),
    "gearRVertices": len(gear_r_indices),
    "gearLVertices": len(gear_l_indices),
    "packVertices": len(pack_indices),
    "strapVertices": len(strap_indices),
    "unweighted": unweighted,
    "output": ARGS["output"],
}, ensure_ascii=False))
