// 生成“猎杀者能量冲击”使用的粒子贴图（白亮度 + alpha，颜色由粒子与材质着色）。
// 用法：node make-textures.mjs   （在当前资源目录内运行，输出到 textures/）
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.join(process.cwd(), 'textures');
fs.mkdirSync(outDir, { recursive: true });
const previewDir = path.join(process.cwd(), '..', '..', '..', '.tmp');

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
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function writePng(file, width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(file, png);
  return png.length;
}

// 在深色底上预览，便于检查 alpha 形状（只写到 .tmp，不进入资源交付）。
function writePreview(name, width, height, rgba) {
  const out = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const a = rgba[i * 4 + 3] / 255;
    out[i * 4] = Math.round(24 * (1 - a) + 255 * a);
    out[i * 4 + 1] = Math.round(27 * (1 - a) + 255 * a);
    out[i * 4 + 2] = Math.round(35 * (1 - a) + 255 * a);
    out[i * 4 + 3] = 255;
  }
  fs.mkdirSync(previewDir, { recursive: true });
  writePng(path.join(previewDir, name), width, height, out);
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// 1) 弧形能量碎片：竖直弧线，两端收尖，亮芯 + 柔和外发光。
function arcShard(size = 256) {
  const px = Buffer.alloc(size * size * 4);
  const cx = size * 0.5;
  // 抛物线弧线：y 从 6% 到 94%，x 向一侧鼓出，两端收尖。
  const bend = size * 0.2;
  for (let y = 0; y < size; y++) {
    const t = y / (size - 1);
    const centerX = cx + bend * Math.sin(Math.PI * t) - bend * 0.4;
    const taper = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.5);
    const halfWidth = size * 0.075 * taper + 0.8;
    for (let x = 0; x < size; x++) {
      const d = Math.abs(x + 0.5 - centerX) / halfWidth;
      if (d > 4) continue;
      const core = clamp01(1 - d);
      const glow = Math.exp(-d * d * 1.6) * taper;
      const alpha = clamp01(Math.pow(core, 0.55) * 0.95 + glow * 0.42) * 0.98;
      if (alpha <= 0.002) continue;
      const at = (y * size + x) * 4;
      px[at] = 255;
      px[at + 1] = 255;
      px[at + 2] = 255;
      px[at + 3] = Math.round(255 * alpha);
    }
  }
  // 两端再收，避免出现方形硬边
  const fade = size * 0.06;
  for (let y = 0; y < fade; y++) {
    const k = y / fade;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4 + 3;
      px[idx] = Math.round(px[idx] * k);
      const jdx = ((size - 1 - y) * size + x) * 4 + 3;
      px[jdx] = Math.round(px[jdx] * k);
    }
  }
  return writePng(path.join(outDir, 'arc-shard.png'), size, size, px);
}

// 2) 能量核心：中心强、边缘柔和的径向光核。
function coreGlow(size = 128) {
  const px = Buffer.alloc(size * size * 4);
  const c = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x - c, y - c) / (size * 0.5);
      const alpha = clamp01(Math.exp(-r * r * 5.2) * 1.05 + Math.exp(-r * r * 1.4) * 0.35 - 0.06);
      if (alpha <= 0.002) continue;
      const at = (y * size + x) * 4;
      px[at] = 255;
      px[at + 1] = 255;
      px[at + 2] = 255;
      px[at + 3] = Math.round(255 * clamp01(alpha));
    }
  }
  return writePng(path.join(outDir, 'core-glow.png'), size, size, px);
}

// 3) 细密粒子：小圆点，中心实、外缘柔和。
function sparkDot(size = 64) {
  const px = Buffer.alloc(size * size * 4);
  const c = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x - c, y - c) / (size * 0.5);
      const alpha = clamp01(Math.exp(-r * r * 6.5) * 1.1 + Math.exp(-r * r * 2.0) * 0.25 - 0.04);
      if (alpha <= 0.002) continue;
      const at = (y * size + x) * 4;
      px[at] = 255;
      px[at + 1] = 255;
      px[at + 2] = 255;
      px[at + 3] = Math.round(255 * alpha);
    }
  }
  return writePng(path.join(outDir, 'spark-dot.png'), size, size, px);
}

// 4) 冲击环：透明中心的柔和圆环，适合 billboard 渲染。
function ringSoft(size = 256) {
  const px = Buffer.alloc(size * size * 4);
  const c = (size - 1) / 2;
  const ringR = size * 0.36;
  const thickness = size * 0.055;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x - c, y - c);
      const d = (r - ringR) / thickness;
      if (Math.abs(d) > 3.6) continue;
      const alpha = clamp01(Math.exp(-d * d * 1.9) * 0.95 - 0.02);
      if (alpha <= 0.002) continue;
      const at = (y * size + x) * 4;
      px[at] = 255;
      px[at + 1] = 255;
      px[at + 2] = 255;
      px[at + 3] = Math.round(255 * alpha);
    }
  }
  return writePng(path.join(outDir, 'ring-soft.png'), size, size, px);
}

console.log(JSON.stringify({
  'arc-shard.png': arcShard(),
  'core-glow.png': coreGlow(),
  'spark-dot.png': sparkDot(),
  'ring-soft.png': ringSoft(),
}));

// 预览（仅写入 .tmp）
for (const name of ['arc-shard.png', 'core-glow.png', 'spark-dot.png', 'ring-soft.png']) {
  const png = fs.readFileSync(path.join(outDir, name));
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  const idat = [];
  let p = 8;
  while (p < png.length) {
    const len = png.readUInt32BE(p);
    const type = png.toString('ascii', p + 4, p + 8);
    if (type === 'IDAT') idat.push(png.slice(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) raw.copy(rgba, y * w * 4, y * (w * 4 + 1) + 1, y * (w * 4 + 1) + 1 + w * 4);
  writePreview('tex-preview-' + name, w, h, rgba);
}
