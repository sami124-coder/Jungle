// Reloaded-build smoke: collider suppressed, no false Run on release, Space jump works.
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const rows = [];
async function observe(n, phase) {
  for (let i = 0; i < n; i++) {
    rows.push({ phase, ...h.readState() });
    await awaitFrames(1);
  }
}
const model = h.getModel();
const cols = model.GetComponentsInChildren(puer.$typeof(UE.Collider));
const colliderState = [];
for (let i = 0; i < cols.Length; i++) colliderState.push({ enabled: cols.get_Item(i).enabled, trigger: cols.get_Item(i).isTrigger });

await input.keyboard([{ type: 'down', key: 'w' }]);
await observe(6, 'walk');
await input.keyboard([{ type: 'up', key: 'w' }]);
await observe(6, 'stop');
await input.keyboard([{ type: 'down', key: 'Space' }]);
await observe(3, 'jumpDown');
await input.keyboard([{ type: 'up', key: 'Space' }]);
await observe(14, 'air');

const walk = rows.filter((r) => r.phase === 'walk');
const stop = rows.filter((r) => r.phase === 'stop');
const jump = rows.filter((r) => r.phase === 'jumpDown' || r.phase === 'air');
const seq = [];
for (const r of rows) if (!seq.length || seq[seq.length - 1] !== r.clip) seq.push(r.clip);
const peak = Math.max(...jump.map((r) => r.actor.y));
const end = rows[rows.length - 1];
return {
  colliderState,
  seq,
  walkClips: Array.from(new Set(walk.map((r) => r.clip))),
  stopClips: Array.from(new Set(stop.map((r) => r.clip))),
  falseRunOnRelease: stop.some((r) => r.clip === 'Run'),
  jumpClips: Array.from(new Set(jump.map((r) => r.clip))),
  jumpPeak: +peak.toFixed(3),
  jumpHeight: +(peak - walk[walk.length - 1].actor.y).toFixed(3),
  modelGap: +Math.max(...rows.map((r) => Math.abs(r.model.y - r.actor.y))).toFixed(4),
  endClip: end.clip,
  endGrounded: end.grounded,
  rows: rows.filter((r, i) => i === 0 || r.clip !== rows[i - 1].clip || i % 3 === 0 || i === rows.length - 1),
};
