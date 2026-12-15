import fs from 'node:fs';
import zlib from 'node:zlib';

const file = process.argv[2];
const halfHeight = Number(process.argv[3] || 0.75);

const buf = fs.readFileSync(file);
let off = 8;
let width = 0;
let height = 0;
let bitDepth = 0;
let colorType = 0;
const idat = [];
while (off < buf.length) {
  const len = buf.readUInt32BE(off);
  const type = buf.toString('ascii', off + 4, off + 8);
  const data = buf.subarray(off + 8, off + 8 + len);
  if (type === 'IHDR') {
    width = data.readUInt32BE(0);
    height = data.readUInt32BE(4);
    bitDepth = data[8];
    colorType = data[9];
  } else if (type === 'IDAT') {
    idat.push(data);
  } else if (type === 'IEND') break;
  off += 12 + len;
}
if (bitDepth !== 8) throw new Error(`bitDepth ${bitDepth}`);
const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
if (!channels) throw new Error(`colorType ${colorType}`);

const raw = zlib.inflateSync(Buffer.concat(idat));
const stride = width * channels;
const px = Buffer.alloc(stride * height);
const filt = (a, b, c) => {
  if (b === undefined) b = 0;
  if (c === undefined) c = 0;
  return a + b - c;
};
for (let y = 0; y < height; y++) {
  const f = raw[y * (stride + 1)];
  const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
  const out = px.subarray(y * stride, (y + 1) * stride);
  const prev = y > 0 ? px.subarray((y - 1) * stride, y * stride) : null;
  for (let x = 0; x < stride; x++) {
    const a = x >= channels ? out[x - channels] : 0;
    const b = prev ? prev[x] : 0;
    const c = prev && x >= channels ? prev[x - channels] : 0;
    let v = line[x];
    if (f === 1) v += a;
    else if (f === 2) v += b;
    else if (f === 3) v += (a + b) >> 1;
    else if (f === 4) {
      const p = a + b - c;
      const pa = Math.abs(p - a);
      const pb = Math.abs(p - b);
      const pc = Math.abs(p - c);
      v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
    }
    out[x] = v & 0xff;
  }
}

const cols = 4;
const rows = 4;
const tileW = width / cols;
const tileH = height / rows;

const results = [];
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const x0 = Math.round(c * tileW);
    const x1 = Math.round((c + 1) * tileW);
    const y0 = Math.round(r * tileH);
    const y1 = Math.round((r + 1) * tileH);
    // skip the label strip at the top of each tile
    let minX = 1e9;
    let maxX = -1e9;
    let minY = 1e9;
    let maxY = -1e9;
    for (let y = y0 + 34; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * width + x) * channels;
        const m = Math.max(px[i], px[i + 1], px[i + 2]);
        if (m < 150 || px[i] < px[i + 2] * 1.6) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const t = { hPx: maxY - minY + 1 };
    let bMinX = 1e9;
    let bMaxX = -1e9;
    for (let y = Math.round(maxY - t.hPx * 0.12); y <= maxY; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * width + x) * channels;
        const m = Math.max(px[i], px[i + 1], px[i + 2]);
        if (m < 150 || px[i] < px[i + 2] * 1.6) continue;
        if (x < bMinX) bMinX = x;
        if (x > bMaxX) bMaxX = x;
      }
    }
    results.push({ r, c, wPx: maxX - minX + 1, hPx: maxY - minY + 1, minY, maxY, minX, maxX, bPx: bMaxX - bMinX + 1 });
  }
}

const scale = (halfHeight * 2) / tileH; // world units per pixel
console.log(`image ${width}x${height} tile ${tileW}x${tileH} scale ${scale.toFixed(5)} m/px`);
for (const t of results) {
  if (t.hPx <= 1) {
    console.log(`tile r${t.r}c${t.c}: nothing`);
    continue;
  }
  console.log(
    `tile r${t.r}c${t.c}: height ${(t.hPx * scale).toFixed(3)} m, width ${(t.wPx * scale).toFixed(3)} m, baseWidth ${(t.bPx * scale).toFixed(3)} m, topY ${t.minY}, bottomY ${t.maxY}`
  );
}
const heights = results.filter((t) => t.hPx > 1).map((t) => t.hPx * scale);
heights.sort((a, b) => a - b);
console.log(`height median ${heights[Math.floor(heights.length / 2)].toFixed(3)} m, min ${heights[0].toFixed(3)}, max ${heights[heights.length - 1].toFixed(3)}`);
const widths = results.filter((t) => t.wPx > 1).map((t) => t.wPx * scale);
widths.sort((a, b) => a - b);
console.log(`width median ${widths[Math.floor(widths.length / 2)].toFixed(3)} m, min ${widths[0].toFixed(3)}, max ${widths[widths.length - 1].toFixed(3)}`);
