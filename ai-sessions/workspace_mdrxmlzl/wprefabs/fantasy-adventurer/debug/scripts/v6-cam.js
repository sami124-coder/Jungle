// 取景：设置相机与慢速，便于截图确认手臂与装备形态
const h = require('./v-helpers.js');
const UE = h.UE;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();

const args = { yaw: 90, pitch: 6, dist: 1.5, scale: 0.03 };
try { CS.DouyinCameraService.SetYaw(args.yaw); } catch (e) { }
try { CS.DouyinCameraService.SetPitch(args.pitch); } catch (e) { }
try { CS.DouyinCameraService.SetDistance(args.dist); } catch (e) { }
UE.Time.timeScale = args.scale;
await awaitFrames(4);
const cam = h.readWorld().camera;
const s = await h.readState(binding.bindingKey);
return { requested: args, camera: cam, timeScale: UE.Time.timeScale, clip: s.lua.clip, modelYaw: s.model ? s.model.yaw : null, actor: s.actor.pos };

