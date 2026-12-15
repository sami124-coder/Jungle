// Trigger a real melee hit near the hunter, sampling effect pool per frame; returns at hit.
const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();

const hf0 = await h.readHunterFlat();
const start = { x: hf0.pos.x, z: hf0.pos.z - 6 };
actor.StopMove();
actor.Teleport(new UE.Vector3(start.x, 0.6, start.z));
await awaitFrames(3);

function effectScan() {
  const root = UE.GameObject.Find('EffectSystem');
  if (!root) return { root: false };
  const pool = root.transform.Find('__EffectPool');
  if (!pool) return { root: true, pool: false };
  const rows = [];
  for (let i = 0; i < pool.childCount; i++) {
    const t = pool.GetChild(i);
    if (!t) continue;
    const sys = t.gameObject.GetComponentsInChildren(puer.$typeof(UE.ParticleSystem), true);
    let alive = 0;
    const n = typeof sys.length === 'number' ? sys.length : sys.Length;
    for (let k = 0; k < n; k++) {
      const s = sys.get_Item ? sys.get_Item(k) : sys[k];
      try { if (s && s.IsAlive(true)) alive++; } catch (e) {}
    }
    if (t.gameObject.activeInHierarchy && alive > 0) {
      rows.push({ name: t.name, alive, pos: { x: +t.position.x.toFixed(2), y: +t.position.y.toFixed(2), z: +t.position.z.toFixed(2) } });
    }
  }
  return { root: true, pool: true, childCount: pool.childCount, active: rows };
}

const rows = [];
let prevHp = null;
let hitRow = null;
for (let i = 0; i < 80; i++) {
  const hf = await h.readHunterFlat();
  const c = await h.readCombat();
  const p = actor.position;
  const eff = effectScan();
  const row = {
    f: hf.frame,
    state: hf.state,
    anim: hf.anim,
    hp: c.hp,
    hdist: +Math.hypot(hf.pos.x - p.x, hf.pos.z - p.z).toFixed(2),
    y: +hf.pos.y.toFixed(3),
    groundY: hf.groundY,
    effect: eff,
  };
  rows.push(row);
  if (prevHp !== null && c.hp < prevHp) { hitRow = row; break; }
  prevHp = c.hp;
  await awaitFrames(1);
}
const hp = await h.readCombat();
return {
  ok: true,
  hunterStart: hf0.pos,
  teleportedTo: start,
  hit: hitRow,
  framesToHit: rows.length,
  hpAfter: hp.hp,
  timeline: rows.map(r => ({ f: r.f, state: r.state, hp: r.hp, hdist: r.hdist, effectActive: r.effect.active ? r.effect.active.length : 0 })),
  effectActiveFrames: rows.filter(r => r.effect.active && r.effect.active.length).map(r => ({ f: r.f, active: r.effect.active })),
  poolChildCount: rows.length ? rows[rows.length - 1].effect.childCount : null,
  frame: UE.Time.frameCount,
};
