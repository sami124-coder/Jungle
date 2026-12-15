// 取景：Walk 摆动腿最高点，侧视冻结（临时抬高 RunThreshold 隔离 Walk）
const A = require('./anim.js');
const UE = A.UE;
const binding = await A.getBinding();
const cam = CS.DouyinCameraService;
const snap = A.createSnapshotter(binding.bindingKey, A.model());

async function luaSet(expr) { try { return await lua.eval(binding.bindingKey, expr); } catch (e) { return 'err:' + e; } }

const setState = async (move, running) => await lua.eval(binding.bindingKey, `
local function setUp(fn, name, value)
  if type(fn) ~= 'function' then return false end
  local i = 1
  while true do
    local n = debug.getupvalue(fn, i)
    if n == nil then return false end
    if n == name then return pcall(debug.setupvalue, fn, i, value) end
    i = i + 1
  end
end
return { moveOk = setUp(Update, 'moveMag', ${move}), runOk = setUp(Update, 'isRunning', ${running ? 'true' : 'false'}) }
`);

UE.Time.timeScale = 1;
try { CS.DouyinActorService.GetLocalActor().StopMove(); } catch (e) { }
await awaitFrames(2);
const originalThreshold = await luaSet('return RunThreshold');
await luaSet('RunThreshold = 5');
cam.SetYaw(90); cam.SetPitch(6); cam.SetDistance(2.4);
await setState(1, false);
UE.Time.timeScale = 0.1;
await awaitFrames(2);
let picked = null;
for (let i = 0; i < 40; i++) {
  const s = await snap();
  const lift = Math.max(s.footL.y, s.footR.y) - Math.min(s.footL.y, s.footR.y);
  if (s.clip === 'Walk' && lift > 0.06) { picked = { f: s.f, lift }; break; }
  await awaitFrames(1);
}
UE.Time.timeScale = 0;
await awaitFrames(1);
const fin = await snap();
return {
  picked, thresholdDuring: 5, thresholdOriginal: originalThreshold,
  frozen: {
    clip: fin.clip, f: fin.f, lift: +(Math.max(fin.footL.y, fin.footR.y) - Math.min(fin.footL.y, fin.footR.y)).toFixed(4),
    footLy: +fin.footL.y.toFixed(4), footRy: +fin.footR.y.toFixed(4),
    toeLy: +fin.toeL.y.toFixed(4), toeRy: +fin.toeR.y.toFixed(4), lean: fin.lean,
  },
  timeScale: UE.Time.timeScale, camera: { yaw: cam.GetYaw(), pitch: cam.GetPitch() },
};
