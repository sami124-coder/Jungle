# -*- coding: utf-8 -*-
"""诊断：打印位移最大顶点的静止位置与权重，定位被错误带动的部位。"""
import bpy
import json
import sys
from mathutils import Quaternion

argv = sys.argv[sys.argv.index("--") + 1:]
path = argv[0]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=path)

arm = next(ob for ob in bpy.data.objects if ob.type == "ARMATURE")
mesh = next(ob for ob in bpy.data.objects if ob.type == "MESH" and any(m.type == "ARMATURE" for m in ob.modifiers))

rest = [mesh.matrix_world @ v.co for v in mesh.data.vertices]
group_names = {g.index: g.name for g in mesh.vertex_groups}

pose = {"UpperArm.R": 0.6}
for name, angle in pose.items():
    pb = arm.pose.bones.get(name)
    pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0), angle)

bpy.context.view_layer.update()
deps = bpy.context.evaluated_depsgraph_get()
ev = mesh.evaluated_get(deps)
ev_mesh = ev.to_mesh()
deformed = [ev.matrix_world @ v.co for v in ev_mesh.vertices]

diffs = [(deformed[i] - rest[i]).length for i in range(len(rest))]
order = sorted(range(len(rest)), key=lambda i: diffs[i], reverse=True)[:18]
for i in order:
    v = mesh.data.vertices[i]
    weights = sorted(((group_names[g.group], round(g.weight, 3)) for g in v.groups), key=lambda kv: kv[1], reverse=True)
    p = rest[i]
    print("VERT %s disp=%.3f model=(%.3f,%.3f,%.3f) weights=%s" % (
        i, diffs[i], p.x, p.z, -p.y, weights[:5]))
