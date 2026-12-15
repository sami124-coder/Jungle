const fs=require('fs');
const p='.animation-inspections/check-UTtMwY/report.json';
const j=JSON.parse(fs.readFileSync(p,'utf8'));
console.log(JSON.stringify(j.artifacts,null,2).slice(0,3000));
console.log(JSON.stringify(j.summary&&j.summary.checks,null,2).slice(0,1500));
