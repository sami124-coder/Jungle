import { spawnSync } from 'node:child_process';

const script = 'C:\\Users\\Administrator\\AppData\\Local\\Programs\\造世界编辑器\\resources\\addon\\agent-runtime\\skills\\resource-generation\\model\\scripts\\inspect-model.mjs';
const workspace = process.cwd();
const options = JSON.stringify({
  views: ['+Z'],
  focus: { center: [0, 7, 9], radius: 15 },
});
const args = [script, '--model-path', 'wprefabs/fairytale-castle-hall/.tmp/render/model.glb', '--nodes', '--max-depth', '1', '--render', '--render-options', options];
const result = spawnSync(process.execPath, args, { stdio: 'inherit', cwd: workspace });
process.exit(result.status ?? 1);
