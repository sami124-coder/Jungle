// Click the next action in sequence, advance one frame, then freeze time for a screenshot.
const h = require('./helpers.js');
const actions = [
  ['Idle', 'idleBtn'], ['Walk', 'walkBtn'], ['Run', 'runBtn'], ['Sprint', 'sprintBtn'],
  ['LookAround', 'lookAroundBtn'], ['Howl', 'howlBtn'], ['Alert', 'alertBtn'],
  ['Growl', 'growlBtn'], ['Bite', 'biteBtn'], ['Pounce', 'pounceBtn'], ['Jump', 'jumpBtn'],
  ['HitReaction', 'hitReactionBtn'], ['Defeat', 'defeatBtn'], ['Sleep', 'sleepBtn'],
];
if (typeof globalThis.__awcPoseIndex !== 'number') globalThis.__awcPoseIndex = 0;
const index = globalThis.__awcPoseIndex % actions.length;
globalThis.__awcPoseIndex = index + 1;
const [action, buttonName] = actions[index];
const { hostKey } = await h.getBindings();
CS.UnityEngine.Time.timeScale = 1;
const click = h.clickButtonByName(buttonName);
await awaitFrames(1);
CS.UnityEngine.Time.timeScale = 0;
const pose = h.readPose();
const bone = pose.found ? pose.bones : null;
return {
  index,
  action,
  buttonName,
  click,
  frame: CS.UnityEngine.Time.frameCount,
  time: CS.UnityEngine.Time.time,
  state: await h.readHostState(hostKey),
  status: h.readStatusText(),
  paws: bone ? {
    frontL: bone['front_paw.L'] ? bone['front_paw.L'].pos.y : null,
    frontR: bone['front_paw.R'] ? bone['front_paw.R'].pos.y : null,
    hindL: bone['hind_paw.L'] ? bone['hind_paw.L'].pos.y : null,
    hindR: bone['hind_paw.R'] ? bone['hind_paw.R'].pos.y : null,
  } : null,
  spineEuler: bone && bone.chest ? bone.chest.localEuler : null,
  headPos: bone && bone.head ? bone.head.pos : null,
  tail4Pos: bone && bone['tail_04'] ? bone['tail_04'].pos : null,
  timeScale: CS.UnityEngine.Time.timeScale,
};
