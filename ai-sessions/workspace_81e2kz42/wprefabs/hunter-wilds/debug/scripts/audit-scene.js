// Scene audit: hierarchy, colliders, camera, lights, render settings.
const UE = CS.UnityEngine;

function toArray(x) {
  if (!x) return [];
  if (Array.isArray(x)) return x;
  const n = typeof x.length === 'number' ? x.length : x.Length;
  const out = [];
  for (let i = 0; i < n; i++) out.push(x[i] !== undefined ? x[i] : x.get_Item(i));
  return out;
}

function pathOf(t) {
  let p = t.name;
  let cur = t.parent;
  let guard = 0;
  while (cur && guard++ < 20) { p = cur.name + '/' + p; cur = cur.parent; }
  return p;
}

function boundsOf(c) {
  try {
    const b = c.bounds;
    return {
      min: { x: +b.min.x.toFixed(3), y: +b.min.y.toFixed(3), z: +b.min.z.toFixed(3) },
      max: { x: +b.max.x.toFixed(3), y: +b.max.y.toFixed(3), z: +b.max.z.toFixed(3) },
    };
  } catch (e) { return { error: String(e) }; }
}

const scene = CS.UnityEngine.SceneManagement.SceneManager.GetActiveScene();
const roots = toArray(scene.GetRootGameObjects());
const hierarchy = [];
function walk(t, depth) {
  if (depth > 8) return;
  const p = t.position;
  hierarchy.push({
    depth,
    path: pathOf(t),
    active: t.gameObject.activeSelf,
    layer: t.gameObject.layer,
    pos: { x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3) },
  });
  const cc = t.childCount;
  for (let i = 0; i < cc; i++) walk(t.GetChild(i), depth + 1);
}
for (const r of roots) walk(r.transform, 0);

let colliders = [];
try {
  colliders = toArray(UE.Object.FindObjectsOfType(puer.$typeof(UE.Collider), true));
} catch (e) {
  colliders = [];
}

const colliderRows = colliders.map(c => {
  const go = c.gameObject;
  return {
    path: pathOf(c.transform),
    name: go.name,
    enabled: c.enabled,
    trigger: c.isTrigger,
    layer: go.layer,
    type: c.GetType().Name,
    bounds: boundsOf(c),
    hasRigidbody: c.attachedRigidbody != null,
  };
});

let renderers = [];
try {
  renderers = toArray(UE.Object.FindObjectsOfType(puer.$typeof(UE.Renderer), true));
} catch (e) {}

const rendererRows = [];
for (const r of renderers) {
  let b = null;
  try {
    const bb = r.bounds;
    b = { center: { x: +bb.center.x.toFixed(2), y: +bb.center.y.toFixed(2), z: +bb.center.z.toFixed(2) }, size: { x: +bb.size.x.toFixed(2), y: +bb.size.y.toFixed(2), z: +bb.size.z.toFixed(2) } };
  } catch (e) {}
  rendererRows.push({ path: pathOf(r.transform), name: r.name, enabled: r.enabled, bounds: b });
}

let lights = [];
try { lights = toArray(UE.Object.FindObjectsOfType(puer.$typeof(UE.Light), true)); } catch (e) {}
const lightRows = lights.map(l => ({
  path: pathOf(l.transform),
  type: String(l.type),
  intensity: l.intensity,
  color: { r: l.color.r, g: l.color.g, b: l.color.b },
  shadows: String(l.shadows),
  enabled: l.enabled,
}));

const cam = UE.Camera.main;
let camInfo = null;
if (cam) {
  const cp = cam.transform.position;
  const e = cam.transform.eulerAngles;
  camInfo = {
    name: cam.name,
    path: pathOf(cam.transform),
    pos: { x: +cp.x.toFixed(3), y: +cp.y.toFixed(3), z: +cp.z.toFixed(3) },
    euler: { x: +e.x.toFixed(2), y: +e.y.toFixed(2), z: +e.z.toFixed(2) },
    fov: cam.fieldOfView,
    near: cam.nearClipPlane,
    far: cam.farClipPlane,
    cullingMask: cam.cullingMask,
  };
}

const terrainGo = UE.GameObject.Find('terrain');
let terrainInfo = null;
if (terrainGo) {
  const cols = toArray(terrainGo.GetComponents(puer.$typeof(UE.Collider)));
  const rs = toArray(terrainGo.GetComponents(puer.$typeof(UE.Renderer)));
  terrainInfo = {
    path: pathOf(terrainGo.transform),
    active: terrainGo.activeInHierarchy,
    layer: terrainGo.layer,
    pos: { x: terrainGo.transform.position.x, y: terrainGo.transform.position.y, z: terrainGo.transform.position.z },
    colliders: cols.map(c => ({ type: c.GetType().Name, enabled: c.enabled, trigger: c.isTrigger, bounds: boundsOf(c) })),
    renderers: rs.map(r => r.name),
  };
}

const names = hierarchy.map(h => h.path);
const suspects = names.filter(n => /tree|trunk|rock|water|lake|bush|grass|flower|wall|fence|山|树|岩|水|墙/i.test(n));

return {
  scene: scene.name,
  hierarchyCount: hierarchy.length,
  hierarchy,
  colliders: colliderRows,
  colliderCount: colliderRows.length,
  renderers: rendererRows,
  lights: lightRows,
  camera: camInfo,
  terrain: terrainInfo,
  suspectNodes: suspects,
  renderSettings: {
    skybox: UE.RenderSettings.skybox ? UE.RenderSettings.skybox.name : null,
    ambientMode: String(UE.RenderSettings.ambientMode),
    ambientIntensity: UE.RenderSettings.ambientIntensity,
    ambientLight: { r: UE.RenderSettings.ambientLight.r, g: UE.RenderSettings.ambientLight.g, b: UE.RenderSettings.ambientLight.b },
    fog: UE.RenderSettings.fog,
    sun: UE.RenderSettings.sun ? UE.RenderSettings.sun.name : null,
  },
  quality: {
    shadows: String(UE.QualitySettings.shadows),
    shadowDistance: UE.QualitySettings.shadowDistance,
    antiAliasing: UE.QualitySettings.antiAliasing,
  },
  frame: UE.Time.frameCount,
  time: UE.Time.time,
};
