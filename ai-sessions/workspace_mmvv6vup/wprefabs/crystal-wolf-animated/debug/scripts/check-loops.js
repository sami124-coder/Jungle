// Verify looping actions keep playing and sample per-frame pose deltas for loop continuity.
const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
const loops = [
  ['Walk', 'walkBtn'],
  ['Run', 'runBtn'],
  ['Sprint', 'sprintBtn'],
];
function posOf(p, name) {
  return p.found && p.bones[name] ? p.bones[name].pos : null;
}
function dist(a, b) {
  if (!a || !b) return null;
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
}
function maxBoneDelta(pa, pb) {
  if (!pa.found || !pb.found) return null;
  let max = 0;
  let which = null;
  for (const k of Object.keys(pa.bones)) {
    if (!pa.bones[k] || !pb.bones[k]) continue;
    const d = dist(pa.bones[k].pos, pb.bones[k].pos);
    if (d > max) { max = d; which = k; }
  }
  return { max: Math.round(max * 10000) / 10000, bone: which };
}
const results = [];
for (const [loop, buttonName] of loops) {
  CS.UnityEngine.Time.timeScale = 1;
  const click = h.clickButtonByName(buttonName);
  await awaitFrames(1);
  const samples = [];
  let prev = null;
  let maxStep = null;
  let stateCounts = {};
  let statusCounts = {};
  for (let i = 0; i < 16; i++) {
    const state = await h.readHostState(hostKey);
    const status = h.readStatusText();
    const pose = h.readPose();
    const b = pose.found ? pose.bones : null;
    stateCounts[state] = (stateCounts[state] || 0) + 1;
    statusCounts[status.text] = (statusCounts[status.text] || 0) + 1;
    if (prev != null) {
      const d = maxBoneDelta(prev, pose);
      if (d != null && (maxStep == null || d.max > maxStep.max)) maxStep = d;
    }
    samples.push({
      frame: CS.UnityEngine.Time.frameCount,
      time: Math.round(CS.UnityEngine.Time.time * 1000) / 1000,
      state,
      status: status.text,
      pelvis: posOf(pose, 'pelvis'),
      head: posOf(pose, 'head'),
      tail4: posOf(pose, 'tail_04'),
      frontL: posOf(pose, 'front_paw.L'),
      hindR: posOf(pose, 'hind_paw.R'),
    });
    prev = pose;
    await awaitFrames(1);
  }
  const headYs = samples.map(s => s.head ? s.head.y : null).filter(v => typeof v === 'number');
  const tailXs = samples.map(s => s.tail4 ? s.tail4.x : null).filter(v => typeof v === 'number');
  results.push({
    loop,
    clickOk: click.ok,
    stateCounts,
    statusCounts,
    maxStep,
    headYRange: headYs.length ? Math.round((Math.max(...headYs) - Math.min(...headYs)) * 10000) / 10000 : null,
    tailXRange: tailXs.length ? Math.round((Math.max(...tailXs) - Math.min(...tailXs)) * 10000) / 10000 : null,
    sampleCount: samples.length,
    first: samples[0],
    last: samples[samples.length - 1],
    statesAllLoop: Object.keys(stateCounts).length === 1 && stateCounts[loop] === samples.length,
    statusesAllLoop: Object.keys(statusCounts).length === 1 && statusCounts['当前动作：' + loop] === samples.length,
  });
}
CS.UnityEngine.Time.timeScale = 0;
return { results, allStates: results.every(r => r.statesAllLoop && r.statusesAllLoop), timeScale: CS.UnityEngine.Time.timeScale };
