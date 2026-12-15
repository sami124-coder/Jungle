import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const optionsFile = process.argv[2];
if (!optionsFile) {
  console.error('usage: node run-render-views.mjs <options.json>');
  process.exit(2);
}
const options = fs.readFileSync(optionsFile, 'utf8').trim();
const script = 'C:\\Users\\Administrator\\AppData\\Local\\Programs\\造世界编辑器\\resources\\addon\\agent-runtime\\skills\\resource-generation\\model\\scripts\\inspect-model.mjs';
const args = [
  script,
  '--model-path', 'wprefabs/fairytale-castle-hall/.tmp/render/model.glb',
  '--render',
  '--render-options', options,
];
const result = spawnSync(process.execPath, args, { stdio: 'inherit', cwd: process.cwd() });
process.exit(result.status ?? 1);
