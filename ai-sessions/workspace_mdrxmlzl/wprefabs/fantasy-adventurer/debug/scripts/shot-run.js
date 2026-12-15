// 截图取景：优化后 Run 侧视（摆动腿最高点冻结）
const A = require('./anim.js');
const UE = A.UE;
const binding = await A.getBinding();
const cam = CS.DouyinCameraService;
const snap = A.createSnapshotter(binding.bindingKey, A.model());
async function setState(move, running) {
  return await lua.eval(binding.bindingKey, `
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
return { moveOk = setUp(Update, 'moveMag', ${move}), runOk = setUp(Update, 'isRunning', ${running ? 'true' : 'false'}), turnOk = setUp(Update, 'turnTimer', 0) }
`);
}
UE.Time.timeScale = 1;
try { CS.DouyinActorService.GetLocalActor().StopMove(); } catch (e) { }
await awaitFrames(2);
cam.SetYaw(90); cam.SetPitch(6); cam.SetDistance(2.4);
await setState(1, true);
UE.Time.timeScale = 0.1;
await awaitFrames(2);
let picked = null;
for (let i = 0; i < 40; i++) {
  const s = await snap();
  const lift = Math.max(s.footL.y, s.footR.y) - Math.min(s.footL.y, s.footR.y);
  if (s.clip === 'Run' && lift > 0.24) { picked = { f: s.f, lift }; break; }
  await awaitFrames(1);
}
UE.Time.timeScale = 0;
await awaitFrames(1);
const fin = await snap();
return { picked, frozen: { clip: fin.clip, f: fin.f, lean: fin.lean, footLy: +fin.footL.y.toFixed(3), footRy: +fin.footR.y.toFixed(3), toeLy: +fin.toeL.y.toFixed(3), toeRy: +fin.toeR.y.toFixed(3) }, timeScale: UE.Time.timeScale };
