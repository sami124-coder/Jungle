// 检查 B：真实 W 满推 Run，慢速采样滑移/腾空/前倾/摆臂/步幅
const A = require('./anim.js');
const UE = A.UE;
const binding = await A.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
const model = A.model();
const snap = A.createSnapshotter(binding.bindingKey, model);

const notes = [];
async function luaSet(expr) {
  try { return await lua.eval(binding.bindingKey, expr); } catch (e) { notes.push('luaSet fail:' + e); return null; }
}

await awaitFrames(3);
try { actor.StopMove(); } catch (e) { }
for (let i = 0; i < 12; i++) {
  const s = await snap();
  if (s.clip === 'Idle' && (s.mag == null || s.mag === 0)) break;
  await awaitFrames(1);
}
const originalThreshold = await luaSet('return RunThreshold');
const startPos = { x: actor.position.x, y: actor.position.y, z: actor.position.z };
const samples = [];

await awaitFrames(1);
UE.Time.timeScale = 0.1;
await awaitFrames(2);
const frames = 40;
await input.keyboard([{ type: 'down', key: 'w' }]);
try {
  for (let i = 0; i < frames; i++) {
    samples.push(await snap());
    await awaitFrames(1);
  }
} catch (e) { notes.push('sample fail:' + e); }
await input.keyboard([{ type: 'up', key: 'w' }]);
UE.Time.timeScale = 1;
await awaitFrames(3);
try { actor.StopMove(); } catch (e) { }

const runSamples = samples.filter(s => s.clip === 'Run');
const gait = A.analyzeGait(runSamples);
const clips = [];
for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
const endPos = { x: actor.position.x, y: actor.position.y, z: actor.position.z };

return {
  notes, clips, runFrameCount: runSamples.length, sampleCount: samples.length,
  thresholdAfter: await luaSet('return RunThreshold'), timeScaleAfter: UE.Time.timeScale,
  distance: A.r4(Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z)),
  speedRange: samples.length ? { min: A.r4(Math.min(...samples.map(s => s.speed))), max: A.r4(Math.max(...samples.map(s => s.speed))) } : null,
  metrics: { ...gait, rows: undefined },
  footSpan: { L: A.foreAft(runSamples, 'footL'), R: A.foreAft(runSamples, 'footR') },
  handSpan: { R: A.foreAft(runSamples, 'handR'), L: A.foreAft(runSamples, 'handL') },
  lean: A.leanStats(runSamples), chestY: A.chestY(runSamples),
  backpack: A.backpackOffset(runSamples),
  rows: gait.rows.map(r => ({
    f: r.f, sup: r.support, body: A.r4(r.bodyStep), supWorld: A.r4(r.supWorld), ratio: A.r4(r.slideRatio),
    natural: A.r4(r.naturalSpeed), bestNatural: A.r4(r.bestNatural), lift: A.r4(r.swingLift),
    supY: A.r4(r.supY), toeMin: A.r4(r.toeMin), flight: r.flight,
  })),
  samplesBrief: samples.map(s => ({
    f: s.f, clip: s.clip, speed: A.r4(s.speed), lean: s.lean,
    footLy: A.r4(s.footL.y), footRy: A.r4(s.footR.y), toeLy: A.r4(s.toeL.y), toeRy: A.r4(s.toeR.y),
    hipsY: A.r4(s.hips.y - s.a.y), chestY: A.r4(s.chest.y - s.a.y),
  })),
};
