const { execFileSync } = require('child_process');

const base = String.raw`C:\Users\Administrator\AppData\Local\Programs\造世界编辑器\resources\addon\agent-runtime\skills\prefab-edit\resources\model\scripts`;
const mode = process.argv[2];

if (mode === 'inspect') {
  const config = { prefabId: 'crystal-wolf-animated', nodeHandle: process.argv[3] };
  execFileSync(process.execPath, [base + '\\inspect-instance-animations.mjs', '--config', JSON.stringify(config)], { stdio: 'inherit' });
} else {
  const configPath = process.argv[3];
  const output = process.argv[4];
  const config = JSON.parse(require('fs').readFileSync(configPath, 'utf8'));
  execFileSync(process.execPath, [base + '\\generate-animation-config.mjs', '--config', JSON.stringify(config), '--output', output], { stdio: 'inherit' });
}
