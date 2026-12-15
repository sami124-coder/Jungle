# -*- coding: utf-8 -*-
"""探测 Gear.R / Gear.L / Sword 骨局部轴的尾端位移方向。"""
import bpy
import sys

argv = sys.argv[sys.argv.index("--") + 1:]
source = argv[argv.index("--source") + 1]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
arm = next(ob for ob in bpy.data.objects if ob.type == "ARMATURE")
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="POSE")

for bone_name in ("Gear.R", "Gear.L", "Sword", "Backpack"):
    pb = arm.pose.bones[bone_name]
    pb.rotation_mode = "XYZ"
    for axis in (0, 1, 2):
        pb.rotation_euler = (0, 0, 0)
        bpy.context.view_layer.update()
        base = (arm.matrix_world @ pb.tail).copy()
        rot = [0.0, 0.0, 0.0]
        rot[axis] = 0.12
        pb.rotation_euler = rot
        bpy.context.view_layer.update()
        moved = arm.matrix_world @ pb.tail
        d = moved - base
        print("[probe2] %-9s axis=%d dmodel=(%.4f, %.4f, %.4f)" % (
            bone_name, axis, d.x, d.z, -d.y))

# 平移轴：观察本地 Y 偏移对尾端的影响
for bone_name in ("Backpack", "Gear.R", "Gear.L", "Sword"):
    pb = arm.pose.bones[bone_name]
    pb.rotation_euler = (0, 0, 0)
    base = (arm.matrix_world @ pb.tail).copy()
    pb.location = (0.0, 0.05, 0.0)
    bpy.context.view_layer.update()
    moved = arm.matrix_world @ pb.tail
    d = moved - base
    print("[probe2] %-9s locY dmodel=(%.4f, %.4f, %.4f)" % (bone_name, d.x, d.z, -d.y))
    pb.location = (0, 0, 0)
print("PROBE2_DONE")
