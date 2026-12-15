// 归档包重载后的最终回归：原生隐藏/碰撞体/直线移动/跳跃序列
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
if (actor == null) return { ok: false, reason: 'local-actor-missing' };
await awaitFrames(20);

const model = h.findModel();
const cols = model.GetComponentsInChildren(puer.$typeof(UE.Collider), true);
const colStates = [];
for (let i = 0; i < cols.Length; i++) colStates.push({ name: cols.get_Item(i).gameObject.name, enabled: cols.get_Item(i).enabled });
const rs = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
const native = [];
for (let i = 0; i < rs.Length; i++) native.push({ name: rs.get_Item(i).gameObject.name, enabled: rs.get_Item(i).enabled, visible: rs.get_Item(i).isVisible });

const params = await lua.eval(binding.bindingKey, `local ok1, w = pcall(function() return WalkSpeed end)
local ok2, r = pcall(function() return RunSpeed end)
local ok3, t = pcall(function() return RunThreshold end)
local ok4, j = pcall(function() return JumpHeight end)
return { WalkSpeed = ok1 and w or 'err', RunSpeed = ok2 and r or 'err', RunThreshold = ok3 and t or 'err', JumpHeight = ok4 and j or 'err' }`);

const open = {
  actor: { x: +actor.position.x.toFixed(3), y: +actor.position.y.toFixed(3), z: +actor.position.z.toFixed(3), grounded: actor.IsGrounded(), speed: +actor.speed.toFixed(2) },
  model: { x: +model.transform.position.x.toFixed(3), y: +model.transform.position.y.toFixed(3), z: +model.transform.position.z.toFixed(3) },
  native, colStates, params,
};

// W 8 帧
const move = [];
async function obsMove() { for (let i = 0; i < 8; i++) { const p = actor.position; const mp = model.transform.position; let cy = null; try { cy = +CS.DouyinCameraService.GetYaw().toFixed(1); } catch (e) { cy = 'err'; } move.push({ f: UE.Time.frameCount, x: +p.x.toFixed(3), z: +p.z.toFixed(3), mx: +mp.x.toFixed(3), mz: +mp.z.toFixed(3), yaw: +model.transform.eulerAngles.y.toFixed(1), camYaw: cy, speed: +actor.speed.toFixed(2) }); await awaitFrames(1); } }
async function sendW() { await input.keyboard([{ type: 'down', key: 'w' }]); try { await awaitFrames(6); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); } }
await Promise.all([obsMove(), sendW()]);
await awaitFrames(3);
const afterMove = { x: +actor.position.x.toFixed(3), z: +actor.position.z.toFixed(3), speed: +actor.speed.toFixed(2) };

// 跳跃
const jump = [];
async function obsJump() { for (let i = 0; i < 8; i++) { const l = (await h.readAll(binding.bindingKey)).lua; const p = actor.position; const mp = model.transform.position; jump.push({ f: UE.Time.frameCount, offY: +(mp.y - p.y).toFixed(3), clip: l.currentClip, jumping: l.jumping, landTimer: l.landTimer, grounded: actor.IsGrounded() }); await awaitFrames(1); } }
async function sendJump() { await input.keyboard([{ type: 'press', key: 'Space' }]); }
await Promise.all([obsJump(), sendJump()]);
await awaitFrames(4);
const endLua = (await h.readAll(binding.bindingKey)).lua;
const jumpClips = [];
for (const s of jump) if (s.clip && (jumpClips.length === 0 || jumpClips[jumpClips.length - 1] !== s.clip)) jumpClips.push(s.clip);

return {
  open,
  move,
  afterMove,
  moveNet: { dx: +(afterMove.x - open.actor.x).toFixed(3), dz: +(afterMove.z - open.actor.z).toFixed(3) },
  jump,
  jumpClips,
  maxJumpOff: +Math.max(...jump.map(s => s.offY)).toFixed(3),
  end: { clip: endLua.currentClip, jumping: endLua.jumping, modelY: +model.transform.position.y.toFixed(3), actorY: +actor.position.y.toFixed(3), grounded: actor.IsGrounded() },
};
