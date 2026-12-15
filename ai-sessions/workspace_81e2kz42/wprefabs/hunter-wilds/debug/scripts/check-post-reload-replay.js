// I: post-reload replay of key checks (spawn grounding, hunter patrol, colliders, HUD).
const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

function toArr(x) {
  if (!x) return [];
  if (Array.isArray(x)) return x;
  const n = typeof x.length === 'number' ? x.length : x.Length;
  const o = [];
  for (let i = 0; i < n; i++) o.push(x.get_Item ? x.get_Item(i) : x[i]);
  return o;
}
function pathOf(t) {
  let p = t.name, cur = t.parent, g = 0;
  while (cur && g++ < 20) { p = cur.name + '/' + p; cur = cur.parent; }
  return p;
}
function groundAt(x, z) {
  const hits = toArr(UE.Physics.RaycastAll(new UE.Vector3(x, 20, z), new UE.Vector3(0, -1, 0), 60, 1));
  const terr = hits.find(r => r.collider.gameObject.name === 'terrain' && !r.collider.isTrigger);
  return terr ? +terr.point.y.toFixed(4) : null;
}

const spawnSamples = [];
for (let i = 0; i < 20; i++) {
  const p = actor.position;
  const cols = toArr(actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Collider), true)).filter(c => c.enabled && !c.isTrigger);
  let foot = null;
  for (const c of cols) { const b = c.bounds; if (foot === null || b.min.y < foot) foot = b.min.y; }
  let grounded = null; try { grounded = actor.IsGrounded(); } catch (e) {}
  spawnSamples.push({ f: UE.Time.frameCount, x: +p.x.toFixed(3), y: +p.y.toFixed(4), z: +p.z.toFixed(3), grounded, terrainY: groundAt(p.x, p.z), footMinY: foot === null ? null : +foot.toFixed(4) });
  await awaitFrames(1);
}

const hunterRows = [];
for (let i = 0; i < 15; i++) {
  const hf = await h.readHunterFlat();
  hunterRows.push({ f: hf.frame, pos: hf.pos, state: hf.state, anim: hf.anim, groundY: hf.groundY, y: +hf.pos.y.toFixed(4) });
  await awaitFrames(1);
}

const hudB = (await lua.bindings()).find(b => b && b.referenceName === 'hunter_hud.lua');
const hud = await lua.eval(hudB.bindingKey, `
local function up(fn,nm) local i=1 while true do local n,v=debug.getupvalue(fn,i) if n==nil then return nil end if n==nm then return v end i=i+1 end end
local ht=up(Update,'healthText'); local fill=up(Update,'fillImage'); local pan=up(Update,'deathPanel'); local al=up(Update,'alertText'); local st=up(Update,'stateText')
return { hpText = ht and ht.text, fill = fill and fill.fillAmount, panel = pan and pan.activeSelf, alert = al and al.text, state = st and st.text }
`);

const worldRoot = UE.GameObject.Find('previewGameRoot');
const prefabColliders = worldRoot ? toArr(worldRoot.GetComponentsInChildren(puer.$typeof(UE.Collider), true)).map(c => ({ path: pathOf(c.transform), type: c.GetType().Name, enabled: c.enabled, trigger: c.isTrigger })) : [];

const effRoot = UE.GameObject.Find('EffectSystem');
let effectPool = null;
if (effRoot) {
  const pool = effRoot.transform.Find('__EffectPool');
  effectPool = pool ? pool.childCount : 0;
}

const ys = spawnSamples.map(s => s.y);
const gaps = spawnSamples.filter(s => s.terrainY !== null && s.footMinY !== null).map(s => +(s.footMinY - s.terrainY).toFixed(4));
let maxDy = 0;
for (let i = 1; i < spawnSamples.length; i++) maxDy = Math.max(maxDy, Math.abs(spawnSamples[i].y - spawnSamples[i - 1].y));
const hp = await h.readCombat();

return {
  ok: true,
  spawn: {
    first: spawnSamples[0], last: spawnSamples[spawnSamples.length - 1],
    minY: +Math.min(...ys).toFixed(4), maxY: +Math.max(...ys).toFixed(4), maxDy: +maxDy.toFixed(5),
    gapMin: gaps.length ? Math.min(...gaps) : null, gapMax: gaps.length ? Math.max(...gaps) : null,
    groundedAll: spawnSamples.every(s => s.grounded === true),
  },
  hunter: {
    first: hunterRows[0], last: hunterRows[hunterRows.length - 1],
    states: [...new Set(hunterRows.map(r => r.state))],
    maxYVsGround: +Math.max(...hunterRows.map(r => Math.abs(r.y - (r.groundY === null ? r.y : r.groundY)))).toFixed(5),
  },
  hud, hp,
  prefabColliders,
  effectPoolChildren: effectPool,
  frame: UE.Time.frameCount,
};
