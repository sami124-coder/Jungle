// Per-frame diagonal speed (path length) and repeated Space jump attempts.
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

function pathSpeed(phase) {
  const arr = rows.filter((r) => r.phase === phase);
  let dist = 0;
  let dt = 0;
  for (let i = 1; i < arr.length; i++) {
    dist += h.distXZ(arr[i - 1].actor, arr[i].actor);
    dt += arr[i].time - arr[i - 1].time;
  }
  const planars = arr.map((r) => r.planarSpeed).filter((v) => v != null);
  const mean = (xs) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null);
  return {
    frames: arr.length,
    pathDist: +dist.toFixed(4),
    dt: +dt.toFixed(4),
    pathSpeed: dt > 0 ? +(dist / dt).toFixed(4) : null,
    meanPlanar: mean(planars),
    medianPlanar: planars.slice().sort((a, b) => a - b)[Math.floor(planars.length / 2)],
    planars: planars.map((v) => +v.toFixed(2)),
    clips: Array.from(new Set(arr.map((r) => r.clip))),
    actorSpeeds: Array.from(new Set(arr.map((r) => r.speed))),
  };
}

try {
  await keyDown('w');
  await sample(9, 'walkF');
  await keyDown('d');
  await sample(12, 'walkD');
  await keyUp('d');
  await sample(3, 'walkF2');
  await keyDown('Shift');
  await sample(6, 'runF');
  await keyDown('d');
  await sample(12, 'runD');
  await keyUp('d');
  await keyUp('Shift');
  await keyUp('w');
  await sample(8, 'settle');
} finally {
  for (const key of Array.from(held)) {
    try {
      await keyUp(key);
    } catch (e) {}
  }
}

const diag = {
  walkForward: pathSpeed('walkF'),
  walkDiagonal: pathSpeed('walkD'),
  runForward: pathSpeed('runF'),
  runDiagonal: pathSpeed('runD'),
};

const jumps = [];
for (let attempt = 1; attempt <= 3; attempt++) {
  // wait until idle and grounded
  for (let i = 0; i < 8; i++) {
    const s = h.readState();
    if (s.clip === 'Idle' && s.grounded === true) break;
    await awaitFrames(1);
  }
  const before = h.readState();
  const jrows = [];
  await keyDown('Space');
  for (let i = 0; i < 2; i++) {
    jrows.push(h.readState());
    await awaitFrames(1);
  }
  await keyUp('Space');
  for (let i = 0; i < 24; i++) {
    jrows.push(h.readState());
    await awaitFrames(1);
  }
  const seq = [];
  for (const r of jrows) {
    if (!seq.length || seq[seq.length - 1].clip !== r.clip) seq.push(r.clip);
  }
  const peak = Math.max(...jrows.map((r) => r.actor.y));
  jumps.push({
    attempt,
    from: { clip: before.clip, y: +before.actor.y.toFixed(4), grounded: before.grounded },
    seq,
    peakY: +peak.toFixed(4),
    height: +(peak - before.actor.y).toFixed(4),
    finalClip: jrows[jrows.length - 1].clip,
    finalY: +jrows[jrows.length - 1].actor.y.toFixed(4),
    finalGrounded: jrows[jrows.length - 1].grounded,
    sawAir: jrows.some((r) => r.clip === 'Air'),
    groundedFramesAboveHalf: jrows.filter((r) => r.actor.y > before.actor.y + 0.5 && r.grounded === true).length,
    timeline: jrows.map((r) => ({ f: r.frame, clip: r.clip, y: +r.actor.y.toFixed(3), g: r.grounded })),
  });
}

return {
  diagonal: {
    ...diag,
    walkDiagOverFwd: diag.walkForward.pathSpeed ? +(diag.walkDiagonal.pathSpeed / diag.walkForward.pathSpeed).toFixed(3) : null,
    runDiagOverFwd: diag.runForward.pathSpeed ? +(diag.runDiagonal.pathSpeed / diag.runForward.pathSpeed).toFixed(3) : null,
  },
  jumps,
  end: { clip: h.readState().clip, pos: h.readState().actor },
};
