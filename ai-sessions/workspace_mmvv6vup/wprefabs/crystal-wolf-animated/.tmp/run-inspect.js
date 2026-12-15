const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const specPath = process.argv[2];
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const tool = String.raw`C:\Users\Administrator\AppData\Local\Programs\造世界编辑器\resources\addon\agent-runtime\skills\resource-generation\model\scripts\inspect-model.mjs`;
const args = [tool, '--model-path', spec.model];
if (spec.animationSource) args.push('--animation-source', spec.animationSource);
if (spec.pose) args.push('--inspect-pose', JSON.stringify(spec.pose));
if (spec.sample) args.push('--sample-animation', JSON.stringify(spec.sample));
if (spec.scan) args.push('--scan-animation', JSON.stringify(spec.scan));
if (spec.probe) args.push('--probe-joint', JSON.stringify(spec.probe));
if (spec.skeleton) args.push('--skeleton');
if (spec.checkSkin) args.push('--check-skin');
if (spec.render) args.push('--render');
execFileSync(process.execPath, args, { stdio: 'inherit' });
