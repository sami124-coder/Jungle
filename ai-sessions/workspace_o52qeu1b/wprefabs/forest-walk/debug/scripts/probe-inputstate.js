// Distinguish input delivery from locomotion: Unity Input state, then platform move channel.
const h = require('./helpers.js');
const UE = h.UE;
const Input = UE.Input;
const KeyCode = UE.KeyCode;
const out = {};

async function keyState(keyName, keyCodeName) {
  const rows = [];
  await input.keyboard([{ type: 'down', key: keyName }]);
  for (let i = 0; i < 3; i++) {
    rows.push({ f: UE.Time.frameCount, getKey: Input.GetKey(KeyCode[keyCodeName]), anyKey: Input.anyKey, down: Input.GetKeyDown(KeyCode[keyCodeName]) });
    await awaitFrames(1);
  }
  await input.keyboard([{ type: 'up', key: keyName }]);
  await awaitFrames(1);
  rows.push({ f: UE.Time.frameCount, getKeyAfterUp: Input.GetKey(KeyCode[keyCodeName]) });
  return rows;
}

out.wState = await keyState('W', 'W');
out.spaceState = await keyState('Space', 'Space');
out.shiftState = await keyState('Shift', 'LeftShift');

// Platform movement channel (same as virtual joystick): short pulse.
const a = h.actor();
const before = h.readState();
const trace = [];
try {
  for (let i = 0; i < 6; i++) {
    a.MoveContinuously(new UE.Vector2(0, 0.3));
    const p = a.position;
    trace.push({ f: UE.Time.frameCount, x: h.round(p.x, 3), y: h.round(p.y, 3), z: h.round(p.z, 3), g: a.IsGrounded() });
    await awaitFrames(1);
  }
} finally {
  a.StopMove();
}
await awaitFrames(2);
out.actuator = { before: before.pos, after: h.posOf(a), disp: h.displacement(before, h.readState()), trace };

// Input service availability
try {
  out.inputService = {
    hasMoveStart: typeof CS.DouyinInputService.onMoveInputStart,
    hasMovePerform: typeof CS.DouyinInputService.onMoveInputPerform,
  };
} catch (e) {
  out.inputService = { error: String(e && e.message ? e.message : e) };
}
return out;
