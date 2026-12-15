// Build script for effect-magic-motes.
// Purpose: turn the buff-heal template into sparse, slow-rising magic dust.
//  - keeps one root effect ("MagicMotes") with a cold blue-white dot layer
//  - adds a small warm gold dot layer (~15% of motes)
//  - removes the light-band root trails, the flare burst and the 8-point star
//  - generates a soft round dot texture (radial alpha falloff, additive material)
// Run from workspace root: node wprefabs/moonwell-garden/assets/effects/effect-magic-motes/build-motes.mjs

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const effectPath = path.join(here, 'effect.json');
const textureName = 'motes-soft-dot.png';
const texturePath = path.join(here, 'textures', textureName);

/* ---------- soft round dot texture ---------- */
function crc32(buf) {
  let c;
  const table = crc32.table || (crc32.table = (() => {
    const t = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c;
    }
    return t;
  })());
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function makeSoftDot(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  let o = 0;
  for (let y = 0; y < size; y++) {
    raw[o++] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;
      const r = Math.min(1, Math.sqrt(nx * nx + ny * ny));
      const soft = Math.pow(Math.max(0, 1 - r), 1.7);
      const core = Math.pow(Math.max(0, 1 - r), 9);
      const a = Math.min(1, 0.82 * soft + 0.35 * core);
      raw[o++] = 255; // R
      raw[o++] = 255; // G
      raw[o++] = 255; // B
      raw[o++] = Math.round(a * 255);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.mkdirSync(path.dirname(texturePath), { recursive: true });
  fs.writeFileSync(texturePath, png);
}

makeSoftDot(128);

/* ---------- effect data ---------- */
const data = JSON.parse(fs.readFileSync(effectPath, 'utf8'));
const nodes = data.nodeTransformDatas;
const rootNode = nodes.find((n) => n.id === 1);
const coldNode = rootNode;
const warmNode = nodes.find((n) => n.id === 2);

const clone = (v) => JSON.parse(JSON.stringify(v));

const flatKeys = (value) => ([
  { time: 0, value, inTangent: 0, outTangent: 0, inWeight: 1 / 3, outWeight: 1 / 3, weightedMode: 'none' },
  { time: 1, value, inTangent: 0, outTangent: 0, inWeight: 1 / 3, outWeight: 1 / 3, weightedMode: 'none' },
]);
const curveObj = (value) => ({ preWrap: 'clampForever', postWrap: 'clampForever', keys: flatKeys(value) });
const TWO = (min, max) => ({
  mode: 'twoConstants', min, max, multiplier: max,
  minCurve: curveObj(1), maxCurve: curveObj(1),
});
const ONE = (value) => ({
  mode: 'constant', min: value, max: value, multiplier: value,
  minCurve: curveObj(1), maxCurve: curveObj(1),
});

function setCurve(module, key, points) {
  const target = module[key];
  target.mode = 'curve';
  target.min = 1;
  target.max = 1;
  target.multiplier = 1;
  const makeKeys = (valueScale) => points.map(([time, value]) => ({
    time,
    value: value * valueScale,
    inTangent: 0,
    outTangent: 0,
    inWeight: 1 / 3,
    outWeight: 1 / 3,
    weightedMode: 'none',
  }));
  target.minCurve = {
    preWrap: 'clampForever',
    postWrap: 'clampForever',
    keys: makeKeys(0.92),
  };
  target.maxCurve = {
    preWrap: 'clampForever',
    postWrap: 'clampForever',
    keys: makeKeys(1),
  };
}

function gradient(color0, color1, alphaKeys) {
  return {
    mode: 'gradient',
    minColor: [...color0, 1],
    maxColor: [...color1, 1],
    minGradient: {
      mode: 'blend',
      colorKeys: [
        { time: 0, color: color0 },
        { time: 1, color: color1 },
      ],
      alphaKeys,
    },
    maxGradient: {
      mode: 'blend',
      colorKeys: [
        { time: 0, color: color0 },
        { time: 1, color: color1 },
      ],
      alphaKeys: alphaKeys.map((k) => ({ ...k })),
    },
  };
}

const alphaKeys = [
  { time: 0, alpha: 0 },
  { time: 0.12, alpha: 1 },
  { time: 0.3, alpha: 0.82 },
  { time: 0.48, alpha: 0.95 },
  { time: 0.66, alpha: 0.76 },
  { time: 0.84, alpha: 0.5 },
  { time: 1, alpha: 0 },
];

function configureMotes(ps, opts) {
  const {
    lifetime, sizeMin, sizeMax, rate, colorA, colorB, radius, noiseStrength, riseMin, riseMax,
    maxParticles,
  } = opts;

  // main
  ps.main.duration = 10;
  ps.main.loop = true;
  ps.main.prewarm = true;
  ps.main.startDelay = clone(ONE(0));
  ps.main.startLifetime = clone(TWO(lifetime[0], lifetime[1]));
  ps.main.startSpeed = clone(ONE(0));
  ps.main.startSize3D = false;
  ps.main.startSizeX = clone(TWO(sizeMin, sizeMax));
  ps.main.startSizeY = clone(TWO(sizeMin, sizeMax));
  ps.main.startSizeZ = clone(TWO(sizeMin, sizeMax));
  ps.main.startRotation3D = false;
  ps.main.startRotationX = clone(ONE(0));
  ps.main.startRotationY = clone(ONE(0));
  ps.main.startRotationZ = clone(ONE(0));
  ps.main.flipRotation = 0;
  ps.main.startColor = {
    mode: 'twoColors',
    minColor: [...colorA, 1],
    maxColor: [...colorB, 1],
    minGradient: clone(ps.main.startColor.minGradient),
    maxGradient: clone(ps.main.startColor.maxGradient),
  };
  ps.main.gravityModifier = clone(ONE(0));
  ps.main.simulationSpace = 'world';
  ps.main.simulationSpeed = 1;
  ps.main.useUnscaledTime = false;
  ps.main.scalingMode = 'hierarchy';
  ps.main.playOnAwake = true;
  ps.main.maxParticles = maxParticles;
  ps.main.stopAction = 'none';
  ps.main.cullingMode = 'alwaysSimulate';

  // emission: constant, even rate so the loop has no density pop
  ps.emission.enabled = true;
  ps.emission.rateOverTime = clone(ONE(rate));
  ps.emission.rateOverDistance = clone(ONE(0));
  ps.emission.bursts = [];

  // shape: volume sphere so motes start inside the canopy / crystal halo
  const shape = ps.shape;
  shape.enabled = true;
  shape.type = 'sphere';
  shape.randomDirectionAmount = 0.25;
  shape.sphericalDirectionAmount = 0.35;
  shape.randomPositionAmount = 0;
  shape.alignToDirection = false;
  shape.position = [0, 0, 0];
  shape.rotation = [0, 0, 0];
  shape.scale = [1, 1, 1];
  shape.radius = radius;
  shape.radiusThickness = 0.9;
  shape.radiusMode = 'random';
  shape.radiusSpread = 0;
  shape.angle = 25;
  shape.arc = 360;
  shape.mesh = null;

  // velocity: slow continuous rise
  const vel = ps.velocityOverLifetime;
  vel.enabled = true;
  vel.space = 'local';
  vel.x = clone(TWO(0, 0));
  vel.y = clone(TWO(riseMin, riseMax));
  vel.z = clone(TWO(0, 0));

  ps.limitVelocityOverLifetime.enabled = false;
  ps.forceOverLifetime.enabled = false;

  // noise: gentle wander
  const noise = ps.noise;
  noise.enabled = true;
  noise.separateAxes = false;
  noise.strengthX = clone(ONE(noiseStrength));
  noise.strengthY = clone(ONE(noiseStrength * 0.6));
  noise.strengthZ = clone(ONE(noiseStrength));
  noise.frequency = 0.25;
  noise.damping = true;
  noise.octaveCount = 1;
  noise.octaveMultiplier = 0.5;
  noise.octaveScale = 2;
  noise.quality = 'medium';
  noise.scrollSpeed = clone(ONE(0.12));
  noise.remapEnabled = false;
  noise.positionAmount = clone(ONE(1));
  noise.rotationAmount = clone(ONE(0));
  noise.sizeAmount = clone(ONE(0));

  // color over lifetime: fade in, soft breathing, fade out
  ps.colorOverLifetime.enabled = true;
  ps.colorOverLifetime.color = gradient(colorA, colorB, alphaKeys);

  // size over lifetime: very slight shrink so dots dissolve instead of popping
  ps.sizeOverLifetime.enabled = true;
  ps.sizeOverLifetime.separateAxes = false;
  setCurve(ps.sizeOverLifetime, 'x', [[0, 1], [0.7, 0.95], [1, 0.8]]);
  setCurve(ps.sizeOverLifetime, 'y', [[0, 1], [0.7, 0.95], [1, 0.8]]);
  setCurve(ps.sizeOverLifetime, 'z', [[0, 1], [0.7, 0.95], [1, 0.8]]);

  ps.rotationOverLifetime.enabled = false;
  ps.textureSheetAnimation.enabled = false;
  ps.trails.enabled = false;
  ps.subEmitters.enabled = false;
  ps.subEmitters.emitters = [];

  // renderer: additive soft dot billboard
  const r = ps.renderer;
  r.enabled = true;
  r.renderMode = 'billboard';
  r.alignment = 'view';
  r.sortMode = 'none';
  r.material = 0;
  r.trailMaterial = 0;
  r.minParticleSize = 0;
  r.maxParticleSize = 0.5;
  r.lengthScale = 2;
  r.meshes = [];
}

// cold blue-white, ~85% of motes
configureMotes(coldNode.effects.particleSystemData, {
  lifetime: [6, 9],
  sizeMin: 0.045,
  sizeMax: 0.06,
  rate: 3.6,
  colorA: [0.6, 0.82, 1.0],
  colorB: [0.78, 0.9, 1.0],
  radius: 2.4,
  noiseStrength: 0.16,
  riseMin: 0.1,
  riseMax: 0.2,
  maxParticles: 48,
});

// warm gold, ~15% of motes
configureMotes(warmNode.effects.particleSystemData, {
  lifetime: [6, 8.5],
  sizeMin: 0.045,
  sizeMax: 0.06,
  rate: 0.65,
  colorA: [1.0, 0.72, 0.34],
  colorB: [1.0, 0.84, 0.52],
  radius: 2.35,
  noiseStrength: 0.14,
  riseMin: 0.1,
  riseMax: 0.18,
  maxParticles: 12,
});

// node names and transforms
coldNode.basic.nodeName = 'MagicMotes';
coldNode.basic.pos = { x: 0, y: 0, z: 0 };
coldNode.basic.scale = { x: 1, y: 1, z: 1 };
coldNode.basic.isActive = true;
warmNode.basic.nodeName = 'WarmMotes';
warmNode.basic.parentId = 1;
warmNode.basic.pos = { x: 0, y: 0, z: 0 };
warmNode.basic.scale = { x: 1, y: 1, z: 1 };
warmNode.basic.isActive = true;

// drop the light-band trail material / star flare layers
data.nodeTransformDatas = data.nodeTransformDatas.filter((n) => n.id === 1 || n.id === 2);

// single soft-dot additive material + texture
const rootEffect = coldNode.effects.effectData;
const dotMaterial = clone(rootEffect.materials[2] || rootEffect.materials[0]);
dotMaterial.material = 0;
dotMaterial.renderState.blend = 'additive';
dotMaterial.renderState.renderQueue = 3000;
dotMaterial.properties.base.strength = 1.0;
dotMaterial.properties.base.rgbOffset = 0;
dotMaterial.properties.base.color = [1, 1, 1, 1];
dotMaterial.properties.base.uSpeed = 0;
dotMaterial.properties.base.vSpeed = 0;
dotMaterial.properties.base.texture = {
  texture: 0,
  texCoord: 0,
  offset: [0, 0],
  scale: [1, 1],
  colorSpace: 'srgb',
};
dotMaterial.properties.mask.texture = {
  texture: null,
  texCoord: 0,
  offset: [0, 0],
  scale: [1, 1],
  colorSpace: 'linear',
};
rootEffect.materials = [dotMaterial];
rootEffect.textures = [{
  textureRefId: 7,
  srgb: true,
  generateMipmaps: false,
  filter: 'bilinear',
  wrapU: 'clamp',
  wrapV: 'clamp',
  wrapW: 'clamp',
  anisoLevel: 1,
  mipMapBias: 0,
}];
rootEffect.meshes = [];

data.resourceRefs = [{
  id: 7,
  resourceType: 1,
  pathOrUrl: `textures/${textureName}`,
}];

// remove template textures that are no longer referenced
for (const file of fs.readdirSync(path.join(here, 'textures'))) {
  if (file !== textureName) fs.unlinkSync(path.join(here, 'textures', file));
}

fs.writeFileSync(effectPath, JSON.stringify(data, null, 2));
console.log('effect.json written; layers:', data.nodeTransformDatas.map((n) => `${n.id}:${n.basic.nodeName}`).join(', '));
