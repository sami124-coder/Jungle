const h = require('./helpers.js');
h.resetBindingCache();
const key = await h.hunterBindingKey();

const findSrc = `
local buttons = CS.UnityEngine.Object.FindObjectsOfType(typeof(CS.UnityEngine.UI.Button))
local found = nil
for i = 0, buttons.Length - 1 do
  local b = buttons[i]
  if b.gameObject.name == 'Jump' and b.gameObject.activeInHierarchy and b.interactable then
    found = b
    break
  end
end
if found == nil then return { ok = false } end
local r = found.transform:GetComponent(typeof(CS.UnityEngine.RectTransform))
local pos = r.position
return { ok = true, name = found.gameObject.name, active = found.gameObject.activeInHierarchy, interactable = found.interactable, screen = { x = pos.x, y = pos.y, w = r.rect.width, h = r.rect.height } }
`;

const info = await lua.eval(key, findSrc);
const series = [];
async function observe() {
  for (let i = 0; i < 40; i++) {
    const p = await h.readPlayer();
    series.push({ f: CS.UnityEngine.Time.frameCount, y: +p.pos.y.toFixed(4), x: +p.pos.x.toFixed(2), z: +p.pos.z.toFixed(2), vy: +p.vel.y.toFixed(3), g: p.grounded, cy: +p.camera.y.toFixed(4) });
    await awaitFrames(1);
  }
}
async function press() {
  await awaitFrames(3);
  return await lua.eval(key, `
local buttons = CS.UnityEngine.Object.FindObjectsOfType(typeof(CS.UnityEngine.UI.Button))
for i = 0, buttons.Length - 1 do
  local b = buttons[i]
  if b.gameObject.name == 'Jump' and b.gameObject.activeInHierarchy and b.interactable then
    b.onClick:Invoke()
    return true
  end
end
return false
`);
}
let invoked = null;
await Promise.all([observe(), (async () => { invoked = await press(); })()]);
return {
  info, invoked,
  maxY: Math.max(...series.map(s => s.y)),
  minY: Math.min(...series.map(s => s.y)),
  airborne: series.filter(s => s.g === false).length,
  series,
};
