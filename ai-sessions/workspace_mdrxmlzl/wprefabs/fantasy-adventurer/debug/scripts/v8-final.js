// 重载后最终回归：参数、Sprint 入口、回到 Run/Idle、原生隐藏、时间倍率还原
const h = require('./v-helpers.js');
const UE = h.UE;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
UE.Time.timeScale = 1;
await awaitFrames(4);

const open = await h.readState(binding.bindingKey);
const model = h.findModel();
const rs = actor.gameObject.GetComponentsInChildren(puer.$typeof(UE.Renderer), true);
let nativeOn = 0;
for (let i = 0; i < rs.Length; i++) if (rs.get_Item(i).enabled) nativeOn++;
const cols = model.GetComponentsInChildren(puer.$typeof(UE.Collider), true);
let colOn = 0;
for (let i = 0; i < cols.Length; i++) if (cols.get_Item(i).enabled) colOn++;
const smr = h.getSMR();

const samples = [];
const held = [];
const down = async (k) => { await input.keyboard([{ type: 'down', key: k }]); held.push(k); };
const up = async (k) => { const i = held.indexOf(k); if (i >= 0) { try { await input.keyboard([{ type: 'up', key: k }]); } catch (e) { } held.splice(i, 1); } };

async function sample(frames) {
  for (let i = 0; i < frames; i++) {
    const s = await h.readState(binding.bindingKey);
    samples.push({ f: s.frame, t: s.time, clip: s.lua.clip, sprintHeld: s.lua.sprintHeld, speed: s.actor.speed, x: s.actor.pos.x, z: s.actor.pos.z });
    await awaitFrames(1);
  }
}
async function drive() {
  try {
    await down('w');
    await awaitFrames(4);
    await down('q');
    await awaitFrames(6);
    await up('q');
    await awaitFrames(4);
    await up('w');
    await awaitFrames(4);
  } finally {
    for (const k of [...held].reverse()) { try { await up(k); } catch (e) { } }
  }
}
await Promise.all([sample(22), drive()]);
await awaitFrames(4);

const clips = [];
for (const s of samples) if (s.clip && (clips.length === 0 || clips[clips.length - 1] !== s.clip)) clips.push(s.clip);
const sprintSamples = samples.filter(s => s.clip === 'Sprint');
const speeds = h.speedFromSamples(samples.map(s => ({ time: s.time, actor: { pos: { x: s.x, z: s.z } } })));
const end = await h.readState(binding.bindingKey);

return {
  open: { clip: open.lua.clip, nativeOn, colOn, smrBones: smr.bones.Length, modelPos: open.model.pos, actorPos: open.actor.pos, params: open.lua.params, timeScale: UE.Time.timeScale },
  clips,
  sprint: { frames: sprintSamples.length, maxField: Math.max(...sprintSamples.map(s => s.speed)), maxMeasured: Math.max(...speeds), sprintHeldTrue: sprintSamples.filter(s => s.sprintHeld).length },
  end: { clip: end.lua.clip, speed: end.actor.speed, sprintHeld: end.lua.sprintHeld, grounded: end.actor.grounded, timeScale: UE.Time.timeScale, threshold: end.lua.params.RunThreshold },
};
