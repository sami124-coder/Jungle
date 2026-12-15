// Post-reload: (a) visual collider no longer pushes actor horizontally, (b) Space jump fallback works.
const UE = CS.UnityEngine;
const h = require('./helpers.js');
const actor = CS.DouyinActorService.GetLocalActor();

const rows = [];
async function snap(n, phase) {
  for (let i = 0; i < n; i++) {
    const s = h.readState();
    const m = h.getModel();
    const cols = m.GetComponentsInChildren(puer.$typeof(UE.Collider));
    rows.push({ phase, frame: s.frame, x: +s.actor.x.toFixed(3), y: +s.actor.y.toFixed(3), z: +s.actor.z.toFixed(3), clip: s.clip, grounded: s.grounded, modelY: +s.model.y.toFixed(3), colliders: cols.Length });
    await awaitFrames(1);
  }
}

const before = h.readState();
const p0 = actor.position;
actor.Teleport(new UE.Vector3(p0.x, p0.y + 0.8, p0.z));
await snap(8, 'fall');
await snap(5, 'settle');

await input.keyboard([{ type: 'down', key: 'Space' }]);
await awaitFrames(3);
await input.keyboard([{ type: 'up', key: 'Space' }]);
await snap(24, 'jump');

const jumpRows = rows.filter((r) => r.phase === 'jump');
const fallRows = rows.filter((r) => r.phase === 'fall');
const clipSeq = [];
for (const r of jumpRows) if (!clipSeq.length || clipSeq[clipSeq.length - 1] !== r.clip) clipSeq.push(r.clip);
const start = jumpRows[0];
return {
  before,
  fallDrift: +Math.hypot(fallRows[fallRows.length - 1].x - fallRows[0].x, fallRows[fallRows.length - 1].z - fallRows[0].z).toFixed(3),
  fallYs: fallRows.map((r) => r.y),
  jump: {
    clipSeq,
    maxY: Math.max(...jumpRows.map((r) => r.y)),
    height: +(Math.max(...jumpRows.map((r) => r.y)) - start.y).toFixed(3),
    minModelY: Math.min(...jumpRows.map((r) => r.modelY)),
    modelGap: +Math.max(...jumpRows.map((r) => Math.abs(r.modelY - r.y))).toFixed(4),
    endClip: jumpRows[jumpRows.length - 1].clip,
    endGrounded: jumpRows[jumpRows.length - 1].grounded,
    rows: jumpRows,
  },
  fallRows,
};
