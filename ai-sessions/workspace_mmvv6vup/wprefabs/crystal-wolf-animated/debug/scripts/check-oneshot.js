// Verify one-shot actions auto-return to Idle and the status text follows.
const h = require('./helpers.js');
const { hostKey } = await h.getBindings();
const actions = [
  ['LookAround', 'lookAroundBtn'],
  ['Howl', 'howlBtn'],
  ['Alert', 'alertBtn'],
  ['Growl', 'growlBtn'],
  ['Bite', 'biteBtn'],
  ['Pounce', 'pounceBtn'],
  ['Jump', 'jumpBtn'],
  ['HitReaction', 'hitReactionBtn'],
];

const results = [];
for (const [action, buttonName] of actions) {
  CS.UnityEngine.Time.timeScale = 1;
  const click = h.clickButtonByName(buttonName);
  const start = { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time };
  let changed = null;
  let frames = 0;
  for (let i = 0; i < 35; i++) {
    await awaitFrames(1);
    frames++;
    const state = await h.readHostState(hostKey);
    if (state !== action) { changed = state; break; }
  }
  // One more frame lets the 0.25s status poll observe the return.
  await awaitFrames(1);
  const end = { state: await h.readHostState(hostKey), status: h.readStatusText(), frame: CS.UnityEngine.Time.frameCount, time: CS.UnityEngine.Time.time };
  results.push({
    action,
    buttonName,
    clickOk: click.ok,
    start,
    changedTo: changed,
    framesWaited: frames,
    end,
    passed: click.ok && changed === 'Idle' && end.state === 'Idle' && end.status.text === '当前动作：Idle',
  });
}
CS.UnityEngine.Time.timeScale = 1;
return { results, allPassed: results.every(r => r.passed) };
