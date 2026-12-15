// Checkpoint 2: WASD movement follows player, camera follows, idle on release.
const h = require('./helpers.js');

const before = h.readState();
const samples = [];
async function observe() {
  const frames = await h.observeFrames(60, 1);
  for (const s of frames) samples.push(s);
}
async function act() {
  await input.keyboard([{ type: 'down', key: 'w' }]);
  await awaitFrames(30);
  await input.keyboard([{ type: 'up', key: 'w' }]);
  await awaitFrames(30);
}
await Promise.all([observe(), act()]);
const after = h.readState();

const walking = samples.filter((s) => s.clip === 'Walk' || s.clip === 'Run');
const maxFollow = Math.max(...samples.map((s) => (s.actor && s.model ? h.distXZ(s.actor, s.model) : 0)));
const actorTravel = h.distXZ(before.actor, after.actor);
const modelTravel = h.distXZ(before.model, after.model);
const camTravel = h.distXZ(before.cam, after.cam);
const roles = samples.map((s) => s.clip);

return {
  before,
  after,
  checks: {
    actorMoved: actorTravel > 0.3,
    actorTravel: +actorTravel.toFixed(3),
    modelFollowed: modelTravel > 0.3,
    modelTravel: +modelTravel.toFixed(3),
    maxActorModelGap: +maxFollow.toFixed(3),
    cameraFollowed: camTravel > 0.1,
    camTravel: +camTravel.toFixed(3),
    walkedClipSeen: walking.length > 0,
    walkFrames: walking.length,
    endedIdle: after.clip === 'Idle',
    clipSequence: roles.filter((c, i) => i === 0 || roles[i - 1] !== c),
  },
  samples: h.condense(samples, 4),
};
