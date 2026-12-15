// Shared runtime inspection helpers for crystal-wolf-animated verification.
async function getBindings() {
  const list = await lua.bindings();
  let hostKey = null;
  let uiKey = null;
  for (const b of list) {
    if (b.referenceName === 'wolf-animation-controller.lua') hostKey = b.bindingKey;
    if (b.referenceName === 'wolf-animation-preview-ui.lua') uiKey = b.bindingKey;
  }
  return { list, hostKey, uiKey };
}

function allGameObjects() {
  return CS.UnityEngine.GameObject.FindObjectsOfType(puer.$typeof(CS.UnityEngine.GameObject));
}

function findGo(name, exact = true) {
  const all = allGameObjects();
  const found = [];
  for (let i = 0; i < all.Length; i++) {
    const go = all.get_Item(i);
    if (exact ? go.name === name : go.name.indexOf(name) >= 0) found.push(go);
  }
  return found;
}

function onlyGo(name) {
  const list = findGo(name, true);
  return list.length === 1 ? list[0] : null;
}

function findChildByName(root, name) {
  if (root == null) return null;
  if (root.name === name) return root;
  for (let i = 0; i < root.childCount; i++) {
    const hit = findChildByName(root.GetChild(i), name);
    if (hit != null) return hit;
  }
  return null;
}

function num(v) {
  return Math.round(v * 10000) / 10000;
}

function vec(v) {
  return { x: num(v.x), y: num(v.y), z: num(v.z) };
}

function readGo(go) {
  if (go == null) return null;
  const t = go.transform;
  const e = t.localEulerAngles;
  return {
    name: go.name,
    activeSelf: go.activeSelf,
    activeInHierarchy: go.activeInHierarchy,
    pos: vec(t.position),
    localPos: vec(t.localPosition),
    localEuler: { x: num(e.x), y: num(e.y), z: num(e.z) },
    localScale: vec(t.localScale),
  };
}

function getWolf() {
  return onlyGo('幽紫水晶狼');
}

function getBone(name) {
  const wolf = getWolf();
  if (wolf == null) return null;
  return findChildByName(wolf.transform, name);
}

const POSE_BONES = [
  'pelvis', 'chest', 'neck', 'head', 'jaw',
  'front_paw.L', 'front_paw.R', 'hind_paw.L', 'hind_paw.R',
  'tail_01', 'tail_02', 'tail_03', 'tail_04',
];

function readPose() {
  const wolf = getWolf();
  if (wolf == null) return { found: false };
  const out = { found: true, wolf: readGo(wolf), bones: {} };
  for (const name of POSE_BONES) {
    const t = findChildByName(wolf.transform, name);
    out.bones[name] = readGo(t == null ? null : t.gameObject);
  }
  return out;
}

function readMeshBounds() {
  const wolf = getWolf();
  if (wolf == null) return { found: false, reason: 'wolf-missing' };
  const meshGo = findChildByName(wolf.transform, 'CrystalWolfMesh');
  if (meshGo == null) return { found: false, reason: 'mesh-missing' };
  const smr = meshGo.GetComponent(puer.$typeof(CS.UnityEngine.SkinnedMeshRenderer));
  if (smr == null) return { found: false, reason: 'skinned-mesh-renderer-missing' };
  const b = smr.bounds;
  return {
    found: true,
    center: vec(b.center),
    size: vec(b.size),
    min: { x: num(b.min.x), y: num(b.min.y), z: num(b.min.z) },
    max: { x: num(b.max.x), y: num(b.max.y), z: num(b.max.z) },
  };
}

function readStatusText() {
  const status = onlyGo('previewStatus');
  if (status == null) return { found: false };
  const text = status.GetComponent(puer.$typeof(CS.UnityEngine.UI.Text));
  return {
    found: true,
    activeInHierarchy: status.activeInHierarchy,
    text: text == null ? null : text.text,
  };
}

async function readHostState(hostKey) {
  return await lua.eval(hostKey, 'local s = GetState(); if s == nil then return nil end return s');
}

async function readHostPrivate(hostKey) {
  return await lua.eval(hostKey, [
    'local out = {}',
    'out.state = GetState()',
    'local function uv(fn, name)',
    '  if type(fn) ~= "function" then return "fn-not-function" end',
    '  local i = 1',
    '  while i <= 32 do',
    '    local n, v = debug.getupvalue(fn, i)',
    '    if n == nil then return "not-found" end',
    '    if n == name then out[name] = v; return type(v) end',
    '    i = i + 1',
    '  end',
    '  return "limit"',
    'end',
    'out.previousLoopType = uv(Update, "previousLoopState")',
    'out.isOneShotType = uv(Update, "isOneShot")',
    'out.oneShotRemainingType = uv(Update, "oneShotRemaining")',
    'out.currentStateType = uv(Update, "currentState")',
    'return out',
  ].join('\n'));
}

async function readUiPrivate(uiKey) {
  return await lua.eval(uiKey, [
    'local out = {}',
    'local function uv(fn, name)',
    '  if type(fn) ~= "function" then return "fn-not-function" end',
    '  local i = 1',
    '  while i <= 32 do',
    '    local n, v = debug.getupvalue(fn, i)',
    '    if n == nil then return "not-found" end',
    '    if n == name then out[name] = v; return type(v) end',
    '    i = i + 1',
    '  end',
    '  return "limit"',
    'end',
    'out.listenersType = uv(OnDestroy, "listeners")',
    'out.lastShownType = uv(Update, "lastShownState")',
    'out.hostScriptType = uv(getHost, "hostScript")',
    'local listeners = nil',
    'if type(OnDestroy) == "function" then',
    '  local i = 1',
    '  while i <= 32 do',
    '    local n, v = debug.getupvalue(OnDestroy, i)',
    '    if n == nil then break end',
    '    if n == "listeners" then listeners = v; break end',
    '    i = i + 1',
    '  end',
    'end',
    'if type(listeners) == "table" then',
    '  out.listenerCount = #listeners',
    '  out.listenerEntries = {}',
    '  for i = 1, math.min(#listeners, 20) do',
    '    local e = listeners[i]',
    '    local ok, count = pcall(function() return e.button.onClick:GetPersistentEventCount() end)',
    '    out.listenerEntries[i] = { hasButton = e.button ~= nil, hasHandler = type(e.handler) == "function", persistentCount = ok and count or -1 }',
    '  end',
    'end',
    'return out',
  ].join('\n'));
}

function clickButtonByName(buttonName) {
  const go = onlyGo(buttonName);
  if (go == null) return { ok: false, reason: 'button-not-found', buttonName, matches: findGo(buttonName).length };
  const button = go.GetComponent(puer.$typeof(CS.UnityEngine.UI.Button));
  if (button == null) return { ok: false, reason: 'not-a-button', buttonName, active: go.activeInHierarchy };
  const canvasGroup = go.GetComponent(puer.$typeof(CS.UnityEngine.CanvasGroup));
  const entry = {
    ok: true,
    buttonName,
    activeInHierarchy: go.activeInHierarchy,
    interactable: button.interactable,
    enabled: button.enabled,
    canvasGroupAlpha: canvasGroup == null ? null : canvasGroup.alpha,
    canvasGroupInteractable: canvasGroup == null ? null : canvasGroup.interactable,
  };
  try {
    button.onClick.Invoke();
    entry.invoked = true;
  } catch (e) {
    entry.ok = false;
    entry.invoked = false;
    entry.error = String(e);
  }
  return entry;
}

async function waitFrames(n) {
  await awaitFrames(n);
}

async function snapshot(hostKey) {
  return {
    frame: CS.UnityEngine.Time.frameCount,
    time: num(CS.UnityEngine.Time.time),
    hostState: await readHostState(hostKey),
    status: readStatusText(),
    pose: readPose(),
  };
}

module.exports = {
  getBindings,
  findGo,
  onlyGo,
  findChildByName,
  readGo,
  getWolf,
  getBone,
  readPose,
  readMeshBounds,
  readStatusText,
  readHostState,
  readHostPrivate,
  readUiPrivate,
  clickButtonByName,
  waitFrames,
  snapshot,
  POSE_BONES,
};
