"""只读检查：导入 source.glb，输出对象、材质、网格岛屿包围盒。"""
import bpy
import sys
import json
from collections import defaultdict
from mathutils import Vector

source = sys.argv[sys.argv.index("--") + 1]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)

report = {"objects": [], "materials": {}, "islands": []}

depsgraph = bpy.context.evaluated_depsgraph_get()

for obj in bpy.context.scene.objects:
    if obj.type != "MESH":
        continue
    me = obj.data
    world = obj.matrix_world
    report["objects"].append({
        "name": obj.name,
        "verts": len(me.vertices),
        "polys": len(me.polygons),
        "materials": [m.name if m else None for m in me.materials],
        "scale": list(obj.scale),
    })

    # union-find over edges to find connected islands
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
    for i, v in enumerate(me.vertices):
        groups[find(i)].append(i)

    # material per polygon per vertex set
    vert_mats = defaultdict(set)
    for poly in me.polygons:
        mname = me.materials[poly.material_index].name if me.materials else None
        for vi in poly.vertices:
            vert_mats[vi].add(mname)

    for root, verts in groups.items():
        coords = [world @ me.vertices[i].co for i in verts]
        mn = Vector((min(c.x for c in coords), min(c.y for c in coords), min(c.z for c in coords)))
        mx = Vector((max(c.x for c in coords), max(c.y for c in coords), max(c.z for c in coords)))
        mats = sorted({m for i in verts for m in vert_mats.get(i, set()) if m})
        report["islands"].append({
            "count": len(verts),
            "min": [round(v, 4) for v in mn],
            "max": [round(v, 4) for v in mx],
            "size": [round(v, 4) for v in (mx - mn)],
            "center": [round(v, 4) for v in ((mx + mn) / 2)],
            "materials": mats,
        })

    # per-material bbox
    for poly in me.polygons:
        mname = me.materials[poly.material_index].name if me.materials else "None"
        entry = report["materials"].setdefault(mname, {"min": [1e9] * 3, "max": [-1e9] * 3, "polys": 0})
        entry["polys"] += 1
        for vi in poly.vertices:
            c = world @ me.vertices[vi].co
            for k in range(3):
                entry["min"][k] = min(entry["min"][k], round(c[k], 4))
                entry["max"][k] = max(entry["max"][k], round(c[k], 4))

report["islands"].sort(key=lambda i: i["count"], reverse=True)
for m in report["materials"].values():
    m["min"] = [round(v, 4) for v in m["min"]]
    m["max"] = [round(v, 4) for v in m["max"]]

print("INSPECT_JSON_BEGIN")
print(json.dumps(report, ensure_ascii=False))
print("INSPECT_JSON_END")
