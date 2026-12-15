// Verify HitReaction returns to the originating looping action.
const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
const loops = [
  ['Walk', 'walkBtn'],
  ['Run', 'runBtn'],
  ['Sprint', 'sprintBtn'],
];
const results = [];
for (const [loop, loopButton] of loops) {
  CS.UnityEngine.Time.timeScale = 1;
  const loopClick = h.clickButtonByName(loopButton);
  await awaitFrames(1);
  const beforeHit = { state: await h.readHostState(hostKey), status: h.readStatusText() };
  const hitClick = h.clickButtonByName('hitReactionBtn');
  const hitStart = { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time };
  let changed = null;
  let frames = 0;
  for (let i = 0; i < 25; i++) {
    await awaitFrames(1);
    frames++;
    const state = await h.readHostState(hostKey);
    if (state !== 'HitReaction') { changed = state; break; }
  }
  await awaitFrames(1);
  const end = { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time };
  results.push({
    loop, loopButton,
    loopClickOk: loopClick.ok,
    hitClickOk: hitClick.ok,
    beforeHit,
    hitStart,
    changedTo: changed,
    framesWaited: frames,
    end,
    passed: loopClick.ok && hitClick.ok && beforeHit.state === loop && hitStart.state === 'HitReaction' && changed === loop && end.state === loop && end.status.text === '当前动作：' + loop,
  });
}
CS.UnityEngine.Time.timeScale = 1;
return { results, allPassed: results.every(r => r.passed) };
