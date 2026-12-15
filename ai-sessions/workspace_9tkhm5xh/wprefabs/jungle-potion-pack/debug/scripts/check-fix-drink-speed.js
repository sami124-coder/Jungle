// Check 11: 通过快捷栏 speed 槽的真实 Button.onClick 使用加速药水，验证库存 -1 与药效反馈。
const V = require('./verify-lib.js');
const UE = V.UE;
const actor = V.getActor();
if (actor == null || actor.isLocal !== true) return { ok: false, reason: 'local-actor-missing' };
const binds = await V.resolveBindings();
if (!binds.host || !binds.ui) return { ok: false, reason: 'binding-missing', binds };

const SLOT_PATH = 'previewGameRoot/PotionSystemHost/ui-potion-backpack/potion_backpack_root/potion_speed_slot';
const slotGo = UE.GameObject.Find(SLOT_PATH);
if (slotGo == null) return { ok: false, reason: 'speed-slot-missing' };
const button = slotGo.GetComponent(puer.$typeof(UE.UI.Button));
if (button == null) return { ok: false, reason: 'speed-slot-button-missing' };

async function snapshotState() {
  const host = await lua.eval(binds.host, 'local c=_G.JunglePotions.Inventory.getAll(); local s=GetSnapshot(); return {speed=c.speed, invisibility=c.invisibility, health=c.health, speedRemaining=s.speed.remaining, speedDuration=s.speed.duration, invisRemaining=s.invisibility.remaining, hp=s.health, hpMax=s.maxHealth}');
  return { host, ui: V.uiState(), actorSpeed: actor.speed, actorPos: V.actorPos(actor) };
}

const before = {
  ...(await snapshotState()),
  buttonInteractable: button.interactable,
  slotActive: slotGo.activeInHierarchy,
};
if (button.interactable !== true) return { ok: false, reason: 'button-not-interactable', before };

const samples = [];
async function observeFrames() {
  for (let i = 0; i < 45; i++) {
    if (i % 2 === 0) {
      const host = await lua.eval(binds.host, 'local c=_G.JunglePotions.Inventory.getAll(); local s=GetSnapshot(); return {speed=c.speed, speedRemaining=s.speed.remaining}');
      const ui = V.uiState();
      samples.push({ frame: UE.Time.frameCount, actorSpeed: actor.speed, host, speedCount: ui.speedCount, toastActive: ui.toastActive, toastText: ui.toastText, speedGroupActive: ui.speedGroupActive, speedTimer: ui.speedTimer });
    }
    await awaitFrames(1);
  }
}
async function clickSlot() {
  const go = UE.GameObject.Find(SLOT_PATH);
  const btn = go.GetComponent(puer.$typeof(UE.UI.Button));
  btn.onClick.Invoke();
  return { invoked: true, interactable: btn.interactable };
}
const click = await Promise.all([observeFrames().then(() => null), clickSlot().then((r) => r)])[1];

const immediate = await snapshotState();
await awaitFrames(15);
const afterDrink = await snapshotState();
const afterDrinkUiGroup = {
  speedGroup: (() => {
    const go = UE.GameObject.Find('previewGameRoot/PotionSystemHost/ui-potion-backpack/potion_backpack_root/potion_effect_speed');
    return go == null ? null : { active: go.activeInHierarchy };
  })(),
};

return { ok: true, click, before, immediate, afterDrink, afterDrinkUiGroup, samples };
