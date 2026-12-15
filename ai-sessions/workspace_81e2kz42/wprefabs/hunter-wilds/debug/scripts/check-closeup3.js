const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;

// Move to the grass slope (terrain above preview floor) so the ground is visible.
const tp1 = await h.teleportPlayer(2, 4, 74);
await awaitFrames(10);
const mid = await h.readHunterFlat();

const px = Math.max(1, Math.min(254, mid.pos.x));
const pz = Math.max(1, Math.min(254, mid.pos.z - 6.0));
const gy = await h.groundProbeRaw(px, pz, mid.pos.y + 5);
const terrain = gy.filter(g => g.name === 'terrain').sort((a, b) => b.y - a.y)[0];
const py = (terrain ? terrain.y : mid.pos.y) + 1.5;
if (!h.safeWorld(px, py, pz)) return { aborted: 'unsafe', px, py, pz };
const dx = mid.pos.x - px, dz = mid.pos.z - pz;
const yaw = Math.atan2(dx, dz) * 180 / Math.PI;
const actor = CS.DouyinActorService.GetLocalActor();
actor.Teleport(new UE.Vector3(px, py, pz));
actor.rotation = UE.Quaternion.Euler(0, yaw, 0);
await awaitFrames(5);
const p = await h.readPlayer();
const hn = await h.readHunterFlat();
return {
  tp1, mid: { pos: mid.pos, state: mid.state, groundY: mid.groundY },
  player: { pos: p.pos, yaw: p.yaw, camera: p.camera, grounded: p.grounded },
  hunterNow: { pos: hn.pos, state: hn.state, anim: hn.anim, groundY: hn.groundY, toesL: hn.toesL, toesR: hn.toesR, smr: hn.smrBounds },
  dist: +Math.hypot(hn.pos.x - p.pos.x, hn.pos.z - p.pos.z).toFixed(2),
};
