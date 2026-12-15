// Shared helpers for hunter-wilds debug programs.
const UE = CS.UnityEngine;

let cachedHunterKey = null;

async function hunterBindingKey() {
  if (cachedHunterKey) return cachedHunterKey;
  const list = await lua.bindings();
  const hit = list.find(b => b && b.referenceName === 'hunter_ai.lua');
  if (!hit) throw new Error('hunter_ai binding not found');
  cachedHunterKey = hit.bindingKey;
  return cachedHunterKey;
}

let cachedCombatKey = null;
async function combatBindingKey() {
  if (cachedCombatKey) return cachedCombatKey;
  const list = await lua.bindings();
  const hit = list.find(b => b && b.referenceName === 'player_combat.lua');
  if (!hit) throw new Error('player_combat binding not found');
  cachedCombatKey = hit.bindingKey;
  return cachedCombatKey;
}

async function readCombat() {
  const src = `
local okHp, hp = pcall(function() return GetHealth() end)
local okDead, dead = pcall(function() return IsPlayerDead() end)
local okEp, ep = pcall(function() return GetRespawnEpoch() end)
return { hp = okHp and hp or nil, dead = okDead and dead or nil, epoch = okEp and ep or nil }
`;
  return await lua.eval(await combatBindingKey(), src);
}

async function readPlayer() {
  return await lua.eval(await combatBindingKey(), `
local actor = CS.DouyinActorService.GetLocalActor()
if actor == nil then return nil end
local p = actor.position
local vel = { x = 0, y = 0, z = 0 }
local okV, v = pcall(function() return actor.velocity end)
if okV and v ~= nil then vel = { x = v.x, y = v.y, z = v.z } end
local pos2 = { x = p.x, y = p.y, z = p.z }
local okG, g = pcall(function() return actor.IsGrounded() end)
local cam = CS.UnityEngine.Camera.main
local cp = cam and cam.transform.position
local e = actor.rotation.eulerAngles
return {
  pos = pos2,
  vel = vel,
  grounded = okG and g or nil,
  yaw = e.y,
  camera = cp and { x = cp.x, y = cp.y, z = cp.z } or nil,
}
`);
}

function resetBindingCache() { cachedHunterKey = null; }

const READ_HUNTER_LUA = `
local root = self.transform
local function scalars(fn, names)
  local out = {}
  if type(fn) ~= 'function' then return { __err = 'fn-missing' } end
  local wanted = {}
  for _, n in ipairs(names) do wanted[n] = true end
  local i = 1
  while true do
    local n, v = debug.getupvalue(fn, i)
    if n == nil then break end
    if wanted[n] then
      local t = type(v)
      if t == 'number' or t == 'string' or t == 'boolean' then
        out[n] = v
      elseif v == nil then
        out[n] = '__nil__'
      elseif t == 'table' and v.x ~= nil and v.y ~= nil and v.z ~= nil then
        out[n] = string.format('%.4f,%.4f,%.4f', v.x, v.y, v.z)
      else
        out[n] = '__' .. t .. '__'
      end
    end
    i = i + 1
  end
  return out
end
local vals = scalars(Update, { 'state', 'animName', 'stateTime', 'groundY', 'blockedCount', 'steerSign',
  'homeGroundY', 'patrolWaitUntil', 'cooldownUntil', 'attackTimer', 'steerUntil', 'steerCooldownUntil' })
local p = root.position
local e = root.rotation.eulerAngles
local function worldOf(path)
  local t = root:Find(path)
  if t == nil then return nil end
  local q = t.position
  return { x = q.x, y = q.y, z = q.z }
end
local arm = worldOf('Armature')
local bone = worldOf('Armature/root.x')
local footL = worldOf('Armature/root.x/thigh_stretch.l/leg_stretch.l/foot.l')
local footR = worldOf('Armature/root.x/thigh_stretch.r/leg_stretch.r/foot.r')
local toesL = worldOf('Armature/root.x/thigh_stretch.l/leg_stretch.l/foot.l/toes_01.l')
local toesR = worldOf('Armature/root.x/thigh_stretch.r/leg_stretch.r/foot.r/toes_01.r')
local smr = nil
local okSmr, smrComp = pcall(function()
  return root.gameObject:GetComponentInChildren(typeof(CS.UnityEngine.SkinnedMeshRenderer))
end)
if okSmr then smr = smrComp end
local bounds = nil
if smr ~= nil then
  local b = smr.bounds
  bounds = { minY = b.min.y, maxY = b.max.y, centerY = b.center.y }
end
local actor = CS.DouyinActorService.GetLocalActor()
local player = nil
local playerGrounded = nil
if actor ~= nil then
  local pp = actor.position
  player = { x = pp.x, y = pp.y, z = pp.z }
  local okg, g = pcall(function() return actor.IsGrounded() end)
  if okg then playerGrounded = g end
end
return {
  pos = { x = p.x, y = p.y, z = p.z },
  euler = { x = e.x, y = e.y, z = e.z },
  bone = bone, arm = arm, footL = footL, footR = footR, toesL = toesL, toesR = toesR,
  smrBounds = bounds,
  player = player,
  playerGrounded = playerGrounded,
  vars = vals,
}
`;

async function readHunter() {
  return await lua.eval(await hunterBindingKey(), READ_HUNTER_LUA);
}

function diffSample(prev, cur) {
  if (!prev) return null;
  let dyaw = cur.euler.y - prev.euler.y;
  while (dyaw > 180) dyaw -= 360;
  while (dyaw < -180) dyaw += 360;
  return {
    dx: +(cur.pos.x - prev.pos.x).toFixed(4),
    dy: +(cur.pos.y - prev.pos.y).toFixed(4),
    dz: +(cur.pos.z - prev.pos.z).toFixed(4),
    dh: +Math.hypot(cur.pos.x - prev.pos.x, cur.pos.z - prev.pos.z).toFixed(4),
    dyaw: +dyaw.toFixed(3),
    boneDy: cur.bone && prev.bone ? +(cur.bone.y - prev.bone.y).toFixed(4) : null,
    state: cur.state,
    anim: cur.anim,
    groundY: cur.groundY,
  };
}

function flatten(raw) {
  const v = raw.vars || {};
  const s = {
    frame: CS.UnityEngine.Time.frameCount,
    time: +CS.UnityEngine.Time.time.toFixed(3),
    pos: raw.pos,
    euler: raw.euler,
    bone: raw.bone,
    footL: raw.footL,
    footR: raw.footR,
    toesL: raw.toesL,
    toesR: raw.toesR,
    smrBounds: raw.smrBounds,
    player: raw.player,
    playerGrounded: raw.playerGrounded,
    state: v.state === '__nil__' ? null : v.state,
    anim: v.animName === '__nil__' ? null : v.animName,
    stateTime: typeof v.stateTime === 'number' ? +v.stateTime.toFixed(3) : null,
    groundY: typeof v.groundY === 'number' ? +v.groundY.toFixed(4) : null,
    homeGroundY: typeof v.homeGroundY === 'number' ? +v.homeGroundY.toFixed(4) : null,
    blockedCount: v.blockedCount,
    steerSign: v.steerSign,
    steerUntil: v.steerUntil,
  };
  return s;
}

async function readHunterFlat() {
  return flatten(await readHunter());
}

async function sampleHunter(frames, opts) {
  const options = opts || {};
  const series = [];
  const t0 = CS.UnityEngine.Time.time;
  for (let i = 0; i < frames; i++) {
    series.push(await readHunterFlat());
    await awaitFrames(1);
  }
  const deltas = [];
  let maxH = 0, maxDy = 0, maxYaw = 0, maxBoneDy = 0;
  for (let i = 1; i < series.length; i++) {
    const d = diffSample(series[i - 1], series[i]);
    if (!d) continue;
    deltas.push({ frame: series[i].frame, ...d });
    maxH = Math.max(maxH, d.dh);
    maxDy = Math.max(maxDy, Math.abs(d.dy));
    maxYaw = Math.max(maxYaw, Math.abs(d.dyaw));
    if (d.boneDy != null) maxBoneDy = Math.max(maxBoneDy, Math.abs(d.boneDy));
  }
  return {
    frames: series.length,
    duration: +(CS.UnityEngine.Time.time - t0).toFixed(2),
    maxHorizDelta: +maxH.toFixed(4),
    maxVerticalDelta: +maxDy.toFixed(4),
    maxYawDelta: +maxYaw.toFixed(3),
    maxBoneYDelta: +maxBoneDy.toFixed(4),
    series,
    deltas,
  };
}

function stats(list, key) {
  if (!list.length) return { n: 0 };
  const vals = list.map(d => Math.abs(d[key])).filter(v => typeof v === 'number' && isFinite(v));
  if (!vals.length) return { n: 0 };
  vals.sort((a, b) => a - b);
  return {
    n: vals.length,
    max: +vals[vals.length - 1].toFixed(4),
    p90: +vals[Math.floor((vals.length - 1) * 0.9)].toFixed(4),
    median: +vals[Math.floor(vals.length / 2)].toFixed(4),
  };
}

async function teleportPlayer(x, y, z) {
  const actor = CS.DouyinActorService.GetLocalActor();
  if (!actor) throw new Error('local actor missing');
  actor.StopMove();
  actor.Teleport(new UE.Vector3(x, y, z));
  await awaitFrames(8);
  const p = actor.position;
  return { x: p.x, y: p.y, z: p.z };
}

function safeWorld(x, y, z) {
  return [x, y, z].every(v => typeof v === 'number' && isFinite(v) && v >= 0 && v <= 255);
}

// Highest non-trigger collider hit below a point, ignoring nothing (diagnostic).
async function groundProbeRaw(x, z, originY) {
  const src = `
local hits = CS.UnityEngine.Physics.RaycastAll(CS.UnityEngine.Vector3(${x}, ${originY}, ${z}), CS.UnityEngine.Vector3(0, -1, 0), 40, 1)
local out = {}
for i = 0, hits.Length - 1 do
  local h = hits[i]
  out[#out+1] = { name = h.collider.gameObject.name, y = h.point.y, trigger = h.collider.isTrigger }
end
return out
`;
  return await lua.eval(await hunterBindingKey(), src);
}

module.exports = {
  UE, hunterBindingKey, combatBindingKey, readCombat, readPlayer, resetBindingCache, readHunter,
  readHunterFlat, sampleHunter, stats, teleportPlayer, diffSample, flatten, safeWorld, groundProbeRaw,
};
