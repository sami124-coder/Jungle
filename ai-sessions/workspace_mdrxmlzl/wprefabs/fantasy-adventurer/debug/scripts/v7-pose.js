// 冻结某段动画姿态用于近景截图（临时注入 moveMag / sprint 判定，仅用于形态观察）
const h = require('./v-helpers.js');
const UE = h.UE;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();

const MODE = 'idle'; // idle | walk | run | sprint | jump | restore

const INJECT = `
local function findIdx(fn, name)
  local i = 1
  while true do
    local n = debug.getupvalue(fn, i)
    if n == nil then return nil end
    if n == name then return i end
    i = i + 1
  end
end
local mi = findIdx(Update, 'moveMag')
local si = findIdx(Update, 'isSprintKeyHeld')
__origSprintCheck = __origSprintCheck or select(2, debug.getupvalue(Update, si))
local okMove = false
if mi ~= nil then okMove = debug.setupvalue(Update, mi, __targetMag) end
if __wantSprint then
  if si ~= nil then debug.setupvalue(Update, si, function() return true end) end
else
  if si ~= nil then debug.setupvalue(Update, si, __origSprintCheck) end
end
return { moveIndex = mi, sprintIndex = si, okMove = okMove }
`;

const RESTORE = `
local function findIdx(fn, name)
  local i = 1
  while true do
    local n = debug.getupvalue(fn, i)
    if n == nil then return nil end
    if n == name then return i end
    i = i + 1
  end
end
local mi = findIdx(Update, 'moveMag')
local si = findIdx(Update, 'isSprintKeyHeld')
if mi ~= nil then debug.setupvalue(Update, mi, 0) end
if si ~= nil and __origSprintCheck ~= nil then debug.setupvalue(Update, si, __origSprintCheck) end
return { restored = true }
`;

function setCam(yaw, pitch, dist) {
  try { CS.DouyinCameraService.SetYaw(yaw); CS.DouyinCameraService.SetPitch(pitch); CS.DouyinCameraService.SetDistance(dist); } catch (e) { }
}

if (MODE === 'restore') {
  const r = await lua.eval(binding.bindingKey, RESTORE);
  UE.Time.timeScale = 1;
  await awaitFrames(4);
  const s = await h.readState(binding.bindingKey);
  return { mode: MODE, restore: r, timeScale: UE.Time.timeScale, clip: s.lua.clip, mag: s.lua.moveMag };
}

let inject = null;
if (MODE === 'idle') {
  UE.Time.timeScale = 1;
  await awaitFrames(6);
  setCam(165, 6, 0.75);
  UE.Time.timeScale = 0.02;
  await awaitFrames(2);
} else if (MODE === 'jump') {
  await input.keyboard([{ type: 'press', key: 'Space' }]);
  await awaitFrames(1);
  setCam(180, 4, 1.4);
  UE.Time.timeScale = 0.03;
  await awaitFrames(2);
} else {
  const prelude = MODE === 'sprint'
    ? 'local __targetMag = 1 local __wantSprint = true '
    : (MODE === 'run' ? 'local __targetMag = 1 local __wantSprint = false ' : 'local __targetMag = 0.4 local __wantSprint = false ');
  UE.Time.timeScale = 1;
  await awaitFrames(6);
  inject = await lua.eval(binding.bindingKey, prelude + INJECT);
  await awaitFrames(4);
  setCam(165, 6, 0.75);
  UE.Time.timeScale = 0.02;
  await awaitFrames(2);
}

const s = await h.readState(binding.bindingKey);
const clear = h.clearanceForearm(700);
return {
  mode: MODE,
  inject,
  timeScale: UE.Time.timeScale,
  clip: s.lua.clip,
  mag: s.lua.moveMag,
  sprintHeld: s.lua.sprintHeld,
  camera: s.camera,
  clearance: {
    armR: clear.foreR_torso, armL: clear.foreL_torso,
    armRpack: clear.foreR_pack, armLpack: clear.foreL_pack,
    swordTorso: clear.sword_torso, swordPack: clear.sword_pack,
  },
};
