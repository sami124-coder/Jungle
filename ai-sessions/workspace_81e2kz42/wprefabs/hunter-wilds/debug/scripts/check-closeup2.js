const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;

const hunter = await h.readHunterFlat();
const px = Math.max(1, Math.min(254, hunter.pos.x));
const pz = Math.max(1, Math.min(254, hunter.pos.z - 6.0));
const py = (hunter.groundY == null ? 0 : hunter.groundY) + 0.3;
if (!h.safeWorld(px, py, pz)) return { aborted: 'unsafe', px, py, pz };
const dx = hunter.pos.x - px;
const dz = hunter.pos.z - pz;
const yaw = Math.atan2(dx, dz) * 180 / Math.PI;

const actor = CS.DouyinActorService.GetLocalActor();
actor.StopMove();
actor.Teleport(new UE.Vector3(px, py, pz));
actor.rotation = UE.Quaternion.Euler(0, yaw, 0);
await awaitFrames(5);

const p = await h.readPlayer();
const hn = await h.readHunterFlat();
return {
  hunterBefore: { pos: hunter.pos, state: hunter.state, anim: hunter.anim, groundY: hunter.groundY },
  player: { pos: p.pos, yaw: p.yaw, camera: p.camera },
  hunterNow: { pos: hn.pos, state: hn.state, anim: hn.anim, groundY: hn.groundY, toesL: hn.toesL, toesR: hn.toesR },
  dist: +Math.hypot(hn.pos.x - p.pos.x, hn.pos.z - p.pos.z).toFixed(2),
};
