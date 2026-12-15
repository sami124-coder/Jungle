// Wait until the real avatar has replaced the placeholder and the actor identity is stable.
const h = require('./helpers.js');
const UE = h.UE;

const log = [];
const start = Date.now();
let lastId = null;
let stable = 0;
let readyFrames = 0;
let ready = false;

for (let i = 0; i < 1200; i++) {
  const a = CS.DouyinActorService.GetLocalActor();
  if (a != null) {
    const id = a.gameObject.GetInstanceID();
    if (id !== lastId) {
      lastId = id;
      stable = 0;
      log.push({ frame: UE.Time.frameCount, time: h.round(UE.Time.time, 2), event: 'actor-id-change', id, name: a.gameObject.name });
    } else {
      stable++;
    }
    if (i % 20 === 0) {
      const smrs = a.gameObject.GetComponentsInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true);
      const names = [];
      for (let k = 0; k < smrs.Length; k++) names.push(smrs.get_Item(k).gameObject.name);
      log.push({ frame: UE.Time.frameCount, time: h.round(UE.Time.time, 2), id, stable, smrs: names, pos: h.posOf(a) });
    }
    if (stable > 60 && smrsCount(a) > 0) { ready = true; readyFrames = i; break; }
  } else if (i % 20 === 0) {
    log.push({ frame: UE.Time.frameCount, time: h.round(UE.Time.time, 2), event: 'actor-missing' });
  }
  await awaitFrames(1);
}

function smrsCount(a) {
  const smrs = a.gameObject.GetComponentsInChildren(puer.$typeof(UE.SkinnedMeshRenderer), true);
  let n = 0;
  for (let k = 0; k < smrs.Length; k++) if (smrs.get_Item(k).enabled) n++;
  return n;
}

const a = CS.DouyinActorService.GetLocalActor();
return {
  ready,
  elapsedMs: Date.now() - start,
  framesWaited: readyFrames,
  actor: a == null ? null : { id: a.gameObject.GetInstanceID(), name: a.gameObject.name, pos: h.posOf(a), grounded: a.IsGrounded(), canMove: a.CanMove(), speed: a.speed },
  log: log.slice(-25),
};
