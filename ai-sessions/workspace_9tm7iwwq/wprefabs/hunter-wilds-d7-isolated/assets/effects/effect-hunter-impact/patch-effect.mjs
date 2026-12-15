// 把 battle-water-explosion 模板改造成黄绿色能量冲击：一次性短爆发，弧形碎片 + 细密火花 + 强光核心。
// 用法：node patch-effect.mjs   （在资源目录内运行）
import fs from 'node:fs';

const file = 'effect.json';
const j = JSON.parse(fs.readFileSync(file, 'utf8'));
const nodes = j.nodeTransformDatas;
const root = nodes.find((n) => n.effects && n.effects.effectData);
const ed = root.effects.effectData;

const GREEN_CORE = [1.5, 1.9, 0.6];   // #EFFF9A 提亮（加色 HDR）
const GREEN_MAIN = [0.9, 1.55, 0.12]; // #C6FF3D 提亮
const GREEN_EDGE = [0.45, 0.95, 0.05];// #8FD62A 偏暗边缘
const GREEN_SOFT = [0.62, 1.15, 0.14];

// ---------- 素材 ----------
const newAssets = [
  { id: 14, file: 'textures/arc-shard.png', texIndex: 12 },
  { id: 15, file: 'textures/core-glow.png', texIndex: 13 },
  { id: 16, file: 'textures/spark-dot.png', texIndex: 14 },
];
for (const a of newAssets) {
  if (!ed.textures.some((t) => t.textureRefId === a.id)) {
    ed.textures[a.texIndex] = {
      textureRefId: a.id,
      srgb: true,
      generateMipmaps: false,
      filter: 'bilinear',
      wrapU: 'clamp',
      wrapV: 'clamp',
      wrapW: 'clamp',
      anisoLevel: 1,
      mipMapBias: 0,
    };
    j.resourceRefs.push({ id: a.id, resourceType: 1, pathOrUrl: a.file });
  }
}

// ---------- 材质 ----------
const templateMat = JSON.parse(JSON.stringify(ed.materials[2]));
function addMaterial(index, strength, texture) {
  const m = JSON.parse(JSON.stringify(templateMat));
  m.material = index;
  m.renderState.blend = 'additive';
  m.renderState.cull = 'off';
  m.properties.base.strength = strength;
  m.properties.base.color = [1, 1, 1, 1];
  m.properties.base.texture.texture = texture;
  m.properties.base.texture.colorSpace = 'srgb';
  m.properties.base2.texture.texture = null;
  m.properties.dissolve.strength = 0;
  ed.materials[index] = m;
}
addMaterial(10, 5.5, 13); // 光核 / 余晖
addMaterial(11, 3.2, 12); // 弧形碎片
addMaterial(12, 4.0, 14); // 细密火花

// ---------- 工具 ----------
function cv(value) {
  return { mode: 'constant', min: value, max: value, multiplier: 1, minCurve: null, maxCurve: null };
}
function setConst(curve, value) {
  curve.mode = 'constant';
  curve.min = value;
  curve.max = value;
  curve.multiplier = 1;
  return curve;
}
function setTwo(curve, min, max) {
  curve.mode = 'twoConstants';
  curve.min = min;
  curve.max = max;
  curve.multiplier = 1;
  return curve;
}
function setCurve(curve, keys) {
  curve.mode = 'curve';
  curve.multiplier = 1;
  curve.maxCurve = {
    preWrap: 'clampForever',
    postWrap: 'clampForever',
    keys: keys.map(([time, value]) => ({
      time, value, inTangent: 0, outTangent: 0, inWeight: 0.333333343, outWeight: 0.333333343, weightedMode: 'none',
    })),
  };
  if (curve.minCurve) {
    curve.minCurve = {
      preWrap: 'clampForever',
      postWrap: 'clampForever',
      keys: keys.map(([time]) => ({ time, value: 1, inTangent: 0, outTangent: 0, inWeight: 0.333333343, outWeight: 0.333333343, weightedMode: 'none' })),
    };
  }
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
  b.time = 0;
  b.cycleCount = 1;
  b.repeatInterval = 0.01;
  b.probability = 1;
  setConst(b.count, count);
  setConst(ps.emission.rateOverTime, 0);
  setConst(ps.emission.rateOverDistance, 0);
  ps.emission.enabled = true;
}
function commonMain(ps, max, lifetime, speed, size) {
  ps.main.duration = 0.6;
  ps.main.loop = false;
  ps.main.prewarm = false;
  ps.main.playOnAwake = true;
  ps.main.maxParticles = max;
  ps.main.stopAction = 'none';
  setConst(ps.main.startDelay, 0);
  if (Array.isArray(lifetime)) setTwo(ps.main.startLifetime, lifetime[0], lifetime[1]);
  else setConst(ps.main.startLifetime, lifetime);
  if (Array.isArray(speed)) setTwo(ps.main.startSpeed, speed[0], speed[1]);
  else setConst(ps.main.startSpeed, speed);
  ps.main.startSize3D = false;
  if (Array.isArray(size)) setTwo(ps.main.startSizeX, size[0], size[1]);
  else setConst(ps.main.startSizeX, size);
  setConst(ps.main.gravityModifier, 0);
}
function byName(name) {
  const n = nodes.find((x) => x.basic.nodeName === name);
  if (!n) throw new Error('missing node ' + name);
  return n;
}

// ---------- 根节点 ----------
root.basic.nodeName = '猎杀者能量冲击';
root.basic.scale = { x: 1, y: 1, z: 1 };
{
  const ps = root.effects.particleSystemData;
  ps.renderer.enabled = false;
  ps.emission.enabled = false;
  ps.main.maxParticles = 0;
  ps.main.duration = 0.6;
  ps.main.loop = false;
}

// ---------- 1. 强光闪核 ----------
{
  const n = byName('Impact');
  n.basic.nodeName = '强光闪核';
  const ps = n.effects.particleSystemData;
  commonMain(ps, 4, [0.09, 0.15], 0, 1.35);
  ps.emission.enabled = true;
  setBurst(ps, 1);
  ps.shape.type = 'sphere';
  ps.shape.radius = 0.0001;
  setColor(ps.main.startColor, [1.9, 2.1, 0.72]);
  setGradient(ps.colorOverLifetime.color,
    [[0, [1, 1, 1]], [0.5, [1, 1, 0.72]], [1, [0.62, 0.95, 0.18]]],
    [[0, 0], [0.07, 1], [0.55, 0.5], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.7], [0.3, 1], [1, 1.12]]);
  ps.limitVelocityOverLifetime.enabled = false;
}

// ---------- 2. 能量核心 ----------
{
  const n = byName('Core');
  n.basic.nodeName = '能量核心';
  const ps = n.effects.particleSystemData;
  ps.renderer.material = 10;
  commonMain(ps, 4, [0.28, 0.36], 0, 0.95);
  setBurst(ps, 1);
  ps.shape.type = 'sphere';
  ps.shape.radius = 0.0001;
  setColor(ps.main.startColor, GREEN_CORE);
  setGradient(ps.colorOverLifetime.color,
    [[0, [1, 1, 1]], [0.45, [0.95, 1, 0.62]], [1, [0.55, 0.9, 0.16]]],
    [[0, 0], [0.06, 1], [0.5, 0.72], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.35], [0.22, 1], [1, 1.5]]);
  ps.limitVelocityOverLifetime.enabled = false;
}

// ---------- 3. 弧形碎片 A ----------
{
  const n = byName('Spike01');
  n.basic.nodeName = '弧形碎片A';
  const ps = n.effects.particleSystemData;
  ps.renderer.material = 11;
  ps.renderer.renderMode = 'stretch';
  ps.renderer.lengthScale = 0.42;
  ps.renderer.freeformStretching = true;
  ps.renderer.alignment = 'view';
  commonMain(ps, 28, [0.3, 0.42], [2.2, 3.6], [0.17, 0.27]);
  setBurst(ps, 18);
  ps.shape.type = 'sphere';
  ps.shape.radius = 0.08;
  ps.shape.randomDirectionAmount = 0;
  setTwo(ps.main.startRotationZ, 0, Math.PI * 2);
  setColor(ps.main.startColor, GREEN_MAIN);
  setGradient(ps.colorOverLifetime.color,
    [[0, [1, 1, 1]], [0.55, [0.92, 1, 0.55]], [1, [0.5, 0.82, 0.09]]],
    [[0, 0.9], [0.14, 1], [0.7, 0.8], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.45], [0.12, 1], [1, 0.92]]);
  setCurve(ps.rotationOverLifetime.z, [[0, 0], [1, 0.6]]);
  ps.limitVelocityOverLifetime.enabled = false;
}

// ---------- 4. 弧形碎片 B ----------
{
  const n = byName('Spike02');
  n.basic.nodeName = '弧形碎片B';
  const ps = n.effects.particleSystemData;
  ps.renderer.material = 11;
  ps.renderer.renderMode = 'stretch';
  ps.renderer.lengthScale = 0.72;
  ps.renderer.freeformStretching = false;
  ps.renderer.alignment = 'view';
  commonMain(ps, 16, [0.34, 0.5], [1.2, 2.1], [0.2, 0.3]);
  setBurst(ps, 10);
  ps.shape.type = 'sphere';
  ps.shape.radius = 0.1;
  setTwo(ps.main.startRotationZ, 0, Math.PI * 2);
  setColor(ps.main.startColor, GREEN_EDGE);
  setGradient(ps.colorOverLifetime.color,
    [[0, [0.95, 1, 0.75]], [0.5, [0.85, 1, 0.35]], [1, [0.42, 0.75, 0.06]]],
    [[0, 0.85], [0.2, 0.95], [0.72, 0.6], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.5], [0.18, 1], [1, 1.05]]);
  ps.limitVelocityOverLifetime.enabled = false;
}

// ---------- 5. 细密火花 ----------
{
  const n = byName('Sparks');
  n.basic.nodeName = '细密火花';
  const ps = n.effects.particleSystemData;
  ps.renderer.material = 12;
  ps.renderer.renderMode = 'billboard';
  ps.renderer.alignment = 'view';
  ps.renderer.velocityScale = 0.02;
  ps.textureSheetAnimation.enabled = false;
  ps.forceOverLifetime.enabled = false;
  commonMain(ps, 48, [0.22, 0.38], [2.6, 5.2], [0.05, 0.1]);
  setBurst(ps, 36);
  ps.shape.type = 'sphere';
  ps.shape.radius = 0.06;
  setColor(ps.main.startColor, [1.0, 1.35, 0.25]);
  setGradient(ps.colorOverLifetime.color,
    [[0, [1, 1, 1]], [0.6, [1, 1, 0.6]], [1, [0.62, 0.95, 0.16]]],
    [[0, 1], [0.7, 0.8], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 1], [1, 0.22]]);
  ps.limitVelocityOverLifetime.enabled = false;
}

// ---------- 6. 细密火花 B ----------
{
  const n = byName('Sparks_Bubble');
  n.basic.nodeName = '细密火花B';
  const ps = n.effects.particleSystemData;
  ps.renderer.material = 12;
  ps.renderer.renderMode = 'billboard';
  ps.renderer.alignment = 'view';
  ps.forceOverLifetime.enabled = false;
  commonMain(ps, 32, [0.3, 0.46], [1.1, 2.4], [0.03, 0.065]);
  setBurst(ps, 24);
  ps.shape.type = 'sphere';
  ps.shape.radius = 0.1;
  setColor(ps.main.startColor, [0.85, 1.1, 0.2]);
  setGradient(ps.colorOverLifetime.color,
    [[0, [1, 1, 0.9]], [0.6, [0.9, 1, 0.5]], [1, [0.5, 0.85, 0.12]]],
    [[0, 1], [0.6, 0.7], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 1], [1, 0.3]]);
  ps.noise.enabled = true;
  ps.noise.frequency = 0.55;
  setConst(ps.noise.strengthX, 0.32);
  setConst(ps.noise.strengthY, 0.32);
  setConst(ps.noise.strengthZ, 0.32);
  ps.limitVelocityOverLifetime.enabled = false;
}

// ---------- 7. 冲击环 A ----------
{
  const n = byName('Ring01');
  n.basic.nodeName = '冲击环A';
  const ps = n.effects.particleSystemData;
  const mat = ed.materials[7];
  mat.properties.base.strength = 2.2;
  commonMain(ps, 2, 0.34, 0, 0.72);
  setBurst(ps, 1);
  ps.shape.type = 'sphere';
  ps.shape.radius = 0.0001;
  setColor(ps.main.startColor, [1.0, 1.6, 0.22]);
  setGradient(ps.colorOverLifetime.color,
    [[0, [1, 1, 1]], [0.45, [0.85, 1, 0.35]], [1, [0.45, 0.8, 0.08]]],
    [[0, 0], [0.06, 1], [0.55, 0.5], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.28], [0.4, 1], [1, 1.1]]);
}

// ---------- 8. 冲击环 B ----------
{
  const n = byName('Ring02');
  n.basic.nodeName = '冲击环B';
  const ps = n.effects.particleSystemData;
  const mat = ed.materials[8];
  mat.properties.base.strength = 3.0;
  commonMain(ps, 2, 0.45, 0, 0.95);
  setBurst(ps, 1);
  ps.shape.type = 'sphere';
  ps.shape.radius = 0.0001;
  setColor(ps.main.startColor, [0.6, 1.1, 0.12]);
  setGradient(ps.colorOverLifetime.color,
    [[0, [0.9, 1, 0.6]], [0.5, [0.75, 1, 0.28]], [1, [0.35, 0.65, 0.05]]],
    [[0, 0], [0.12, 0.9], [0.6, 0.4], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.2], [0.45, 1], [1, 1.15]]);
}

// ---------- 9. 余晖光晕 ----------
{
  const n = byName('Smoke02');
  n.basic.nodeName = '余晖光晕';
  const ps = n.effects.particleSystemData;
  ps.renderer.material = 10;
  ps.renderer.renderMode = 'billboard';
  ps.renderer.alignment = 'view';
  ps.textureSheetAnimation.enabled = false;
  commonMain(ps, 4, 0.46, 0, 1.25);
  setBurst(ps, 1);
  ps.shape.type = 'sphere';
  ps.shape.radius = 0.0001;
  setColor(ps.main.startColor, GREEN_SOFT);
  setGradient(ps.colorOverLifetime.color,
    [[0, [0.95, 1, 0.6]], [0.5, [0.8, 1, 0.3]], [1, [0.4, 0.7, 0.06]]],
    [[0, 0], [0.14, 0.6], [0.6, 0.28], [1, 0]]);
  setCurve(ps.sizeOverLifetime.x, [[0, 0.55], [0.3, 1], [1, 1.35]]);
  ps.limitVelocityOverLifetime.enabled = false;
}

// ---------- 移除水花烟雾层 ----------
const smokeIndex = nodes.findIndex((n) => n.basic.nodeName === 'Smoke01');
if (smokeIndex >= 0) nodes.splice(smokeIndex, 1);

fs.writeFileSync(file, JSON.stringify(j, null, 1) + '\n');
console.log(JSON.stringify({
  nodes: nodes.map((n) => n.basic.nodeName),
  materials: ed.materials.length,
  textures: ed.textures.length,
}));
