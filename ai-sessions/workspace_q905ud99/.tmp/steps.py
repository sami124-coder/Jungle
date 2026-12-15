import json, struct, sys, math
from collections import defaultdict

def load(path):
    d = open(path, 'rb').read()
    magic, ver, length = struct.unpack_from('<III', d, 0)
    off = 12
    chunks = []
    while off < length:
        clen, ctype = struct.unpack_from('<II', d, off)
        off += 8
        chunks.append((ctype, d[off:off+clen]))
        off += clen
    j = json.loads(chunks[0][1].decode('utf-8'))
    bin_ = b''
    for ctype, c in chunks:
        if ctype == 0x004E4942:
            bin_ = c
    return j, bin_

CT = {5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def read_accessor(j, b, idx):
    a = j['accessors'][idx]
    bv = j['bufferViews'][a['bufferView']]
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    fmt, size = CT[a['componentType']]
    n = NC[a['type']]
    stride = bv.get('byteStride') or (size * n)
    out = []
    for i in range(a['count']):
        o = start + i * stride
        out.append(struct.unpack_from('<' + fmt * n, b, o))
    return out

j, b = load(sys.argv[1])
# up-facing faces per mesh, with y and footprint info
faces = []
for mi, m in enumerate(j['meshes']):
    for prim in m['primitives']:
        pos = read_accessor(j, b, prim['attributes']['POSITION'])
        if 'indices' in prim:
            idx = [v[0] for v in read_accessor(j, b, prim['indices'])]
        else:
            idx = list(range(len(pos)))
        for t in range(0, len(idx) - 2, 3):
            a, bb, c = idx[t], idx[t+1], idx[t+2]
            pa, pb, pc = pos[a], pos[bb], pos[c]
            u = [pb[i]-pa[i] for i in range(3)]
            v = [pc[i]-pa[i] for i in range(3)]
            nx = u[1]*v[2]-u[2]*v[1]
            ny = u[2]*v[0]-u[0]*v[2]
            nz = u[0]*v[1]-u[1]*v[0]
            L = math.sqrt(nx*nx+ny*ny+nz*nz)
            if L < 1e-9:
                continue
            ny /= L
            area = L/2
            if ny > 0.9 and area > 0.02:
                cy = (pa[1]+pb[1]+pc[1])/3
                cx = (pa[0]+pb[0]+pc[0])/3
                cz = (pa[2]+pb[2]+pc[2])/3
                faces.append((mi, cy, cx, cz, area))

# aggregate by rounded y
agg = defaultdict(lambda: [0.0, 1e9, -1e9, 1e9, -1e9, 1e9, -1e9])
for mi, cy, cx, cz, area in faces:
    k = round(cy*20)/20
    a = agg[k]
    a[0] += area
    a[1] = min(a[1], cx); a[2] = max(a[2], cx)
    a[3] = min(a[3], cz); a[4] = max(a[4], cz)
print('up-facing surface bands (y, totalArea, x-range, z-range):')
for k in sorted(agg):
    a = agg[k]
    if a[0] < 0.4:
        continue
    print(f'  y={k:5.2f} area={a[0]:7.2f}  x[{a[1]:6.2f},{a[2]:6.2f}] z[{a[3]:6.2f},{a[4]:6.2f}]')
