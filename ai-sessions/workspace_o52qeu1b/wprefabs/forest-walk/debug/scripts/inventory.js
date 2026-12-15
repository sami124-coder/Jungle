// Runtime inventory: all colliders, player controller, terrain/trail relationship.
const h = require('./helpers.js');
const UE = h.UE;

const out = {};

const a = h.actor();
out.actor = {
  isLocal: a.isLocal,
  canMove: a.CanMove(),
  pos: h.posOf(a),
  speed: h.round(a.speed, 3),
  goName: a.gameObject.name,
};

// Components on the player object and children.
const comps = [];
function walk(go, depth) {
  const cs = go.GetComponents(puer.$typeof(UE.Component));
  for (let i = 0; i < cs.Length; i++) {
    const c = cs.get_Item(i);
    comps.push({ obj: go.name, depth, type: c.GetType().Name });
  }
  if (depth >= 3) return;
  for (let i = 0; i < go.transform.childCount; i++) walk(go.transform.GetChild(i).gameObject, depth + 1);
}
walk(a.gameObject, 0);
out.playerComponents = comps;

// Detailed player collider/controller config.
const details = [];
const ccType = puer.$typeof(UE.CharacterController);
const capType = puer.$typeof(UE.CapsuleCollider);
const ccs = a.gameObject.GetComponentsInChildren(ccType, true);
for (let i = 0; i < ccs.Length; i++) {
  const cc = ccs.get_Item(i);
  details.push({
    type: 'CharacterController',
    obj: cc.gameObject.name,
    enabled: cc.enabled,
    radius: h.round(cc.radius, 3),
    height: h.round(cc.height, 3),
    center: { x: h.round(cc.center.x, 3), y: h.round(cc.center.y, 3), z: h.round(cc.center.z, 3) },
    slopeLimit: h.round(cc.slopeLimit, 2),
    stepOffset: h.round(cc.stepOffset, 3),
    skinWidth: h.round(cc.skinWidth, 3),
    minMoveDistance: h.round(cc.minMoveDistance, 4),
    isGrounded: cc.isGrounded,
  });
}
const caps = a.gameObject.GetComponentsInChildren(capType, true);
for (let i = 0; i < caps.Length; i++) {
  const c = caps.get_Item(i);
  details.push({
    type: 'CapsuleCollider',
    obj: c.gameObject.name,
    enabled: c.enabled,
    radius: h.round(c.radius, 3),
    height: h.round(c.height, 3),
    center: { x: h.round(c.center.x, 3), y: h.round(c.center.y, 3), z: h.round(c.center.z, 3) },
    direction: c.direction,
    isTrigger: c.isTrigger,
  });
}
out.playerController = details;

// All colliders in the running scene.
const cols = UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider));
const byName = {};
const rows = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  const n = c.transform.name;
  const b = c.bounds;
  const row = {
    name: n,
    path: h.pathOf(c.transform),
    type: c.GetType().Name,
    enabled: c.enabled,
    isTrigger: c.isTrigger,
    layer: c.gameObject.layer,
    center: { x: h.round(b.center.x), y: h.round(b.center.y), z: h.round(b.center.z) },
    size: { x: h.round(b.size.x), y: h.round(b.size.y), z: h.round(b.size.z) },
  };
  if (/MeshCollider/.test(row.type)) {
    const mc = c;
    const shared = mc.sharedMesh;
    if (shared != null) {
      row.vertexCount = shared.vertexCount;
      row.meshBounds = {
        center: { x: h.round(shared.bounds.center.x, 3), y: h.round(shared.bounds.center.y, 3), z: h.round(shared.bounds.center.z, 3) },
        size: { x: h.round(shared.bounds.size.x, 3), y: h.round(shared.bounds.size.y, 3), z: h.round(shared.bounds.size.z, 3) },
      };
      row.convex = mc.convex;
    }
  }
  rows.push(row);
  byName[n] = (byName[n] || 0) + 1;
}
out.colliderCount = cols.Length;
out.colliderCountByName = byName;

function group(pred) { return rows.filter(pred); }
out.suspicious = {
  rootFlare: group((r) => /RootFlare/.test(r.name)),
  canopy: group((r) => /Canopy/.test(r.name)),
  trail: group((r) => /Trail/.test(r.name)),
  plants: group((r) => /^(Grass|Fern|Bush|Flower|Purple)/.test(r.name)),
  pebbles: group((r) => /Pebble/.test(r.name)),
};
out.terrain = group((r) => r.name === 'Terrain').map((r) => ({ type: r.type, center: r.center, size: r.size, enabled: r.enabled }));
out.rocks = group((r) => /Rock/.test(r.name)).map((r) => ({ name: r.name, path: r.path, center: r.center, size: r.size, type: r.type }));
out.trunks = group((r) => r.name === 'Trunk').map((r) => ({ path: r.path, center: r.center, size: r.size, type: r.type, meshBounds: r.meshBounds }));

// terrain height at current player position
out.terrainBelow = [];
const rayHits = UE.Physics.RaycastAll(new UE.Ray(new UE.Vector3(a.position.x, a.position.y + 30, a.position.z), new UE.Vector3(0, -1, 0)), 80);
for (let i = 0; i < rayHits.Length; i++) {
  const ht = rayHits.get_Item(i);
  out.terrainBelow.push({ name: ht.collider.transform.name, y: h.round(ht.point.y, 3), dist: h.round(ht.distance, 3) });
}

return out;
