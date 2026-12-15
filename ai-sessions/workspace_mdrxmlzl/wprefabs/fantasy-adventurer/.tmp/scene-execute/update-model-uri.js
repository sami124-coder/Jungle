// 更新实例模型资源 URI 与 UGC 动画资产 URI（保留动作、循环与默认动作配置）
const NEW_URI = 'hamlet-ugc/aigc_editor/dev/unity/MS4wLjABAAAAFsaWD-DWc-U43koc5uWToO3HSS9GFbsH5ug5UTVCo3TvgSKGQQVQcjBcp3rn10xi/4u16tsrcnfppr79t.glb';

const page = await scene.components.get({ nodes: ['n3'], type: 'ugcAnimatorData' }, { limit: 20 });
const items = page.items || page;
const values = items[0].values || items[0];
const oldUri = values.animationAssets && values.animationAssets[0] ? values.animationAssets[0].assetData.uri : null;
const assets = JSON.parse(JSON.stringify(values.animationAssets));
for (const a of assets) {
  if (a && a.assetData) a.assetData.uri = NEW_URI;
}

await scene.components.set({ nodes: ['n3'], type: 'aigcModelData', values: { uri: NEW_URI } });
await scene.components.set({ nodes: ['n3'], type: 'ugcAnimatorData', values: { animationAssets: assets } });

const model = await scene.components.get({ nodes: ['n3'], type: 'aigcModelData' }, { limit: 20 });
const anim = await scene.components.get({ nodes: ['n3'], type: 'ugcAnimatorData' }, { limit: 20 });
const mi = (model.items || model)[0];
const ai = (anim.items || anim)[0];
return {
  oldUri,
  newUri: NEW_URI,
  modelUri: (mi.values || mi).uri,
  animUri: ((ai.values || ai).animationAssets || [])[0].assetData.uri,
  clips: ((ai.values || ai).animationAssets || [])[0].clips.map(c => c.animationName + ':' + (c.loop ? 'loop' : 'once')),
  defaultClip: (ai.values || ai).animationSet.defaultClip,
};
