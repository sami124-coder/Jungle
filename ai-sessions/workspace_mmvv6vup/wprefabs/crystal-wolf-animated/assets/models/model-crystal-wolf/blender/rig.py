import bpy, bmesh, json, math, sys
from mathutils import Vector, Matrix

def get_args():
    argv = sys.argv
    args = argv[argv.index('--') + 1:] if '--' in argv else []
    out = {}
    i = 0
    while i < len(args):
        if args[i].startswith('--'):
            out[args[i][2:]] = args[i + 1]
            i += 2
        else:
            i += 1
    return out

ARGS = get_args()
SOURCE = ARGS['source']
OUTPUT = ARGS['output']
BLEND = ARGS.get('blend')

# ---------------- Clean scene ----------------
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for block in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.armatures):
    for item in list(block):
        if item.users == 0:
            block.remove(item)

bpy.ops.import_scene.gltf(filepath=SOURCE)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
assert len(meshes) == 1, f"expected single mesh, got {len(meshes)}"
mesh_obj = meshes[0]
bpy.ops.object.select_all(action='DESELECT')
mesh_obj.select_set(True)
bpy.context.view_layer.objects.active = mesh_obj
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
mesh_obj.name = 'CrystalWolfMesh'

# ---------------- Skeleton definition (Blender space, Z up, -Y = forward) ----------------
# All positions measured/estimated from the actual mesh analysis.
BONES = [
    # name, head, tail, parent, connect
    ('root',        (0, 0.00, 0.00), (0, 0.00, 0.10), None, False),
    ('pelvis',      (0, 0.28, 0.55), (0, 0.08, 0.56), 'root', False),
    ('spine_01',    (0, 0.08, 0.56), (0, -0.12, 0.57), 'pelvis', True),
    ('spine_02',    (0, -0.12, 0.57), (0, -0.32, 0.58), 'spine_01', True),
    ('chest',       (0, -0.32, 0.58), (0, -0.46, 0.62), 'spine_02', True),
    ('neck',        (0, -0.46, 0.62), (0, -0.64, 0.67), 'chest', True),
    ('head',        (0, -0.64, 0.67), (0, -0.86, 0.70), 'neck', True),
    ('jaw',         (0, -0.70, 0.665), (0, -0.92, 0.625), 'head', False),
    ('ear.L',       (0.13, -0.74, 0.82), (0.16, -0.78, 0.93), 'head', False),
    ('ear.R',       (-0.13, -0.74, 0.82), (-0.16, -0.78, 0.93), 'head', False),
    ('tail_01',     (0, 0.40, 0.60), (0, 0.58, 0.62), 'pelvis', False),
    ('tail_02',     (0, 0.58, 0.62), (0, 0.74, 0.62), 'tail_01', True),
    ('tail_03',     (0, 0.74, 0.62), (0, 0.88, 0.62), 'tail_02', True),
    ('tail_04',     (0, 0.88, 0.62), (0, 0.95, 0.63), 'tail_03', True),

    ('front_upper_leg.L', (0.16, -0.42, 0.53), (0.20, -0.47, 0.31), 'chest', False),
    ('front_lower_leg.L', (0.20, -0.47, 0.31), (0.21, -0.545, 0.12), 'front_upper_leg.L', True),
    ('front_paw.L',       (0.21, -0.545, 0.12), (0.20, -0.585, 0.035), 'front_lower_leg.L', True),
    ('front_upper_leg.R', (-0.16, -0.42, 0.53), (-0.20, -0.47, 0.31), 'chest', False),
    ('front_lower_leg.R', (-0.20, -0.47, 0.31), (-0.21, -0.545, 0.12), 'front_upper_leg.R', True),
    ('front_paw.R',       (-0.21, -0.545, 0.12), (-0.20, -0.585, 0.035), 'front_lower_leg.R', True),

    ('hind_upper_leg.L', (0.15, 0.27, 0.53), (0.20, 0.32, 0.30), 'pelvis', False),
    ('hind_lower_leg.L', (0.20, 0.32, 0.30), (0.22, 0.24, 0.12), 'hind_upper_leg.L', True),
    ('hind_paw.L',       (0.22, 0.24, 0.12), (0.225, 0.19, 0.035), 'hind_lower_leg.L', True),
    ('hind_upper_leg.R', (-0.15, 0.27, 0.53), (-0.20, 0.32, 0.30), 'pelvis', False),
    ('hind_lower_leg.R', (-0.20, 0.32, 0.30), (-0.22, 0.24, 0.12), 'hind_upper_leg.R', True),
    ('hind_paw.R',       (-0.22, 0.24, 0.12), (-0.225, 0.19, 0.035), 'hind_lower_leg.R', True),
]

arm_data = bpy.data.armatures.new('CrystalWolfRig')
arm_obj = bpy.data.objects.new('CrystalWolfRig', arm_data)
bpy.context.scene.collection.objects.link(arm_obj)
bpy.context.view_layer.objects.active = arm_obj
arm_obj.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
eb = arm_data.edit_bones
for name, head, tail, parent, connect in BONES:
    b = eb.new(name)
    b.head = Vector(head)
    b.tail = Vector(tail)
    if parent:
        b.parent = eb[parent]
        b.use_connect = connect
    b.use_deform = name != 'root'
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------- Weighting ----------------
DEFORM = [b[0] for b in BONES if b[0] != 'root']
SEGS = {}
for name, head, tail, parent, connect in BONES:
    if name == 'root':
        continue
    SEGS[name] = (Vector(head), Vector(tail))

def smoothstep(e0, e1, x):
    if e0 == e1:
        return 1.0 if x >= e1 else 0.0
    t = (x - e0) / (e1 - e0)
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)

# soft gates per bone to avoid cross-part bleed
def gate(name, p):
    x, y, z = p.x, p.y, p.z
    if name.startswith('front_'):
        side = 1 if name.endswith('.L') else -1
        g = smoothstep(-0.03, 0.05, x * side)
        g *= smoothstep(-0.22, -0.30, y)          # only front half
        g *= 1.0 - smoothstep(0.50, 0.66, z)      # fade above shoulder
        return g
    if name.startswith('hind_'):
        side = 1 if name.endswith('.L') else -1
        g = smoothstep(-0.03, 0.05, x * side)
        g *= smoothstep(0.02, 0.10, y)            # only rear half
        g *= 1.0 - smoothstep(0.50, 0.66, z)
        return g
    if name.startswith('ear'):
        side = 1 if name.endswith('.L') else -1
        g = smoothstep(0.04, 0.10, x * side)
        g *= smoothstep(0.76, 0.82, z)
        g *= 1.0 - smoothstep(-0.60, -0.68, y)    # exclude crystals behind head
        return g
    if name == 'jaw':
        g = smoothstep(-0.66, -0.74, y)
        g *= 1.0 - smoothstep(0.62, 0.70, z)
        return g
    if name == 'head':
        g = smoothstep(-0.56, -0.66, y)
        return g
    if name == 'neck':
        g = smoothstep(-0.36, -0.48, y)
        return g
    if name.startswith('tail'):
        g = smoothstep(0.30, 0.42, y)
        return g
    return 1.0

def dist_to_seg(p, a, b):
    ab = b - a
    denom = ab.length_squared
    if denom < 1e-9:
        return (p - a).length
    t = max(0.0, min(1.0, (p - a).dot(ab) / denom))
    return (p - (a + ab * t)).length

# connected components over mesh vertices
mesh = mesh_obj.data
bm = bmesh.new()
bm.from_mesh(mesh)
bm.verts.ensure_lookup_table()
comp_of = [-1] * len(bm.verts)
comps = []
for v in bm.verts:
    if comp_of[v.index] != -1:
        continue
    idx = len(comps)
    stack = [v]
    comp_of[v.index] = idx
    members = [v.index]
    while stack:
        cur = stack.pop()
        for e in cur.link_edges:
            ov = e.other_vert(cur)
            if comp_of[ov.index] == -1:
                comp_of[ov.index] = idx
                stack.append(ov)
                members.append(ov.index)
    comps.append(members)
bm.free()

coords = [v.co.copy() for v in mesh.vertices]

def nearest_of(p, names):
    best, bd = None, 1e9
    for n in names:
        a, b = SEGS[n]
        d = dist_to_seg(p, a, b)
        if d < bd:
            bd, best = d, n
    return best

SPINE_FOR_CRYSTAL = ['chest', 'spine_02', 'spine_01', 'pelvis', 'tail_01']
crystal_comps = set()
for ci, members in enumerate(comps):
    xs = [coords[i].x for i in members]
    ys = [coords[i].y for i in members]
    zs = [coords[i].z for i in members]
    minz = min(zs)
    cy = sum(ys) / len(ys)
    if minz > 0.76 and -0.58 < cy < 0.18 and (max(xs) - min(xs)) < 0.40:
        crystal_comps.add(ci)

raw = []
for vi, p in enumerate(coords):
    scored = []
    for n in DEFORM:
        g = gate(n, p)
        if g <= 1e-4:
            continue
        a, b = SEGS[n]
        d = dist_to_seg(p, a, b)
        scored.append((g / (d ** 4 + 1e-8), n))
    scored.sort(reverse=True)
    scored = scored[:4]
    if not scored:
        n = nearest_of(p, DEFORM)
        raw.append({n: 1.0})
        continue
    total = sum(w for w, _ in scored)
    raw.append({n: w / total for w, n in scored})

weights = [dict(w) for w in raw]

# component-level stabilization and crystal rigidity
for ci, members in enumerate(comps):
    if ci in crystal_comps:
        cx = sum(coords[i].x for i in members) / len(members)
        cy = sum(coords[i].y for i in members) / len(members)
        cz = sum(coords[i].z for i in members) / len(members)
        bone = nearest_of(Vector((cx, cy, cz)), SPINE_FOR_CRYSTAL)
        for i in members:
            weights[i] = {bone: 1.0}
        continue
    xs = [coords[i].x for i in members]
    ys = [coords[i].y for i in members]
    zs = [coords[i].z for i in members]
    diag = ((max(xs) - min(xs)) ** 2 + (max(ys) - min(ys)) ** 2 + (max(zs) - min(zs)) ** 2) ** 0.5
    if diag < 0.14:
        acc = {}
        for i in members:
            for n, w in weights[i].items():
                acc[n] = acc.get(n, 0.0) + w
        tot = sum(acc.values())
        avg = {n: w / tot for n, w in acc.items()}
        # keep strongest 2 bones for clumps
        top = sorted(avg.items(), key=lambda kv: -kv[1])[:2]
        tot = sum(w for _, w in top)
        avg = {n: w / tot for n, w in top}
        for i in members:
            weights[i] = dict(avg)

# unify weights across coincident vertices (UV/normal seam splits)
crystal_verts = set()
for ci in crystal_comps:
    crystal_verts.update(comps[ci])
pos_groups = {}
for vi, p in enumerate(coords):
    key = (round(p.x, 4), round(p.y, 4), round(p.z, 4))
    pos_groups.setdefault(key, []).append(vi)
for key, members in pos_groups.items():
    if len(members) < 2:
        continue
    free = [i for i in members if i not in crystal_verts]
    if len(free) < 2:
        continue
    acc = {}
    for i in free:
        for n, w in weights[i].items():
            acc[n] = acc.get(n, 0.0) + w
    tot = sum(acc.values())
    avg = {n: w / tot for n, w in acc.items()}
    for i in free:
        weights[i] = dict(avg)
    crystal_members = [i for i in members if i in crystal_verts]
    if len(crystal_members) >= 2:
        cacc = {}
        for i in crystal_members:
            for n, w in weights[i].items():
                cacc[n] = cacc.get(n, 0.0) + w
        ctot = sum(cacc.values())
        cavg = {n: w / ctot for n, w in cacc.items()}
        for i in crystal_members:
            weights[i] = dict(cavg)

# final normalize + top4
for i, w in enumerate(weights):
    top = sorted(w.items(), key=lambda kv: -kv[1])[:4]
    tot = sum(v for _, v in top)
    weights[i] = {n: v / tot for n, v in top if v > 1e-5}

# create groups
groups = {n: mesh_obj.vertex_groups.new(name=n) for n in DEFORM}
for vi, w in enumerate(weights):
    for n, value in w.items():
        groups[n].add([vi], value, 'REPLACE')

mesh_obj.parent = arm_obj
mesh_obj.matrix_parent_inverse = Matrix.Identity(4)
mod = mesh_obj.modifiers.new('Armature', 'ARMATURE')
mod.object = arm_obj
mod.use_vertex_groups = True

# stats
per_bone = {n: 0 for n in DEFORM}
multi = 0
for w in weights:
    for n in w:
        per_bone[n] += 1
    if len(w) > 1:
        multi += 1
print('WEIGHT_STATS', json.dumps({
    'verts': len(weights),
    'multiBoneVerts': multi,
    'crystalComponents': len(crystal_comps),
    'components': len(comps),
    'perBone': per_bone,
}))

# ---------------- Save + export ----------------
bpy.ops.object.select_all(action='DESELECT')
mesh_obj.select_set(True)
arm_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.export_scene.gltf(
    filepath=OUTPUT,
    export_format='GLB',
    use_selection=True,
    export_skins=True,
    export_yup=True,
    export_animations=False,
    export_apply=False,
    export_materials='EXPORT',
    export_texcoords=True,
    export_normals=True,
)

if BLEND:
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
print('RIG_DONE', json.dumps({'output': OUTPUT, 'bones': len(DEFORM)}))
