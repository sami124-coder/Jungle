const { spawnSync } = require('child_process');
const script = 'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const model = 'wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb';
const shots = [
  { name: 'entrance', views: ['+Z','-Z','+Y'], center: [0, 1.7, 6.0], radius: 4.2 },
  { name: 'reception', views: ['+Z','-Z','+Y'], center: [0, 1.7, 2.6], radius: 3.6 },
  { name: 'library', views: ['+Z','-Z','+Y'], center: [0, 5.2, 6.0], radius: 4.6 },
  { name: 'royal', views: ['-Z','+Z','+Y'], center: [0, 8.9, 6.2], radius: 4.6 },
  { name: 'stair', views: ['+Z','-Z','oblique'], center: [0, 2.4, -3.0], radius: 4.2 },
  { name: 'lookout', views: ['-Z','+Z','+Y'], center: [0, 12.3, 6.0], radius: 5.0 },
  { name: 'dining', views: ['+Z','-Z','+Y'], center: [13.0, 1.7, 7.8], radius: 4.0 },
];
for (const s of shots) {
  const opts = { views: s.views, focus: { center: s.center, radius: s.radius } };
  console.log('--- ' + s.name + ' ---');
  const r = spawnSync(process.execPath, [script, '--model-path', model, '--render', '--render-options', JSON.stringify(opts)], { encoding: 'utf8' });
  console.log((r.stdout || '').trim().split('\n').slice(0,3).join(' | '));
}
