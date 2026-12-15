import fs from 'node:fs';

const base = 'wprefabs/ghost-knight/assets/effects/effect-ghost-flame';
const path = `${base}/effect.json`;
const doc = JSON.parse(fs.readFileSync(path, 'utf8'));
const nodes = doc.nodeTransformDatas;

const root = nodes.find((n) => n.effects && n.effects.effectData);
root.basic.nodeName = '幽魂头焰';
{
  const fire = root.effects.effectData.materials[1];
  fire.properties.base.strength = 1.9;
  fire.properties.base.color = [9.5, 4.2, 0.6, 1];
}
{
  // 外焰使用更暗的材质副本，压低边缘亮度与光晕
  const mats = root.effects.effectData.materials;
  if (!mats[4]) {
    const clone = JSON.parse(JSON.stringify(mats[1]));
    clone.material = 4;
    mats.push(clone);
  }
  mats[4].properties.base.strength = 0.85;
  mats[4].properties.base.color = [5.2, 1.9, 0.28, 1];
}

const byName = (name) => nodes.find((n) => n.basic.nodeName === name);

function setConst(c, v) {
  c.mode = 'constant';
  c.min = v;
  c.max = v;
  c.multiplier = v;
}
function setTwo(c, lo, hi) {
  c.mode = 'twoConstants';
  c.min = lo;
  c.max = hi;
  c.multiplier = hi;
}
function curve(value) {
  const k = (t, v) => ({
    time: t,
    value: v,
    inTangent: 0,
    outTangent: 0,
    inWeight: 0.333333343,
    outWeight: 0.333333343,
    weightedMode: 'none',
  });
  const wrap = { preWrap: 'clampForever', postWrap: 'clampForever', keys: [k(0, value), k(1, value)] };
  return { mode: 'constant', min: value, max: value, multiplier: value, minCurve: { ...wrap, keys: wrap.keys.map((x) => ({ ...x })) }, maxCurve: { ...wrap, keys: wrap.keys.map((x) => ({ ...x })) } };
}
function setGravity(p, value) {
  p.main.gravityModifier = curve(value);
}
function setColor(c, minColor, maxColor) {
  c.mode = 'color';
  c.minColor = minColor;
  c.maxColor = maxColor;
}
function gradient(colorKeys, alphaKeys) {
  return {
    mode: 'blend',
    colorKeys: colorKeys.map(([t, color]) => ({ time: t, color })),
    alphaKeys: alphaKeys.map(([t, alpha]) => ({ time: t, alpha })),
  };
}
function setColorOverLifetime(p, colorKeys, alphaKeys) {
  const c = p.colorOverLifetime.color;
  c.mode = 'gradient';
  c.minColor = [1, 1, 1, 1];
  c.maxColor = [1, 1, 1, 1];
  c.minGradient = gradient(colorKeys, alphaKeys);
  c.maxGradient = gradient(colorKeys, alphaKeys);
  p.colorOverLifetime.enabled = true;
}
function setNoise(p, { x, y, z, frequency, scroll, octaves }) {
  const n = p.noise;
  n.enabled = true;
  n.separateAxes = false;
  setConst(n.strengthX, x);
  setConst(n.strengthY, y);
  setConst(n.strengthZ, z);
  n.frequency = frequency;
  setConst(n.scrollSpeed, scroll);
  n.octaveCount = octaves;
  n.octaveMultiplier = 0.5;
  n.octaveScale = 2;
  n.damping = true;
  n.quality = 'high';
}
function setRotation(p, lo, hi) {
  p.rotationOverLifetime.enabled = true;
  setTwo(p.rotationOverLifetime.z, lo, hi);
}

/* ---------- 内焰：亮黄白核心 ---------- */
const core = byName('内焰_亮黄') || byName('Spike01');
core.basic.nodeName = '内焰_亮黄';
{
  const p = core.effects.particleSystemData;
  const m = p.main;
  m.maxParticles = 110;
  m.prewarm = true;
  setGravity(p, 0);
  setTwo(m.startLifetime, 0.6, 0.9);
  setTwo(m.startSpeed, 0.38, 0.55);
  setTwo(m.startSizeX, 0.26, 0.3);
  setTwo(m.startSizeY, 2.0, 2.4);
  setTwo(m.startSizeZ, 1.4, 1.8);
  setColor(m.startColor, [1, 0.5, 0.2, 1], [1, 0.93, 0.66, 1]);
  setConst(p.emission.rateOverTime, 9);
  p.shape.radius = 0.05;
  p.shape.angle = 0;
  setColorOverLifetime(
    p,
    [
      [0, [1, 0.97, 0.85]],
      [0.45, [1, 0.82, 0.45]],
      [1, [1, 0.45, 0.1]],
    ],
    [
      [0, 0.9],
      [0.3, 1],
      [0.72, 0.85],
      [1, 0],
    ]
  );
  setNoise(p, { x: 0.026, y: 0.016, z: 0.024, frequency: 0.45, scroll: 0.15, octaves: 2 });
  setRotation(p, -0.22, 0.22);
}

/* ---------- 外焰 A：橙红 ---------- */
const outerA = byName('外焰_橙红A') || byName('Spike02');
outerA.basic.nodeName = '外焰_橙红A';
{
  const p = outerA.effects.particleSystemData;
  const m = p.main;
  m.maxParticles = 150;
  m.prewarm = true;
  setGravity(p, 0);
  setTwo(m.startLifetime, 0.8, 1.15);
  setTwo(m.startSpeed, 0.52, 0.72);
  p.renderer.material = 4;
  setTwo(m.startSizeX, 0.38, 0.42);
  setTwo(m.startSizeY, 2.6, 3.0);
  setTwo(m.startSizeZ, 1.8, 2.2);
  setColor(m.startColor, [0.45, 0.1, 0.015, 1], [1, 0.52, 0.12, 1]);
  setConst(p.emission.rateOverTime, 7);
  p.shape.radius = 0.12;
  p.shape.angle = 0;
  setColorOverLifetime(
    p,
    [
      [0, [1, 0.72, 0.32]],
      [0.5, [1, 0.4, 0.07]],
      [1, [0.55, 0.1, 0.015]],
    ],
    [
      [0, 0.85],
      [0.3, 1],
      [0.75, 0.8],
      [1, 0],
    ]
  );
  setNoise(p, { x: 0.045, y: 0.02, z: 0.04, frequency: 0.38, scroll: 0.12, octaves: 2 });
  setRotation(p, -0.26, 0.26);
}

/* ---------- 外焰 B：复制一层增加火舌层次 ---------- */
let outerB = byName('外焰_橙红B');
if (!outerB) {
  outerB = JSON.parse(JSON.stringify(outerA));
  const maxId = Math.max(...nodes.map((n) => n.id));
  outerB.id = maxId + 1;
  outerB.basic.nodeName = '外焰_橙红B';
  outerB.basic.parentId = root.id;
  outerB.effects.particleSystemData.effectRootId = root.id;
  nodes.splice(nodes.indexOf(outerA) + 1, 0, outerB);
}
{
  const p = outerB.effects.particleSystemData;
  const m = p.main;
  m.maxParticles = 120;
  m.prewarm = true;
  setGravity(p, 0);
  setTwo(m.startLifetime, 0.85, 1.2);
  setTwo(m.startSpeed, 0.6, 0.82);
  p.renderer.material = 4;
  setTwo(m.startSizeX, 0.36, 0.4);
  setTwo(m.startSizeY, 2.2, 2.7);
  setTwo(m.startSizeZ, 1.6, 2.0);
  setColor(m.startColor, [0.5, 0.14, 0.02, 1], [1, 0.58, 0.16, 1]);
  setConst(p.emission.rateOverTime, 5.5);
  p.shape.radius = 0.14;
  p.shape.angle = 0;
  setColorOverLifetime(
    p,
    [
      [0, [1, 0.76, 0.38]],
      [0.55, [1, 0.45, 0.1]],
      [1, [0.6, 0.13, 0.02]],
    ],
    [
      [0, 0.8],
      [0.32, 1],
      [0.76, 0.7],
      [1, 0],
    ]
  );
  setNoise(p, { x: 0.05, y: 0.022, z: 0.045, frequency: 0.32, scroll: 0.1, octaves: 2 });
  setRotation(p, -0.3, 0.3);
}

/* ---------- 火星：少量上飘 ---------- */
const sparks = byName('火星_上飘') || byName('Sparks');
sparks.basic.nodeName = '火星_上飘';
{
  const p = sparks.effects.particleSystemData;
  const m = p.main;
  m.maxParticles = 70;
  m.prewarm = true;
  setGravity(p, 0.02);
  setTwo(m.startLifetime, 1.2, 1.9);
  setTwo(m.startSpeed, 0.7, 1.35);
  setTwo(m.startSizeX, 0.018, 0.032);
  setTwo(m.startSizeY, 0.06, 0.11);
  setTwo(m.startSizeZ, 1, 1);
  setColor(m.startColor, [1, 0.55, 0.14, 0.9], [1, 0.85, 0.42, 1]);
  setConst(p.emission.rateOverTime, 7);
  p.shape.type = 'cone';
  p.shape.radius = 0.12;
  p.shape.angle = 22;
  p.shape.rotation = [-90, 0, 0];
  setColorOverLifetime(
    p,
    [
      [0, [1, 0.95, 0.72]],
      [0.55, [1, 0.62, 0.16]],
      [1, [0.8, 0.22, 0.03]],
    ],
    [
      [0, 0],
      [0.08, 1],
      [0.7, 0.9],
      [1, 0],
    ]
  );
  setNoise(p, { x: 0.09, y: 0.05, z: 0.09, frequency: 0.6, scroll: 0.25, octaves: 1 });
}

/* 火星材质亮度收敛 */
{
  const sparkMat = root.effects.effectData.materials[2];
  sparkMat.properties.base.strength = 1.8;
  sparkMat.properties.base.color = [2.2, 1.5, 0.6, 1];
}

/* ---------- 烟雾：极淡上升热烟 ---------- */
const smoke = byName('热烟_极淡') || byName('Smoke02');
smoke.basic.nodeName = '热烟_极淡';
{
  const p = smoke.effects.particleSystemData;
  const m = p.main;
  m.maxParticles = 40;
  m.prewarm = true;
  setGravity(p, 0);
  setTwo(m.startLifetime, 1.3, 2.0);
  setTwo(m.startSpeed, 0.32, 0.55);
  setTwo(m.startSizeX, 0.22, 0.34);
  setTwo(m.startSizeY, 0.22, 0.34);
  setTwo(m.startSizeZ, 0.22, 0.34);
  setColor(m.startColor, [0.1, 0.09, 0.085, 0.04], [0.34, 0.3, 0.27, 0.1]);
  setConst(p.emission.rateOverTime, 3);
  p.shape.radius = 0.09;
  p.shape.angle = 16;
  p.shape.rotation = [-90, 0, 0];
  setColorOverLifetime(
    p,
    [
      [0, [0.65, 0.56, 0.5]],
      [0.6, [0.5, 0.44, 0.4]],
      [1, [0.4, 0.36, 0.33]],
    ],
    [
      [0, 0],
      [0.25, 1],
      [1, 0],
    ]
  );
}

/* 只清掉旧模板节点名残留检查 */
const summary = nodes.map((n) => `${n.id}:${n.basic.nodeName}`);
fs.writeFileSync(path, JSON.stringify(doc));
console.log(summary.join(', '));
