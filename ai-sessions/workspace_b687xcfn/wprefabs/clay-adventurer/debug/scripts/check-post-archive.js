// Post-archive smoke: reload from the packaged WPrefab, wait for the platform
// avatar to load, confirm it stays hidden, then drive walk/run/jump once.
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
      isVisible: (() => {
        try {
          return !!r.isVisible;
        } catch (e) {
          return null;
        }
      })(),
    });
  }
  return out;
}

const wait = await h.waitWallMs(12000);
const actor = h.getActor();
const model = h.getModel();
const posts = [];
function snap(phase) {
  const s = h.readState();
  const a = h.getActor();
  const rs = avatarRenderers(a);
  s.phase = phase;
  s.avatarVisible = rs.filter((r) => r.enabled && r.active).length;
  s.avatarPaths = rs.map((r) => r.path);
  posts.push(s);
}
async function observe(n, phase) {
  for (let i = 0; i < n; i++) {
    snap(phase);
    await awaitFrames(1);
  }
}

await observe(1, 'loaded');
await input.keyboard([{ type: 'down', key: 'w' }]);
await observe(4, 'walk');
await input.keyboard([{ type: 'down', key: 'Shift' }]);
await observe(4, 'run');
await input.keyboard([{ type: 'up', key: 'Shift' }]);
await observe(2, 'walkAgain');
await input.keyboard([{ type: 'up', key: 'w' }]);
await observe(2, 'stop');
await input.keyboard([{ type: 'down', key: 'Space' }]);
await observe(2, 'jumpDown');
await input.keyboard([{ type: 'up', key: 'Space' }]);
await observe(10, 'air');
await observe(2, 'settled');

function clipSeq(arr) {
  const out = [];
  for (const r of arr) if (!out.length || out[out.length - 1] !== r.clip) out.push(r.clip);
  return out;
}
const end = posts[posts.length - 1];
const jump = posts.filter((p) => p.phase === 'jumpDown' || p.phase === 'air');
const peak = jump.reduce((m, r) => (r.actor.y > m.actor.y ? r : m), jump[0]);
return {
  ok: actor != null && model != null,
  wait,
  avatarAtLoad: avatarRenderers(actor),
  checks: {
    avatarLoaded: avatarRenderers(actor).length > 0,
    avatarNeverVisible: posts.every((p) => p.avatarVisible === 0),
    sawWalk: posts.some((p) => p.phase === 'walk' && p.clip === 'Walk'),
    sawRun: posts.some((p) => p.phase === 'run' && p.clip === 'Run' && p.speed > 1.1),
    backToWalk: posts.some((p) => p.phase === 'walkAgain' && p.clip === 'Walk'),
    endedIdle: end.clip === 'Idle',
    jumpSeqOk: (() => {
      const seq = clipSeq(jump);
      return seq.includes('Jump') && (seq.includes('Air') || seq.includes('Fall')) && seq.includes('Land');
    })(),
    landedGrounded: end.grounded === true,
  },
  clips: {
    walk: clipSeq(posts.filter((p) => p.phase === 'walk')),
    run: clipSeq(posts.filter((p) => p.phase === 'run')),
    walkAgain: clipSeq(posts.filter((p) => p.phase === 'walkAgain')),
    stop: clipSeq(posts.filter((p) => p.phase === 'stop')),
    jump: clipSeq(jump),
  },
  jumpPeak: +peak.actor.y.toFixed(3),
  modelGap: +Math.max(...posts.map((p) => h.distXZ(p.actor, p.model))).toFixed(4),
  end: {
    clip: end.clip,
    grounded: end.grounded,
    actor: end.actor,
    avatarRenderers: avatarRenderers(h.getActor()),
  },
  rows: posts.map((p) => ({
    phase: p.phase,
    frame: p.frame,
    time: p.time,
    actor: p.actor,
    clip: p.clip,
    speed: p.speed,
    grounded: p.grounded,
    avatarVisible: p.avatarVisible,
  })),
};
