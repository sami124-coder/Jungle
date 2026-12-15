const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;

const hunter = await h.readHunterFlat();
const px = Math.max(1, Math.min(254, hunter.pos.x));
const pz = Math.max(1, Math.min(254, hunter.pos.z - 5.0));
const py = (hunter.groundY == null ? 0 : hunter.groundY) + 0.3;
if (!h.safeWorld(px, py, pz)) return { aborted: 'unsafe', px, py, pz };

const actor = CS.DouyinActorService.GetLocalActor();
actor.StopMove();
actor.Teleport(new UE.Vector3(px, py, pz));
actor.rotation = UE.Quaternion.Euler(0, 0, 0);
await awaitFrames(6);

const p = await h.readPlayer();
const hunterNow = await h.readHunterFlat();
return {
  hunterBefore: { pos: hunter.pos, state: hunter.state, anim: hunter.anim, groundY: hunter.groundY },
  player: { pos: p.pos, yaw: p.yaw },
  hunterNow: {
    pos: hunterNow.pos, state: hunterNow.state, anim: hunterNow.anim,
    groundY: hunterNow.groundY, euler: hunterNow.euler,
    toesL: hunterNow.toesL, toesR: hunterNow.toesR, smr: hunterNow.smrBounds,
    dist: +Math.hypot(hunterNow.pos.x - p.pos.x, hunterNow.pos.z - p.pos.z).toFixed(2),
  },
};
