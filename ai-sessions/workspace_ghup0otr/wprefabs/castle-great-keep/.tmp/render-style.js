const { spawnSync } = require('child_process');
const path = require('path');
const script = path.join(
  'C:/Users/Administrator/AppData/Local/Programs',
  '\u9020\u4e16\u754c\u7f16\u8f91\u5668',
  'resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs'
);
const model = 'wprefabs/castle-great-keep/assets/models/model-castle-keep/package/model.glb';
const mode = process.argv[2] || 'overview';
const presets = {
  overview: { views: ['+Z', '+X', '-Z'], focus: { center: [0, 6.2, 0], radius: 12.5 } },
  gate: { views: ['+Z', '+X', '-Z'], focus: { center: [1.2, 4.4, 5.2], radius: 6.0 } },
  gateHole: { views: ['+Z', 'oblique', '+Y'], focus: { center: [0, 1.5, 6.3], radius: 2.4 } },
  gateFront: { views: ['+Z'], focus: { center: [0, 1.7, 6.9], radius: 4.5 } },
  gateLow: { views: ['+Z', 'oblique'], focus: { center: [0, 1.0, 6.9], radius: 3.2 } },
  passage: { views: ['-Z', 'oblique', '+Y'], focus: { center: [0, 1.5, 5.6], radius: 1.8 } },
  wing: { views: ['+X', '-Z', '+Z'], focus: { center: [8.6, 4.6, 1.0], radius: 7.0 } },
  roofs: { views: ['+Y', 'oblique', '-Z'], focus: { center: [0, 9.4, 0], radius: 9.5 } },
  hall: { views: ['+Z', '-Z', 'oblique'], focus: { center: [0, 1.7, 0.2], radius: 1.25 } },
  lords: { views: ['+Z', '+X', 'oblique'], focus: { center: [0.2, 5.85, -2.9], radius: 1.3 } },
  library: { views: ['+Z', '-Z', 'oblique'], focus: { center: [-2.8, 5.85, 2.2], radius: 1.3 } },
  solar: { views: ['+Z', '+X', 'oblique'], focus: { center: [2.4, 5.85, 1.9], radius: 1.2 } },
  stairs: { views: ['+Z', '-Z', '+X'], focus: { center: [8.3, 2.5, 0.6], radius: 1.15 } },
};
const opts = JSON.stringify(presets[mode] || presets.overview);
const r = spawnSync(process.execPath, [script, '--model-path', model, '--render', '--render-options', opts], { stdio: 'inherit', cwd: process.cwd() });
process.exit(r.status === null ? 1 : r.status);
