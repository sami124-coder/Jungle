// B: spawn grounding + stability over N frames.
const UE = CS.UnityEngine;

function toArray(x) {
  if (!x) return [];
  if (Array.isArray(x)) return x;
  const n = typeof x.length === 'number' ? x.length : x.Length;
  const out = [];
  for (let i = 0; i < n; i++) out.push(x.get_Item ? x.get_Item(i) : x[i]);
  return out;
}

const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

function groundHits(x, z) {
  const hits = toArray(UE.Physics.RaycastAll(new UE.Vector3(x, 20, z), new UE.Vector3(0, -1, 0), 60, 1));
  const rows = hits.map(h => ({ name: h.collider.gameObject.name, y: +h.point.y.toFixed(4), trigger: h.collider.isTrigger }));
  rows.sort((a, b) => b.y - a.y);
  return rows;
}

function read() {
  const p = actor.position;
  const gh = groundHits(p.x, p.z);
  const solid = gh.filter(r => !r.trigger);
  const terrain = solid.find(r => r.name === 'terrain');
  const top = solid.length ? solid[0] : null;
  const cols = toArray(actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Collider), true)).filter(c => c.enabled && !c.isTrigger);
  let footMin = null;
  for (const c of cols) {
    const b = c.bounds;
    if (footMin === null || b.min.y < footMin) footMin = b.min.y;
  }
  const cam = UE.Camera.main;
  const cp = cam ? cam.transform.position : null;
  let grounded = null;
  try { grounded = actor.IsGrounded(); } catch (e) {}
  return {
    frame: UE.Time.frameCount,
    time: +UE.Time.time.toFixed(3),
    dt: +UE.Time.deltaTime.toFixed(4),
    pos: { x: +p.x.toFixed(4), y: +p.y.toFixed(4), z: +p.z.toFixed(4) },
    footMinY: footMin === null ? null : +footMin.toFixed(4),
    terrainY: terrain ? terrain.y : null,
    topSolid: top,
    grounded,
    cam: cp ? { x: +cp.x.toFixed(4), y: +cp.y.toFixed(4), z: +cp.z.toFixed(4) } : null,
  };
}

const frames = 60;
const samples = [];
for (let i = 0; i < frames; i++) {
  samples.push(read());
  await awaitFrames(1);
}

const first = samples[0];
const ys = samples.map(s => s.pos.y);
const gaps = samples.filter(s => s.terrainY !== null).map(s => s.footMinY - s.terrainY);
let maxDy = 0, maxDh = 0, maxCamDy = 0;
for (let i = 1; i < samples.length; i++) {
  const a = samples[i - 1], b = samples[i];
  maxDy = Math.max(maxDy, Math.abs(b.pos.y - a.pos.y));
  maxDh = Math.max(maxDh, Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z));
  if (a.cam && b.cam) maxCamDy = Math.max(maxCamDy, Math.abs(b.cam.y - a.cam.y));
}
return {
  ok: true,
  frames,
  first,
  last: samples[samples.length - 1],
  minY: +Math.min(...ys).toFixed(4),
  maxY: +Math.max(...ys).toFixed(4),
  maxDy: +maxDy.toFixed(5),
  maxDh: +maxDh.toFixed(5),
  maxCamDy: +maxCamDy.toFixed(5),
  gapMin: gaps.length ? +Math.min(...gaps).toFixed(4) : null,
  gapMax: gaps.length ? +Math.max(...gaps).toFixed(4) : null,
  groundedAll: samples.every(s => s.grounded === true),
  samples,
};
