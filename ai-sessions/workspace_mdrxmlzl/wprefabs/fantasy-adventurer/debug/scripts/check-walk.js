// 检查 A：真实 W 走 Walk 步态（临时抬高 RunThreshold 仅隔离出 Walk 片段，结束恢复）
const A = require('./anim.js');
const UE = A.UE;
const binding = await A.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
const model = A.model();
const snap = A.createSnapshotter(binding.bindingKey, model);

const notes = [];
async function luaSet(expr) {
  try { return await lua.eval(binding.bindingKey, expr); } catch (e) { notes.push('luaSet fail ' + expr + ':' + e); return null; }
}

await awaitFrames(3);
try { actor.StopMove(); } catch (e) { }
for (let i = 0; i < 15; i++) {
  const s = await snap();
  if (s.clip === 'Idle' && (s.mag == null || s.mag === 0)) break;
  await awaitFrames(1);
}

const originalThreshold = await luaSet('return RunThreshold');
const startPos = { x: actor.position.x, y: actor.position.y, z: actor.position.z };
const samples = [];
let result = null;

await luaSet('RunThreshold = 5; return RunThreshold');
await awaitFrames(2);
UE.Time.timeScale = 0.1;
await awaitFrames(2);
const frames = 45;
await input.keyboard([{ type: 'down', key: 'w' }]);
try {
  for (let i = 0; i < frames; i++) {
    samples.push(await snap());
    await awaitFrames(1);
  }
} catch (e) {
  notes.push('sample fail:' + e);
}
await input.keyboard([{ type: 'up', key: 'w' }]);
UE.Time.timeScale = 1;
await awaitFrames(3);
await luaSet('RunThreshold = ' + originalThreshold);
try { actor.StopMove(); } catch (e) { }

try {
  const walkSamples = samples.filter(s => s.clip === 'Walk');
  const gait = A.analyzeGait(walkSamples);
  const clips = [];
  for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
  const endPos = { x: actor.position.x, y: actor.position.y, z: actor.position.z };
  result = {
    clips, walkFrameCount: walkSamples.length, sampleCount: samples.length,
    distance: A.r4(Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z)),
    magRange: samples.length ? { min: A.r4(Math.min(...samples.map(s => s.mag || 0))), max: A.r4(Math.max(...samples.map(s => s.mag || 0))) } : null,
    metrics: { ...gait, rows: undefined },
    footSpan: { L: A.foreAft(walkSamples, 'footL'), R: A.foreAft(walkSamples, 'footR') },
    handSpan: { R: A.foreAft(walkSamples, 'handR'), L: A.foreAft(walkSamples, 'handL') },
    lean: A.leanStats(walkSamples), chestY: A.chestY(walkSamples),
    backpack: A.backpackOffset(walkSamples),
    rows: gait.rows.map(r => ({
      f: r.f, sup: r.support, body: A.r4(r.bodyStep), supWorld: A.r4(r.supWorld),
      ratio: A.r4(r.slideRatio), natural: A.r4(r.naturalSpeed), bestNatural: A.r4(r.bestNatural),
      lift: A.r4(r.swingLift), supY: A.r4(r.supY), toeMin: A.r4(r.toeMin),
    })),
    samplesBrief: samples.map(s => ({
      f: s.f, clip: s.clip, speed: A.r4(s.speed),
      footLy: A.r4(s.footL.y), footRy: A.r4(s.footR.y), supY: A.r4(Math.min(s.footL.y, s.footR.y)),
      hipsY: A.r4(s.hips.y - s.a.y), lean: s.lean,
    })),
  };
} catch (e) {
  result = { error: String(e), sampleCount: samples.length };
}
result.thresholdAfter = await luaSet('return RunThreshold');
result.timeScaleAfter = UE.Time.timeScale;
result.notes = notes;
return result;
