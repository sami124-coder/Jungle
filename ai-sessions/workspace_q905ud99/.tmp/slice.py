import json, struct, sys, math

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
    return [struct.unpack_from('<' + fmt * n, b, start + i * stride) for i in range(a['count'])]

j, b = load(sys.argv[1])
tris = []
for mi, m in enumerate(j['meshes']):
    for prim in m['primitives']:
        pos = read_accessor(j, b, prim['attributes']['POSITION'])
        idx = [v[0] for v in read_accessor(j, b, prim['indices'])] if 'indices' in prim else list(range(len(pos)))
        for t in range(0, len(idx) - 2, 3):
            tris.append((mi, pos[idx[t]], pos[idx[t+1]], pos[idx[t+2]]))

def hits_at(x, z):
    out = []
    for mi, p0, p1, p2 in tris:
        d = (p1[2]-p2[2])*(p0[0]-p2[0]) + (p2[0]-p1[0])*(p0[2]-p2[2])
        if abs(d) < 1e-12:
            continue
        a = ((p1[2]-p2[2])*(x-p2[0]) + (p2[0]-p1[0])*(z-p2[2]))/d
        bb = ((p2[2]-p0[2])*(x-p2[0]) + (p0[0]-p2[0])*(z-p2[2]))/d
        c = 1-a-bb
        if a < -0.001 or bb < -0.001 or c < -0.001:
            continue
        y = a*p0[1]+bb*p1[1]+c*p2[1]
        out.append((round(y, 3), mi))
    out.sort()
    # dedupe close values
    ded = []
    for y, mi in out:
        if not ded or abs(y - ded[-1][0]) > 0.02:
            ded.append((y, mi))
    return ded

for x in [0.0, 0.8]:
    print(f'=== vertical slice at x={x} : surfaces (y) along z ===')
    for i in range(0, 150):
        z = 4.7 - i*0.05
        h = hits_at(x, z)
        if not h:
            print(f' z={z:5.2f}  (none)')
            continue
        print(f' z={z:5.2f}  ' + '  '.join(f'{y:.2f}(m{mi})' for y, mi in h[:6]))
