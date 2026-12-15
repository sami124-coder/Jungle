// Read post-respawn state: player grounding, HUD, hunter, effect pool.
const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
const p = actor.position;
const hits = UE.Physics.RaycastAll(new UE.Vector3(p.x, 20, p.z), new UE.Vector3(0, -1, 0), 60, 1);
const grounds = [];
for (let i = 0; i < hits.Length; i++) {
  const hh = hits.get_Item(i);
  grounds.push({ name: hh.collider.gameObject.name, y: +hh.point.y.toFixed(4) });
}
const cols = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Collider), true);
let footMin = null;
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  if (c.enabled && !c.isTrigger) {
    const b = c.bounds;
    if (footMin === null || b.min.y < footMin) footMin = +b.min.y.toFixed(4);
  }
}
let grounded = null;
try { grounded = actor.IsGrounded(); } catch (e) {}
const hudB = (await lua.bindings()).find(b => b && b.referenceName === 'hunter_hud.lua');
const hud = await lua.eval(hudB.bindingKey, `
local function up(fn,nm) local i=1 while true do local n,v=debug.getupvalue(fn,i) if n==nil then return nil end if n==nm then return v end i=i+1 end end
local ht=up(Update,'healthText'); local fill=up(Update,'fillImage'); local pan=up(Update,'deathPanel'); local al=up(Update,'alertText'); local st=up(Update,'stateText'); local hi=up(Update,'hintText')
return { hpText = ht and ht.text, fill = fill and fill.fillAmount, panel = pan and pan.activeSelf, alert = al and al.text, state = st and st.text, hint = hi and hi.text }
`);
const combat = await h.readCombat();
const hunter = await h.readHunterFlat();
const effRoot = UE.GameObject.Find('EffectSystem');
let poolInfo = null;
if (effRoot) {
  const pool = effRoot.transform.Find('__EffectPool');
  if (pool) {
    const names = [];
    for (let i = 0; i < pool.childCount; i++) {
      const t = pool.GetChild(i);
      names.push({ name: t.name, active: t.gameObject.activeInHierarchy });
    }
    poolInfo = { childCount: pool.childCount, names };
  } else poolInfo = { pool: false };
}
return {
  player: { x: +p.x.toFixed(3), y: +p.y.toFixed(4), z: +p.z.toFixed(3) },
  grounded, footMinY: footMin, grounds,
  gap: footMin !== null ? +footMin.toFixed(4) : null,
  combat, hud,
  hunter: { pos: hunter.pos, state: hunter.state, groundY: hunter.groundY },
  effectRoot: !!effRoot, poolInfo,
  frame: UE.Time.frameCount,
};
