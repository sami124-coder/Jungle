const { spawnSync } = require('child_process');
const script = 'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const target = process.argv[3] || 'real';
const model = target === 'review'
  ? 'wprefabs/castle-great-keep/assets/models/model-castle-interior-review/package/model.glb'
  : 'wprefabs/castle-great-keep/assets/models/model-castle-keep/package/model.glb';
const mode = process.argv[2] || 'gate';
const presets = {
  gate: { views: ['+Z', '+X', '-Z'], focus: { center: [1.5, 4.6, 4.6], radius: 5.5 } },
  overview: { views: ['+Z', '+X', '-Z'] },
  insideHall: { views: ['+Z', '-Z', '+X'], focus: { center: [0, 1.7, 0.2], radius: 1.25 } },
  insideLords: { views: ['+Z', '-Z', '+X'], focus: { center: [0.2, 5.85, -2.9], radius: 1.3 } },
  insideSolar: { views: ['+Z', '-Z', '+X'], focus: { center: [2.4, 5.85, 1.9], radius: 1.2 } },
  insideLibrary: { views: ['+Z', '-Z', '+X'], focus: { center: [-2.8, 5.85, 2.2], radius: 1.3 } },
  insideStairs: { views: ['+Z', '-Z', '+X'], focus: { center: [8.3, 2.5, 0.6], radius: 1.15 } },
  towerTop: { views: ['+Y', 'oblique'], focus: { center: [0, 8.5, 0], radius: 2.0 } },
};
const opts = JSON.stringify(presets[mode] || presets.gate);
const r = spawnSync(process.execPath, [script, '--model-path', model, '--render', '--render-options', opts], { stdio: 'inherit', cwd: process.cwd() });
process.exit(r.status === null ? 1 : r.status);

