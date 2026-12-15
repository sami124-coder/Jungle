// Diagnostic: Rigidbody velocity and NetworkActorTransformData speed vars walk vs run.
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();
const rb = actor.gameObject.GetComponent(puer.$typeof(UE.Rigidbody));

function findComp(namePart) {
  const comps = actor.gameObject.GetComponents(puer.$typeof(UE.Component));
  for (let i = 0; i < comps.Length; i++) if (String(comps.get_Item(i).GetType().FullName).indexOf(namePart) >= 0) return comps.get_Item(i);
  return null;
}
const td = findComp('NetworkActorTransformDataComponent');
const flags = CS.System.Reflection.BindingFlags.Public | CS.System.Reflection.BindingFlags.NonPublic | CS.System.Reflection.BindingFlags.Instance;
function netVar(comp, fieldName) {
  if (!comp) return null;
  const fs = comp.GetType().GetFields(flags);
  for (let i = 0; i < fs.Length; i++) {
    const f = fs.get_Item(i);
    if (String(f.Name) === fieldName) {
      const nv = f.GetValue(comp);
      try { return String(nv); } catch (e) { return 'ERR'; }
    }
  }
  return null;
}

function read() {
  const s = h.readState();
  let v = null;
  try { v = rb ? { x: +Number(rb.velocity.x).toFixed(3), y: +Number(rb.velocity.y).toFixed(3), z: +Number(rb.velocity.z).toFixed(3) } : null; } catch (e) { v = 'ERR'; }
  return {
    frame: s.frame, clip: s.clip, speed: s.speed, planar: s.planarSpeed, pos: s.actor,
    rbVelocity: v, rbKinematic: rb ? rb.isKinematic : null,
    maxWalk: netVar(td, 'mMaxWalkSpeed'),
    velocityVar: netVar(td, 'mVelocity'),
    speedVar: netVar(td, 'mSpeed'),
  };
}

const out = { isKinematic: rb ? rb.isKinematic : null, walk: [], run: [] };
await input.keyboard([{ type: 'down', key: 'w' }]);
await awaitFrames(5);
for (let i = 0; i < 4; i++) { out.walk.push(read()); await awaitFrames(1); }
await input.keyboard([{ type: 'down', key: 'Shift' }]);
await awaitFrames(5);
for (let i = 0; i < 4; i++) { out.run.push(read()); await awaitFrames(1); }
await input.keyboard([{ type: 'up', key: 'Shift' }, { type: 'up', key: 'w' }]);
await awaitFrames(3);
return out;
