// å–æ™¯ï¼šRun æœ€å¤§å‰å€¾æ—¶çš„èƒŒé¢è¿‘æ™¯ï¼ˆæ£€æŸ¥èƒŒåŒ…æŽ¥ç¼/åˆ†ç¦»ï¼‰ï¼›å¹¶æ¢å¤ä¸Šä¸€æ®µçš„ timeScale/RunThreshold çŠ¶æ€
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
await luaSet('RunThreshold = 0.75');
await setState(0, false);
await awaitFrames(2);
cam.SetYaw(0); cam.SetPitch(10); cam.SetDistance(1.15);
await setState(1, true);
UE.Time.timeScale = 0.1;
await awaitFrames(2);
let picked = null;
let maxLean = -99;
for (let i = 0; i < 40; i++) {
  const s = await snap();
  if (s.clip === 'Run' && s.lean > maxLean) maxLean = s.lean;
  if (s.clip === 'Run' && s.lean > 18.0) { picked = { f: s.f, lean: s.lean, clip: s.clip }; break; }
  await awaitFrames(1);
}
UE.Time.timeScale = 0;
await awaitFrames(1);
const fin = await snap();
return { picked, maxLean: +maxLean.toFixed(2), frozen: { clip: fin.clip, f: fin.f, lean: fin.lean, footLy: +fin.footL.y.toFixed(3), footRy: +fin.footR.y.toFixed(3), chestY: +(fin.chest.y - fin.a.y).toFixed(3), backpackY: +(fin.backpack.y - fin.a.y).toFixed(3), backpackOffset: +Math.hypot(fin.backpack.x - fin.chest.x, fin.backpack.y - fin.chest.y, fin.backpack.z - fin.chest.z).toFixed(4) }, thresholdNow: await luaSet('return RunThreshold'), timeScale: UE.Time.timeScale, camera: { yaw: cam.GetYaw(), pitch: cam.GetPitch() } };

