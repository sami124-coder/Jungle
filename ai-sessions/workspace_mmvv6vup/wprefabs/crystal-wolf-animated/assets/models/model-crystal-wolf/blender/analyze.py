import bpy, bmesh, json, sys
from mathutils import Vector

# Clear default scene
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for block in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.armatures):
    for item in list(block):
        if item.users == 0:
            block.remove(item)

bpy.ops.import_scene.gltf(filepath=sys.argv[sys.argv.index('--')+1])

meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
print("OBJECTS", json.dumps([{"name": o.name, "type": o.type, "matrix": [list(r) for r in o.matrix_world]} for o in bpy.context.scene.objects]))

# Apply transforms so vertex coords are world-space
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

allv = []
for o in meshes:
    m = o.data
    for v in m.vertices:
        allv.append(o.matrix_world @ v.co)
mn = Vector((min(v.x for v in allv), min(v.y for v in allv), min(v.z for v in allv)))
mx = Vector((max(v.x for v in allv), max(v.y for v in allv), max(v.z for v in allv)))
print("BBOX", json.dumps({"min": list(mn), "max": list(mx), "size": list(mx-mn), "verts": len(allv)}))

# Connected components
comps = []
for o in meshes:
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    visited = set()
    for v in bm.verts:
        if v.index in visited:
            continue
        stack = [v]
        comp = []
        visited.add(v.index)
        while stack:
            cur = stack.pop()
            comp.append(cur)
            for e in cur.link_edges:
                ov = e.other_vert(cur)
                if ov.index not in visited:
                    visited.add(ov.index)
                    stack.append(ov)
        xs = [c.co.x for c in comp]; ys = [c.co.y for c in comp]; zs = [c.co.z for c in comp]
        comps.append({
            "n": len(comp),
            "min": [min(xs), min(ys), min(zs)],
            "max": [max(xs), max(ys), max(zs)],
            "cen": [sum(xs)/len(xs), sum(ys)/len(ys), sum(zs)/len(zs)],
        })
    bm.free()
comps.sort(key=lambda c: -c["n"])
print("COMPONENT_COUNT", len(comps))
for c in comps[:60]:
    print("COMP", json.dumps(c))

# Paw clusters: vertices in lowest 12% of height
zcut = mn.z + (mx.z-mn.z)*0.12
low = [v for v in allv if v.z <= zcut]
print("LOWZ_COUNT", len(low))
# cluster low verts by x/y sign quadrants
for sx in (-1, 1):
    for sy in (-1, 1):
        pts = [v for v in low if (v.x*sx >= 0) and (v.y*sy >= 0)]
        if len(pts) > 20:
            print("PAW_Q", sx, sy, len(pts), json.dumps([sum(p.x for p in pts)/len(pts), sum(p.y for p in pts)/len(pts), sum(p.z for p in pts)/len(pts)]))
