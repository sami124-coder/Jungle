# -*- coding: utf-8 -*-
"""æŽ¢æµ‹æ‰‹è‡‚éª¨å±€éƒ¨æ—‹è½¬è½´ä¸Žç§»åŠ¨æ–¹å‘ã€‚"""
import bpy
import sys
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
source = argv[argv.index("--source") + 1]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
arm = next(ob for ob in bpy.data.objects if ob.type == "ARMATURE")
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="POSE")

for bone_name in ("UpperArm.L", "Hand.R", "Hand.L"):
    pb = arm.pose.bones[bone_name]
    pb.rotation_mode = "XYZ"
    for axis in (0, 1, 2):
        pb.rotation_euler = (0, 0, 0)
        bpy.context.view_layer.update()
        probe_hand = "Hand.L" if bone_name.endswith(".L") else "Hand.R"
        base = (arm.matrix_world @ arm.pose.bones[probe_hand].tail).copy()
        rot = [0.0, 0.0, 0.0]
        rot[axis] = 0.12
        pb.rotation_euler = rot
        bpy.context.view_layer.update()
        moved = arm.matrix_world @ arm.pose.bones[probe_hand].tail
        d = moved - base
        # Blender ä¸–ç•Œ (x, -z, y) -> æ¨¡åž‹åæ ‡å·®
        print("[probe] %s axis=%d dx=%.4f dmodel=(%.4f, %.4f, %.4f)" % (
            bone_name, axis, d.x, d.x, d.z, -d.y))
    pb.rotation_euler = (0, 0, 0)
print("PROBE_DONE")
