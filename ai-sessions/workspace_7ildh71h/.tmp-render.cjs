const { spawnSync } = require('child_process');
const script = 'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const opts = { views: ['oblique', '+Y', '+Z'], focus: { center: [0, 12, 0], radius: 26 } };
const r = spawnSync(process.execPath, [script, '--model-path', 'wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb', '--render', '--render-options', JSON.stringify(opts)], { stdio: 'inherit' });
process.exit(r.status || 0);
