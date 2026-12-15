"""模型尺寸校正：整体缩放到身高约 2.4m，并横向展开四片能量翼片使翼展接近 3.4m。

只改源网格顶点与法线，不重建模型、不改材质贴图。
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

BODY_SCALE = 2.4 / 1.85          # 头顶(不含武器尖)约 1.85m -> 2.4m
WING_X_SCALE = 2.14              # 翼片横向展开

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)

bpy.ops.object.select_all(action="SELECT")
bpy.context.view_layer.objects.active = [o for o in bpy.context.selected_objects if o.type == "MESH"][0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

report = {"objects": [], "wingVerts": 0, "bodyScale": BODY_SCALE, "wingXScale": WING_X_SCALE}

for obj in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
    me = obj.data
    mat = obj.matrix_world
    coords = [mat @ v.co for v in me.vertices]

    # 连接岛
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

    groups = defaultdict(list)
    for i in range(len(me.vertices)):
        groups[find(i)].append(i)

    wing_verts = set()
    for verts in groups.values():
        cs = [coords[i] for i in verts]
        xs = [c.x for c in cs]
        ys = [c.y for c in cs]
        zs = [c.z for c in cs]
        minz, maxz = min(zs), max(zs)
        # 翼片：位于肩背高度、朝后(+Y，即模型 -Z)、横向伸展的薄片
        if minz > 1.30 and maxz < 1.60 and (max(xs) - min(xs)) > 0.30 and max(ys) > 0.30:
            wing_verts.update(verts)

    # 顶点位移：翼片横向展开 + 整体等比放大
    for i, v in enumerate(me.vertices):
        p = v.co.copy()
        if i in wing_verts:
            p.x *= WING_X_SCALE
        p *= BODY_SCALE
        v.co = p

    me.update()
    # 重新计算法线，避免拉伸后光照错误
    try:
        bpy.context.view_layer.objects.active = obj
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except Exception:
        pass
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    except Exception:
        bpy.ops.object.shade_smooth()

    report["objects"].append({"name": obj.name, "verts": len(me.vertices)})
    report["wingVerts"] += len(wing_verts)

bpy.ops.export_scene.gltf(
    filepath=output,
    export_format="GLB",
    export_yup=True,
    export_apply=False,
    export_animations=False,
    export_skins=True,
    export_materials="EXPORT",
    export_image_format="AUTO",
)

print("PREP_JSON_BEGIN")
print(json.dumps(report, ensure_ascii=False))
print("PREP_JSON_END")
