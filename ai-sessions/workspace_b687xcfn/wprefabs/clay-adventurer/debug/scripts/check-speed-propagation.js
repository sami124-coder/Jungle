// Diagnostic: does actor.speed (applied from WalkSpeed) change real movement distance?
const h = require('./helpers.js');
const bindingKey = '-976:56539fb2-7948-4938-b3a5-83ae063503b9';

async function setWalkSpeed(v) {
  const src = 'WalkSpeed = ' + v + '\nreturn WalkSpeed';
  return await lua.eval(bindingKey, src);
}

async function holdWalk(label) {
  const samples = [];
  await input.keyboard([{ type: 'down', key: 'w' }]);
  for (let i = 0; i < 12; i++) {
    samples.push(h.readState());
    await awaitFrames(1);
  }
  await input.keyboard([{ type: 'up', key: 'w' }]);
  for (let i = 0; i < 3; i++) await awaitFrames(1);
  const start = samples[2];
  const end = samples[samples.length - 1];
  return {
    label,
    speedParam: h.num(samples[5].speed, 3),
    actorSpeed: h.num(samples[5].speed, 3),
    planar: h.num(samples[5].planarSpeed, 3),
    clip: samples[5].clip,
    frames: end.frame - start.frame,
    distance: +h.distXZ(start.actor, end.actor).toFixed(3),
    time: +(end.time - start.time).toFixed(2),
    perFrame: +(h.distXZ(start.actor, end.actor) / Math.max(1, end.frame - start.frame)).toFixed(4),
  };
}

const out = { original: await setWalkSpeed(0.62) };
await setWalkSpeed(0.4);
out.low = await holdWalk('WalkSpeed=0.4');
await setWalkSpeed(1.2);
out.high = await holdWalk('WalkSpeed=1.2');
await setWalkSpeed(0.62);
out.restored = await lua.eval(bindingKey, 'return WalkSpeed');
return out;
