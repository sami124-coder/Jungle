// Checkpoint 4 (after fix): Space jump fallback must produce Jump -> Air/Land -> Idle with model following and feet above ground.
const h = require('./helpers.js');

const samples = [];
async function observe() {
  for (let i = 0; i < 26; i++) {
    samples.push(h.readState());
    await awaitFrames(1);
  }
}
async function act() {
  await awaitFrames(2);
  await input.keyboard([{ type: 'down', key: 'Space' }]);
  await awaitFrames(2);
  await input.keyboard([{ type: 'up', key: 'Space' }]);
  await awaitFrames(20);
}
await Promise.all([observe(), act()]);

const clipSeq = [];
for (const s of samples) {
  if (!clipSeq.length || clipSeq[clipSeq.length - 1].clip !== s.clip) {
    clipSeq.push({ clip: s.clip, frame: s.frame, y: +s.actor.y.toFixed(3) });
  }
}
const peak = samples.reduce((m, s) => (s.actor.y > m.actor.y ? s : m), samples[0]);
const end = samples[samples.length - 1];
const airborne = samples.filter((s) => s.grounded === false || s.clip === 'Jump' || s.clip === 'Air');
return {
  checks: {
    leftGround: samples.some((s) => s.actor.y > 0.1 || s.grounded === false),
    peakY: +peak.actor.y.toFixed(3),
    jumpHeight: +(peak.actor.y - samples[0].actor.y).toFixed(3),
    sawJumpClip: samples.some((s) => s.clip === 'Jump'),
    sawAirOrLandClip: samples.some((s) => s.clip === 'Air' || s.clip === 'Land'),
    airborneFrames: airborne.length,
    modelFollows: +Math.max(...samples.map((s) => Math.abs(s.model.y - s.actor.y))).toFixed(4),
    minModelY: +Math.min(...samples.map((s) => s.model.y)).toFixed(4),
    endedGrounded: end.grounded === true,
    endedIdle: end.clip === 'Idle',
    finalClip: end.clip,
  },
  clipSeq,
  samples: h.condense(samples, 2),
};
