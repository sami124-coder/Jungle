// Shared helpers for forest-walk movement/collision checks.
const UE = CS.UnityEngine;

function actor() {
  const a = CS.DouyinActorService.GetLocalActor();
  if (a == null) throw new Error('local actor missing');
  return a;
}

function v3(x, y, z) {
  return new UE.Vector3(x, y, z);
}

function round(n, digits) {
  const f = Math.pow(10, digits === undefined ? 2 : digits);
  return Math.round(n * f) / f;
}

function posOf(a) {
  const p = a.position;
  return { x: round(p.x, 3), y: round(p.y, 3), z: round(p.z, 3) };
}

function readState() {
  const a = actor();
  const p = a.position;
  const fwd = a.gameObject.transform.forward;
  return {
    frame: UE.Time.frameCount,
    time: round(UE.Time.time, 3),
    pos: { x: round(p.x, 3), y: round(p.y, 3), z: round(p.z, 3) },
    grounded: a.IsGrounded(),
    canMove: a.CanMove(),
    speed: round(a.speed, 3),
    facing: { x: round(fwd.x, 2), y: round(fwd.y, 2), z: round(fwd.z, 2) },
  };
}

function cameraInfo() {
  const cam = UE.Camera.main;
  if (cam == null) return null;
  const f = cam.transform.forward;
  return { forward: { x: round(f.x, 2), y: round(f.y, 2), z: round(f.z, 2) }, pos: { x: round(cam.transform.position.x, 2), y: round(cam.transform.position.y, 2), z: round(cam.transform.position.z, 2) } };
}

// Highest walkable ground hit under (x,z) restricted to the forest terrain.
function terrainY(x, z, fromY) {
  const start = v3(x, fromY === undefined ? 60 : fromY, z);
  const hits = UE.Physics.RaycastAll(new UE.Ray(start, v3(0, -1, 0)), 120);
  let best = null;
  for (let i = 0; i < hits.Length; i++) {
    const h = hits.get_Item(i);
    if (h.collider.transform.name !== 'Terrain') continue;
    if (best === null || h.point.y > best) best = h.point.y;
  }
  return best;
}

function collidersNamed(predicate) {
  const cols = UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider));
  const out = [];
  for (let i = 0; i < cols.Length; i++) {
    const c = cols.get_Item(i);
    if (!predicate(c)) continue;
    const b = c.bounds;
    out.push({
      name: c.transform.name,
      path: pathOf(c.transform),
      type: c.GetType().Name,
      isTrigger: c.isTrigger,
      layer: c.gameObject.layer,
      center: { x: round(b.center.x), y: round(b.center.y), z: round(b.center.z) },
      size: { x: round(b.size.x), y: round(b.size.y), z: round(b.size.z) },
    });
  }
  return out;
}

function pathOf(t, depth) {
  let node = t;
  let out = node.name;
  let guard = 0;
  while (node.parent != null && guard < (depth === undefined ? 8 : depth)) {
    node = node.parent;
    out = node.name + '/' + out;
    guard++;
  }
  return out;
}

function colliderByName(name) {
  const rows = collidersNamed((c) => c.transform.name === name);
  return rows.length ? rows[0] : null;
}

function playerColliders() {
  return collidersNamed((c) => /Player/.test(c.transform.name));
}

async function sample(count, fn, stride) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(fn ? fn(i) : readState());
    await awaitFrames(stride === undefined ? 1 : stride);
  }
  return out;
}

// Continuous travel using the platform actuator (same channel as the virtual joystick).
async function travelTo(target, options) {
  const opts = options || {};
  const maxFrames = opts.maxFrames || 260;
  const tolerance = opts.tolerance === undefined ? 0.4 : opts.tolerance;
  const scale = opts.scale === undefined ? 0.32 : opts.scale;
  const a = actor();
  const start = posOf(a);
  const samples = [];
  let reached = false;
  let stalledFrames = 0;
  let lastDist = Infinity;
  let progress = 0;
  try {
    for (let i = 0; i < maxFrames; i++) {
      const p = a.position;
      const dx = target.x - p.x;
      const dz = target.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= tolerance) {
        reached = true;
        break;
      }
      if (dist < lastDist - 0.02) {
        progress += lastDist - dist;
        lastDist = dist;
        stalledFrames = 0;
      } else {
        stalledFrames++;
      }
      a.MoveContinuously(new UE.Vector2((dx / dist) * scale, (dz / dist) * scale));
      if (i % 2 === 0) samples.push({ frame: UE.Time.frameCount, x: round(p.x), y: round(p.y, 3), z: round(p.z), dist: round(dist), grounded: a.IsGrounded() });
      if (stalledFrames > (opts.stallFrames || 45)) break;
      await awaitFrames(1);
    }
  } finally {
    a.StopMove();
  }
  const end = posOf(a);
  return { reached, target, start, end, remaining: round(Math.hypot(target.x - end.x, target.z - end.z)), progress: round(progress), samples };
}

async function trial(durationFrames, action) {
  // action: async () => { input... } executed while sampling every frame
  const samples = [];
  const observe = async () => {
    for (let i = 0; i < durationFrames; i++) {
      samples.push(readState());
      await awaitFrames(1);
    }
  };
  const before = readState();
  await Promise.all([observe(), action()]);
  return { before, after: readState(), samples };
}

function displacement(a, b) {
  return {
    dx: round(b.pos.x - a.pos.x, 3),
    dy: round(b.pos.y - a.pos.y, 3),
    dz: round(b.pos.z - a.pos.z, 3),
    horizontal: round(Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z), 3),
  };
}

function setPlayerPosition(x, y, z) {
  const a = actor();
  if (![x, y, z].every((v) => Number.isFinite(v))) throw new Error('invalid teleport target');
  a.StopMove();
  a.position = v3(x, y, z);
  return posOf(a);
}

// Fire a horizontal ray against the map colliders (terrain excluded) from `from` toward `dir`.
function castHorizontal(from, dir, maxDist) {
  const dist = maxDist === undefined ? 6 : maxDist;
  const hits = UE.Physics.RaycastAll(new UE.Ray(v3(from.x, from.y, from.z), v3(dir.x, 0, dir.z).normalized), dist);
  const rows = [];
  for (let i = 0; i < hits.Length; i++) {
    const h = hits.get_Item(i);
    const n = h.collider.transform.name;
    if (n === 'Terrain' || /Player/.test(n) || n === 'PreviewFloor01') continue;
    rows.push({ name: n, path: pathOf(h.collider.transform), distance: round(h.distance), point: { x: round(h.point.x), y: round(h.point.y), z: round(h.point.z) } });
  }
  return rows.sort((a, b) => a.distance - b.distance);
}

module.exports = {
  UE,
  actor,
  v3,
  round,
  posOf,
  readState,
  cameraInfo,
  terrainY,
  collidersNamed,
  colliderByName,
  playerColliders,
  pathOf,
  sample,
  travelTo,
  trial,
  displacement,
  setPlayerPosition,
  castHorizontal,
};
