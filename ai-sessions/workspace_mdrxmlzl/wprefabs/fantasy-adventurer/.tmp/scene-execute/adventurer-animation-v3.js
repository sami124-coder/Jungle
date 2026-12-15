const modelUri =
  'hamlet-ugc/aigc_editor/dev/unity/MS4wLjABAAAAFsaWD-DWc-U43koc5uWToO3HSS9GFbsH5ug5UTVCo3TvgSKGQQVQcjBcp3rn10xi/ot1ymjb5zftbdgsu.glb';
const controllerKey = '__ugc_external__/creator-animation-set-da06f22b76aaf95f';
const assetId = '__ugc_local__/36cc482c29975008';

const clips = [
  ['Idle', true],
  ['Walk', true],
  ['Run', true],
  ['Sprint', true],
  ['Jump', false],
  ['Fall', true],
  ['Land', false],
  ['TurnL', false],
  ['TurnR', false],
];

const nodes = {};
const clipList = [];
for (let i = 0; i < clips.length; i += 1) {
  const [name, loop] = clips[i];
  clipList.push({ animationIndex: i, animationName: name, loop });
  nodes['state:External/' + i] = {
    id: 'state:External/' + i,
    type: 'state',
    name,
    stateMachine: 'sm:External',
    speed: 1,
    motion: { kind: 'clip', animationSetName: 'ModelExternalAnimations', assetId, clipName: name },
  };
}

const controllerJson = JSON.stringify({
  schemaVersion: 2,
  animationSetName: 'ModelExternalAnimations',
  controller: {
    name: controllerKey,
    layers: [{ name: 'External', index: 0, weight: 1, stateMachine: 'sm:External' }],
  },
  graph: {
    parameters: {},
    stateMachines: {
      'sm:External': {
        id: 'sm:External',
        name: 'External',
        defaultNode: 'state:External/0',
        childNodes: clips.map((_, i) => 'state:External/' + i),
      },
    },
  },
  nodes,
  transitions: [],
});

const animationSet = {
  name: 'ModelExternalAnimations',
  guid: 'creator-animation-set-da06f22b76aaf95f',
  embed: true,
  defaultControllerKey: controllerKey,
  defaultAssetId: assetId,
  defaultClip: 'Idle',
  assetIds: [assetId],
  controllers: [{ key: controllerKey, json: controllerJson }],
};

const animatorValues = {
  schemaVersion: 2,
  controllerKey,
  bindOnLoad: true,
  embeddedAnimationAssetId: assetId,
  animationAssets: [{ assetId, assetData: { uri: modelUri }, clips: clipList }],
  animationSet,
};

await scene.components.set({
  nodes: ['n3'],
  type: 'aigcModelData',
  values: { meshRefId: 0, uri: modelUri, isShowTex: true, opType: 4 },
});

await scene.components.set({
  nodes: ['n3'],
  type: 'ugcAnimatorData',
  values: animatorValues,
});

return {
  saved: true,
  prefabId: 'fantasy-adventurer',
  nodeHandle: 'n3',
  uri: modelUri,
  animationNames: clips.map((c) => c[0]),
  clipCount: clips.length,
};
