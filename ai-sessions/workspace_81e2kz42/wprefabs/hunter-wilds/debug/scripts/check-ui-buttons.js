const h = require('./helpers.js');
const src = `
local canvases = CS.UnityEngine.Object.FindObjectsOfType(typeof(CS.UnityEngine.Canvas))
local out = {}
for i = 0, canvases.Length - 1 do
  local c = canvases[i]
  local go = c.gameObject
  local chain = {}
  local t = go.transform
  for k = 1, 6 do
    chain[#chain+1] = tostring(t.gameObject.name)
    t = t.parent
    if t == nil then break end
  end
  out[#out+1] = { canvas = tostring(go.name), chain = table.concat(chain, '<-'), active = go.activeInHierarchy, order = c.sortingOrder }
  local buttons = go:GetComponentsInChildren(typeof(CS.UnityEngine.UI.Button), true)
  for b = 0, buttons.Length - 1 do
    local btn = buttons[b]
    local r = btn.transform:GetComponent(typeof(CS.UnityEngine.RectTransform))
    local pos = r.position
    local rect = r.rect
    out[#out+1] = { button = tostring(btn.gameObject.name), parent = tostring(btn.transform.parent and btn.transform.parent.gameObject.name or ''), active = btn.gameObject.activeInHierarchy, interactable = btn.interactable, screen = string.format('%.0f,%.0f size=%.0f,%.0f', pos.x, pos.y, rect.width, rect.height), listeners = btn.onClick ~= nil }
  end
end
return out
`;
return await lua.eval(await h.hunterBindingKey(), src);
