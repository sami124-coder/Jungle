// Pure ground math for the flat battle test field.
// World units are meters, +Y is up, the map is 320 x 320 centered on the origin.
// There is no height variation at all: the whole field is one continuous plane
// with its top face exactly at GROUND_Y.

export const MAP_SIZE = 320;
export const HALF_SIZE = MAP_SIZE / 2;
export const GROUND_Y = 0;

// Player spawn and the hunter patrol centre, kept on the shared floor.
export const SPAWN = { x: 0, z: -4 };
export const HUNTER_HOME = { x: 0, z: 55 };

export function heightAt() {
  return GROUND_Y;
}

export function slopeAt() {
  return 0;
}

export function normalYAt() {
  return 1;
}

export function insideGround(x, z, margin = 0) {
  const limit = HALF_SIZE - margin;
  return Math.abs(x) <= limit && Math.abs(z) <= limit;
}

// ---------------------------------------------------------------------------
// Deterministic value noise used for the baked vertex colours
// ---------------------------------------------------------------------------
const fract = (v) => v - Math.floor(v);

function hash2(x, z) {
  return fract(Math.sin(x * 127.1 + z * 311.7) * 43758.5453123);
}

function valueNoise(x, z) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  const top = a * (1 - u) + b * u;
  const bottom = c * (1 - u) + d * u;
  return top * (1 - v) + bottom * v;
}

function fbm(x, z) {
  return (
    0.55 * valueNoise(x, z) +
    0.28 * valueNoise(x * 2.03 + 11.3, z * 2.03 - 7.7) +
    0.17 * valueNoise(x * 4.07 - 5.1, z * 4.07 + 3.9)
  );
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function smoothstep(edge0, edge1, value) {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Large, soft earth patches (roughly 25-60 m across) plus lightly trodden
// ground around the player spawn and the hunter clearing.
export function dirtMaskAt(x, z) {
  const patches = fbm(x * 0.0105 + 4.2, z * 0.0105 - 2.6);
  let mask = smoothstep(0.58, 0.77, patches) * 0.86;
  mask = Math.max(
    mask,
    0.44 * (1 - smoothstep(5, 17, Math.hypot(x - SPAWN.x, z - SPAWN.z)))
  );
  mask = Math.max(
    mask,
    0.36 * (1 - smoothstep(4, 13, Math.hypot(x - HUNTER_HOME.x, z - HUNTER_HOME.z)))
  );
  return clamp01(mask);
}

// Gentle brightness variation so the field never reads as a flat colour fill.
export function shadeAt(x, z) {
  const broad = fbm(x * 0.032 - 9.4, z * 0.032 + 6.1);
  const fine = valueNoise(x * 0.62 + 1.7, z * 0.62 - 3.3);
  return 0.9 + 0.12 * broad + 0.1 * fine;
}

// Secondary tone used to break up the grass green.
export function grassToneAt(x, z) {
  return fbm(x * 0.045 + 2.5, z * 0.045 + 8.9);
}

export function dirtToneAt(x, z) {
  return fbm(x * 0.07 - 13.1, z * 0.07 + 4.4);
}
