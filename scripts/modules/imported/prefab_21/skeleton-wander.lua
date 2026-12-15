---@id 7f65220a-d939-4652-8796-6d118bb14ea1
---@sourceScriptId 8841778d-f907-4e88-a04e-0e63bec1979f
---@referenceName skeleton-wander.lua
---@displayName Intelligent Skeleton NPC
---@start
---@var MoveSpeed:number=1.05
---@var WanderRadius:number=8
---@var BoundsRadius:number=40
---@var InitialDelay:number=0.8
---@var PauseMin:number=1.2
---@var PauseMax:number=3.0
---@var RunSpeed:number=3.4
---@var PatrolRadius:number=8
---@var DetectionRange:number=12
---@var FieldOfView:number=120
---@var PanicRange:number=7
---@var FleeDistanceMin:number=18
---@var FleeDistanceMax:number=25
---@var RecoverySeconds:number=8
---@var TalkRange:number=3.2
---@var TalkChance:number=0.12
---@var AlertRadius:number=6
---@end

local U=CS.UnityEngine
local V3,Quat,Time,Physics=U.Vector3,U.Quaternion,U.Time,U.Physics
local ActorService=CS.DouyinActorService
local Logger=require('official.core.logger')
local RuntimeScope=require('official.core.runtime_scope')
local logger=Logger.create('skeleton-npc-ai')
local scope=RuntimeScope.from(self)

local root,animator,player=nil,nil,nil
local home,groundY,target=nil,0,nil
local state,stateAt,lastSeen='Idle',0,-100
local rng=1
local currentAnim=nil
local nextDecision=0
local talkUntil=0
local subtitle=''
local subtitleUntil=0
local fleeGoal=nil
local personality=0
local selfId=nil
local lastPos=nil
local stuckFor=0
local registry=_G.__jungleSkeletonRegistry
if registry==nil then registry={}; _G.__jungleSkeletonRegistry=registry end
local cachedMate=nil
local nextMateCheck=0

local lines={
  'Did you hear that?', 'Keep your bones together.', 'The living are near.',
  'Quiet... the forest listens.', 'I miss having a heartbeat.', 'Rattle softly, friend.'
}

local function rand()
  rng=(rng*1664525+1013904223)%4294967296
  return rng/4294967296
end
local function now() return Time.time end
local function idOf(t) local ok,v=pcall(function() return t.gameObject:GetInstanceID() end); if ok then return v end end
local function under(t,id)
  for _=1,20 do if t==nil then return false end; if idOf(t)==id then return true end; t=t.parent end
  return false
end
local function actorTransform()
  local a=ActorService.GetLocalActor(); if a==nil then return nil end
  local ok,t=pcall(function() return a.gameObject.transform end); if ok then return t end
end
local function excluded(c)
  if c==nil or c.transform==nil then return true end
  if under(c.transform,selfId) then return true end
  local p=actorTransform(); return p~=nil and under(c.transform,idOf(p))
end
local function ray(origin,dir,dist)
  local ok,h=pcall(function() return Physics.RaycastAll(origin,dir,dist,1) end); if ok then return h end
end
local function groundAt(x,z,ref)
  local hits=ray(V3(x,ref+3,z),V3(0,-1,0),12); if hits==nil then return nil end
  local best=nil
  for i=0,hits.Length-1 do local h=hits[i]; if h and h.collider and not h.collider.isTrigger and not excluded(h.collider) then
    if h.point.y<=ref+0.75 and (best==nil or h.point.y>best) then best=h.point.y end
  end end
  return best
end
local function blocked(dx,dz,dist)
  local p=root.position; local hits=ray(V3(p.x,p.y+0.65,p.z),V3(dx,0,dz),dist or 1.15)
  if hits==nil then return false end
  for i=0,hits.Length-1 do local h=hits[i]; if h and h.collider and not h.collider.isTrigger and h.distance>0.08 and not excluded(h.collider) and math.abs(h.normal.y)<0.62 then return true end end
  return false
end
local function resolveAnimator()
  local ok,t=pcall(function() return typeof(CS.ModularAnim.Runtime.UGCAnimator) end); if not ok then return nil end
  return root.gameObject:GetComponentInChildren(t)
end
local function play(name)
  if name==currentAnim then return end
  if animator==nil then animator=resolveAnimator() end
  if animator~=nil then local ok,v=pcall(function() return animator:Play(name) end); if ok and v==true then currentAnim=name end end
end
local function enter(s)
  state=s; stateAt=now()
  if s=='Idle' or s=='Recover' or s=='Alert' then play('Idle')
  elseif s=='Patrol' then play('Walk')
  elseif s=='Talk' then play('Talk')
  elseif s=='Frightened' then play('Frightened')
  elseif s=='Flee' then play('Run') end
end
local function yawTo(dx,dz) return math.deg(math.atan(dx,dz)) end
local function face(dx,dz,dt)
  if math.abs(dx)+math.abs(dz)<0.001 then return end
  local desired=yawTo(dx,dz); local y=root.eulerAngles.y; local d=(desired-y+540)%360-180
  root.rotation=Quat.Euler(0,y+math.max(-240*dt,math.min(240*dt,d)),0)
end
local function choosePatrol()
  for _=1,16 do local a=rand()*math.pi*2; local r=2+rand()*math.max(1,PatrolRadius-2); local x=home.x+math.sin(a)*r; local z=home.z+math.cos(a)*r; local y=groundAt(x,z,groundY)
    if y~=nil and math.abs(y-groundY)<1.5 then target=V3(x,y,z); return true end end
  target=home; return false
end
local function moveToward(goal,speed,dt)
  local p=root.position; local dx,dz=goal.x-p.x,goal.z-p.z; local d=math.sqrt(dx*dx+dz*dz); if d<0.18 then return true end
  dx,dz=dx/d,dz/d
  if blocked(dx,dz,1.1) then local side=(personality<0.5) and 1 or -1; local sx,sz=dz*side,-dx*side; if not blocked(sx,sz,1.0) then dx,dz=sx,sz else target=nil; return true end end
  face(dx,dz,dt)
  local step=math.min(speed*dt,d); local nx,nz=p.x+dx*step,p.z+dz*step; local gy=groundAt(nx,nz,groundY)
  if gy==nil or math.abs(gy-groundY)>0.8 then target=nil; return true end
  groundY=groundY+math.max(-2.5*dt,math.min(0.7*dt,gy-groundY)); root.position=V3(nx,groundY,nz); return false
end
local function visiblePlayer()
  player=actorTransform(); if player==nil then return false,999,nil end
  local p=root.position; local q=player.position; local dx,dz=q.x-p.x,q.z-p.z; local d=math.sqrt(dx*dx+dz*dz); if d>DetectionRange then return false,d,q end
  local f=root.forward; local dot=(f.x*dx+f.z*dz)/math.max(d,0.001); local half=math.cos(math.rad(FieldOfView*0.5)); if d>PanicRange and dot<half then return false,d,q end
  local hits=ray(V3(p.x,p.y+0.9,p.z),V3(dx/d,(q.y-p.y)/math.max(d,0.1),dz/d),d)
  if hits then for i=0,hits.Length-1 do local h=hits[i]; if h and h.collider and not h.collider.isTrigger and not excluded(h.collider) then return false,d,q end end end
  return true,d,q
end
local function nearbySkeleton()
  if now()<nextMateCheck and cachedMate~=nil then return cachedMate,V3.Distance(root.position,cachedMate.position) end
  nextMateCheck=now()+0.25+personality*0.1
  local best=nil; local bd=TalkRange
  for id,t in pairs(registry) do
    if id~=selfId and t~=nil then
      local ok,d=pcall(function() return V3.Distance(root.position,t.position) end)
      if ok and d<bd then best,bd=t,d elseif not ok then registry[id]=nil end
    end
  end
  cachedMate=best
  return best,bd
end
local function speak()
  subtitle=lines[1+math.floor(rand()*#lines)]; subtitleUntil=now()+2.6; logger:info('dialogue',subtitle)
end
local function chooseFlee(q)
  local p=root.position; local dx,dz=p.x-q.x,p.z-q.z; local l=math.sqrt(dx*dx+dz*dz); if l<0.01 then dx,dz=1,0 else dx,dz=dx/l,dz/l end
  for _=1,12 do local spread=(rand()-0.5)*1.2; local cs,sn=math.cos(spread),math.sin(spread); local fx,fz=dx*cs-dz*sn,dx*sn+dz*cs; local dist=FleeDistanceMin+rand()*math.max(0,FleeDistanceMax-FleeDistanceMin); local x,z=p.x+fx*dist,p.z+fz*dist; local y=groundAt(x,z,groundY); if y~=nil and math.abs(y-groundY)<2 and not blocked(fx,fz,1.5) then fleeGoal=V3(x,y,z); return end end
  fleeGoal=home
end

function Start()
  if scope==nil then return end; local go=scope:GetResourceRoot(); if go==nil then return end; root=go.transform; selfId=idOf(root); home=root.position; groundY=home.y
  registry[selfId]=root
  rng=(math.floor(math.abs(home.x)*10007+math.abs(home.z)*7919)+17)%4294967296; personality=rand(); lastPos=root.position; enter('Idle'); nextDecision=now()+1+rand()*2
end
function Update()
  if root==nil then return end; local dt=math.min(Time.deltaTime,0.1); if dt<=0 then return end
  local seen,dist,q=visiblePlayer(); if seen then lastSeen=now() end
  if seen and state~='Alert' and state~='Frightened' and state~='Flee' then enter('Alert') end
  if state=='Idle' then if now()>=nextDecision then enter('Patrol'); choosePatrol() end
  elseif state=='Patrol' then
    local mate=nearbySkeleton(); if mate~=nil and rand()<TalkChance*dt then enter('Talk'); talkUntil=now()+2.4+rand()*1.4; speak(); target=mate.position
    elseif target==nil then choosePatrol() elseif moveToward(target,MoveSpeed,dt) then enter('Idle'); nextDecision=now()+1.2+rand()*3 end
  elseif state=='Talk' then
    local mate=nearbySkeleton(); if mate then local d=mate.position-root.position; face(d.x,d.z,dt) end; if now()>=talkUntil then enter('Idle'); nextDecision=now()+3+rand()*5 end
  elseif state=='Alert' then
    if q then local d=q-root.position; face(d.x,d.z,dt) end; if now()-stateAt>0.28+personality*0.35 then enter('Frightened') end
  elseif state=='Frightened' then
    if q then local d=root.position-q; root.position=root.position+V3(d.x,0,d.z).normalized*(0.35*dt) end
    if now()-stateAt>0.55+personality*0.45 then chooseFlee(q or root.position-root.forward); enter('Flee') end
  elseif state=='Flee' then
    if seen and q then chooseFlee(q) end; if fleeGoal==nil then chooseFlee(q or root.position-root.forward) end
    if moveToward(fleeGoal,RunSpeed,dt) or (not seen and now()-lastSeen>=RecoverySeconds) then enter('Recover'); nextDecision=now()+1.2+personality end
  elseif state=='Recover' then if seen then enter('Alert') elseif now()>=nextDecision then enter('Patrol'); choosePatrol() end end
  local moved=V3.Distance(root.position,lastPos); if (state=='Patrol' or state=='Flee') and moved<0.002 then stuckFor=stuckFor+dt else stuckFor=0 end; if stuckFor>1 then target=nil; fleeGoal=nil; stuckFor=0 end; lastPos=root.position
  if subtitle~='' and now()>subtitleUntil then subtitle='' end
end
function GetSkeletonState() return {state=state,subtitle=subtitle,lastSeen=lastSeen} end
function OnDisable() subtitle=''; currentAnim=nil end
function OnDestroy() if selfId~=nil then registry[selfId]=nil end; cachedMate=nil; root=nil; animator=nil; player=nil end
