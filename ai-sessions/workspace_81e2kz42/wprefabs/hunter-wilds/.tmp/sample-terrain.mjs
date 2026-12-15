import fs from "node:fs";

const p = "wprefabs/hunter-wilds/assets/maps/map-hunter-wilds/package/map.glb";
const buf = fs.readFileSync(p);
const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.toString("utf8", 20, 20 + jsonLen));
let off = 20 + jsonLen;
const binLen = buf.readUInt32LE(off);
const binType = buf.toString("ascii", off + 4, off + 8);
const bin = buf.subarray(off + 8, off + 8 + binLen);
const nodes = json.nodes ?? [];
const meshes = json.meshes ?? [];
const accessors = json.accessors ?? [];
const bufferViews = json.bufferViews ?? [];

function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
function trs(n) {
  if (n.matrix) return n.matrix;
  const t = n.translation ?? [0, 0, 0], q = n.rotation ?? [0, 0, 0, 1], s = n.scale ?? [1, 1, 1];
  const [x, y, z, w] = q; const x2 = x + x, y2 = y + y, z2 = z + z; const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  return [(1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0, (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0, (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0, t[0], t[1], t[2], 1];
}
function xf(m, pnt) { return [m[0] * pnt[0] + m[4] * pnt[1] + m[8] * pnt[2] + m[12], m[1] * pnt[0] + m[5] * pnt[1] + m[9] * pnt[2] + m[13], m[2] * pnt[0] + m[6] * pnt[1] + m[10] * pnt[2] + m[14]]; }

function readAccessor(idx) {
  const a = accessors[idx];
  const bv = bufferViews[a.bufferView];
  const base = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const n = a.count;
  const type = a.type;
  const comps = type === "SCALAR" ? 1 : type === "VEC2" ? 2 : type === "VEC3" ? 3 : type === "VEC4" ? 4 : 1;
  const out = new Float32Array(n * comps);
  const stride = bv.byteStride ?? comps * 4;
  for (let i = 0; i < n; i++) for (let c = 0; c < comps; c++) out[i * comps + c] = bin.readFloatLE(base + i * stride + c * 4);
  return out;
}

let terrainPrim = null;
let terrainMatrix = null;
function walk(i, parent) {
  const n = nodes[i];
  const m = mul(parent, trs(n));
  if (n.mesh !== undefined && (n.name === "terrain" || n.name === "tree-trunks" || n.name === "rock-formations")) {
    for (const prim of meshes[n.mesh].primitives) {
      const pos = readAccessor(prim.attributes.POSITION);
      const idxAcc = prim.indices !== undefined ? readAccessor(prim.indices) : null;
      const count = idxAcc ? idxAcc.length : pos.length / 3;
      const world = new Float32Array(pos.length);
      for (let k = 0; k < pos.length; k += 3) { const w = xf(m, [pos[k], pos[k + 1], pos[k + 2]]); world[k] = w[0]; world[k + 1] = w[1]; world[k + 2] = w[2]; }
      if (n.name === "terrain") { terrainPrim = { world, idxAcc, count }; terrainMatrix = m; }
      else {
        let ymin = Infinity, ymax = -Infinity;
        for (let k = 1; k < world.length; k += 3) { ymin = Math.min(ymin, world[k]); ymax = Math.max(ymax, world[k]); }
        console.log(n.name, "verts", world.length / 3, "y", ymin.toFixed(2), ymax.toFixed(2));
      }
    }
  }
  for (const c of n.children ?? []) walk(c, m);
}
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
for (const s of json.scenes[json.scene ?? 0].nodes) walk(s, I);

function sampleHeight(x, z) {
  const { world, idxAcc, count } = terrainPrim;
  let best = -Infinity;
  for (let t = 0; t < count; t += 3) {
    const i0 = idxAcc ? idxAcc[t] : t, i1 = idxAcc ? idxAcc[t + 1] : t + 1, i2 = idxAcc ? idxAcc[t + 2] : t + 2;
    const ax = world[i0 * 3], ay = world[i0 * 3 + 1], az = world[i0 * 3 + 2];
    const bx = world[i1 * 3], by = world[i1 * 3 + 1], bz = world[i1 * 3 + 2];
    const cx = world[i2 * 3], cy = world[i2 * 3 + 1], cz = world[i2 * 3 + 2];
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-9) continue;
    const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
    const l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    const l3 = 1 - l1 - l2;
    if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) {
      const y = l1 * ay + l2 * by + l3 * cy;
      if (y > best) best = y;
    }
  }
  return best;
}

const pts = [[0, 0], [0, 2], [2, 0], [-2, 0], [0, -2], [0, 55], [5, 45], [18, 57], [10, 10], [-10, -10], [30, 30], [-30, 30], [0, 60]];
for (const [x, z] of pts) {
  const h = sampleHeight(x, z);
  console.log(`terrainHeight(${x},${z}) = ${h.toFixed(3)}`);
}
let ymin = Infinity, ymax = -Infinity;
for (let k = 1; k < terrainPrim.world.length; k += 3) { ymin = Math.min(ymin, terrainPrim.world[k]); ymax = Math.max(ymax, terrainPrim.world[k]); }
console.log("terrain vertices", terrainPrim.world.length / 3, "y range", ymin.toFixed(2), ymax.toFixed(2), "tri count", terrainPrim.count / 3);
console.log("terrain matrix", JSON.stringify(terrainMatrix));
