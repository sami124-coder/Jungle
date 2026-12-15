// Post-avatar-load regression: the built-in avatar bundle has already loaded,
// then drive the real player with WASD / Shift / Space and confirm the adventurer
// still follows, animates, jumps and stays the only visible body.
const h = require('./helpers.js');
const UE = h.UE;

function avatarRenderers(actor) {
  const out = [];
  if (!actor) return out;
  const arr = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
  for (let i = 0; i < arr.Length; i++) {
    const r = typeof arr.get_Item === 'function' ? arr.get_Item(i) : arr[i];
    if (r == null) continue;
    out.push({
      path: h.pathOf(r.transform),
      type: String(r.GetType().Name),
      enabled: !!r.enabled,
      active: !!r.gameObject.activeInHierarchy,
    });
  }
  return out;
}

const rows = [];
function snap(phase) {
  const s = h.readState();
  const actor = h.getActor();
  s.phase = phase;
  s.avatarRenderers = avatarRenderers(actor);
  s.avatarVisibleRenderers = s.avatarRenderers.filter((r) => r.enabled && r.active).length;
  rows.push(s);
}
async function observe(n, phase) {
  for (let i = 0; i < n; i++) {
    snap(phase);
    await awaitFrames(1);
  }
}

const actor = h.getActor();
if (actor == null) return { ok: false, reason: 'local-actor-missing' };
const avatarAtStart = avatarRenderers(actor);

await observe(2, 'pre');
await input.keyboard([{ type: 'down', key: 'w' }]);
await observe(5, 'walk');
await input.keyboard([{ type: 'down', key: 'Shift' }]);
await observe(5, 'run');
await input.keyboard([{ type: 'up', key: 'Shift' }]);
await observe(4, 'walkAgain');
await input.keyboard([{ type: 'up', key: 'w' }]);
await observe(4, 'stop');
await input.keyboard([{ type: 'down', key: 'Space' }]);
await observe(2, 'spaceDown');
await input.keyboard([{ type: 'up', key: 'Space' }]);
await observe(14, 'air');
await observe(2, 'settled');

function phases(name) {
  return rows.filter((r) => r.phase === name);
}
function clipSeq(arr) {
  const out = [];
  for (const r of arr) if (!out.length || out[out.length - 1] !== r.clip) out.push(r.clip);
  return out;
}
const walk = phases('walk');
const run = phases('run');
const walkAgain = phases('walkAgain');
const stop = phases('stop');
const jump = phases('spaceDown').concat(phases('air'));
const end = rows[rows.length - 1];
const modelGap = Math.max(...rows.map((r) => h.distXZ(r.actor, r.model)));
const camMoved = Math.hypot(
  end.cam.x - rows[0].cam.x,
  end.cam.z - rows[0].cam.z
);
const startY = walk.length ? walk[walk.length - 1].actor.y : rows[0].actor.y;
const peak = jump.reduce((m, r) => (r.actor.y > m.actor.y ? r : m), jump[0]);

return {
  ok: true,
  avatarAtStart,
  clips: {
    walk: clipSeq(walk),
    run: clipSeq(run),
    walkAgain: clipSeq(walkAgain),
    stop: clipSeq(stop),
    jump: clipSeq(jump),
  },
  checks: {
    sawWalk: walk.some((r) => r.clip === 'Walk'),
    sawRun: run.some((r) => r.clip === 'Run') && run.some((r) => r.speed > 1.1),
    backToWalk: walkAgain.some((r) => r.clip === 'Walk'),
    endedIdle: stop[stop.length - 1].clip === 'Idle',
    jumpSeqOk: (() => {
      const seq = clipSeq(jump);
      return seq.includes('Jump') && (seq.includes('Air') || seq.includes('Fall')) &&
        seq.includes('Land');
    })(),
    landedGrounded: end.grounded === true,
    modelTracksActor: modelGap <= 0.01,
    avatarNeverVisible: rows.every((r) => r.avatarVisibleRenderers === 0),
    cameraFollowed: camMoved > 0.1,
  },
  numbers: {
    walkTravel: walk.length ? +h.distXZ(walk[0].actor, walk[walk.length - 1].actor).toFixed(3) : null,
    runTravel: run.length ? +h.distXZ(run[0].actor, run[run.length - 1].actor).toFixed(3) : null,
    jumpPeak: +peak.actor.y.toFixed(3),
    jumpHeight: +(peak.actor.y - startY).toFixed(3),
    modelGap: +modelGap.toFixed(4),
    camMoved: +camMoved.toFixed(3),
    maxAvatarVisible: Math.max(...rows.map((r) => r.avatarVisibleRenderers)),
  },
  end: {
    clip: end.clip,
    grounded: end.grounded,
    actor: end.actor,
    model: end.model,
    avatarRenderers: avatarRenderers(h.getActor()),
  },
  rows: rows.filter((r, i) =>
    i === 0 || r.clip !== rows[i - 1].clip || i % 3 === 0 || i === rows.length - 1
  ).map((r) => ({
    phase: r.phase,
    frame: r.frame,
    time: r.time,
    actor: r.actor,
    clip: r.clip,
    speed: r.speed,
    grounded: r.grounded,
    cam: r.cam,
    avatarVisible: r.avatarVisibleRenderers,
  })),
};
