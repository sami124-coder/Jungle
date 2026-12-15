const { spawnSync } = require('child_process');
const script = 'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const model = 'wprefabs/castle-great-keep/assets/models/model-castle-keep/package/model.glb';
const mode = process.argv[2] || 'gate';
const presets = {
  gate: { views: ['+Z', '+X', '-Z'], focus: { center: [1.5, 4.6, 4.6], radius: 5.5 } },
  overview: { views: ['+Z', '+X', '-Z'] },
  top: { views: ['+Y', 'oblique'], focus: { center: [0, 5, 0], radius: 9 } },
};
const opts = JSON.stringify(presets[mode] || presets.gate);
const r = spawnSync(process.execPath, [script, '--model-path', model, '--render', '--render-options', opts], { stdio: 'inherit', cwd: process.cwd() });
process.exit(r.status === null ? 1 : r.status);
