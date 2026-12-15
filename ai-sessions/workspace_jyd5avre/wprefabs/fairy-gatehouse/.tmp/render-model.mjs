import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [modelPath, optionsFile] = process.argv.slice(2);
if (!modelPath || !optionsFile) {
  console.error('usage: node render-model.mjs <modelPath> <optionsJsonPath>');
  process.exit(2);
}
const options = JSON.parse(readFileSync(optionsFile, 'utf8'));
const script =
  'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const result = spawnSync(
  process.execPath,
  [script, '--model-path', modelPath, '--render', '--render-options', JSON.stringify(options)],
  { stdio: 'inherit' },
);
process.exit(result.status === null ? 1 : result.status);
