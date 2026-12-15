const { execFileSync } = require('child_process');
const tool = String.raw`C:\Users\Administrator\AppData\Local\Programs\造世界编辑器\resources\addon\agent-runtime\skills\resource-generation\ui\scripts\check-runtime-ui.mjs`;
const config = { prefabId: 'crystal-wolf-animated', resourceId: 'ui-wolf-animation-preview' };
execFileSync(process.execPath, [tool, '--config', JSON.stringify(config)], { stdio: 'inherit' });
