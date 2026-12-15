// F: collider audit (prefab content + central grid overlap) and runtime edge-wall probes.
const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();

function pathOf(t) {
  let p = t.name, cur = t.parent, g = 0;
  while (cur && g++ < 20) { p = cur.name + '/' + p; cur = cur.parent; }
  return p;
}
function toArr(x) {
  if (!x) return [];
  if (Array.isArray(x)) return x;
  const n = typeof x.length === 'number' ? x.length : x.Length;
  const o = [];
  for (let i = 0; i < n; i++) o.push(x.get_Item ? x.get_Item(i) : x[i]);
  return o;
}

// 1) All colliders under the prefab instance root.
const worldRoot = UE.GameObject.Find('previewGameRoot');
const prefabColliders = [];
if (worldRoot) {
  const cols = toArr(worldRoot.GetComponentsInChildren(puer.$typeof(UE.Collider), true));
  for (const c of cols) prefabColliders.push({ path: pathOf(c.transform), type: c.GetType().Name, enabled: c.enabled, trigger: c.isTrigger, layer: c.gameObject.layer });
}

// 2) Central-area grid overlap: any non-terrain solid collider inside walkable band.
const gridHits = {};
const samplesX = [];
for (let x = -70; x <= 90; x += 10) samplesX.push(x);
const samplesZ = [];
for (let z = -80; z <= 80; z += 10) samplesZ.push(z);
let gridPoints = 0;
for (const x of samplesX) {
  for (const z of samplesZ) {
    gridPoints++;
    const hits = toArr(UE.Physics.OverlapBox(
      new UE.Vector3(x, 1.0, z),
      new UE.Vector3(0.35, 0.7, 0.35),
      UE.Quaternion.identity, 1, 2
    ));
    for (const c of hits) {
      if (c.isTrigger) continue;
      const key = pathOf(c.transform);
      if (!gridHits[key]) gridHits[key] = { count: 0, points: [] };
      gridHits[key].count++;
      if (gridHits[key].points.length < 4) gridHits[key].points.push({ x, z });
    }
  }
}

// 3) Runtime scaffold edge walls (not prefab content): walk into z=90 and x=-80 lines.
async function wallProbe(label, sx, sz, dirX, dirZ, frames) {
  actor.StopMove();
  actor.Teleport(new UE.Vector3(sx, 0.6, sz));
  await awaitFrames(5);
  const samples = [];
  async function move() {
    actor.MoveContinuously(new UE.Vector2(dirX, dirZ));
    for (let i = 0; i < frames; i++) {
      const p = actor.position;
      samples.push({ f: UE.Time.frameCount, x: +p.x.toFixed(3), z: +p.z.toFixed(3), y: +p.y.toFixed(3) });
      await awaitFrames(1);
    }
  }
  await move();
  try { actor.StopMove(); } catch (e) {}
  await awaitFrames(2);
  const p = actor.position;
  let maxStep = 0;
  for (let i = 1; i < samples.length; i++) maxStep = Math.max(maxStep, Math.hypot(samples[i].x - samples[i - 1].x, samples[i].z - samples[i - 1].z));
  return { label, dir: { x: dirX, z: dirZ }, start: { x: sx, z: sz }, end: { x: +p.x.toFixed(3), z: +p.z.toFixed(3), y: +p.y.toFixed(3) }, maxStep: +maxStep.toFixed(3), lastSteps: samples.slice(-4) };
}

const walls = [];
walls.push(await wallProbe('z+90', 40, 82, 0, 1, 10));
walls.push(await wallProbe('x-80', -72, 0, -1, 0, 10));

// restore near spawn
actor.StopMove();
actor.Teleport(new UE.Vector3(0, 0.6, -4));
await awaitFrames(4);

return {
  ok: true,
  prefabColliders,
  prefabColliderCount: prefabColliders.length,
  gridPoints,
  gridHits,
  walls,
  finalPlayer: (() => { const p = actor.position; return { x: +p.x.toFixed(3), y: +p.y.toFixed(4), z: +p.z.toFixed(3) }; })(),
  frame: UE.Time.frameCount,
};
