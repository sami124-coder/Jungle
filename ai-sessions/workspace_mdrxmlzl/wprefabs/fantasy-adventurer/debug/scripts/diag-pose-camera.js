// 诊断：相机控制能力 + 强制动画状态以便冻结取景（moveMag/setupvalue）
const A = require('./anim.js');
const UE = A.UE;
const binding = await A.getBinding();
const cam = CS.DouyinCameraService;
const methods = [];
for (const k of ['GetYaw', 'SetYaw', 'GetPitch', 'SetPitch', 'GetDistance', 'SetDistance', 'ResetCamera', 'SetFollowTarget']) {
  try { methods.push({ k, type: typeof cam[k] }); } catch (e) { methods.push({ k, err: String(e) }); }
}

const setState = async (move, running) => await lua.eval(binding.bindingKey, `
local function setUp(fn, name, value)
  if type(fn) ~= 'function' then return false end
  local i = 1
  while true do
    local n = debug.getupvalue(fn, i)
    if n == nil then return false end
    if n == name then
      local ok = pcall(debug.setupvalue, fn, i, value)
      return ok
    end
    i = i + 1
  end
end
local a = setUp(Update, 'moveMag', ${move})
local b = setUp(Update, 'isRunning', ${running ? 'true' : 'false'})
return { moveOk = a, runOk = b }
`);

const before = methods;
const set = await setState(1, false);
await awaitFrames(3);
const l1 = await A.readLuaState(binding.bindingKey);
const s1 = await A.createSnapshotter(binding.bindingKey, A.model())();
await setState(0, false);
await awaitFrames(2);
const s2 = await A.createSnapshotter(binding.bindingKey, A.model())();
let yawInfo = null;
try {
  cam.SetYaw(90);
  cam.SetPitch(6);
  if (cam.SetDistance) cam.SetDistance(2.4);
  await awaitFrames(2);
  yawInfo = { yaw: cam.GetYaw(), pitch: cam.GetPitch() };
} catch (e) { yawInfo = { err: String(e) }; }
return { methods: before, set, clipAfterSet: l1.currentClip && l1.currentClip.value, poseSample: { clip: s1.clip, lift: +(Math.max(s1.footL.y, s1.footR.y) - Math.min(s1.footL.y, s1.footR.y)).toFixed(3) }, afterRestore: s2.clip, yawInfo };
