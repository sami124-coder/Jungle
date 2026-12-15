---@id 4befc7f2-3f4e-4a23-af6a-13b2944d3862
---@sourceScriptId 26b1676b-0700-4dd1-9992-9e07eb9c5c9d
---@referenceName jungle-fix.lua
-- 修正出生/重生与隐形空气墙，并记录角色抖动数据；只影响运行时，可整组移除
---@displayName 丛林移动与重生修正

local UnityEngine = CS.UnityEngine
local Vector3 = CS.UnityEngine.Vector3
local Time = CS.UnityEngine.Time
local DouyinActorService = CS.DouyinActorService
local Logger = require("official.core.logger")

local logger = Logger.create("jungle-fix")

local SAFE_X = 128.0
local SAFE_Z = 116.0
local SAFE_Y_FALLBACK = 35.4
local BAD_SPAWN_X = 16.0
local BAD_SPAWN_Z = 16.0
local BAD_SPAWN_Y = 100.0
local RESPAWN_HEIGHT = -100

local actor = nil
local actorOffset = -0.28
local lastTeleportAt = -100
local lastLogAt = -100
local respawnCount = 0
local worldRootFixes = 0
local airWallFixed = false
local airWallCount = 0
local worldRootAttempts = 0
local lastPos = nil
local maxFrameDelta = 0
local maxVisualDelta = 0
local visual = nil
local lastVisualPos = nil
local lastRepairAt = -100
local lastRootFixed = -1
local bornPointMoved = false

local function safePosition()
  local y = SAFE_Y_FALLBACK
  local ok, terrain = pcall(function()
    return UnityEngine.Terrain.activeTerrain
  end)
  if ok and terrain ~= nil then
    local okHeight, height = pcall(function()
      return terrain:SampleHeight(Vector3(SAFE_X, 0, SAFE_Z))
    end)
    if okHeight and type(height) == "number" then
      y = height + terrain.transform.position.y + actorOffset
    end
  end
  return Vector3(SAFE_X, y, SAFE_Z)
end

local function resolveActor()
  if actor ~= nil then
    return actor
  end
  local localActor = DouyinActorService.GetLocalActor()
  if localActor ~= nil and localActor.isLocal then
    actor = localActor
    local ok, collider = pcall(function()
      return actor.gameObject:GetComponent(typeof(UnityEngine.Collider))
    end)
    if ok and collider ~= nil then
      local okBounds, bounds = pcall(function()
        return collider.bounds
      end)
      if okBounds and bounds ~= nil then
        actorOffset = actor.position.y - bounds.min.y
      end
    end
    return actor
  end
  return nil
end

local function fixWorldRoot()
  worldRootAttempts = worldRootAttempts + 1
  local ok, roots = pcall(function()
    return UnityEngine.Resources.FindObjectsOfTypeAll(typeof(CS.DouyinWorldRoot))
  end)
  if not ok or roots == nil then
    return false
  end
  local fixed = 0
  local target = safePosition()
  for index = 0, roots.Length - 1 do
    local root = roots[index]
    if root ~= nil then
      local before = nil
      local after = nil
      local rootType = nil
      local rootName = nil
      local rootActive = nil
      local rootScene = nil
      pcall(function() rootType = root:GetType().FullName end)
      pcall(function() rootName = root.name end)
      pcall(function() rootActive = root.gameObject and root.gameObject.activeInHierarchy end)
      pcall(function() rootScene = root.gameObject and root.gameObject.scene.name end)
      pcall(function() before = root.RespawnHeighY end)
      pcall(function() root.RespawnHeighY = RESPAWN_HEIGHT end)
      pcall(function()
        local field = root:GetType():GetField("RespawnHeighY")
        if field ~= nil then
          field:SetValue(root, RESPAWN_HEIGHT)
        end
      end)
      pcall(function() after = root.RespawnHeighY end)
      local fieldAfter = nil
      local fieldFound = false
      local fieldName = nil
      pcall(function()
        local flags = 52
        local field = root:GetType():GetField("RespawnHeighY", flags)
          or root:GetType():GetField("RespawnHeightY", flags)
          or root:GetType():GetField("m_RespawnHeighY", flags)
          or root:GetType():GetField("m_RespawnHeightY", flags)
        if field ~= nil then
          fieldFound = true
          fieldName = field.Name
          field:SetValue(root, RESPAWN_HEIGHT)
          fieldAfter = field:GetValue(root)
        end
      end)
      pcall(function()
        local spawns = root.Spawns
        if spawns ~= nil then
          for spawnIndex = 0, spawns.Length - 1 do
            local spawn = spawns[spawnIndex]
            if spawn ~= nil then
              spawn.position = target
            end
          end
        end
      end)
      if worldRootAttempts <= 3 or fixed ~= lastRootFixed then
        logger:info(
          "world-root",
          "type=" .. tostring(rootType),
          "name=" .. tostring(rootName),
          "active=" .. tostring(rootActive),
          "scene=" .. tostring(rootScene),
          "before=" .. tostring(before),
          "after=" .. tostring(after),
          "fieldFound=" .. tostring(fieldFound),
          "fieldName=" .. tostring(fieldName),
          "fieldAfter=" .. tostring(fieldAfter)
        )
      end
      if after ~= nil and math.abs(after - RESPAWN_HEIGHT) < 0.01 then
        fixed = fixed + 1
      end
    end
  end
  if fixed > 0 and fixed ~= lastRootFixed then
    logger:info("world-root fixed", fixed, "respawnHeight", RESPAWN_HEIGHT)
  end
  lastRootFixed = fixed
  worldRootFixes = fixed
  return fixed > 0
end

local function fixBornPoint()
  local ok, go = pcall(function()
    return UnityEngine.GameObject.Find("BornPoint")
  end)
  if not ok or go == nil then
    return false
  end
  local moved = pcall(function()
    go.transform.position = safePosition()
  end)
  if moved and not bornPointMoved then
    bornPointMoved = true
    logger:info("born-point moved to safe ground")
  end
  return moved
end

local function fixAirWall()
  if airWallFixed then
    return true
  end
  local ok, wall = pcall(function()
    return UnityEngine.GameObject.Find("空气墙")
  end)
  if not ok or wall == nil then
    return false
  end
  local okColliders, colliders = pcall(function()
    return wall:GetComponentsInChildren(typeof(UnityEngine.Collider), true)
  end)
  if not okColliders or colliders == nil then
    return false
  end
  for index = 0, colliders.Length - 1 do
    local collider = colliders[index]
    if collider ~= nil then
      pcall(function()
        collider.enabled = false
      end)
      airWallCount = airWallCount + 1
    end
  end
  airWallFixed = true
  logger:info("air-wall colliders disabled", airWallCount)
  return true
end

local function isAtBadSpawn(position)
  return math.abs(position.x - BAD_SPAWN_X) < 2.0
    and math.abs(position.z - BAD_SPAWN_Z) < 2.0
    and position.y > BAD_SPAWN_Y
end

local function teleportToSafe(force)
  local localActor = resolveActor()
  if localActor == nil then
    return false
  end
  local now = Time.time
  if not force and now - lastTeleportAt < 1.0 then
    return false
  end
  local position = localActor.position
  if not force and not isAtBadSpawn(position) and position.y > -50 then
    return false
  end
  local target = safePosition()
  local ok = pcall(function()
    localActor:Teleport(target)
  end)
  if ok then
    lastTeleportAt = now
    actorOffset = actorOffset
    logger:info("teleported to safe ground", target.x, target.y, target.z)
    return true
  end
  return false
end

local function findVisual()
  if visual ~= nil then
    return visual
  end
  local ok, found = pcall(function()
    return UnityEngine.GameObject.Find("黏土风冒险家角色")
  end)
  if ok and found ~= nil then
    visual = found.transform
  end
  return visual
end

local function logState(now)
  if now - lastLogAt < 2.0 then
    return
  end
  lastLogAt = now
  local localActor = resolveActor()
  if localActor == nil then
    logger:warnOnce("no-actor", "local actor not available")
    return
  end
  local position = localActor.position
  local visualPos = nil
  local targetVisual = findVisual()
  if targetVisual ~= nil then
    local p = targetVisual.position
    visualPos = { p.x, p.y, p.z }
  end
  logger:info(
    "state",
    string.format("pos=%.2f,%.2f,%.2f", position.x, position.y, position.z),
    "grounded=" .. tostring(localActor:IsGrounded()),
    string.format("vy=%.2f", localActor.velocity.y),
    "respawns=" .. tostring(respawnCount),
    "worldRootFixes=" .. tostring(worldRootFixes),
    "airWall=" .. tostring(airWallFixed) .. "/" .. tostring(airWallCount),
    string.format("maxFrameDelta=%.4f", maxFrameDelta),
    string.format("maxVisualDelta=%.4f", maxVisualDelta),
    "visual=" .. (visualPos and string.format("%.2f,%.2f,%.2f", visualPos[1], visualPos[2], visualPos[3]) or "nil")
  )
  maxFrameDelta = 0
  maxVisualDelta = 0
end

local function logWorldRootMembers()
  local ok, roots = pcall(function()
    return UnityEngine.Resources.FindObjectsOfTypeAll(typeof(CS.DouyinWorldRoot))
  end)
  if not ok or roots == nil then
    return
  end
  for index = 0, roots.Length - 1 do
    local root = roots[index]
    if root ~= nil then
      local t = nil
      pcall(function() t = root:GetType() end)
      if t ~= nil then
        logger:info("root-members", "type=" .. tostring(t.FullName), "name=" .. tostring(root.name))
        local fs = nil
        pcall(function() fs = t:GetFields(52) end)
        if fs ~= nil then
          for j = 0, fs.Length - 1 do
            local f = fs[j]
            local v = nil
            local okv = pcall(function() v = f:GetValue(root) end)
            logger:info(
              "root-field",
              tostring(f.Name) .. ":" .. tostring(f.FieldType and f.FieldType.Name)
                .. "=" .. tostring(v) .. " ok=" .. tostring(okv)
            )
          end
        end
        local ps = nil
        pcall(function() ps = t:GetProperties(52) end)
        if ps ~= nil then
          for j = 0, ps.Length - 1 do
            local p = ps[j]
            local v = nil
            local okv = pcall(function() v = p:GetValue(root) end)
            logger:info(
              "root-prop",
              tostring(p.Name) .. ":" .. tostring(p.PropertyType and p.PropertyType.Name)
                .. "=" .. tostring(v) .. " ok=" .. tostring(okv)
            )
          end
        end
      end
    end
  end
end

function Start()
  logger:info("start", "safe", SAFE_X, SAFE_Z)
  fixWorldRoot()
  logWorldRootMembers()
  fixBornPoint()
  fixAirWall()
  resolveActor()
  teleportToSafe(true)
end

function OnActorSpawned(spawnedActor)
  if spawnedActor ~= nil and spawnedActor.isLocal then
    actor = spawnedActor
    resolveActor()
    teleportToSafe(true)
  end
end

function OnActorDespawned(despawnedActor)
  if despawnedActor ~= nil and despawnedActor == actor then
    actor = nil
    lastPos = nil
    lastVisualPos = nil
  end
end

function OnRespawn()
  respawnCount = respawnCount + 1
  logger:info("respawn event", respawnCount)
  fixWorldRoot()
  fixBornPoint()
  teleportToSafe(true)
end

function Update()
  local now = Time.time
  if now - lastRepairAt > 1.0 then
    lastRepairAt = now
    fixWorldRoot()
    fixBornPoint()
    if not airWallFixed then
      fixAirWall()
    end
  end

  local localActor = resolveActor()
  if localActor == nil then
    logState(now)
    return
  end

  local position = localActor.position
  if lastPos ~= nil then
    local dx = position.x - lastPos.x
    local dy = position.y - lastPos.y
    local dz = position.z - lastPos.z
    local delta = math.sqrt(dx * dx + dy * dy + dz * dz)
    if delta > maxFrameDelta then
      maxFrameDelta = delta
    end
  end
  lastPos = { x = position.x, y = position.y, z = position.z }

  local targetVisual = findVisual()
  if targetVisual ~= nil then
    local visualPos = targetVisual.position
    if lastVisualPos ~= nil then
      local dx = visualPos.x - lastVisualPos.x
      local dy = visualPos.y - lastVisualPos.y
      local dz = visualPos.z - lastVisualPos.z
      local delta = math.sqrt(dx * dx + dy * dy + dz * dz)
      if delta > maxVisualDelta then
        maxVisualDelta = delta
      end
    end
    lastVisualPos = { x = visualPos.x, y = visualPos.y, z = visualPos.z }
  end

  if isAtBadSpawn(position) then
    teleportToSafe(false)
  end
  logState(now)
end
