// Click all 14 preview buttons through their Unity Button onClick entry and
// record the immediate host state / status text after each click.
const h = require('./helpers.js');

const { hostKey, uiKey } = await h.getBindings();
const actions = [
  ['Idle', 'idleBtn'], ['Walk', 'walkBtn'], ['Run', 'runBtn'], ['Sprint', 'sprintBtn'],
  ['LookAround', 'lookAroundBtn'], ['Howl', 'howlBtn'], ['Alert', 'alertBtn'],
  ['Growl', 'growlBtn'], ['Bite', 'biteBtn'], ['Pounce', 'pounceBtn'], ['Jump', 'jumpBtn'],
  ['HitReaction', 'hitReactionBtn'], ['Defeat', 'defeatBtn'], ['Sleep', 'sleepBtn'],
];

const results = [];
for (const [name, buttonName] of actions) {
  const click = h.clickButtonByName(buttonName);
  const state = await h.readHostState(hostKey);
  const status = h.readStatusText();
  results.push({
    action: name,
    buttonName,
    click,
    state,
    statusText: status.found ? status.text : null,
    stateMatches: state === name,
    statusMatches: status.found && status.text === '当前动作：' + name,
  });
}

const uiPrivate = await h.readUiPrivate(uiKey);
return {
  results,
  allStateMatch: results.every(r => r.stateMatches),
  allStatusMatch: results.every(r => r.statusMatches),
  allButtonsActive: results.every(r => r.click.ok && r.click.activeInHierarchy && r.click.interactable),
  listenerCount: uiPrivate.listenerCount,
  finalHost: await h.readHostState(hostKey),
  finalStatus: h.readStatusText(),
};
