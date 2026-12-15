// Measured walk/run ground speed, Shift-release ramp and hidden built-in avatar.
// Uses real keyboard input through the Unity input backend.
const h = require('./helpers.js');

const held = new Set();
async function keyDown(key) {
  await input.keyboard([{ type: 'down', key }]);
  held.add(key);
}
async function keyUp(key) {
  if (!held.has(key)) return;
  await input.keyboard([{ type: 'up', key }]);
  held.delete(key);
}

function speedBetween(a, b) {
  const d = h.distXZ(a.actor, b.actor);
  const dt = b.time - a.time;
  return dt > 0 ? d / dt : null;
}

async function sample(n, phase) {
  const rows = [];
  for (let i = 0; i < n; i++) {
    rows.push({ phase, ...h.readFootState() });
    await awaitFrames(1);
  }
  return rows;
}

function windowSpeed(rows) {
  const a = rows[0];
  const b = rows[rows.length - 1];
  const dist = h.distXZ(a.actor, b.actor);
  const dt = b.time - a.time;
  const per = [];
  for (let i = 1; i < rows.length; i++) {
    per.push({ f: rows[i].frame, v: speedBetween(rows[i - 1], rows[i]) });
  }
  const vs = per.map((p) => p.v).filter((v) => v != null);
  return {
    frames: rows.length,
    from: { frame: a.frame, time: a.time, pos: a.actor },
    to: { frame: b.frame, time: b.time, pos: b.actor },
    dist: +dist.toFixed(4),
    dt: +dt.toFixed(4),
    speed: dt > 0 ? +(dist / dt).toFixed(4) : null,
    perFrameSpeeds: vs.map((v) => +v.toFixed(3)),
    clips: Array.from(new Set(rows.map((r) => r.clip))),
    stateSpeeds: Array.from(new Set(rows.map((r) => r.stateSpeed))),
    actorSpeeds: Array.from(new Set(rows.map((r) => r.actorSpeed))),
  };
}

const before = h.readState();
const actor = h.getActor();
const startPos = actor.position;
const avatarBefore = h.describeActor(actor);

const rows = [];
async function run() {
  await keyDown('w');
  rows.push(...(await sample(10, 'walkWarm')));
  rows.push(...(await sample(24, 'walk')));
  await keyDown('Shift');
  rows.push(...(await sample(5, 'runWarm')));
  rows.push(...(await sample(24, 'run')));
  await keyUp('Shift');
  rows.push(...(await sample(6, 'ramp')));
  rows.push(...(await sample(10, 'walkAfter')));
  await keyUp('w');
  rows.push(...(await sample(10, 'idle')));
}
try {
  await run();
} finally {
  for (const key of Array.from(held)) {
    try {
      await keyUp(key);
    } catch (e) {}
  }
}

const pick = (p) => rows.filter((r) => r.phase === p);
const walk = windowSpeed(pick('walk'));
const runStat = windowSpeed(pick('run'));
const walkAfter = windowSpeed(pick('walkAfter'));
const avatarAfter = h.describeActor(h.getActor());

return {
  bindingSpeedCheck: {
    before: { clip: before.clip, stateSpeed: before.stateSpeed, speed: before.speed, actor: before.actor },
    startPos: h.vec(startPos, 3),
    walk,
    run: runStat,
    runOverWalk: walk.speed ? +(runStat.speed / walk.speed).toFixed(3) : null,
    walkAfter,
  },
  rampRows: pick('ramp').map((r) => ({ f: r.frame, t: r.time, clip: r.clip, stateSpeed: r.stateSpeed, actorSpeed: r.actorSpeed })),
  idleRows: pick('idle').slice(-4).map((r) => ({ f: r.frame, clip: r.clip, stateSpeed: r.stateSpeed, actorSpeed: r.actorSpeed })),
  phaseClips: Array.from(new Set(rows.map((r) => r.phase + ':' + r.clip))),
  avatarHidden: {
    beforeChildNames: avatarBefore ? avatarBefore.children : null,
    afterChildNames: avatarAfter ? avatarAfter.children : null,
    afterRenderers: avatarAfter ? avatarAfter.renderers.map((r) => ({ path: r.path, enabled: r.enabled, isVisible: r.isVisible })) : null,
  },
  finalClip: rows[rows.length - 1].clip,
};
