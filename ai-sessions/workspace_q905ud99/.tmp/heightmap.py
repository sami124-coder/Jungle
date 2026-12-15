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
            tris.append((pos[idx[t]], pos[idx[t+1]], pos[idx[t+2]]))

res = 0.15
xmin, xmax, zmin, zmax = -3.0, 3.0, -4.0, 4.8
nx = int((xmax-xmin)/res)+1
nz = int((zmax-zmin)/res)+1
grid = [[None]*nx for _ in range(nz)]

def tri_at_y(p0, p1, p2, x, z):
    # barycentric test in XZ
    d = (p1[2]-p2[2])*(p0[0]-p2[0]) + (p2[0]-p1[0])*(p0[2]-p2[2])
    if abs(d) < 1e-12:
        return None
    a = ((p1[2]-p2[2])*(x-p2[0]) + (p2[0]-p1[0])*(z-p2[2]))/d
    bb = ((p2[2]-p0[2])*(x-p2[0]) + (p0[0]-p2[0])*(z-p2[2]))/d
    c = 1-a-bb
    if a < -0.001 or bb < -0.001 or c < -0.001:
        return None
    return a*p0[1]+bb*p1[1]+c*p2[1]

for iz in range(nz):
    z = zmin + iz*res
    for ix in range(nx):
        x = xmin + ix*res
        best = None
        for p0, p1, p2 in tris:
            y = tri_at_y(p0, p1, p2, x, z)
            if y is not None and (best is None or y > best):
                best = y
        grid[iz][ix] = best

chars = ' .:-=+*#%@'
print('Top-down max surface height map (rows: z from -4.0 up to 4.8), res 0.15m')
print('     ' + ''.join(f'{xmin+ix*res:5.1f}'[0] for ix in range(nx)))
for iz in range(nz-1, -1, -1):
    z = zmin + iz*res
    row = ''
    for ix in range(nx):
        v = grid[iz][ix]
        if v is None:
            row += ' '
        else:
            row += chars[min(9, max(0, int(v/4.8*9)))]
    print(f'z={z:5.2f} |{row}|')
