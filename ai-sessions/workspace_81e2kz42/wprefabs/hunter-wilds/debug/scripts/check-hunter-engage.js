// D1/D2: hunter patrol grounding, then detect -> chase -> melee attack on real player.
const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

function readFrame(extra) {
  return { ...extra };
}

async function sampleHunter(frames, bag, extraFn) {
  for (let i = 0; i < frames; i++) {
    const hf = await h.readHunterFlat();
    const row = {
      f: hf.frame,
      time: hf.time,
      pos: hf.pos,
      state: hf.state,
      anim: hf.anim,
      groundY: hf.groundY,
      footL: hf.footL,
      footR: hf.footR,
      toesL: hf.toesL,
      toesR: hf.toesR,
      eulerY: hf.euler ? +hf.euler.y.toFixed(2) : null,
    };
    if (extraFn) Object.assign(row, await extraFn());
    bag.push(row);
    await awaitFrames(1);
  }
}

function summarizeHunter(rows) {
  const out = { n: rows.length };
  if (!rows.length) return out;
  let maxDy = 0, maxDyVsGround = 0, maxStep = 0, maxFootAbs = 0;
  const steps = [];
  const states = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.groundY !== null && r.groundY !== undefined) {
      maxDyVsGround = Math.max(maxDyVsGround, Math.abs(r.pos.y - r.groundY));
    }
    const fy = [r.footL, r.footR, r.toesL, r.toesR].filter(v => v && typeof v.y === 'number');
    for (const v of fy) maxFootAbs = Math.max(maxFootAbs, Math.abs(v.y));
    if (!states.length || states[states.length - 1] !== r.state) states.push(r.state);
    if (i > 0) {
      const a = rows[i - 1];
      const dh = Math.hypot(r.pos.x - a.pos.x, r.pos.z - a.pos.z);
      steps.push({ f: r.f, state: r.state, dh: +dh.toFixed(3), dy: +(r.pos.y - a.pos.y).toFixed(4), y: +r.pos.y.toFixed(4), groundY: r.groundY });
      maxDy = Math.max(maxDy, Math.abs(r.pos.y - a.pos.y));
      maxStep = Math.max(maxStep, dh);
    }
  }
  const dhList = steps.map(s => s.dh).sort((a, b) => a - b);
  out.first = rows[0];
  out.last = rows[rows.length - 1];
  out.states = states;
  out.maxStep = +maxStep.toFixed(3);
  out.medianStep = dhList.length ? +dhList[Math.floor(dhList.length / 2)].toFixed(3) : 0;
  out.maxDy = +maxDy.toFixed(5);
  out.maxYVsGround = +maxDyVsGround.toFixed(5);
  out.maxFootWorldAbsY = +maxFootAbs.toFixed(4);
  out.steps = steps;
  return out;
}

function effectScan() {
  let found = [];
  try {
    const all = UE.Object.FindObjectsOfType(puer.$typeof(UE.Transform), true);
    const n = typeof all.length === 'number' ? all.length : all.Length;
    for (let i = 0; i < n; i++) {
      const t = all.get_Item ? all.get_Item(i) : all[i];
      if (t && /猎杀者能量冲击/.test(t.name) && t.gameObject.activeInHierarchy) {
        found.push({ name: t.name, parent: t.parent ? t.parent.name : null, pos: { x: +t.position.x.toFixed(2), y: +t.position.y.toFixed(2), z: +t.position.z.toFixed(2) } });
      }
    }
  } catch (e) { return { error: String(e && e.message || e) }; }
  return { activeCount: found.length, sample: found.slice(0, 6) };
}

const result = { ok: true };

// D1: patrol while player is 59 m away.
const patrolRows = [];
await sampleHunter(20, patrolRows, async () => {
  const c = await h.readCombat();
  return { hp: c.hp, playerDead: c.dead };
});
result.patrol = summarizeHunter(patrolRows);
result.patrol.hpStart = patrolRows[0].hp;
result.patrol.hpEnd = patrolRows[patrolRows.length - 1].hp;

// D2: put the player 15 m south of the hunter and observe the chase + attack.
actor.StopMove();
actor.Teleport(new UE.Vector3(0, 0.6, 40));
await awaitFrames(4);
const engageRows = [];
let firstHpDropIndex = -1;
let prevHp = null;
for (let i = 0; i < 85; i++) {
  const hf = await h.readHunterFlat();
  const c = await h.readCombat();
  if (prevHp !== null && c.hp < prevHp && firstHpDropIndex < 0) firstHpDropIndex = i;
  prevHp = c.hp;
  const pp = actor.position;
  engageRows.push({
    f: hf.frame,
    time: hf.time,
    pos: hf.pos,
    state: hf.state,
    anim: hf.anim,
    groundY: hf.groundY,
    eulerY: hf.euler ? +hf.euler.y.toFixed(2) : null,
    footL: hf.footL,
    footR: hf.footR,
    toesL: hf.toesL,
    toesR: hf.toesR,
    hp: c.hp,
    dead: c.dead,
    player: { x: +pp.x.toFixed(3), y: +pp.y.toFixed(3), z: +pp.z.toFixed(3) },
    hdist: +Math.hypot(hf.pos.x - pp.x, hf.pos.z - pp.z).toFixed(3),
  });
  if (firstHpDropIndex >= 0 && i > firstHpDropIndex + 6) break;
  await awaitFrames(1);
}
result.engage = summarizeHunter(engageRows);
result.engage.hpStart = engageRows[0].hp;
result.engage.hpEnd = engageRows[engageRows.length - 1].hp;
result.engage.hpDropAtRow = firstHpDropIndex;
result.engage.hpDropFrame = firstHpDropIndex >= 0 ? engageRows[firstHpDropIndex].f : null;
result.engage.minHdist = Math.min(...engageRows.map(r => r.hdist));
result.engage.rows = engageRows.map(r => ({ f: r.f, state: r.state, anim: r.anim, y: r.pos.y, groundY: r.groundY, hdist: r.hdist, hp: r.hp }));
result.effectAfterHit = firstHpDropIndex >= 0 ? effectScan() : null;
result.playerAfter = (() => { const p = actor.position; return { x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3) }; })();
return result;
