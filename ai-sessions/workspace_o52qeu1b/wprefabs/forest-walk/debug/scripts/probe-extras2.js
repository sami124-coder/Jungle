// Inspect unexpected colliders (Cube, PreviewFloor01), rock mesh bounds, tree visual-vs-collider offsets.
const h = require('./helpers.js');
const UE = h.UE;

const out = {};

const cols = UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider));
const extras = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  const n = c.transform.name;
  if (!/^(Cube|PreviewFloor01|Player\(Clone\)|Player_1)$/.test(n)) continue;
  const go = c.gameObject;
  const b = c.bounds;
  const renderers = go.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
  const row = {
    name: n,
    path: h.pathOf(c.transform),
    type: c.GetType().Name,
    enabled: c.enabled,
    isTrigger: c.isTrigger,
    activeSelf: go.activeSelf,
    activeInHierarchy: go.activeInHierarchy,
    layer: go.layer,
    tag: go.tag,
    center: { x: h.round(b.center.x, 3), y: h.round(b.center.y, 3), z: h.round(b.center.z, 3) },
    size: { x: h.round(b.size.x, 3), y: h.round(b.size.y, 3), z: h.round(b.size.z, 3) },
    rendererCount: renderers.Length,
  };
  if (c.GetType().Name === 'BoxCollider') {
    row.boxCenter = { x: h.round(c.center.x, 3), y: h.round(c.center.y, 3), z: h.round(c.center.z, 3) };
    row.boxSize = { x: h.round(c.size.x, 3), y: h.round(c.size.y, 3), z: h.round(c.size.z, 3) };
  }
  if (c.GetType().Name === 'MeshCollider') {
    row.convex = c.convex;
    row.vertexCount = c.sharedMesh == null ? null : c.sharedMesh.vertexCount;
  }
  extras.push(row);
}
out.extras = extras;
out.extraRoots = extras.map((e) => e.path);

// Rock mesh bounds vs world bounds (check scale / collider fidelity)
const rockRows = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  if (!/^Rock_\d+$/.test(c.transform.name)) continue;
  const b = c.bounds;
  const row = {
    name: c.transform.name,
    worldSize: { x: h.round(b.size.x, 3), y: h.round(b.size.y, 3), z: h.round(b.size.z, 3) },
    worldCenter: { x: h.round(b.center.x, 3), y: h.round(b.center.y, 3), z: h.round(b.center.z, 3) },
    scale: { x: h.round(c.transform.lossyScale.x, 3), y: h.round(c.transform.lossyScale.y, 3), z: h.round(c.transform.lossyScale.z, 3) },
  };
  if (c.GetType().Name === 'MeshCollider' && c.sharedMesh != null) {
    const mb = c.sharedMesh.bounds;
    row.meshSize = { x: h.round(mb.size.x, 3), y: h.round(mb.size.y, 3), z: h.round(mb.size.z, 3) };
    row.meshCenter = { x: h.round(mb.center.x, 3), y: h.round(mb.center.y, 3), z: h.round(mb.center.z, 3) };
    row.vertexCount = c.sharedMesh.vertexCount;
  }
  // nearest renderer bounds under same object
  let rb = null;
  const rs = c.gameObject.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
  if (rs.Length > 0) {
    rb = rs.get_Item(0).bounds;
    row.rendererSize = { x: h.round(rb.size.x, 3), y: h.round(rb.size.y, 3), z: h.round(rb.size.z, 3) };
    row.rendererCenter = { x: h.round(rb.center.x, 3), y: h.round(rb.center.y, 3), z: h.round(rb.center.z, 3) };
  }
  rockRows.push(row);
}
out.rocks = rockRows;

// Terrain slope distribution and local slope under spawn area.
const terrain = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  if (c.transform.name !== 'Terrain') continue;
  const mc = c;
  const mesh = mc.sharedMesh;
  terrain.push({ vertexCount: mesh == null ? null : mesh.vertexCount, bounds: { center: { x: h.round(mc.bounds.center.x, 2), y: h.round(mc.bounds.center.y, 2), z: h.round(mc.bounds.center.z, 2) }, size: { x: h.round(mc.bounds.size.x, 2), y: h.round(mc.bounds.size.y, 2), z: h.round(mc.bounds.size.z, 2) } } });
}
out.terrain = terrain;

return out;
