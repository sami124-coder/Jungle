// 诊断：原生形象是否朝移动方向转身（区分 Player 根 yaw 与 Avatar 视觉 yaw）
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const actor = CS.DouyinActorService.GetLocalActor();
await actor.Teleport(new UE.Vector3(0, 0.0022, -4), UE.Quaternion.identity);
actor.StopMove();
await awaitFrames(7);

function yawOf(tr) { return tr == null ? null : +tr.eulerAngles.y.toFixed(2); }
function snap() {
  const p = actor.position;
  const cam = UE.Camera.main;
  const player = actor.gameObject.transform;
  const avatar = player.Find('Avatar_1881369605378(Clone)');
  const root = avatar != null ? avatar.Find('root') : null;
  return {
    f: UE.Time.frameCount,
    p: h.v3(p),
    playerYaw: yawOf(player),
    avatarYaw: yawOf(avatar),
    rootWorldYaw: yawOf(root),
    camYaw: yawOf(cam.transform),
    camFwd: { x: +cam.transform.forward.x.toFixed(3), z: +cam.transform.forward.z.toFixed(3) },
  };
}

actor.SetVisible(true);
const before = snap();
const frames = [];
async function observe() {
  for (let i = 0; i < 8; i++) { frames.push(snap()); await awaitFrames(1); }
}
async function send() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  try { await awaitFrames(6); } finally { await input.keyboard([{ type: 'up', key: 'w' }]); }
}
await Promise.all([observe(), send()]);
await awaitFrames(1);
const after = snap();
actor.SetVisible(false);

const moves = [];
for (let i = 1; i < frames.length; i++) {
  const a = frames[i - 1], b = frames[i];
  const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.01) moves.push({ f: b.f, moveYaw: +(Math.atan2(dx, dz) * 180 / Math.PI).toFixed(1), playerYaw: b.playerYaw, avatarYaw: b.avatarYaw, camYaw: b.camYaw });
}
return { before, frames, after, moves };
