# -*- coding: utf-8 -*-
"""æ£€æŸ¥å½“å‰éª¨æž¶ã€æƒé‡åˆ†å¸ƒä¸Žæ‰‹è‡‚/èƒŒéƒ¨å‡ ä½•åˆ†å—ã€‚

ç”¨æ³•ï¼š
blender --background --factory-startup --disable-autoexec --python dump_rig.py -- --source model.glb
"""

import bpy
import json
import sys
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
source = argv[argv.index("--source") + 1] if "--source" in argv else None

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [ob for ob in bpy.data.objects if ob.type == "MESH"]
mesh = max(meshes, key=lambda ob: len(ob.data.vertices))
arm = next(ob for ob in bpy.data.objects if ob.type == "ARMATURE")
print("[dump] mesh=%s verts=%d groups=%d bones=%d" % (
    mesh.name, len(mesh.data.vertices), len(mesh.vertex_groups), len(arm.data.bones)))


def to_model(v):
    # Blender ä¸–ç•Œ (x, -z, y) -> æ¨¡åž‹ (x, y, z)
    return Vector((v.x, v.z, -v.y))


# éª¨éª¼å±‚çº§
print("[dump] ---- bones ----")
for bone in arm.data.bones:
    h = to_model(bone.head_local)
    t = to_model(bone.tail_local)
    print("[dump] BONE %-14s parent=%-12s head=(%.3f,%.3f,%.3f) tail=(%.3f,%.3f,%.3f)" % (
        bone.name, bone.parent.name if bone.parent else "-", h.x, h.y, h.z, t.x, t.y, t.z))

# æƒé‡ç»„ç»Ÿè®¡
gidx_to_name = {g.index: g.name for g in mesh.vertex_groups}
stats = {g.name: {"count": 0, "weight": 0.0, "min": [9, 9, 9], "max": [-9, -9, -9]} for g in mesh.vertex_groups}
for v in mesh.data.vertices:
    p = to_model(v.co)
    for g in v.groups:
        name = gidx_to_name.get(g.group)
        if name is None or g.weight <= 0.02:
            continue
        s = stats[name]
        s["count"] += 1
        s["weight"] += g.weight
        for i, val in enumerate((p.x, p.y, p.z)):
            s["min"][i] = min(s["min"][i], val)
            s["max"][i] = max(s["max"][i], val)

print("[dump] ---- groups ----")
for name in sorted(stats):
    s = stats[name]
    if s["count"] == 0:
        print("[dump] GROUP %-14s empty" % name)
        continue
    print("[dump] GROUP %-14s n=%4d w=%.1f x[%.3f,%.3f] y[%.3f,%.3f] z[%.3f,%.3f]" % (
        name, s["count"], s["weight"], s["min"][0], s["max"][0], s["min"][1], s["max"][1], s["min"][2], s["max"][2]))

# è¿žé€šå—
parent = list(range(len(mesh.data.vertices)))


def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i


for e in mesh.data.edges:
    a, b = e.vertices
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[rb] = ra

comps = {}
for v in mesh.data.vertices:
    comps.setdefault(find(v.index), []).append(v.index)

# æ¯ä¸ªé¡¶ç‚¹çš„ä¸»å¯¼éª¨
dom = [None] * len(mesh.data.vertices)
for v in mesh.data.vertices:
    best = None
    for g in v.groups:
        if best is None or g.weight > best[1]:
            best = (gidx_to_name.get(g.group), g.weight)
    dom[v.index] = best[0] if best else None

print("[dump] ---- components=%d ----" % len(comps))
rows = []
for root, idxs in comps.items():
    xs, ys, zs = [], [], []
    for i in idxs:
        p = to_model(mesh.data.vertices[i].co)
        xs.append(p.x)
        ys.append(p.y)
        zs.append(p.z)
    cnt = {}
    for i in idxs:
        cnt[dom[i]] = cnt.get(dom[i], 0) + 1
    top = sorted(cnt.items(), key=lambda kv: -kv[1])[:3]
    rows.append({
        "n": len(idxs),
        "x": (min(xs), max(xs)),
        "y": (min(ys), max(ys)),
        "z": (min(zs), max(zs)),
        "top": top,
    })

rows.sort(key=lambda r: -r["n"])
for r in rows:
    if not (r["z"][0] < -0.05 or r["x"][0] < -0.24 or r["x"][1] > 0.24):
        continue
    print("[dump] COMP n=%4d x[%.3f,%.3f] y[%.3f,%.3f] z[%.3f,%.3f] top=%s" % (
        r["n"], r["x"][0], r["x"][1], r["y"][0], r["y"][1], r["z"][0], r["z"][1],
        ",".join("%s:%.2f" % (n or "?", c / r["n"]) for n, c in r["top"])))

# æ‰‹è‡‚ä¸Žèº¯å¹²çš„æœ€è¿‘è·ç¦»ï¼ˆæŒ‰ä¸»å¯¼éª¨åˆ†ç»„ï¼‰
arm_ids = [i for i, d in enumerate(dom) if d and (d.startswith(("UpperArm", "LowerArm", "Hand", "Finger")))]
torso_ids = [i for i, d in enumerate(dom) if d in ("Hips", "Spine", "Chest", "Neck")]
arm_pts = [to_model(mesh.data.vertices[i].co) for i in arm_ids]
torso_pts = [to_model(mesh.data.vertices[i].co) for i in torso_ids]
print("[dump] armVerts=%d torsoVerts=%d" % (len(arm_pts), len(torso_pts)))
for side in (1, -1):
    sel = [p for p in arm_pts if p.x * side > 0.10 and 0.75 < p.y < 1.30]
    tor = [p for p in torso_pts if p.x * side > 0.0 and 0.75 < p.y < 1.30]
    if not sel or not tor:
        continue
    best = 9.0
    for p in sel:
        for q in tor:
            d = (p - q).length
            if d < best:
                best = d
    print("[dump] side=%s arm-torso min dist=%.4f (n=%d)" % ("R" if side > 0 else "L", best, len(sel)))

print("DUMP_DONE")
