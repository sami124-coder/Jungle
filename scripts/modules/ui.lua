---@id acd0d00e-da78-4348-94fe-c44ec352f224
---@referenceName ui.lua
---@assetRef eyJhc3NldElkIjoiOTQ3NjM0NDMzMDQ5OCIsImFzc2V0VXJpIjoiaGFtbGV0LXVnYy9haWdjX2VkaXRvci9kZXYvdW5pdHkvOTQyMDQxODU3MDQ5OC5nbGIiLCJyZWZlcmVuY2VOYW1lIjoidWkubHVhIn0
local UnityEngine = CS.UnityEngine
local UI = CS.UnityEngine.UI

local resourceId = "ui-hule-fullscreen-game"
local root = nil
local nodes = {}
local listeners = {}

local TILE_SIZE = 82
local SLOT_COUNT = 7
local TOTAL_TILES = 48

local state = "menu"
local tray = {}
local remaining = TOTAL_TILES
local matchedGroups = 0
local feedbackTimer = 0

local slotPositions = {
  { x = 643, y = 775 }, { x = 733, y = 775 }, { x = 823, y = 775 }, { x = 913, y = 775 },
  { x = 1003, y = 775 }, { x = 1093, y = 775 }, { x = 1183, y = 775 },
}

local tileDefs = {
  { id=1, kind="carrot", x=662, y=246, layer=1 }, { id=2, kind="bell", x=754, y=246, layer=1 }, { id=3, kind="leaf", x=846, y=246, layer=1 },
  { id=4, kind="fish", x=938, y=246, layer=1 }, { id=5, kind="cake", x=1030, y=246, layer=1 }, { id=6, kind="gem", x=1122, y=246, layer=1 },
  { id=7, kind="mushroom", x=662, y=334, layer=1 }, { id=8, kind="sun", x=754, y=334, layer=1 }, { id=9, kind="carrot", x=846, y=334, layer=1 },
  { id=10, kind="bell", x=938, y=334, layer=1 }, { id=11, kind="leaf", x=1030, y=334, layer=1 }, { id=12, kind="fish", x=1122, y=334, layer=1 },
  { id=13, kind="cake", x=662, y=422, layer=1 }, { id=14, kind="gem", x=754, y=422, layer=1 }, { id=15, kind="mushroom", x=846, y=422, layer=1 },
  { id=16, kind="sun", x=938, y=422, layer=1 }, { id=17, kind="carrot", x=1030, y=422, layer=1 }, { id=18, kind="bell", x=1122, y=422, layer=1 },

  { id=19, kind="leaf", x=708, y=290, layer=2 }, { id=20, kind="fish", x=800, y=290, layer=2 }, { id=21, kind="cake", x=892, y=290, layer=2 },
  { id=22, kind="gem", x=984, y=290, layer=2 }, { id=23, kind="mushroom", x=1076, y=290, layer=2 }, { id=24, kind="sun", x=708, y=378, layer=2 },
  { id=25, kind="carrot", x=800, y=378, layer=2 }, { id=26, kind="bell", x=892, y=378, layer=2 }, { id=27, kind="leaf", x=984, y=378, layer=2 },
  { id=28, kind="fish", x=1076, y=378, layer=2 }, { id=29, kind="cake", x=708, y=466, layer=2 }, { id=30, kind="gem", x=800, y=466, layer=2 },
  { id=31, kind="mushroom", x=892, y=466, layer=2 }, { id=32, kind="sun", x=984, y=466, layer=2 }, { id=33, kind="carrot", x=1076, y=466, layer=2 },

  { id=34, kind="bell", x=800, y=334, layer=3 }, { id=35, kind="leaf", x=892, y=334, layer=3 }, { id=36, kind="fish", x=984, y=334, layer=3 },
  { id=37, kind="cake", x=800, y=422, layer=3 }, { id=38, kind="gem", x=892, y=422, layer=3 }, { id=39, kind="mushroom", x=984, y=422, layer=3 },
  { id=40, kind="sun", x=800, y=510, layer=3 }, { id=41, kind="carrot", x=892, y=510, layer=3 }, { id=42, kind="bell", x=984, y=510, layer=3 },

  { id=43, kind="leaf", x=846, y=378, layer=4 }, { id=44, kind="fish", x=938, y=378, layer=4 }, { id=45, kind="cake", x=1030, y=378, layer=4 },
  { id=46, kind="gem", x=846, y=466, layer=4 }, { id=47, kind="mushroom", x=938, y=466, layer=4 }, { id=48, kind="sun", x=1030, y=466, layer=4 },
}

local tileById = {}

local kindNames = {
  carrot = "萝卜", bell = "铃铛", leaf = "叶子", fish = "小鱼",
  cake = "蛋糕", gem = "宝石", mushroom = "蘑菇", sun = "太阳",
}

local function warn(msg)
  UnityEngine.Debug.LogWarning("[" .. resourceId .. "] " .. msg)
end

local function pad2(n)
  if n < 10 then return "0" .. tostring(n) end
  return tostring(n)
end

local function tileRootName(id) return "tile" .. pad2(id) .. "Root" end
local function tileIconName(id) return "tile" .. pad2(id) .. "Icon" end
local function tileButtonName(id) return "tile" .. pad2(id) .. "Button" end
local function tileLockName(id) return "tile" .. pad2(id) .. "Lock" end

local kindFallbackGlyph = {
  carrot = "萝", bell = "铃", leaf = "叶", fish = "鱼",
  cake = "糕", gem = "宝", mushroom = "菇", sun = "日",
}

-- Emoji glyphs are not reliable in the Runtime UI Text font fallback path.  The
-- hidden 1x1 source images in HTML provide stable sprites for every tile kind.
-- The three existing usable PNG drawings are kept through sourceCarrot/Bell/Leaf;
-- the previously emoji-only kinds use deterministic SVG fallback icons.
local sourceIconByKind = {
  carrot = "sourceCarrotIcon",
  bell = "sourceBellIcon",
  leaf = "sourceLeafIcon",
  fish = "sourceFishIcon",
  cake = "sourceCakeIcon",
  gem = "sourceGemIcon",
  mushroom = "sourceMushroomIcon",
  sun = "sourceSunIcon",
}

local function kindDisplay(kind)
  local label = kindNames[kind] or kind
  return label
end

local function findChild(parent, childName)
  if parent == nil then return nil end
  if parent.name == childName then return parent end
  local t = parent.transform
  for i = 0, t.childCount - 1 do
    local found = findChild(t:GetChild(i).gameObject, childName)
    if found ~= nil then return found end
  end
  return nil
end

local function node(name)
  if nodes[name] == nil then
    nodes[name] = findChild(root, name)
    if nodes[name] == nil then warn("missing node: " .. name) end
  end
  return nodes[name]
end

local function setActive(name, active)
  local go = node(name)
  if go ~= nil and go.activeSelf ~= active then go:SetActive(active) end
end

local function setText(name, value)
  local go = node(name)
  if go == nil then return end
  local txt = go:GetComponent(typeof(UI.Text))
  if txt ~= nil then txt.text = tostring(value) end
end

local function getImageSprite(name)
  local go = node(name)
  if go == nil then return nil end
  local image = go:GetComponent(typeof(UI.Image))
  if image == nil then return nil end
  return image.sprite
end

local function setImageSprite(name, sprite)
  if sprite == nil then return false end
  local go = node(name)
  if go == nil then return false end
  local image = go:GetComponent(typeof(UI.Image))
  if image == nil then return false end
  image.sprite = sprite
  image.enabled = true
  return true
end

local function setButtonFallbackGlyph(name, glyph, visible, locked)
  local go = node(name)
  if go == nil then return end
  local txt = go:GetComponent(typeof(UI.Text))
  if txt == nil then return end
  if visible then
    txt.text = glyph or "?"
    txt.fontSize = 46
    txt.alignment = UnityEngine.TextAnchor.MiddleCenter
    txt.fontStyle = UnityEngine.FontStyle.Bold
    if locked then
      txt.color = UnityEngine.Color(0.93, 0.87, 0.68, 0.56)
    else
      txt.color = UnityEngine.Color(1.0, 0.96, 0.76, 1.0)
    end
  else
    txt.text = ""
    txt.fontSize = 1
    txt.color = UnityEngine.Color(0, 0, 0, 0)
  end
end

local function applyTileVisual(def, locked)
  local sourceIcon = sourceIconByKind[def.kind]
  if sourceIcon ~= nil then
    local sprite = getImageSprite(sourceIcon)
    local hasSprite = setImageSprite(tileIconName(def.id), sprite)
    setActive(tileIconName(def.id), hasSprite)
    setButtonFallbackGlyph(tileButtonName(def.id), kindFallbackGlyph[def.kind], not hasSprite, locked)
  else
    setActive(tileIconName(def.id), false)
    setButtonFallbackGlyph(tileButtonName(def.id), kindFallbackGlyph[def.kind], true, locked)
  end
end

local function applyStartIconVisuals()
  setImageSprite("startIconA", getImageSprite(sourceIconByKind.carrot))
  setImageSprite("startIconB", getImageSprite(sourceIconByKind.gem))
  setImageSprite("startIconC", getImageSprite(sourceIconByKind.sun))
end

-- x/y are local top-left coordinates inside the full-screen tileLayer/root coordinate space; pivot is forced to top-left.
local function setTopLeft(name, x, y, w, h)
  local go = node(name)
  if go == nil then return end
  local rt = go:GetComponent(typeof(UnityEngine.RectTransform))
  if rt == nil then return end
  rt.anchorMin = UnityEngine.Vector2(0, 1)
  rt.anchorMax = UnityEngine.Vector2(0, 1)
  rt.pivot = UnityEngine.Vector2(0, 1)
  rt.anchoredPosition = UnityEngine.Vector2(x, -y)
  if w ~= nil and h ~= nil then rt.sizeDelta = UnityEngine.Vector2(w, h) end
end

local function setWidth(name, width)
  local go = node(name)
  if go == nil then return end
  local rt = go:GetComponent(typeof(UnityEngine.RectTransform))
  if rt ~= nil then rt.sizeDelta = UnityEngine.Vector2(width, rt.sizeDelta.y) end
end

local function addClick(name, fn)
  local go = node(name)
  if go == nil then return end
  local btn = go:GetComponent(typeof(UI.Button))
  if btn == nil then warn("missing Button component: " .. name); return end
  local handler = function() fn() end
  btn.onClick:AddListener(handler)
  table.insert(listeners, { button = btn, handler = handler })
end

local function showFeedback(text, seconds)
  setText("feedbackText", text)
  setActive("feedbackSkin", true)
  setActive("feedbackText", true)
  feedbackTimer = seconds or 1.25
end

local function overlap(a, b)
  local ox = math.min(a.x + TILE_SIZE, b.x + TILE_SIZE) - math.max(a.x, b.x)
  local oy = math.min(a.y + TILE_SIZE, b.y + TILE_SIZE) - math.max(a.y, b.y)
  return ox > 10 and oy > 10
end

local function isSelectable(def)
  if not def.active or def.inTray or def.removed then return false end
  for _, other in ipairs(tileDefs) do
    if other.active and (not other.inTray) and (not other.removed) and other.layer > def.layer and overlap(def, other) then
      return false
    end
  end
  return true
end

local function refreshLocks()
  for _, def in ipairs(tileDefs) do
    local visible = def.active and (not def.inTray) and (not def.removed)
    setActive(tileRootName(def.id), def.active and not def.removed)
    local locked = visible and not isSelectable(def)
    if def.active and not def.removed then applyTileVisual(def, locked) end
    setActive(tileLockName(def.id), locked)
  end
end

local function updateHud()
  setText("remainingText", "剩余 " .. remaining)
  setText("trayCountText", "槽位 " .. #tray .. "/" .. SLOT_COUNT)
  setText("matchCountText", "消除 " .. matchedGroups)
  local done = (TOTAL_TILES - remaining) / TOTAL_TILES
  setWidth("progressFillSkin", 182 * math.max(0, math.min(1, done)))
end

local function arrangeTray()
  for index, id in ipairs(tray) do
    local pos = slotPositions[index]
    local name = tileRootName(id)
    setTopLeft(name, pos.x, pos.y, TILE_SIZE, TILE_SIZE)
    local go = node(name)
    if go ~= nil then go.transform:SetAsLastSibling() end
  end
  updateHud()
end

local function finishGame(win)
  if state == "won" or state == "failed" then return end
  state = win and "won" or "failed"
  setActive("resultOverlay", true)
  setActive("victoryMascotIcon", win)
  setActive("failureMascotIcon", not win)
  if win then
    setText("resultTitleText", "通关成功")
    setText("resultSummaryText", "所有图块都清空啦！\n你完成了本局叠层收纳。")
    setText("resultDetailText", "三消组数 " .. matchedGroups .. "，槽位保持清爽！")
    showFeedback("胜利！牌面全部清空", 2.0)
  else
    setText("resultTitleText", "收纳失败")
    setText("resultSummaryText", "收纳槽被塞满了。\n没有 3 个相同图块可以消除。")
    setText("resultDetailText", "试试优先凑同类图块，避免杂牌进槽。")
    showFeedback("失败！槽位已满", 2.0)
  end
end

local function removeThree(kind)
  local removedNow = 0
  local nextTray = {}
  for _, id in ipairs(tray) do
    local def = tileById[id]
    if def ~= nil and def.kind == kind and removedNow < 3 then
      removedNow = removedNow + 1
      def.removed = true
      def.active = false
      def.inTray = false
      setActive(tileRootName(id), false)
    else
      table.insert(nextTray, id)
    end
  end
  tray = nextTray
  if removedNow == 3 then
    matchedGroups = matchedGroups + 1
    showFeedback("三消成功：" .. kindDisplay(kind) .. " ×3", 1.35)
  end
  arrangeTray()
  refreshLocks()
end

local function checkTrayMatches()
  local counts = {}
  for _, id in ipairs(tray) do
    local def = tileById[id]
    counts[def.kind] = (counts[def.kind] or 0) + 1
  end
  for kind, count in pairs(counts) do
    if count >= 3 then
      removeThree(kind)
      return true
    end
  end
  return false
end

local function activeTileCount()
  local count = 0
  for _, def in ipairs(tileDefs) do
    if def.active and not def.removed then count = count + 1 end
  end
  return count
end

local function checkEndState()
  remaining = activeTileCount()
  updateHud()
  if remaining == 0 then
    finishGame(true)
  elseif #tray >= SLOT_COUNT and not checkTrayMatches() then
    finishGame(false)
  end
end

local function chooseTile(id)
  if state ~= "playing" then return end
  local def = tileById[id]
  if def == nil or def.removed or not def.active then return end
  if not isSelectable(def) then
    showFeedback("这张还被上层压住，先清掉亮色顶层牌", 1.1)
    return
  end
  def.inTray = true
  showFeedback("收入槽中：" .. kindDisplay(def.kind), 0.9)
  table.insert(tray, id)
  arrangeTray()
  refreshLocks()
  local matched = checkTrayMatches()
  if not matched then checkEndState() else checkEndState() end
end

local function resetTiles()
  tray = {}
  matchedGroups = 0
  for _, def in ipairs(tileDefs) do
    def.active = true
    def.removed = false
    def.inTray = false
    setTopLeft(tileRootName(def.id), def.x, def.y, TILE_SIZE, TILE_SIZE)
    setActive(tileRootName(def.id), true)
    local go = node(tileRootName(def.id))
    if go ~= nil then go.transform:SetAsLastSibling() end
  end
  remaining = TOTAL_TILES
  arrangeTray()
  refreshLocks()
end

local function startGame()
  state = "playing"
  setActive("startOverlay", false)
  setActive("pauseOverlay", false)
  setActive("resultOverlay", false)
  setActive("gameScreen", true)
  resetTiles()
  showFeedback("开局！先点击最上层亮色牌面", 1.5)
end

local function pauseGame()
  if state ~= "playing" then return end
  state = "paused"
  setActive("pauseOverlay", true)
  showFeedback("已暂停", 1.0)
end

local function resumeGame()
  if state ~= "paused" then return end
  state = "playing"
  setActive("pauseOverlay", false)
  showFeedback("继续收纳", 1.0)
end

function Start()
  root = self.gameObject
  for _, def in ipairs(tileDefs) do
    tileById[def.id] = def
  end

  applyStartIconVisuals()

  addClick("startBtn", startGame)
  addClick("pauseBtn", pauseGame)
  addClick("quickRestartBtn", startGame)
  addClick("resumeBtn", resumeGame)
  addClick("restartBtn", startGame)
  addClick("againBtn", startGame)
  for _, def in ipairs(tileDefs) do
    local id = def.id
    addClick(tileButtonName(id), function() chooseTile(id) end)
  end

  resetTiles()
  setActive("pauseOverlay", false)
  setActive("resultOverlay", false)
  setActive("victoryMascotIcon", false)
  setActive("failureMascotIcon", false)
  showFeedback("准备开始", 1.0)
end

function Update()
  local dt = UnityEngine.Time.unscaledDeltaTime
  if feedbackTimer > 0 then
    feedbackTimer = feedbackTimer - dt
    if feedbackTimer <= 0 and state == "playing" then
      setActive("feedbackSkin", false)
      setActive("feedbackText", false)
    end
  end
end

function OnDestroy()
  for _, item in ipairs(listeners) do
    if item.button ~= nil and item.handler ~= nil then
      item.button.onClick:RemoveListener(item.handler)
    end
  end
  listeners = {}
end