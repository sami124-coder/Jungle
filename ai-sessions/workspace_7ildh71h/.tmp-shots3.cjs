const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const script = 'C:/Users/Administrator/AppData/Local/Programs/造世界编辑器/resources/addon/agent-runtime/skills/resource-generation/model/scripts/inspect-model.mjs';
const model = 'wprefabs/royal-castle/assets/models/model-royal-castle/package/model.glb';
const outDir = 'wprefabs/royal-castle/docs/indoor/model-royal-castle/shots';
const shots = [
  { name: 'stairA', views: ['+X','+Z','oblique'], center: [-4.0, 1.6, -2.3], radius: 2.0 },
  { name: 'stairB', views: ['+X','+Z','oblique'], center: [4.0, 2.8, -2.3], radius: 2.0 },
  { name: 'stairTop', views: ['+Y','-Z','oblique'], center: [0, 3.2, -3.0], radius: 0.6 },
  { name: 'lookoutIn', views: ['+X','+Z','oblique'], center: [18.6, 18.3, 13.6], radius: 1.2 },
];
for (const s of shots) {
  const opts = { views: s.views, focus: { center: s.center, radius: s.radius } };
  const r = spawnSync(process.execPath, [script, '--model-path', model, '--render', '--render-options', JSON.stringify(opts)], { encoding: 'utf8' });
  const m = (r.stdout || '').match(/\.animation-inspections\/check-[A-Za-z0-9]+\/report\.json/);
  if (!m) { console.log(s.name + ' FAILED'); continue; }
  const report = JSON.parse(fs.readFileSync(m[0], 'utf8'));
  const img = report.artifacts.frames[0].mesh;
  const dest = path.join(outDir, s.name + '.png');
  fs.copyFileSync(img, dest);
  console.log(s.name + ' -> ' + dest);
}
