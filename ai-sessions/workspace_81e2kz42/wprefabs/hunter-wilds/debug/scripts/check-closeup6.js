const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;
const key = await h.hunterBindingKey();

async function camInfo(target) {
  return await lua.eval(key, `
local c = CS.UnityEngine.Camera.main
if c == nil then return nil end
local f = c.transform.forward
local p = c.transform.position
local tx, ty, tz = ${target.x}, ${target.y}, ${target.z}
local v = c:WorldToScreenPoint(CS.UnityEngine.Vector3(tx, ty, tz))
return {
  fx = f.x, fz = f.z, cx = p.x, cy = p.y, cz = p.z,
  vx = v.x / CS.UnityEngine.Screen.width, vy = v.y / CS.UnityEngine.Screen.height, vz = v.z,
  sw = CS.UnityEngine.Screen.width, sh = CS.UnityEngine.Screen.height,
}
`);
}

const hunter = await h.readHunterFlat();
const hx = hunter.pos.x, hz = hunter.pos.z, hy = hunter.pos.y + 1.2;
let ci = await camInfo({ x: hx, y: hy, z: hz });
if (!ci) return { aborted: 'no-camera' };
let fl = Math.hypot(ci.fx, ci.fz) || 1;
let F = { x: ci.fx / fl, z: ci.fz / fl };
let R = { x: F.z, z: -F.x };

function place(lateral) {
  return {
    x: Math.max(1, Math.min(254, hx - F.x * 6.0 + R.x * lateral)),
    z: Math.max(1, Math.min(254, hz - F.z * 6.0 + R.z * lateral)),
  };
}
let P = place(3.0);
let py = (hunter.groundY == null ? 0 : hunter.groundY) + 0.2;
if (!h.safeWorld(P.x, py, P.z)) return { aborted: 'unsafe', P, py, hunter: hunter.pos, ci };
const actor = CS.DouyinActorService.GetLocalActor();
actor.StopMove();
actor.Teleport(new UE.Vector3(P.x, py, P.z));
await awaitFrames(2);

let hn = await h.readHunterFlat();
ci = await camInfo({ x: hn.pos.x, y: hn.pos.y + 1.2, z: hn.pos.z });
// If the hunter is off-screen, re-aim once using the settled camera.
let retried = false;
if (!(ci.vz > 0 && ci.vx > 0.06 && ci.vx < 0.94 && ci.vy > 0.1 && ci.vy < 0.9)) {
  retried = true;
  fl = Math.hypot(ci.fx, ci.fz) || 1;
  F = { x: ci.fx / fl, z: ci.fz / fl };
  R = { x: F.z, z: -F.x };
  P = place(2.4);
  py = (hunter.groundY == null ? 0 : hunter.groundY) + 0.2;
  actor.Teleport(new UE.Vector3(P.x, py, P.z));
  await awaitFrames(2);
  hn = await h.readHunterFlat();
  ci = await camInfo({ x: hn.pos.x, y: hn.pos.y + 1.2, z: hn.pos.z });
}
const p = await h.readPlayer();
return {
  retried, cam: ci, player: { pos: p.pos, camera: p.camera },
  hunter: { pos: hn.pos, state: hn.state, anim: hn.anim, groundY: hn.groundY, toesL: hn.toesL, toesR: hn.toesR },
  distance: +Math.hypot(hn.pos.x - p.pos.x, hn.pos.z - p.pos.z).toFixed(2),
};
