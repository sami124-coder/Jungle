// Checkpoint 4: Space jump plays Jump, Air in air, Land on landing, feet stay above ground.
const h = require('./helpers.js');

const samples = [];
async function observe() {
  const frames = await h.observeFrames(40, 1);
  for (const s of frames) samples.push(s);
}
async function act() {
  await awaitFrames(2);
  await input.keyboard([{ type: 'press', key: 'Space' }]);
  await awaitFrames(34);
}
await Promise.all([observe(), act()]);

const clips = [];
for (const s of samples) {
  if (!clips.length || clips[clips.length - 1].clip !== s.clip) {
    clips.push({ clip: s.clip, from: s.frame, actorY: s.actor.y, grounded: s.grounded });
  }
}
const peak = samples.reduce((m, s) => (s.actor.y > m.actor.y ? s : m), samples[0]);
const maxModelAboveActor = Math.max(...samples.map((s) => Math.abs(s.actor.y - s.model.y)));
const minModelY = Math.min(...samples.map((s) => s.model.y));
const sawJumpClip = samples.some((s) => s.clip === 'Jump');
const sawAirClip = samples.some((s) => s.clip === 'Air');
const sawLandClip = samples.some((s) => s.clip === 'Land');
const airFrames = samples.filter((s) => s.clip === 'Air' || s.clip === 'Jump' || s.grounded === false).length;
const end = samples[samples.length - 1];

return {
  checks: {
    sawJumpClip,
    sawAirClip,
    sawLandClip,
    leftGround: samples.some((s) => s.grounded === false),
    airFrames,
    peakActorY: +peak.actor.y.toFixed(3),
    jumpHeight: +(peak.actor.y - samples[0].actor.y).toFixed(3),
    modelFollowsActorMaxGap: +maxModelAboveActor.toFixed(4),
    minModelY: +minModelY.toFixed(4),
    endedGrounded: end.grounded === true,
    endedIdle: end.clip === 'Idle',
    finalClip: end.clip,
  },
  clips,
  samples: samples.filter((s, i) => i === 0 || s.clip !== samples[i - 1].clip || s.grounded !== samples[i - 1].grounded || i % 4 === 0 || i === samples.length - 1),
};
