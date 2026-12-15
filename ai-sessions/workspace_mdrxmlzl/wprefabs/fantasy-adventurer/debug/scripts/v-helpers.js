// 本轮验证公共模块：binding/状态读取、骨骼访问、蒙皮顶点分组距离、输入封装
const UE = CS.UnityEngine;
const V3 = UE.Vector3;

async function getBinding() {
  const bindings = await lua.bindings();
  const b = bindings.find(x => x.referenceName === 'adventurer-controller.lua');
  if (!b) throw new Error('adventurer-controller binding missing; got ' + bindings.map(x => x.referenceName).join(','));
  return b;
}

function findModel() {
  return UE.GameObject.Find('冒险家角色');
}

function v3(v) { return v ? { x: +v.x.toFixed(4), y: +v.y.toFixed(4), z: +v.z.toFixed(4) } : null; }

function readCamera() {
  const out = {};
  try { out.yaw = +CS.DouyinCameraService.GetYaw().toFixed(1); } catch (e) { out.yaw = 'err'; }
  try { out.pitch = +CS.DouyinCameraService.GetPitch().toFixed(1); } catch (e) { out.pitch = 'err'; }
  try { out.distance = +CS.DouyinCameraService.GetDistance().toFixed(2); } catch (e) { out.distance = 'err'; }
  return out;
}

function readWorld() {
  const actor = CS.DouyinActorService.GetLocalActor();
  const model = findModel();
  const mt = model != null ? model.transform : null;
  return {
    frame: UE.Time.frameCount,
    time: +UE.Time.time.toFixed(3),
    scale: +UE.Time.timeScale.toFixed(3),
    actor: actor == null ? null : {
      pos: v3(actor.position),
      yaw: +actor.rotation.eulerAngles.y.toFixed(1),
      grounded: actor.IsGrounded(),
      speed: +actor.speed.toFixed(3),
      vel: v3(actor.velocity),
    },
    model: mt == null ? null : { pos: v3(mt.position), yaw: +mt.eulerAngles.y.toFixed(1) },
    camera: readCamera(),
  };
}

// 从脚本可访问函数读取闭包变量（有界、逐函数枚举）
const LUA_STATE_SRC = `
local names = { 'sprintHeld', 'sprintKeyAvailable', 'moveMag', 'currentClip', 'isRunning', 'turnTimer', 'landTimer', 'jumping', 'jumpOffset', 'jumpVelocity', 'jumpElapsed', 'pendingTurn', 'modelYaw', 'localActor', 'animator' }
local out = {}
local function scan(fn)
  if type(fn) ~= 'function' then return end
  local i = 1
  while true do
    local n, v = debug.getupvalue(fn, i)
    if n == nil then break end
    for _, want in ipairs(names) do
      if n == want and out[want] == nil then
        local t = type(v)
        if t == 'number' or t == 'string' or t == 'boolean' then
          out[want] = { found = true, type = t, value = v }
        else
          out[want] = { found = true, type = t }
        end
      end
    end
    i = i + 1
    if i > 80 then break end
  end
end
scan(Update); scan(Start); scan(LateUpdate); scan(attachLocalActor); scan(isSprintKeyHeld)
local function global(name)
  local ok, v = pcall(function() return _G[name] end)
  local t = ok and type(v) or 'nil'
  if ok and (t == 'number' or t == 'string' or t == 'boolean') then return { found = true, type = t, value = v } end
  return { found = ok, type = t }
end
out.WalkSpeed = global('WalkSpeed')
out.RunSpeed = global('RunSpeed')
out.SprintSpeed = global('SprintSpeed')
out.RunThreshold = global('RunThreshold')
out.JumpHeight = global('JumpHeight')
out.sprintKeyAvailableGlobal = global('sprintKeyAvailable')
return out
`;

async function readLua(bindingKey) {
  return await lua.eval(bindingKey, LUA_STATE_SRC);
}

function pick(lua, key) {
  const e = lua && lua[key];
  return e && e.found ? e.value : null;
}

async function readState(bindingKey) {
  const w = readWorld();
  const l = await readLua(bindingKey);
  const clipState = l.currentClip && l.currentClip.found ? l.currentClip : null;
  const animatorState = l.animator && l.animator.found ? l.animator : null;
  return {
    ...w,
    lua: {
      clip: pick(l, 'currentClip'),
      clipFound: clipState != null,
      moveMag: pick(l, 'moveMag'),
      sprintHeld: pick(l, 'sprintHeld'),
      sprintKeyAvailableLocal: pick(l, 'sprintKeyAvailable'),
      sprintKeyAvailableGlobal: l.sprintKeyAvailableGlobal && l.sprintKeyAvailableGlobal.found ? l.sprintKeyAvailableGlobal.value : null,
      isRunning: pick(l, 'isRunning'),
      turnTimer: pick(l, 'turnTimer'),
      landTimer: pick(l, 'landTimer'),
      jumping: pick(l, 'jumping'),
      jumpOffset: pick(l, 'jumpOffset'),
      modelYaw: pick(l, 'modelYaw'),
      params: {
        WalkSpeed: pick(l, 'WalkSpeed'), RunSpeed: pick(l, 'RunSpeed'),
        SprintSpeed: pick(l, 'SprintSpeed'), RunThreshold: pick(l, 'RunThreshold'),
        JumpHeight: pick(l, 'JumpHeight'),
      },
      animatorType: animatorState ? animatorState.type : null,
    },
  };
}

function getSMR() {
  const model = findModel();
  if (model == null) return null;
  return model.GetComponentInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true);
}

function boneMap(smr) {
  const map = {};
  const bones = smr.bones;
  for (let i = 0; i < bones.Length; i++) {
    const b = bones.get_Item(i);
    if (b != null && !map[b.name]) map[b.name] = b;
  }
  return map;
}

// 骨骼局部旋转/位置快照（用于验证动画在播放、装备摆动）
function boneSnapshot(names) {
  const smr = getSMR();
  if (smr == null) return null;
  const map = boneMap(smr);
  const out = { boneCount: smr.bones.Length };
  for (const n of names) {
    const t = map[n];
    if (!t) { out[n] = null; continue; }
    const e = t.localRotation.eulerAngles;
    out[n] = {
      qx: +t.localRotation.x.toFixed(5), qy: +t.localRotation.y.toFixed(5), qz: +t.localRotation.z.toFixed(5), qw: +t.localRotation.w.toFixed(5),
      lx: +t.localPosition.x.toFixed(5), ly: +t.localPosition.y.toFixed(5), lz: +t.localPosition.z.toFixed(5),
      ex: +e.x.toFixed(2), ey: +e.y.toFixed(2), ez: +e.z.toFixed(2),
      wx: +t.position.x.toFixed(4), wy: +t.position.y.toFixed(4), wz: +t.position.z.toFixed(4),
    };
  }
  return out;
}

const ARM_R = ['UpperArm.R', 'LowerArm.R', 'Hand.R'];
const ARM_L = ['UpperArm.L', 'LowerArm.L', 'Hand.L'];
const TORSO = ['Hips', 'Spine', 'Chest', 'Neck', 'Head'];
const PACK = ['Backpack', 'Gear.R', 'Gear.L'];
const SWORD = ['Sword'];

const GROUPS = { armR: ARM_R, armL: ARM_L, torso: TORSO, pack: PACK, sword: SWORD };

// 读取当前姿态的蒙皮顶点（BakeMesh，模型局部空间），按主导骨骼分组，降采样后返回
function meshGroups(maxPerGroup) {
  const smr = getSMR();
  if (smr == null) return { ok: false, reason: 'smr-missing' };
  const mesh = new UE.Mesh();
  try { smr.BakeMesh(mesh); } catch (e) { return { ok: false, reason: 'bake-failed:' + e }; }
  const verts = mesh.vertices;
  const shared = smr.sharedMesh;
  const weights = shared.boneWeights;
  const bones = smr.bones;
  if (weights.Length != verts.Length) return { ok: false, reason: 'weight-count-mismatch', v: verts.Length, w: weights.Length };
  const idxToGroup = {};
  for (const g of Object.keys(GROUPS)) {
    for (const n of GROUPS[g]) {
      for (let i = 0; i < bones.Length; i++) {
        if (bones.get_Item(i) != null && bones.get_Item(i).name === n) idxToGroup[i] = g;
      }
    }
  }
  const buckets = { armR: [], armL: [], torso: [], pack: [], sword: [] };
  const counts = { armR: 0, armL: 0, torso: 0, pack: 0, sword: 0 };
  for (let i = 0; i < verts.Length; i++) {
    const bw = weights.get_Item(i);
    let best = bw.boneIndex0, bestW = bw.weight0;
    if (bw.weight1 > bestW) { best = bw.boneIndex1; bestW = bw.weight1; }
    if (bw.weight2 > bestW) { best = bw.boneIndex2; bestW = bw.weight2; }
    if (bw.weight3 > bestW) { best = bw.boneIndex3; bestW = bw.weight3; }
    const g = idxToGroup[best];
    if (!g) continue;
    counts[g]++;
    buckets[g].push(i);
  }
  const pts = {};
  const stride = {};
  for (const g of Object.keys(buckets)) {
    const list = buckets[g];
    const st = Math.max(1, Math.ceil(list.length / maxPerGroup));
    stride[g] = st;
    const arr = [];
    for (let k = 0; k < list.length; k += st) {
      const p = verts.get_Item(list[k]);
      arr.push([p.x, p.y, p.z]);
    }
    pts[g] = arr;
  }
  const scale = smr.transform.lossyScale.x;
  return { ok: true, vertexCount: verts.Length, counts, sampleCounts: Object.fromEntries(Object.keys(pts).map(k => [k, pts[k].length])), stride, scale: +scale.toFixed(4), pts };
}

function minPair(a, b) {
  let best = Infinity, bi = -1, bj = -1;
  if (!a || !b) return null;
  for (let i = 0; i < a.length; i++) {
    const p = a[i];
    for (let j = 0; j < b.length; j++) {
      const q = b[j];
      const dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < best) { best = d2; bi = i; bj = j; }
    }
  }
  return {
    local: +Math.sqrt(best).toFixed(4), indexA: bi, indexB: bj,
    aY: +a[bi][1].toFixed(3), bY: +b[bj][1].toFixed(3),
    aPoint: a[bi].map(v => +v.toFixed(3)), bPoint: b[bj].map(v => +v.toFixed(3)),
  };
}

function clearanceReport(maxPerGroup) {
  const g = meshGroups(maxPerGroup || 900);
  if (!g.ok) return g;
  const t = g.pts.torso;
  const report = {
    vertexCount: g.vertexCount,
    counts: g.counts,
    sampleCounts: g.sampleCounts,
    scale: g.scale,
    armR_torso: minPair(g.pts.armR, t),
    armL_torso: minPair(g.pts.armL, t),
    armR_pack: minPair(g.pts.armR, g.pts.pack),
    armL_pack: minPair(g.pts.armL, g.pts.pack),
    sword_pack: minPair(g.pts.sword, g.pts.pack),
    sword_torso: minPair(g.pts.sword, t),
  };
  for (const k of ['armR_torso', 'armL_torso', 'armR_pack', 'armL_pack', 'sword_pack', 'sword_torso']) {
    if (report[k]) report[k].worldCm = +(report[k].local * g.scale * 100).toFixed(1);
  }
  return report;
}

const FOREARM_GROUPS = {
  foreR: ['LowerArm.R', 'Hand.R'],
  foreL: ['LowerArm.L', 'Hand.L'],
  torso: ['Hips', 'Spine', 'Chest', 'Neck'],
  pack: ['Backpack', 'Gear.R', 'Gear.L'],
  sword: ['Sword'],
};

// 指定骨骼分组读取蒙皮顶点并降采样
function meshGroupsWith(groupDefs, maxPerGroup) {
  const smr = getSMR();
  if (smr == null) return { ok: false, reason: 'smr-missing' };
  const mesh = new UE.Mesh();
  try { smr.BakeMesh(mesh); } catch (e) { return { ok: false, reason: 'bake-failed:' + e }; }
  const verts = mesh.vertices;
  const weights = smr.sharedMesh.boneWeights;
  const bones = smr.bones;
  if (weights.Length != verts.Length) return { ok: false, reason: 'weight-count-mismatch' };
  const idxToGroup = {};
  for (const g of Object.keys(groupDefs)) {
    for (const n of groupDefs[g]) {
      for (let i = 0; i < bones.Length; i++) {
        if (bones.get_Item(i) != null && bones.get_Item(i).name === n) idxToGroup[i] = g;
      }
    }
  }
  const buckets = {};
  for (const g of Object.keys(groupDefs)) buckets[g] = [];
  for (let i = 0; i < verts.Length; i++) {
    const bw = weights.get_Item(i);
    let best = bw.boneIndex0, bestW = bw.weight0;
    if (bw.weight1 > bestW) { best = bw.boneIndex1; bestW = bw.weight1; }
    if (bw.weight2 > bestW) { best = bw.boneIndex2; bestW = bw.weight2; }
    if (bw.weight3 > bestW) { best = bw.boneIndex3; bestW = bw.weight3; }
    const g = idxToGroup[best];
    if (g) buckets[g].push(i);
  }
  const pts = {};
  const counts = {};
  for (const g of Object.keys(buckets)) {
    const list = buckets[g];
    counts[g] = list.length;
    const st = Math.max(1, Math.ceil(list.length / maxPerGroup));
    const arr = [];
    for (let k = 0; k < list.length; k += st) {
      const p = verts.get_Item(list[k]);
      arr.push([p.x, p.y, p.z]);
    }
    pts[g] = arr;
  }
  return { ok: true, scale: smr.transform.lossyScale.x, counts, pts };
}

// 前臂/手 vs 躯干、前臂/手 vs 背包挂件、剑 vs 躯干/背包
function clearanceForearm(maxPerGroup) {
  const g = meshGroupsWith(FOREARM_GROUPS, maxPerGroup || 800);
  if (!g.ok) return g;
  const r = {
    counts: g.counts,
    scale: +g.scale.toFixed(4),
    foreR_torso: minPair(g.pts.foreR, g.pts.torso),
    foreL_torso: minPair(g.pts.foreL, g.pts.torso),
    foreR_pack: minPair(g.pts.foreR, g.pts.pack),
    foreL_pack: minPair(g.pts.foreL, g.pts.pack),
    sword_torso: minPair(g.pts.sword, g.pts.torso),
    sword_pack: minPair(g.pts.sword, g.pts.pack),
  };
  for (const k of ['foreR_torso', 'foreL_torso', 'foreR_pack', 'foreL_pack', 'sword_torso', 'sword_pack']) {
    if (r[k]) r[k].worldCm = +(r[k].local * g.scale * 100).toFixed(1);
  }
  return r;
}

async function pressFor(key, frames, onSample) {
  await input.keyboard([{ type: 'down', key }]);
  try {
    for (let i = 0; i < frames; i++) { if (onSample) await onSample(i); await awaitFrames(1); }
  } finally {
    await input.keyboard([{ type: 'up', key }]);
  }
}

function stopMotion() {
  try { CS.DouyinActorService.GetLocalActor().StopMove(); } catch (e) { }
}

function speedFromSamples(samples) {
  const out = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    const dt = b.time - a.time;
    if (dt <= 0) continue;
    const d = Math.hypot(b.actor.pos.x - a.actor.pos.x, b.actor.pos.z - a.actor.pos.z);
    out.push(+(d / dt).toFixed(3));
  }
  return out;
}

function median(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

module.exports = {
  UE, getBinding, findModel, readWorld, readState, readLua, pick, v3,
  getSMR, boneMap, boneSnapshot, clearanceReport, meshGroups, clearanceForearm, meshGroupsWith,
  pressFor, stopMotion, speedFromSamples, median,
};
