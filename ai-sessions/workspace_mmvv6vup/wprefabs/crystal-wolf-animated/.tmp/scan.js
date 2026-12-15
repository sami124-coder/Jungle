const { execFileSync } = require('child_process');
const fs = require('fs');

const name = process.argv[2];
const times = process.argv[3].split(',').map(Number);
const model = 'wprefabs/crystal-wolf-animated/assets/models/model-crystal-wolf/blender/rigged.glb';
const anim = 'wprefabs/crystal-wolf-animated/assets/models/model-crystal-wolf/topology/animation.js';
const tool = String.raw`C:\Users\Administrator\AppData\Local\Programs\造世界编辑器\resources\addon\agent-runtime\skills\resource-generation\model\scripts\inspect-model.mjs`;
const args = [
  tool,
  '--model-path', model,
  '--animation-source', anim,
  '--scan-animation', JSON.stringify({ name, times, sampleCount: 61 }),
  '--render',
];
execFileSync(process.execPath, args, { stdio: 'inherit' });
