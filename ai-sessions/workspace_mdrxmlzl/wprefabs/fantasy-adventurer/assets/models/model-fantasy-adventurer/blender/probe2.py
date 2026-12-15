import bpy, json
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=r"C:\Users\Administrator\AppData\Roaming\AI World Creator\projects\project_s57syoic\ai-sessions\workspace_mdrxmlzl\wprefabs\fantasy-adventurer\assets\models\model-fantasy-adventurer\blender\rigged.glb")
for ob in bpy.data.objects:
    print("OBJ " + json.dumps({
        "name": ob.name, "type": ob.type, "parent": ob.parent.name if ob.parent else None,
        "parent_type": ob.parent_type,
        "modifiers": [(m.name, m.type, getattr(m, "object", None).name if getattr(m, "object", None) else None) for m in ob.modifiers],
        "vertex_groups": [g.name for g in ob.vertex_groups][:8] if ob.type == "MESH" else None,
        "vg_count": len(ob.vertex_groups) if ob.type == "MESH" else None,
    }, ensure_ascii=False))
