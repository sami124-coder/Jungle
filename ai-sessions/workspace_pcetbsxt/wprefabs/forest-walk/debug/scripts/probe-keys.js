const h = require('./helpers.js');
const Input = CS.UnityEngine.Input;
const KeyCode = CS.UnityEngine.KeyCode;
const checks = [];
async function probeKey(name, code) {
  await input.keyboard([{ type: 'down', key: name }]);
  await awaitFrames(2);
  checks.push({
    name,
    getKey: Input.GetKey(code),
    anyKey: Input.anyKey,
    anyKeyDown: Input.anyKeyDown,
    w: Input.GetKey(KeyCode.W),
    a: Input.GetKey(KeyCode.A),
    space: Input.GetKey(KeyCode.Space),
    shift: Input.GetKey(KeyCode.LeftShift),
  });
  await input.keyboard([{ type: 'up', key: name }]);
  await awaitFrames(1);
}
await probeKey('W', KeyCode.W);
await probeKey('w', KeyCode.W);
await probeKey('A', KeyCode.A);
return { checks, focused: CS.UnityEngine.Application.isFocused };
