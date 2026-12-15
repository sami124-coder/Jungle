const H = require('./helpers.js');
const UE = H.UE;
const mask = ~(1 << 8);

const step = 0.1;
const x0 = -3.2, x1 = 3.2, z0 = -3.9, z1 = 5.0;
const nx = Math.round((x1 - x0) / step) + 1;
const nz = Math.round((z1 - z0) / step) + 1;
const grid = new Array(nx * nz).fill(null);
for (let iz = 0; iz < nz; iz++) {
  const z = z1 - iz * step;
  for (let ix = 0; ix < nx; ix++) {
    const x = x0 + ix * step;
    const hits = UE.Physics.RaycastAll(new UE.Vector3(x, 10, z), new UE.Vector3(0, -1, 0), 12, mask);
    let best = null;
    for (let i = 0; i < hits.Length; i++) {
      const hh = hits.get_Item(i);
      if (hh.collider.gameObject.name.startsWith('Preview')) continue;
      if (best == null || hh.point.y > best) best = hh.point.y;
    }
    grid[iz * nx + ix] = best == null ? 0 : best;
  }
}

function h(ix, iz) {
  if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) return null;
  return grid[iz * nx + ix];
}

// BFS from the ground in front of the A flight
const startIx = Math.round((1.93 - x0) / step), startIz = Math.round((5.0 - z1) / -step);
const visited = new Uint8Array(nx * nz);
const prev = new Int32Array(nx * nz).fill(-1);
const queue = [];
const si = startIz * nx + startIx;
visited[si] = 1;
queue.push(si);
const goal = [];
let qi = 0;
while (qi < queue.length) {
  const cur = queue[qi++];
  const ix = cur % nx, iz = Math.floor(cur / nx);
  const ch = grid[cur];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const jx = ix + dx, jz = iz + dz;
    const nIdx = jz * nx + jx;
    if (jx < 0 || jz < 0 || jx >= nx || jz >= nz || visited[nIdx]) continue;
    const nh = grid[nIdx];
    if (nh == null || ch == null) continue;
    const dh = nh - ch;
    if (dh > 0.28 || dh < -0.6) continue;
    visited[nIdx] = 1;
    prev[nIdx] = cur;
    queue.push(nIdx);
    if (nh > 3.2) goal.push({ x: H.round3(x0 + jx * step), z: H.round3(z1 - jz * step), y: H.round3(nh) });
  }
}
// summarize reachable height coverage
let reachMax = 0, reachMaxAt = null;
for (let i = 0; i < grid.length; i++) {
  if (visited[i] && grid[i] != null && grid[i] > reachMax) { reachMax = grid[i]; reachMaxAt = { x: H.round3(x0 + (i % nx) * step), z: H.round3(z1 - Math.floor(i / nx) * step) }; }
}
// print a coarse map of reachability
const rows = [];
for (let iz = 0; iz < nz; iz += 4) {
  let line = '';
  for (let ix = 0; ix < nx; ix += 2) {
    const i = iz * nx + ix;
    line += visited[i] ? 'R' : (grid[i] == null ? '.' : '#');
  }
  rows.push({ z: H.round3(z1 - iz * step), line });
}
const path = [];
if (goal.length > 0) {
  let cur = Math.round((goal[goal.length - 1].x - x0) / step) + (Math.round((z1 - goal[goal.length - 1].z) / step)) * nx;
  // recompute index from goal coords
  cur = (Math.round((z1 - goal[goal.length - 1].z) / step)) * nx + Math.round((goal[goal.length - 1].x - x0) / step);
  let guard = 0;
  while (cur >= 0 && guard++ < 5000) {
    path.push({ x: H.round3(x0 + (cur % nx) * step), z: H.round3(z1 - Math.floor(cur / nx) * step), y: H.round3(grid[cur]) });
    const p = prev[cur];
    if (p === cur || p < 0) break;
    cur = p;
  }
  path.reverse();
}
return { nx, nz, reachMax, reachMaxAt, goalCount: goal.length, goal: goal.slice(0, 8), map: rows, pathLength: path.length, pathStart: path.slice(0, 6), pathEnd: path.slice(-6) };
