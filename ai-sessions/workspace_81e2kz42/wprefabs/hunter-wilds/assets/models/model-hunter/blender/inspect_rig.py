"""只读检查已绑骨模型：按网格岛统计主导骨骼与包围盒，定位错绑。"""
import bpy
import sys
import json
from collections import defaultdict
from mathutils import Vector

source = sys.argv[sys.argv.index("--") + 1]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)

report = {"armatures": [], "objects": [], "islands": []}

for obj in bpy.context.scene.objects:
    if obj.type == "ARMATURE":
        report["armatures"].append({
            "name": obj.name,
            "bones": [
                {
                    "name": b.name,
                    "head": [round(v, 4) for v in (obj.matrix_world @ b.head_local)],
                    "tail": [round(v, 4) for v in (obj.matrix_world @ b.tail_local)],
                    "parent": b.parent.name if b.parent else None,
                }
                for b in obj.data.bones
            ],
        })

mesh_obj = bpy.data.objects.get("model")

for obj in bpy.context.scene.objects:
    if obj.type == "MESH":
        report["objects"].append({
            "name": obj.name,
            "verts": len(obj.data.vertices),
            "groups": len(obj.vertex_groups),
            "modifiers": [(m.type, getattr(m, "object", None).name if getattr(m, "object", None) else None) for m in obj.modifiers],
        })

me = mesh_obj.data
world = mesh_obj.matrix_world
groups = {g.index: g.name for g in mesh_obj.vertex_groups}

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

isl = defaultdict(list)
for i in range(len(me.vertices)):
    isl[find(i)].append(i)

toe_r = None
for g in mesh_obj.vertex_groups:
    if g.name == "toes_01.r":
        toe_r = g.index

for verts in isl.values():
    if len(verts) < 20:
        continue
    cs = [world @ me.vertices[i].co for i in verts]
    mn = Vector((min(c.x for c in cs), min(c.y for c in cs), min(c.z for c in cs)))
    mx = Vector((max(c.x for c in cs), max(c.y for c in cs), max(c.z for c in cs)))
    wsum = defaultdict(float)
    toe_vert_count = 0
    for i in verts:
        v = me.vertices[i]
        for ge in v.groups:
            if ge.weight > 0.01:
                wsum[groups[ge.group]] += ge.weight
        if toe_r is not None:
            for ge in v.groups:
                if ge.group == toe_r and ge.weight > 0.05:
                    toe_vert_count += 1
                    break
    total = sum(wsum.values()) or 1
    top = sorted(wsum.items(), key=lambda kv: kv[1], reverse=True)[:3]
    report["islands"].append({
        "count": len(verts),
        "min": [round(v, 3) for v in mn],
        "max": [round(v, 3) for v in mx],
        "size": [round(v, 3) for v in (mx - mn)],
        "bones": [[k, round(v / total, 2)] for k, v in top],
        "toes_r_verts": toe_vert_count,
    })

report["islands"].sort(key=lambda i: i["count"], reverse=True)

print("RIG_JSON_BEGIN")
print(json.dumps(report, ensure_ascii=False))
print("RIG_JSON_END")
