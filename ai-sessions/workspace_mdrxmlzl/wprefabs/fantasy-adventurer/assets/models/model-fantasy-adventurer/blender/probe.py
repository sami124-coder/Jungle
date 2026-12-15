import bpy, sys, json

# 仅探测导入后的对象与坐标，不做任何修改
path = r"C:\Users\Administrator\AppData\Roaming\AI World Creator\projects\project_s57syoic\ai-sessions\workspace_mdrxmlzl\wprefabs\fantasy-adventurer\assets\models\model-fantasy-adventurer\blender\source.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=path)

info = []
for ob in bpy.data.objects:
    entry = {
        "name": ob.name,
        "type": ob.type,
        "parent": ob.parent.name if ob.parent else None,
        "location": list(ob.location),
        "rotation_euler": [round(v, 4) for v in ob.rotation_euler],
        "scale": list(ob.scale),
        "matrix_world": [round(v, 4) for row in ob.matrix_world for v in row],
    }
    if ob.type == 'MESH':
        entry["vertices"] = len(ob.data.vertices)
        entry["materials"] = [m.name if m else None for m in ob.data.materials]
        entry["uv_layers"] = [l.name for l in ob.data.uv_layers]
        # 世界坐标包围盒
        import mathutils
        ws = [ob.matrix_world @ v.co for v in ob.data.vertices]
        entry["world_min"] = [round(min(v[i] for v in ws), 4) for i in range(3)]
        entry["world_max"] = [round(max(v[i] for v in ws), 4) for i in range(3)]
    info.append(entry)
print("PROBE_JSON_START")
print(json.dumps(info, ensure_ascii=False, indent=1))
print("PROBE_JSON_END")
