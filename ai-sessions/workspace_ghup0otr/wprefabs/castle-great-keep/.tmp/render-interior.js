const { spawnSync } = require('child_process');
const script = 'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const model = 'wprefabs/castle-great-keep/assets/models/model-castle-interior-review/package/model.glb';
const mode = process.argv[2] || 'hall';
const presets = {
  hall: { views: ['+Z', '+X', 'oblique'], focus: { center: [0, 2.0, -0.5], radius: 6.6 } },
  upper: { views: ['+Z', '+X', 'oblique'], focus: { center: [0, 5.7, 0], radius: 6.6 } },
  stairs: { views: ['+Z', '+X', 'oblique'], focus: { center: [8.3, 2.5, 0.5], radius: 4.0 } },
};
const opts = JSON.stringify(presets[mode] || presets.hall);
const r = spawnSync(process.execPath, [script, '--model-path', model, '--render', '--render-options', opts], { stdio: 'inherit', cwd: process.cwd() });
process.exit(r.status === null ? 1 : r.status);
