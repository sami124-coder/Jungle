import fs from 'node:fs';
const p = 'C:/Users/Administrator/AppData/Roaming/AI World Creator/.opencode/data/opencode/tool-output/tool_20399495c001mez1sVnjE5TePD';
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
const vs = j.result.valueSchema;
console.log('main keys', Object.keys(vs.properties.main));
console.log('defs', Object.keys(vs.$defs || {}));
if (vs.$defs) {
  for (const [k, v] of Object.entries(vs.$defs)) {
    console.log('== def', k, JSON.stringify(v).slice(0, 1500));
  }
}
console.log('startLifetime', JSON.stringify(vs.properties.main.properties && vs.properties.main.properties.startLifetime).slice(0, 2500));
console.log('renderMode', JSON.stringify(vs.properties.renderer && vs.properties.renderer.properties && vs.properties.renderer.properties.renderMode).slice(0, 1500));
