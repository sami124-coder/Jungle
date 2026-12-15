// Rapid and repeated clicks: check state/status, listener count and recovery.
const h = require('./helpers.js');
const { hostKey, uiKey } = await h.getBindings();
const beforeUi = await h.readUiPrivate(uiKey);
const sequence = [];
for (let i = 0; i < 12; i++) sequence.push('howlBtn');
for (let i = 0; i < 12; i++) sequence.push('idleBtn');
for (let i = 0; i < 12; i++) sequence.push('walkBtn');
for (let i = 0; i < 12; i++) sequence.push('hitReactionBtn');
for (let i = 0; i < 12; i++) sequence.push('defeatBtn');
for (let i = 0; i < 12; i++) sequence.push('sleepBtn');
CS.UnityEngine.Time.timeScale = 1;
const clicks = [];
let errors = 0;
for (const buttonName of sequence) {
  const r = h.clickButtonByName(buttonName);
  if (!r.ok) { errors++; clicks.push(r); }
  else clicks.push({ buttonName: r.buttonName, invoked: r.invoked });
}
const immediate = { state: await h.readHostState(hostKey), status: h.readStatusText() };
await awaitFrames(2);
const afterShort = { state: await h.readHostState(hostKey), status: h.readStatusText() };
const afterUi = await h.readUiPrivate(uiKey);
const hostPrivate = await h.readHostPrivate(hostKey);
// End with Idle so the run does not leave a transient state.
h.clickButtonByName('idleBtn');
await awaitFrames(2);
const afterIdle = { state: await h.readHostState(hostKey), status: h.readStatusText() };
CS.UnityEngine.Time.timeScale = 0;
return {
  sequenceLength: sequence.length,
  errors,
  clickSamples: clicks.slice(0, 3).concat(clicks.slice(-3)),
  listenerCountBefore: beforeUi.listenerCount,
  listenerCountAfter: afterUi.listenerCount,
  listenerStable: beforeUi.listenerCount === afterUi.listenerCount && afterUi.listenerCount === 14,
  immediate,
  afterShort,
  afterIdle,
  hostPrivate: { state: hostPrivate.state, isOneShot: hostPrivate.isOneShot, previousLoopState: hostPrivate.previousLoopState, oneShotRemaining: hostPrivate.oneShotRemaining },
  timeScale: CS.UnityEngine.Time.timeScale,
};
