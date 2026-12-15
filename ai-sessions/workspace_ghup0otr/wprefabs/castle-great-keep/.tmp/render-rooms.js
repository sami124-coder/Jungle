const { spawnSync } = require('child_process');
const script = 'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const model = 'wprefabs/castle-great-keep/assets/models/model-castle-interior-review/package/model.glb';
const mode = process.argv[2] || 'hallClose';
const presets = {
  hallClose: { views: ['+Z', '-Z', 'oblique'], focus: { center: [0, 1.5, 1.3], radius: 4.2 } },
  table: { views: ['+Z', '-Z', 'oblique'], focus: { center: [0, 1.0, 1.8], radius: 2.6 } },
  lords: { views: ['+Z', '+X', 'oblique'], focus: { center: [0, 5.5, -2.8], radius: 3.4 } },
  library: { views: ['+Z', '-Z', 'oblique'], focus: { center: [-2.5, 5.5, 2.0], radius: 3.2 } },
  solar: { views: ['+Z', '+X', 'oblique'], focus: { center: [2.4, 5.5, 1.8], radius: 2.8 } },
  stairTop: { views: ['+Z', '+X', 'oblique'], focus: { center: [8.3, 4.0, 2.4], radius: 2.6 } },
};
const opts = JSON.stringify(presets[mode] || presets.hallClose);
const r = spawnSync(process.execPath, [script, '--model-path', model, '--render', '--render-options', opts], { stdio: 'inherit', cwd: process.cwd() });
process.exit(r.status === null ? 1 : r.status);
