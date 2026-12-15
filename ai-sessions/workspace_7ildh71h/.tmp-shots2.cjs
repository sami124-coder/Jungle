const { spawnSync } = require('child_process');
const script = 'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const model = 'wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb';
const shots = [
  { name: 'gate2', views: ['-Z','+Z','+Y'], center: [0, 1.7, 10.6], radius: 2.2 },
  { name: 'stair2', views: ['+X','+Z','oblique'], center: [0, 1.8, -2.6], radius: 4.4 },
  { name: 'lookout2', views: ['+Z','+X','oblique'], center: [18.6, 17.9, 13.6], radius: 2.2 },
];
for (const s of shots) {
  const opts = { views: s.views, focus: { center: s.center, radius: s.radius } };
  const r = spawnSync(process.execPath, [script, '--model-path', model, '--render', '--render-options', JSON.stringify(opts)], { encoding: 'utf8' });
  const line = (r.stdout || '').split('\n').find(l => l.includes('check-')) || '';
  console.log(s.name + ' :: ' + line.trim() + ' status=' + r.status);
  if (r.status !== 0) console.log((r.stdout||'') + (r.stderr||''));
}
