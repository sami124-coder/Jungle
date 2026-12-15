# -*- coding: utf-8 -*-
"""è¯Šæ–­ï¼šåœ¨å€™é€‰éª¨æž¶ä¸Šæ‘†å‡ºå§¿åŠ¿ï¼Œç»Ÿè®¡ä½ç§»æœ€å¤§çš„è¿žé€šå—åŠå…¶é™æ­¢åŒ…å›´ç›’ã€‚"""
import bpy
import json
import sys
from mathutils import Quaternion, Vector

argv = sys.argv[sys.argv.index("--") + 1:]
path = argv[0]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=path)

arm = next(ob for ob in bpy.data.objects if ob.type == "ARMATURE")
mesh = next(ob for ob in bpy.data.objects if ob.type == "MESH" and any(m.type == "ARMATURE" for m in ob.modifiers))

# é™æ­¢åæ ‡ï¼ˆBlender ä¸–ç•Œï¼‰
rest = [ob_co.copy() for ob_co in (mesh.matrix_world @ v.co for v in mesh.data.vertices)]

# æ‘†å§¿åŠ¿ï¼šä¸Žæ£€æŸ¥å·¥å…·ä¸€è‡´çš„å±€éƒ¨ X å¢žé‡
pose = {"UpperArm.R": 0.6}
for name, angle in pose.items():
    pb = arm.pose.bones.get(name)
    if pb is None:
        print("missing bone", name)
        continue
    pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0), angle)

bpy.context.view_layer.update()
deps = bpy.context.evaluated_depsgraph_get()
ev = mesh.evaluated_get(deps)
ev_mesh = ev.to_mesh()
deformed = [ev.matrix_world @ v.co for v in ev_mesh.vertices]

# è¿žé€šå—
parent = list(range(len(rest)))


def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i


for e in mesh.data.edges:
    a, b = e.vertices
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[rb] = ra

comps = {}
for i in range(len(rest)):
    comps.setdefault(find(i), []).append(i)

rows = []
for idxs in comps.values():
    disp = [ (deformed[i] - rest[i]).length for i in idxs ]
    mx = max(disp)
    if mx < 0.02:
        continue
    xs = [rest[i].x for i in idxs]; ys = [rest[i].z for i in idxs]; zs = [-rest[i].y for i in idxs]
    rows.append({
        "n": len(idxs), "maxDisp": round(mx, 3),
        "min": [round(min(xs), 3), round(min(ys), 3), round(min(zs), 3)],
        "max": [round(max(xs), 3), round(max(ys), 3), round(max(zs), 3)],
    })
rows.sort(key=lambda r: r["maxDisp"], reverse=True)
maxall = max((deformed[i]-rest[i]).length for i in range(len(rest)))
print("ARM_MODIFIERS " + json.dumps([m.type for m in mesh.modifiers]))
print("BONES " + json.dumps([b.name for b in arm.pose.bones]))
print("MAX_ALL " + str(round(maxall,4)))
print("POSE_DIAG " + json.dumps(rows[:20]))

