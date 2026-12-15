// 公共调试辅助：定位脚本 binding、读取 Lua 私有状态、读取角色/模型/相机世界状态
const UE = CS.UnityEngine;

async function getBinding() {
  const bindings = await lua.bindings();
  const b = bindings.find(x => x.referenceName === 'adventurer-controller.lua');
  if (!b) throw new Error('adventurer-controller binding missing; got ' + bindings.map(x => x.referenceName).join(','));
  return b;
}

const LUA_STATE_SRC = `
local names = { 'localActor', 'moveMag', 'jumpTimer', 'landTimer', 'currentClip', 'animatorResolved', 'originalSpeed', 'WalkSpeed', 'RunSpeed', 'RunThreshold', 'jumping', 'jumpOffset', 'jumpVelocity', 'jumpElapsed', 'modelYaw' }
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
    if i > 60 then break end
  end
end
scan(Update)
scan(Start)
scan(LateUpdate)
scan(attachLocalActor)
scan(playClip)
return out
`;

async function readLuaState(bindingKey) {
  return await lua.eval(bindingKey, LUA_STATE_SRC);
}

function v3(v) { return v ? { x: +v.x.toFixed(4), y: +v.y.toFixed(4), z: +v.z.toFixed(4) } : null; }

function findModel() {
  return UE.GameObject.Find('冒险家角色');
}

function currentCamera() {
  let yaw = null, pitch = null;
  try { yaw = CS.DouyinCameraService.GetYaw(); } catch (e) { yaw = 'err:' + e; }
  try { pitch = CS.DouyinCameraService.GetPitch(); } catch (e) { pitch = 'err:' + e; }
  return { yaw, pitch };
}

function readWorld() {
  const actor = CS.DouyinActorService.GetLocalActor();
  const go = findModel();
  const modelTr = go != null ? go.transform : null;
  return {
    frame: UE.Time.frameCount,
    time: +UE.Time.time.toFixed(3),
    actor: actor == null ? null : {
      pos: v3(actor.position),
      rotY: +actor.rotation.eulerAngles.y.toFixed(2),
      grounded: actor.IsGrounded(),
      vel: v3(actor.velocity),
      speed: +actor.speed.toFixed(3),
    },
    model: modelTr == null ? null : {
      pos: v3(modelTr.position),
      rotY: +modelTr.rotation.eulerAngles.y.toFixed(2),
    },
    camera: currentCamera(),
  };
}

async function readAll(bindingKey) {
  const w = readWorld();
  const l = await readLuaState(bindingKey);
  const pick = k => (l[k] && l[k].found ? l[k].value : null);
  return {
    ...w,
    lua: {
      moveMag: pick('moveMag'),
      jumpTimer: pick('jumpTimer'),
      landTimer: pick('landTimer'),
      currentClip: pick('currentClip'),
      animatorResolved: pick('animatorResolved'),
      originalSpeed: pick('originalSpeed'),
      jumping: pick('jumping'),
      jumpOffset: pick('jumpOffset'),
      modelYaw: pick('modelYaw'),
    },
  };
}

function round(n, d) { const m = Math.pow(10, d); return Math.round(n * m) / m; }

function distXZ(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

async function holdKey(key, frames, onSample) {
  await input.keyboard([{ type: 'down', key }]);
  try {
    for (let i = 0; i < frames; i++) {
      if (onSample) await onSample(i);
      await awaitFrames(1);
    }
  } finally {
    await input.keyboard([{ type: 'up', key }]);
  }
}

async function stopMotion() {
  try { CS.DouyinActorService.GetLocalActor().StopMove(); } catch (e) { }
}

function summarizeSamples(samples) {
  const clips = [];
  for (const s of samples) {
    const c = s.lua && s.lua.currentClip;
    if (c && (clips.length === 0 || clips[clips.length - 1] !== c)) clips.push(c);
  }
  return { clipSequence: clips, sampleCount: samples.length };
}

module.exports = { UE, getBinding, readLuaState, readWorld, readAll, findModel, holdKey, stopMotion, summarizeSamples, distXZ, round, v3 };
