const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const script = 'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const model = 'wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb';
const outDir = 'wprefabs/royal-castle/docs/indoor/model-royal-castle/shots';
fs.mkdirSync(outDir, { recursive: true });
const shots = [
  { name: 'exterior', views: ['oblique','+Z','+Y'], center: [0, 12, 0], radius: 26 },
  { name: 'gate', views: ['-Z','+Z','+Y'], center: [0, 1.7, 10.6], radius: 2.2 },
  { name: 'entrance', views: ['+Z','-Z','+Y'], center: [0, 1.7, 8.0], radius: 3.4 },
  { name: 'library', views: ['-Z','+Z','+Y'], center: [0, 5.2, 6.0], radius: 4.0 },
  { name: 'royal', views: ['-Z','+Z','+Y'], center: [0, 8.9, 6.0], radius: 4.0 },
  { name: 'stair', views: ['-Z','+X','oblique'], center: [0, 1.8, -2.6], radius: 4.4 },
  { name: 'lookout', views: ['-Z','+X','+Y'], center: [18.6, 17.9, 13.6], radius: 1.0 },
  { name: 'dining', views: ['-Z','+Z','+Y'], center: [13.0, 1.7, 7.8], radius: 3.6 },
];
const manifest = [];
for (const s of shots) {
  const opts = { views: s.views, focus: { center: s.center, radius: s.radius } };
  const r = spawnSync(process.execPath, [script, '--model-path', model, '--render', '--render-options', JSON.stringify(opts)], { encoding: 'utf8' });
  const m = (r.stdout || '').match(/\.animation-inspections\/check-[A-Za-z0-9]+\/report\.json/);
  if (!m) { console.log(s.name + ' FAILED ' + (r.stdout||'') + (r.stderr||'')); continue; }
  const reportPath = m[0];
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const img = report.artifacts.frames[0].mesh;
  const dest = path.join(outDir, s.name + '.png');
  fs.copyFileSync(img, dest);
  manifest.push({ name: s.name, file: dest.replace(/\\/g,'/'), report: reportPath });
  console.log(s.name + ' -> ' + dest);
}
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
