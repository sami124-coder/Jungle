// 第一轮返修：去掉占据画面的实心环与灰白余晖，改用轻盈 billboard 冲击环；
// 提高弧形碎片与火花的可读性，降低加色强度让黄绿色不被烧白。
import fs from 'node:fs';

const file = 'effect.json';
const j = JSON.parse(fs.readFileSync(file, 'utf8'));
const nodes = j.nodeTransformDatas;
const root = nodes.find((n) => n.effects && n.effects.effectData);
const ed = root.effects.effectData;

function cv(value) {
  return { mode: 'constant', min: value, max: value, multiplier: 1, minCurve: null, maxCurve: null };
}
function setConst(curve, value) {
  curve.mode = 'constant'; curve.min = value; curve.max = value; curve.multiplier = 1; return curve;
}
function setTwo(curve, min, max) {
  curve.mode = 'twoConstants'; curve.min = min; curve.max = max; curve.multiplier = 1; return curve;
}
function setCurve(curve, keys) {
  curve.mode = 'curve'; curve.multiplier = 1;
  curve.maxCurve = {
    preWrap: 'clampForever', postWrap: 'clampForever',
    keys: keys.map(([time, value]) => ({ time, value, inTangent: 0, outTangent: 0, inWeight: 0.333333343, outWeight: 0.333333343, weightedMode: 'none' })),
  };
  if (curve.minCurve) curve.minCurve = { preWrap: 'clampForever', postWrap: 'clampForever', keys: curve.maxCurve.keys.map((k) => ({ ...k, value: 1 })) };
  return curve;
}
function setColor(colorValue, rgb) {
  colorValue.mode = 'color';
  colorValue.maxColor = [rgb[0], rgb[1], rgb[2], 1];
  colorValue.minColor = [rgb[0], rgb[1], rgb[2], 1];
}
function setGradient(colorValue, colors, alphas) {
  colorValue.mode = 'gradient';
  colorValue.maxGradient = {
    mode: 'blend',
    colorKeys: colors.map(([time, color]) => ({ time, color })),
    alphaKeys: alphas.map(([time, alpha]) => ({ time, alpha })),
  };
}
function setBurst(ps, count) {
  const b = ps.emission.bursts[0];
  b.time = 0; b.cycleCount = 1; b.repeatInterval = 0.01; b.probability = 1;
  setConst(b.count, count);
  setConst(ps.emission.rateOverTime, 0);
  setConst(ps.emission.rateOverDistance, 0);
  ps.emission.enabled = true;
}
function commonMain(ps, max, lifetime, speed, size) {
  setConst(ps.main.startDelay, 0);
  ps.main.loop = false; ps.main.prewarm = false; ps.main.playOnAwake = true;
  ps.main.duration = 0.6; ps.main.maxParticles = max;
  if (Array.isArray(lifetime)) setTwo(ps.main.startLifetime, lifetime[0], lifetime[1]); else setConst(ps.main.startLifetime, lifetime);
  if (Array.isArray(speed)) setTwo(ps.main.startSpeed, speed[0], speed[1]); else setConst(ps.main.startSpeed, speed);
  ps.main.startSize3D = false;
  if (Array.isArray(size)) setTwo(ps.main.startSizeX, size[0], size[1]); else setConst(ps.main.startSizeX, size);
  setConst(ps.main.gravityModifier, 0);
}
const byName = (name) => {
  const n = nodes.find((x) => x.basic.nodeName === name);
  if (!n) throw new Error('missing ' + name);
  return n;
};

// ---- 新纹理：柔和冲击环 ----
if (!ed.textures.some((t) => t.textureRefId === 17)) {
  ed.textures[15] = {
    textureRefId: 17, srgb: true, generateMipmaps: false, filter: 'bilinear',
    wrapU: 'clamp', wrapV: 'clamp', wrapW: 'clamp', anisoLevel: 1, mipMapBias: 0,
  };
  j.resourceRefs.push({ id: 17, resourceType: 1, pathOrUrl: 'textures/ring-soft.png' });
}
{
  const templateMat = JSON.parse(JSON.stringify(ed.materials[2]));
  templateMat.material = 13;
  templateMat.properties.base.strength = 1.3;
  templateMat.properties.base.texture.texture = 15;
  templateMat.properties.base.texture.colorSpace = 'srgb';
  ed.materials[13] = templateMat;
}

// ---- 降低烧白：材质强度 ----
ed.materials[10].properties.base.strength = 1.8; // 核心
ed.materials[11].properties.base.strength = 1.25; // 碎片
ed.materials[12].properties.base.strength = 2.4; // 火花
ed.materials[2].properties.base.strength = 3.2;  // 星芒闪核

// ---- 强光闪核：略收尺寸 ----
{
  const ps = byName('强光闪核').effects.particleSystemData;
  commonMain(ps, 4, [0.09, 0.14], 0, 1.1);
  setBurst(ps, 1);
  setColor(ps.main.startColor, [1.45, 1.6, 0.5]);
}
// ---- 能量核心：缩小光球，避免灰白大团 ----
{
  const ps = byName('能量核心').effects.particleSystemData;
  commonMain(ps, 4, [0.24, 0.3], 0, 0.55);
  setBurst(ps, 1);
  setColor(ps.main.startColor, [1.1, 1.25, 0.45]);
  setGradient(ps.colorOverLifetime.color,
    [[0, [1, 1, 1]], [0.45, [0.95, 1, 0.6]], [1, [0.55, 0.9, 0.16]]],
    [[0, 0], [0.05, 1], [0.42, 0.55], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.5], [0.2, 1], [1, 1.05]]);
}
// ---- 弧形碎片 A：主体，明显向外 ----
{
  const ps = byName('弧形碎片A').effects.particleSystemData;
  ps.renderer.renderMode = 'stretch';
  ps.renderer.lengthScale = 0.34;
  commonMain(ps, 30, [0.26, 0.36], [2.4, 3.4], [0.18, 0.3]);
  setBurst(ps, 22);
  setColor(ps.main.startColor, [0.62, 1.05, 0.1]);
  setGradient(ps.colorOverLifetime.color,
    [[0, [1, 1, 1]], [0.5, [0.9, 1, 0.5]], [1, [0.45, 0.8, 0.08]]],
    [[0, 0.95], [0.12, 1], [0.7, 0.75], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.5], [0.1, 1], [1, 0.85]]);
}
// ---- 弧形碎片 B：外围慢速弧光 ----
{
  const ps = byName('弧形碎片B').effects.particleSystemData;
  ps.renderer.renderMode = 'stretch';
  ps.renderer.lengthScale = 0.5;
  commonMain(ps, 18, [0.32, 0.44], [1.4, 2.2], [0.22, 0.34]);
  setBurst(ps, 12);
  setColor(ps.main.startColor, [0.34, 0.72, 0.04]);
  setGradient(ps.colorOverLifetime.color,
    [[0, [0.95, 1, 0.7]], [0.5, [0.85, 1, 0.32]], [1, [0.38, 0.7, 0.05]]],
    [[0, 0.9], [0.18, 0.95], [0.72, 0.55], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.55], [0.16, 1], [1, 1]]);
}
// ---- 细密火花 ----
{
  const ps = byName('细密火花').effects.particleSystemData;
  commonMain(ps, 72, [0.22, 0.36], [3.0, 5.2], [0.06, 0.11]);
  setBurst(ps, 54);
  ps.shape.type = 'sphere';
  ps.shape.radius = 0.06;
  setColor(ps.main.startColor, [0.9, 1.15, 0.22]);
  setGradient(ps.colorOverLifetime.color,
    [[0, [1, 1, 1]], [0.55, [1, 1, 0.65]], [1, [0.55, 0.9, 0.12]]],
    [[0, 1], [0.65, 0.85], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 1], [1, 0.2]]);
}
// ---- 细密火花 B ----
{
  const ps = byName('细密火花B').effects.particleSystemData;
  commonMain(ps, 40, [0.28, 0.42], [1.2, 2.4], [0.035, 0.07]);
  setBurst(ps, 28);
  setColor(ps.main.startColor, [0.7, 0.95, 0.16]);
  setCurve(ps.sizeOverLifetime.x, [[0, 1], [1, 0.25]]);
}
// ---- 冲击环：billboard 柔和圆环 ----
{
  const ps = byName('冲击环A').effects.particleSystemData;
  ps.renderer.material = 13;
  ps.renderer.renderMode = 'billboard';
  ps.renderer.alignment = 'view';
  ps.renderer.meshes = [];
  ps.renderer.activeVertexStreams = ['position', 'normal', 'color', 'uV'];
  ps.renderer.lengthScale = 1;
  commonMain(ps, 2, 0.42, 0, 1.3);
  setBurst(ps, 1);
  ps.shape.radius = 0.0001;
  setColor(ps.main.startColor, [0.35, 0.78, 0.06]);
  setGradient(ps.colorOverLifetime.color,
    [[0, [0.95, 1, 0.65]], [0.5, [0.8, 1, 0.3]], [1, [0.4, 0.72, 0.06]]],
    [[0, 0], [0.08, 0.9], [0.62, 0.35], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.35], [0.45, 1], [1, 1.5]]);
}

// ---- 删除：灰白余晖、第二实心环 ----
for (const name of ['余晖光晕', '冲击环B']) {
  const i = nodes.findIndex((n) => n.basic.nodeName === name);
  if (i >= 0) nodes.splice(i, 1);
}

fs.writeFileSync(file, JSON.stringify(j, null, 1) + '\n');
console.log(JSON.stringify({ nodes: nodes.map((n) => n.basic.nodeName), materials: ed.materials.length }));
