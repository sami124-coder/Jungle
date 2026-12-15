import json, struct, sys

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
allv = []
for mi, m in enumerate(j['meshes']):
    for prim in m['primitives']:
        pos = read_accessor(j, b, prim['attributes']['POSITION'])
        allv.append((mi, pos))
        a = j['accessors'][prim['attributes']['POSITION']]
        print('mesh', mi, 'count', len(pos), 'min', [round(v, 2) for v in a['min']], 'max', [round(v, 2) for v in a['max']])

# gather structure-ish geometry (all): look at top surface height vs z for center x band
pts = []
for mi, pos in allv:
    for p in pos:
        pts.append(p)
print('total verts', len(pts))
xs = sorted(p[0] for p in pts)
ys = sorted(p[1] for p in pts)
zs = sorted(p[2] for p in pts)
def q(arr, f):
    return arr[int(f * (len(arr) - 1))]
print('x p1/p50/p99', round(q(xs, .01), 2), round(q(xs, .5), 2), round(q(xs, .99), 2))
print('y p1/p50/p99', round(q(ys, .01), 2), round(q(ys, .5), 2), round(q(ys, .99), 2))
print('z p1/p50/p99', round(q(zs, .01), 2), round(q(zs, .5), 2), round(q(zs, .99), 2))

# height profile: for each z bucket, max y among points with |x| < 1.2 (walkable middle)
buckets = {}
for p in pts:
    if abs(p[0]) > 1.2:
        continue
    zb = round(p[2] * 2) / 2
    buckets[zb] = max(buckets.get(zb, -9), p[1])
print('center walkway max-y profile (z -> topY):')
for zb in sorted(buckets):
    print(f'  z={zb:6.1f}  topY={buckets[zb]:6.2f}')
