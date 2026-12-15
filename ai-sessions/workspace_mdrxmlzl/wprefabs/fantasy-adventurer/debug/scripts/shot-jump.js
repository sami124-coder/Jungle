// 截图取景：跳跃最高点（真实 Space 起跳后冻结）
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
await awaitFrames(4);
const yaw = A.model().transform.eulerAngles.y;
cam.SetYaw(yaw + 60); cam.SetPitch(4); cam.SetDistance(2.6);
await awaitFrames(2);
UE.Time.timeScale = 0.1;
await awaitFrames(1);
await input.keyboard([{ type: 'press', key: 'Space' }]);
let peak = 0;
for (let i = 0; i < 24; i++) {
  const s = await snap();
  peak = Math.max(peak, s.m.y - s.a.y);
  if (s.jumpOffset >= 0.5) break;
  await awaitFrames(1);
}
UE.Time.timeScale = 0;
await awaitFrames(1);
const fin = await snap();
return { peak: +peak.toFixed(3), frozen: { clip: fin.clip, f: fin.f, offY: +(fin.m.y - fin.a.y).toFixed(3), grounded: fin.grounded }, timeScale: UE.Time.timeScale, camYaw: cam.GetYaw() };
