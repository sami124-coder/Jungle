// 检查点4：真实摇杆拖拽，轻推(Walk)与满推(Run)的输入强度与动画/速度
const h = require('./helpers.js');
const UE = CS.UnityEngine;
const binding = await h.getBinding();
const actor = CS.DouyinActorService.GetLocalActor();
await awaitFrames(3);

const cx = 198.6 / UE.Screen.width;
const cy = 1 - 129.9 / UE.Screen.height;
const px = 1 / UE.Screen.height;

async function stickStep(name, offsetPx, frames, dragMs) {
  const b = (await h.readAll(binding.bindingKey)).lua;
  const samples = [];
  async function observe() {
    for (let i = 0; i < frames; i++) {
      const l = (await h.readAll(binding.bindingKey)).lua;
      const p = actor.position;
      samples.push({ f: UE.Time.frameCount, clip: l.currentClip, mag: l.moveMag, speed: +actor.speed.toFixed(2), x: +p.x.toFixed(2), z: +p.z.toFixed(2), yaw: +h.findModel().transform.eulerAngles.y.toFixed(1) });
      await awaitFrames(1);
    }
  }
  async function drag() {
    await input.mouse([{ type: 'drag', x: cx, y: cy, toX: cx, toY: cy - offsetPx * px, durationMs: dragMs, steps: 30, button: 'left' }]);
  }
  await Promise.all([observe(), drag()]);
  await awaitFrames(2);
  const a = (await h.readAll(binding.bindingKey)).lua;
  return { name, before: { clip: b.currentClip, mag: b.moveMag }, samples, after: { clip: a.currentClip, mag: a.moveMag } };
}

const light = await stickStep('light', 30, 10, 2500);
await awaitFrames(3);
const full = await stickStep('full', 160, 10, 2500);
await awaitFrames(3);
const end = (await h.readAll(binding.bindingKey)).lua;
return { joystick: { cx: +cx.toFixed(3), cy: +cy.toFixed(3) }, light, full, end: { clip: end.currentClip, mag: end.moveMag } };
