// 截图取景：TurnL 中段（真实 W→A 输入触发后冻结）
const A = require('./anim.js');
const UE = A.UE;
const binding = await A.getBinding();
const cam = CS.DouyinCameraService;
const snap = A.createSnapshotter(binding.bindingKey, A.model());
async function setv(name, value) {
  return await lua.eval(binding.bindingKey, `
local function setUp(fn, n, v)
  if type(fn) ~= 'function' then return false end
  local i = 1
  while true do
    local x = debug.getupvalue(fn, i)
    if x == nil then return false end
    if x == n then return pcall(debug.setupvalue, fn, i, v) end
    i = i + 1
  end
end
return setUp(Update, '${name}', ${value})
`);
}
UE.Time.timeScale = 1;
try { CS.DouyinActorService.GetLocalActor().StopMove(); } catch (e) { }
await setv('moveMag', 0); await setv('isRunning', false); await setv('turnTimer', 0);
await awaitFrames(3);
const go = A.model();
const yaw = go.transform.eulerAngles.y;
cam.SetYaw(yaw + 35); cam.SetPitch(8); cam.SetDistance(2.4);
await awaitFrames(2);
UE.Time.timeScale = 0.1;
await input.keyboard([{ type: 'down', key: 'w' }]);
for (let i = 0; i < 3; i++) await awaitFrames(1);
await input.keyboard([{ type: 'down', key: 'a' }]);
let found = null;
for (let i = 0; i < 12; i++) {
  const s = await snap();
  if (s.clip === 'TurnL') { found = s.f; break; }
  await awaitFrames(1);
}
for (let i = 0; i < 4; i++) await awaitFrames(1);
const mid = await snap();
await setv('turnTimer', 5);
UE.Time.timeScale = 0;
await awaitFrames(1);
await input.keyboard([{ type: 'up', key: 'a' }]);
await input.keyboard([{ type: 'up', key: 'w' }]);
const fin = await snap();
return { found, mid: { f: mid.f, clip: mid.clip, hipTwist: +require('./anim.js').r4(((mid.hipsYaw - mid.modelYaw + 540) % 360) - 180), chestTwist: +require('./anim.js').r4(((mid.chestYaw - mid.modelYaw + 540) % 360) - 180), modelYaw: mid.modelYaw, actorYaw: mid.actorYaw }, frozen: { clip: fin.clip, f: fin.f }, timeScale: UE.Time.timeScale, camYaw: cam.GetYaw() };
