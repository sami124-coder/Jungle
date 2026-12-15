// D3b: hit effect visibility + attack cadence during continuous melee.
const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

const worldRoot = UE.GameObject.Find('previewGameRoot');
if (!worldRoot) return { ok: false, reason: 'world-root-missing' };

function poolScan() {
  const pool = worldRoot.transform.Find('__EffectPool');
  if (!pool) return { pool: false };
  const kids = [];
  for (let i = 0; i < pool.childCount; i++) {
    const c = pool.get_Item ? pool.get_Item(i) : pool.GetChild(i);
    if (!c) continue;
    kids.push({ name: c.name, active: c.gameObject.activeInHierarchy, x: +c.position.x.toFixed(2), y: +c.position.y.toFixed(2), z: +c.position.z.toFixed(2) });
  }
  return { pool: true, childCount: pool.childCount, active: kids.filter(k => k.active), all: kids };
}

const rows = [];
let prevHp = null;
const dropRows = [];
let secondDropIndex = -1;
for (let i = 0; i < 70; i++) {
  const hf = await h.readHunterFlat();
  const c = await h.readCombat();
  const eff = poolScan();
  const row = {
    f: hf.frame,
    time: hf.time,
    state: hf.state,
    anim: hf.anim,
    y: +hf.pos.y.toFixed(4),
    groundY: hf.groundY,
    hp: c.hp,
    dead: c.dead,
    effectPool: eff,
  };
  rows.push(row);
  if (prevHp !== null && c.hp < prevHp) {
    dropRows.push({ f: row.f, time: row.time, from: prevHp, to: c.hp, effect: eff });
    if (dropRows.length === 2) secondDropIndex = i;
  }
  prevHp = c.hp;
  if (secondDropIndex >= 0 && i >= secondDropIndex + 4) break;
  await awaitFrames(1);
}

const dropIntervals = [];
for (let i = 1; i < dropRows.length; i++) dropIntervals.push(+(dropRows[i].time - dropRows[i - 1].time).toFixed(3));
return {
  ok: true,
  frames: rows.length,
  hpStart: rows[0].hp,
  hpEnd: rows[rows.length - 1].hp,
  drops: dropRows,
  dropIntervals,
  effectFrames: rows.filter(r => r.effectPool && r.effectPool.active && r.effectPool.active.length).map(r => ({ f: r.f, active: r.effectPool.active })),
  states: rows.map(r => ({ f: r.f, state: r.state, anim: r.anim, y: r.y, hp: r.hp })),
};
