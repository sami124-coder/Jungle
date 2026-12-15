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

j, b = load(sys.argv[1])
print('meshes', len(j.get('meshes', [])), 'nodes', len(j.get('nodes', [])), 'materials', len(j.get('materials', [])))
mn = [1e9]*3
mx = [-1e9]*3
for m in j['meshes']:
    for prim in m['primitives']:
        ai = prim['attributes'].get('POSITION')
        if ai is None:
            continue
        a = j['accessors'][ai]
        if 'min' in a:
            for i in range(3):
                mn[i] = min(mn[i], a['min'][i])
                mx[i] = max(mx[i], a['max'][i])
print('bbox min', [round(v, 3) for v in mn])
print('bbox max', [round(v, 3) for v in mx])
print('size', [round(mx[i]-mn[i], 3) for i in range(3)])
for i, n in enumerate(j['nodes']):
    print(i, n.get('name'), 'T', n.get('translation'), 'R', n.get('rotation'), 'S', n.get('scale'), 'mesh', n.get('mesh'), 'children', n.get('children'))
