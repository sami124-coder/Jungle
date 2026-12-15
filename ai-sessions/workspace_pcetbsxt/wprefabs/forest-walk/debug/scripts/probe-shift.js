const h = require('./helpers.js');
const Input = CS.UnityEngine.Input;
const KeyCode = CS.UnityEngine.KeyCode;
const out = [];
for (const name of ['Shift', 'ShiftLeft', 'LShift', 'RightShift']) {
  try {
    await input.keyboard([{ type: 'down', key: name }]);
    await awaitFrames(2);
    out.push({ name, left: Input.GetKey(KeyCode.LeftShift), right: Input.GetKey(KeyCode.RightShift), anyKey: Input.anyKey });
    await input.keyboard([{ type: 'up', key: name }]);
  } catch (e) {
    out.push({ name, rejected: String(e && e.message ? e.message : e) });
  }
  await awaitFrames(1);
}
return out;
