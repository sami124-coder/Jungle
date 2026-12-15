# -*- coding: utf-8 -*-
"""比较原始与 v4 绑定在静止时的实际网格包围盒（验证绑定姿态是否生效）。"""
import bpy
import sys
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    mesh = max([ob for ob in bpy.data.objects if ob.type == "MESH"], key=lambda ob: len(ob.data.vertices))
    dg = bpy.context.evaluated_depsgraph_get()
    ev = mesh.evaluated_get(dg)
    me = ev.to_mesh()
    pts = [ev.matrix_world @ v.co for v in me.vertices]
    xs = [p.x for p in pts]
    ys = [p.z for p in pts]
    zs = [-p.y for p in pts]
    print("[cmp] %s verts=%d x[%.3f,%.3f] y[%.3f,%.3f] z[%.3f,%.3f]" % (
        path.split("/")[-1], len(pts), min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)))
    # 手部区域包围盒（y 0.64..0.86 且 |x|>0.15）
    for sign, side in ((1, "R"), (-1, "L")):
        hp = [p for p in pts if 0.60 < p.z < 0.90 and p.x * sign > 0.15]
        if hp:
            print("[cmp] hand %s n=%d x[%.3f,%.3f] y[%.3f,%.3f]" % (
                side, len(hp), min(p.x for p in hp), max(p.x for p in hp),
                min(p.z for p in hp), max(p.z for p in hp)))
    ev.to_mesh_clear()


for i in range(1, len(argv)):
    if argv[i] == "--a":
        load(argv[i + 1])
    if argv[i] == "--b":
        load(argv[i + 1])
print("CMP_DONE")
