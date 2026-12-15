// Diagonal input should not increase speed; Space jump / idle unaffected.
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

const rows = [];
async function sample(n, phase) {
  for (let i = 0; i < n; i++) {
    rows.push({ phase, ...h.readState() });
    await awaitFrames(1);
  }
}

function windowSpeed(phase) {
  const arr = rows.filter((r) => r.phase === phase);
  const a = arr[0];
  const b = arr[arr.length - 1];
  const d = h.distXZ(a.actor, b.actor);
  const dt = b.time - a.time;
  return {
    frames: arr.length,
    dist: +d.toFixed(4),
    dt: +dt.toFixed(4),
    speed: dt > 0 ? +(d / dt).toFixed(4) : null,
    clips: Array.from(new Set(arr.map((r) => r.clip))),
    speeds: Array.from(new Set(arr.map((r) => r.speed))),
  };
}

const actor = h.getActor();
const start = h.readState();
let idleBefore = null;

try {
  await keyDown('w');
  await sample(9, 'walkF');
  await keyDown('d');
  await sample(14, 'walkD');
  await keyUp('d');
  await sample(4, 'walkF2');
  await keyDown('Shift');
  await sample(6, 'runF');
  await keyDown('d');
  await sample(12, 'runD');
  await keyUp('d');
  await keyUp('Shift');
  await sample(4, 'walkBack');
  await keyUp('w');
  await sample(6, 'idle');
  // Jump from idle
  idleBefore = h.readState();
  await keyDown('Space');
  await sample(3, 'jumpDown');
  await keyUp('Space');
  await sample(30, 'air');
} finally {
  for (const key of Array.from(held)) {
    try {
      await keyUp(key);
    } catch (e) {}
  }
}

const jumpRows = rows.filter((r) => r.phase === 'jumpDown' || r.phase === 'air');
const jumpSeq = [];
for (const r of jumpRows) {
  if (!jumpSeq.length || jumpSeq[jumpSeq.length - 1] !== r.clip) jumpSeq.push(r.clip);
}
const ys = jumpRows.map((r) => r.actor.y);
const peak = Math.max(...ys);
const modelGaps = rows.map((r) => Math.abs((r.model ? r.model.y : 0) - (r.actor ? r.actor.y : 0)));

const walkF = windowSpeed('walkF');
const walkD = windowSpeed('walkD');
const runF = windowSpeed('runF');
const runD = windowSpeed('runD');

return {
  start: { pos: start.actor, clip: start.clip, grounded: start.grounded },
  diagonal: {
    walkForward: walkF,
    walkDiagonal: walkD,
    walkDiagOverFwd: walkF.speed ? +(walkD.speed / walkF.speed).toFixed(3) : null,
    runForward: runF,
    runDiagonal: runD,
    runDiagOverFwd: runF.speed ? +(runD.speed / runF.speed).toFixed(3) : null,
  },
  idle: {
    beforeJump: { pos: idleBefore.actor, clip: idleBefore.clip, velocity: idleBefore.velocity, grounded: idleBefore.grounded },
    rows: rows.filter((r) => r.phase === 'idle').map((r) => ({ f: r.frame, clip: r.clip, v: r.planarSpeed, y: r.actor.y })),
  },
  jump: {
    fromY: idleBefore.actor.y,
    peakY: +peak.toFixed(4),
    height: +(peak - idleBefore.actor.y).toFixed(4),
    sequence: jumpSeq,
    finalClip: jumpRows[jumpRows.length - 1].clip,
    finalY: jumpRows[jumpRows.length - 1].actor.y,
    finalGrounded: jumpRows[jumpRows.length - 1].grounded,
    minY: +Math.min(...ys).toFixed(4),
    modelMaxGap: +Math.max(...modelGaps).toFixed(4),
    timeline: jumpRows.map((r) => ({ f: r.frame, t: r.time, clip: r.clip, y: +r.actor.y.toFixed(3), g: r.grounded })),
  },
  end: { pos: rows[rows.length - 1].actor, clip: rows[rows.length - 1].clip },
};
