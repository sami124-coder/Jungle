const h = require('./helpers.js');
h.resetBindingCache();
const UE = CS.UnityEngine;

const hunter = await h.readHunterFlat();
const cam = await lua.eval(await h.hunterBindingKey(), `
local c = CS.UnityEngine.Camera.main
if c == nil then return nil end
local f = c.transform.forward
local p = c.transform.position
return { fx = f.x, fz = f.z, cx = p.x, cy = p.y, cz = p.z }
`);
if (!cam) return { aborted: 'no-camera' };
const fl = Math.hypot(cam.fx, cam.fz) || 1;
const F = { x: cam.fx / fl, z: cam.fz / fl };
const R = { x: F.z, z: -F.x };

const px = Math.max(1, Math.min(254, hunter.pos.x - F.x * 5.0 + R.x * 2.5));
const pz = Math.max(1, Math.min(254, hunter.pos.z - F.z * 5.0 + R.z * 2.5));
const py = (hunter.groundY == null ? 0 : hunter.groundY) + 0.2;
if (!h.safeWorld(px, py, pz)) return { aborted: 'unsafe', px, py, pz, hunter: hunter.pos, cam };
const actor = CS.DouyinActorService.GetLocalActor();
actor.StopMove();
actor.Teleport(new UE.Vector3(px, py, pz));
await awaitFrames(2);
const p = await h.readPlayer();
const hn = await h.readHunterFlat();
const cam2 = await lua.eval(await h.hunterBindingKey(), `
local c = CS.UnityEngine.Camera.main
local f = c.transform.forward
local p = c.transform.position
return { fx = f.x, fz = f.z, cx = p.x, cy = p.y, cz = p.z }
`);
return {
  hunterBefore: { pos: hunter.pos, state: hunter.state, anim: hunter.anim, groundY: hunter.groundY },
  cam, cam2,
  player: { pos: p.pos, camera: p.camera },
  hunterNow: { pos: hn.pos, state: hn.state, anim: hn.anim, groundY: hn.groundY, toesL: hn.toesL, toesR: hn.toesR },
  distance: +Math.hypot(hn.pos.x - p.pos.x, hn.pos.z - p.pos.z).toFixed(2),
};
