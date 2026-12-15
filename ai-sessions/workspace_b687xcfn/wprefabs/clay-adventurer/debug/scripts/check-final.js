// Final regression on hot-replaced script: collider suppression, walk/idle without false Run,
// Space jump fallback (Jump/Air/Land/Idle, no horizontal drift), turning follow.
const UE = CS.UnityEngine;
const h = require('./helpers.js');

const rows = [];
async function observe(n, phase) {
  for (let i = 0; i < n; i++) {
    const s = h.readState();
    rows.push({ phase, ...s });
    await awaitFrames(1);
  }
}

const model = h.getModel();
const cols = model.GetComponentsInChildren(puer.$typeof(UE.Collider));
const colliderState = [];
for (let i = 0; i < cols.Length; i++) {
  const c = cols.get_Item(i);
  colliderState.push({ type: String(c.GetType().Name), enabled: c.enabled, trigger: c.isTrigger });
}

// Walk + release
await observe(2, 'pre');
await input.keyboard([{ type: 'down', key: 'w' }]);
await observe(8, 'walk');
await input.keyboard([{ type: 'up', key: 'w' }]);
await observe(8, 'stop');

// Jump
await input.keyboard([{ type: 'down', key: 'Space' }]);
await observe(3, 'spaceDown');
await input.keyboard([{ type: 'up', key: 'Space' }]);
await observe(16, 'air');

// Turn left
await input.keyboard([{ type: 'down', key: 'a' }]);
await observe(8, 'turn');
await input.keyboard([{ type: 'up', key: 'a' }]);
await observe(4, 'turnStop');

function phases(name) {
  return rows.filter((r) => r.phase === name);
}
function clipSeq(arr) {
  const out = [];
  for (const r of arr) if (!out.length || out[out.length - 1] !== r.clip) out.push(r.clip);
  return out;
}
const walk = phases('walk');
const stop = phases('stop');
const air = phases('air');
const turn = phases('turn');
const spaceDown = phases('spaceDown');
const jumpRows = spaceDown.concat(air);
const startY = walk[walk.length - 1].actor.y;
const peak = jumpRows.reduce((m, r) => (r.actor.y > m.actor.y ? r : m), jumpRows[0]);
const airborne = jumpRows.filter((r) => r.grounded === false || r.clip === 'Jump' || r.clip === 'Air');
const airStart = airborne.length ? airborne[0] : jumpRows[0];
const airEnd = airborne.length ? airborne[airborne.length - 1] : jumpRows[jumpRows.length - 1];
const end = rows[rows.length - 1];
const turnStart = turn[0];
const turnEnd = turn[turn.length - 1];

return {
  colliderState,
  walk: {
    clips: clipSeq(walk),
    sawWalk: walk.some((r) => r.clip === 'Walk'),
    sawRun: walk.some((r) => r.clip === 'Run'),
    actorTravel: +h.distXZ(walk[0].actor, walk[walk.length - 1].actor).toFixed(3),
    modelGap: +Math.max(...walk.map((r) => h.distXZ(r.actor, r.model))).toFixed(4),
  },
  stop: {
    clips: clipSeq(stop),
    sawRun: stop.some((r) => r.clip === 'Run'),
    endedIdle: stop[stop.length - 1].clip === 'Idle',
  },
  jump: {
    clipSeq: clipSeq(jumpRows),
    peakY: +peak.actor.y.toFixed(3),
    height: +(peak.actor.y - startY).toFixed(3),
    modelGap: +Math.max(...jumpRows.map((r) => Math.abs(r.model.y - r.actor.y))).toFixed(4),
    minModelY: +Math.min(...jumpRows.map((r) => r.model.y)).toFixed(4),
    horizontalDrift: +h.distXZ(airStart.actor, airEnd.actor).toFixed(3),
    sawJump: jumpRows.some((r) => r.clip === 'Jump'),
    sawAirOrLand: jumpRows.some((r) => r.clip === 'Air' || r.clip === 'Land'),
    endClip: end.clip,
    endGrounded: end.grounded,
    rows: jumpRows,
  },
  turn: {
    actorYawStart: turnStart.actorYaw,
    actorYawEnd: turnEnd.actorYaw,
    modelYawStart: turnStart.modelYaw,
    modelYawEnd: turnEnd.modelYaw,
    actorDelta: +Math.abs(turnEnd.actorYaw - turnStart.actorYaw).toFixed(1),
    modelDelta: +Math.abs(turnEnd.modelYaw - turnStart.modelYaw).toFixed(1),
    finalGap: +Math.abs(turnEnd.modelYaw - turnEnd.actorYaw).toFixed(1),
    yaws: turn.map((r) => ({ a: r.actorYaw, m: r.modelYaw })),
  },
  rows: rows.filter((r, i) => i === 0 || r.clip !== rows[i - 1].clip || i % 4 === 0 || i === rows.length - 1),
};
