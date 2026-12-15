// 第二轮微调：让核心与火花保持黄绿色调，避免加色叠亮后发灰发白。
import fs from 'node:fs';

const j = JSON.parse(fs.readFileSync('effect.json', 'utf8'));
const nodes = j.nodeTransformDatas;
const root = nodes.find((n) => n.effects && n.effects.effectData);
const ed = root.effects.effectData;

const byName = (name) => nodes.find((n) => n.basic.nodeName === name);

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
function setColor(colorValue, rgb) {
  colorValue.mode = 'color';
  colorValue.maxColor = [rgb[0], rgb[1], rgb[2], 1];
  colorValue.minColor = [rgb[0], rgb[1], rgb[2], 1];
}

// 核心：偏黄绿的亮心，不再发灰
ed.materials[10].properties.base.strength = 1.55;
{
  const ps = byName('能量核心').effects.particleSystemData;
  setTwo(ps.main.startLifetime, 0.24, 0.3);
  setTwo(ps.main.startSizeX, 0.44, 0.5);
  setColor(ps.main.startColor, [0.78, 1.1, 0.13]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.55], [0.2, 1], [1, 0.95]]);
}
// 火花：降低加色强度，保留黄绿色
ed.materials[12].properties.base.strength = 1.5;
{
  const ps = byName('细密火花').effects.particleSystemData;
  setColor(ps.main.startColor, [0.72, 1.05, 0.12]);
}
{
  const ps = byName('细密火花B').effects.particleSystemData;
  setColor(ps.main.startColor, [0.55, 0.9, 0.09]);
}

fs.writeFileSync('effect.json', JSON.stringify(j, null, 1) + '\n');
console.log('ok');
