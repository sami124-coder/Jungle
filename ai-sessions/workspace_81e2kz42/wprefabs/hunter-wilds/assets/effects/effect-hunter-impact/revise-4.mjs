// 最终调整：去掉会呈现为灰色光球的独立核心层，让星芒闪核承担“短暂强光核心”，并延长它可见的衰退时间。
import fs from 'node:fs';

const j = JSON.parse(fs.readFileSync('effect.json', 'utf8'));
const nodes = j.nodeTransformDatas;
const root = nodes.find((n) => n.effects && n.effects.effectData);
const ed = root.effects.effectData;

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

// 移除独立核心层，避免加色叠加后出现灰色球体
const coreIndex = nodes.findIndex((n) => n.basic.nodeName === '能量核心');
if (coreIndex >= 0) nodes.splice(coreIndex, 1);

// 星芒闪核 = 短暂强光核心，颜色 #EFFF9A 附近
ed.materials[2].properties.base.strength = 2.4;
const flash = nodes.find((n) => n.basic.nodeName === '强光闪核').effects.particleSystemData;
setTwo(flash.main.startLifetime, 0.12, 0.19);
setTwo(flash.main.startSizeX, 0.95, 1.05);
flash.main.startColor.mode = 'color';
flash.main.startColor.maxColor = [1.5, 1.75, 0.6, 1];
flash.main.startColor.minColor = [1.5, 1.75, 0.6, 1];
setGradient(flash.colorOverLifetime.color,
  [[0, [1, 1, 1]], [0.4, [1, 1, 0.7]], [1, [0.7, 0.95, 0.2]]],
  [[0, 0], [0.05, 1], [0.5, 0.7], [1, 0]]);
setCurve(flash.sizeOverLifetime.x, [[0, 0.72], [0.25, 1], [1, 1.06]]);

fs.writeFileSync('effect.json', JSON.stringify(j, null, 1) + '\n');
console.log(JSON.stringify({ nodes: nodes.map((n) => n.basic.nodeName) }));
