// 第三轮微调：核心收成小而亮的黄绿色光点，快速消退，避免形成灰色球体。
import fs from 'node:fs';

const j = JSON.parse(fs.readFileSync('effect.json', 'utf8'));
const nodes = j.nodeTransformDatas;
const root = nodes.find((n) => n.effects && n.effects.effectData);
const ed = root.effects.effectData;
const core = nodes.find((n) => n.basic.nodeName === '能量核心').effects.particleSystemData;

function setTwo(curve, min, max) {
  curve.mode = 'twoConstants'; curve.min = min; curve.max = max; curve.multiplier = 1; return curve;
}
function setCurve(curve, keys) {
  curve.mode = 'curve'; curve.multiplier = 1;
  curve.maxCurve = {
    preWrap: 'clampForever', postWrap: 'clampForever',
    keys: keys.map(([time, value]) => ({ time, value, inTangent: 0, outTangent: 0, inWeight: 0.333333343, outWeight: 0.333333343, weightedMode: 'none' })),
  };
  return curve;
}
function setGradient(colorValue, colors, alphas) {
  colorValue.mode = 'gradient';
  colorValue.maxGradient = {
    mode: 'blend',
    colorKeys: colors.map(([time, color]) => ({ time, color })),
    alphaKeys: alphas.map(([time, alpha]) => ({ time, alpha })),
  };
}

ed.materials[10].properties.base.strength = 2.6;
setTwo(core.main.startLifetime, 0.16, 0.22);
setTwo(core.main.startSizeX, 0.28, 0.34);
core.main.startColor.mode = 'color';
core.main.startColor.maxColor = [1.15, 1.25, 0.28, 1];
core.main.startColor.minColor = [1.15, 1.25, 0.28, 1];
setGradient(core.colorOverLifetime.color,
  [[0, [1, 1, 1]], [0.4, [1, 1, 0.6]], [1, [0.6, 0.92, 0.14]]],
  [[0, 0], [0.06, 1], [0.45, 0.6], [1, 0]]);
setCurve(core.sizeOverLifetime.x, [[0, 0.7], [0.18, 1], [1, 1.4]]);

fs.writeFileSync('effect.json', JSON.stringify(j, null, 1) + '\n');
console.log('ok');
