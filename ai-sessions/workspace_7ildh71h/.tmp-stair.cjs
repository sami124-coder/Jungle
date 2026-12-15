const { spawnSync } = require('child_process');
const script = 'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const opts = { views: ['+X','-X','+Z'], focus: { center: [0, 1.6, -2.6], radius: 5.0 } };
const r = spawnSync(process.execPath, [script, '--model-path', 'wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb', '--render', '--render-options', JSON.stringify(opts)], { encoding: 'utf8' });
console.log('STATUS', r.status);
console.log(r.stdout);
console.log(r.stderr);
