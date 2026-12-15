// E: real melee death -> death panel -> respawn; plus hit-effect presence per frame.
const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
if (!actor) return { ok: false, reason: 'actor-missing' };

const bindings = await lua.bindings();
const hudB = bindings.find(b => b && b.referenceName === 'hunter_hud.lua');
if (!hudB) return { ok: false, reason: 'hud-binding-missing' };

const HUD_LUA = `
local function up(fn, nm)
  if type(fn) ~= 'function' then return nil end
  local i = 1
  while true do
    local n, v = debug.getupvalue(fn, i)
    if n == nil then return nil end
    if n == nm then return v end
    i = i + 1
  end
end
local fill = up(Update, 'fillImage')
local hurt = up(Update, 'hurtImage')
local ht = up(Update, 'healthText')
local alert = up(Update, 'alertText')
local stateT = up(Update, 'stateText')
local hint = up(Update, 'hintText')
local panel = up(Update, 'deathPanel')
local cnt = up(Update, 'deathCountdown')
local dHint = up(Update, 'deathHint')
local dTitle = up(Update, 'deathTitle')
local function txt(t) local ok, v = pcall(function() return t.text end) return ok and v or nil end
local function alpha(img) local ok, c = pcall(function() return img.color end) if ok then return c.a end return nil end
return {
  panelActive = panel ~= nil and panel.activeSelf or false,
  hpText = txt(ht),
  fillAmount = fill ~= nil and fill.fillAmount or nil,
  alert = txt(alert),
  stateText = txt(stateT),
  hint = txt(hint),
  countdown = txt(cnt),
  deathHint = txt(dHint),
  deathTitle = txt(dTitle),
  hurtAlpha = hurt ~= nil and alpha(hurt) or nil,
}
`;

async function readHud() {
  try { return await lua.eval(hudB.bindingKey, HUD_LUA); } catch (e) { return { error: String(e && e.message || e) }; }
}

const effectRoot = UE.GameObject.Find('EffectSystem');
function effectScan() {
  if (!effectRoot) return { root: false };
  const pool = effectRoot.transform.Find('__EffectPool');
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
    rows.push({ name: t.name, active: t.gameObject.activeInHierarchy, alive, pos: { x: +t.position.x.toFixed(2), y: +t.position.y.toFixed(2), z: +t.position.z.toFixed(2) } });
  }
  return { root: true, pool: true, childCount: pool.childCount, rows };
}

const rows = [];
let deadFrame = null;
let respawnFrame = null;
let epochBefore = null;
const effectSeen = [];
const hudAtDeath = [];
for (let i = 0; i < 130; i++) {
  const hf = await h.readHunterFlat();
  const c = await h.readCombat();
  const hud = await readHud();
  const eff = effectScan();
  const p = actor.position;
  const row = {
    f: hf.frame,
    time: hf.time,
    hp: c.hp,
    dead: c.dead,
    epoch: c.epoch,
    player: { x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3) },
    hunter: { x: +hf.pos.x.toFixed(2), y: +hf.pos.y.toFixed(3), z: +hf.pos.z.toFixed(2), state: hf.state, groundY: hf.groundY },
    hud,
    effectActive: eff.pool && eff.rows ? eff.rows.filter(r => r.active && r.alive > 0) : [],
  };
  rows.push(row);
  if (epochBefore === null) epochBefore = c.epoch;
  if (eff.pool && eff.rows) {
    for (const r of eff.rows) {
      if (r.active && r.alive > 0) effectSeen.push({ f: hf.frame, name: r.name, alive: r.alive, pos: r.pos });
    }
  }
  if (c.dead === true && deadFrame === null) { deadFrame = hf.frame; }
  if (c.dead === true) hudAtDeath.push({ f: hf.frame, hud });
  if (deadFrame !== null && c.dead === false && c.epoch > epochBefore && respawnFrame === null) {
    respawnFrame = hf.frame;
  }
  if (respawnFrame !== null && hf.frame >= respawnFrame + 4) break;
  await awaitFrames(1);
}

const respawnRow = respawnFrame !== null ? rows.find(r => r.f === respawnFrame) : null;
let afterRespawn = null;
if (respawnFrame !== null) {
  const p = actor.position;
  const hits = UE.Physics.RaycastAll(new UE.Vector3(p.x, 20, p.z), new UE.Vector3(0, -1, 0), 60, 1);
  let terrainY = null;
  for (let i = 0; i < hits.Length; i++) {
    const hh = hits.get_Item(i);
    if (hh.collider.gameObject.name === 'terrain' && !hh.collider.isTrigger) terrainY = +hh.point.y.toFixed(4);
  }
  const cols = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Collider), true);
  let footMin = null;
  for (let i = 0; i < cols.Length; i++) {
    const cc = cols.get_Item(i);
    if (cc.enabled && !cc.isTrigger) {
      const b = cc.bounds;
      if (footMin === null || b.min.y < footMin) footMin = +b.min.y.toFixed(4);
    }
  }
  let grounded = null;
  try { grounded = actor.IsGrounded(); } catch (e) {}
  afterRespawn = { pos: { x: +p.x.toFixed(3), y: +p.y.toFixed(4), z: +p.z.toFixed(3) }, grounded, terrainY, footMinY: footMin, gap: terrainY !== null && footMin !== null ? +(footMin - terrainY).toFixed(4) : null, hud: await readHud() };
}

return {
  ok: true,
  frames: rows.length,
  epochBefore,
  deadFrame,
  respawnFrame,
  effectSeenCount: effectSeen.length,
  effectSeen: effectSeen.slice(0, 6),
  hudAtDeath: hudAtDeath.slice(0, 4),
  respawnRow,
  afterRespawn,
  hunterAtRespawn: respawnRow ? respawnRow.hunter : null,
  timeline: rows.map(r => ({ f: r.f, hp: r.hp, dead: r.dead, hunterState: r.hunter.state, panel: r.hud.panelActive, countdown: r.hud.countdown, hpText: r.hud.hpText, effect: r.effectActive.length })),
};
