import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  MAP_SIZE,
  WATER_LEVEL,
  LAKE,
  HILL,
  PATROL,
  heightAt,
  slopeAt,
  normalYAt,
  lakeDistanceAt,
  trailDistanceAt,
  smoothstep,
} from "./terrain.js";

// ---------------------------------------------------------------------------
// Deterministic helpers
// ---------------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(0x51f2a7c3);
const rand = (min, max) => min + (max - min) * rng();
const pick = (values) => values[Math.floor(rng() * values.length) % values.length];
const fract = (v) => v - Math.floor(v);
const hash2 = (x, z) => fract(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453);

function makeMatrix(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz)
  );
}

function hillDistanceAt(x, z) {
  return Math.hypot((x - HILL.x) / HILL.rx, (z - HILL.z) / HILL.rz);
}

// Every part is converted to a non-indexed geometry with position/normal/color,
// so hundreds of trees and rocks collapse into a handful of draw calls.
function bakePart(source, matrix, hex, shade = 1, preserveColor = false) {
  let g = source.index ? source.toNonIndexed() : source.clone();
  g.applyMatrix4(matrix);
  if (g.getAttribute("uv")) g.deleteAttribute("uv");
  if (g.getAttribute("uv1")) g.deleteAttribute("uv1");
  if (g.getAttribute("uv2")) g.deleteAttribute("uv2");
  if (!(preserveColor && g.getAttribute("color"))) {
    let c = new THREE.Color(hex).multiplyScalar(shade);
    const count = g.getAttribute("position").count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  g.computeVertexNormals();
  return g;
}

function buildMerged(parts, material, name, options = {}) {
  if (parts.length === 0) return null;
  const geometry = mergeGeometries(parts, false);
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = options.castShadow !== false;
  mesh.receiveShadow = options.receiveShadow !== false;
  mesh.userData.collision = options.collision !== false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

// ---------------------------------------------------------------------------
// Scene and environment root
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.name = "野性猎场";
scene.background = new THREE.Color(0x9aa9b3);
scene.fog = new THREE.Fog(0x9aa9b3, 145, 390);
scene.userData.mapSize = MAP_SIZE;
scene.userData.waterLevel = WATER_LEVEL;

const envRoot = new THREE.Group();
envRoot.name = "野性猎场环境";
scene.add(envRoot);

// ---------------------------------------------------------------------------
// Terrain heightfield with baked vertex colours
// ---------------------------------------------------------------------------
const TERRAIN_SEGMENTS = 200;
const terrainGeometry = new THREE.PlaneGeometry(
  MAP_SIZE,
  MAP_SIZE,
  TERRAIN_SEGMENTS,
  TERRAIN_SEGMENTS
);
terrainGeometry.rotateX(-Math.PI / 2);

const positions = terrainGeometry.getAttribute("position");
const terrainColors = new Float32Array(positions.count * 3);
const MEADOW_COLOR = new THREE.Color(0x617c48);
const MEADOW_DARK = new THREE.Color(0x4f683c);
const FOREST_COLOR = new THREE.Color(0x3c5031);
const FOREST_DARK = new THREE.Color(0x31432a);
const ROCK_LIGHT = new THREE.Color(0x867d6c);
const ROCK_DARK = new THREE.Color(0x6a6254);
const ROCK_MOSS = new THREE.Color(0x55614a);
const SHORE_COLOR = new THREE.Color(0x756c57);
const BED_COLOR = new THREE.Color(0x3c4a40);
const TRAIL_COLOR = new THREE.Color(0x6c5f46);

const scratch = new THREE.Color();
const scratchB = new THREE.Color();

for (let i = 0; i < positions.count; i += 1) {
  const x = positions.getX(i);
  const z = positions.getZ(i);
  const y = heightAt(x, z);
  positions.setY(i, y);

  const dMeadow = Math.hypot(x, z);
  const dLake = lakeDistanceAt(x, z);
  const hd = hillDistanceAt(x, z);
  const slope = slopeAt(x, z, 0.75);
  const noise = hash2(x * 0.7, z * 0.7);
  const patch =
    0.5 +
    0.5 * Math.sin(x * 0.19 + z * 0.13) * Math.cos(z * 0.17 - x * 0.11);
  const meadowBlend = 1 - smoothstep(29, 47, dMeadow);

  scratch.copy(FOREST_COLOR).lerp(FOREST_DARK, 0.35 + noise * 0.45);
  scratchB.copy(MEADOW_COLOR).lerp(MEADOW_DARK, 0.25 + patch * 0.6);
  scratch.lerp(scratchB, meadowBlend);

  // Exposed rock: steep slopes and the high, dry crown of the north-east hill.
  const slopeRock = smoothstep(0.55, 0.9, slope);
  const hillRock =
    (1 - smoothstep(0.24, 0.92, hd)) * smoothstep(4.5, 11.0, y) * 0.9;
  const rockBlend = Math.min(1, Math.max(slopeRock, hillRock));
  if (rockBlend > 0.001) {
    scratchB.copy(ROCK_DARK).lerp(ROCK_LIGHT, 0.25 + noise * 0.7);
    if (slope < 0.58 && y < 11) scratchB.lerp(ROCK_MOSS, 0.28);
    scratch.lerp(scratchB, rockBlend);
  }

  // Shoreline: wet gravel immediately around the water, darker lake bed below.
  if (dLake < 27) {
    const shore = 1 - smoothstep(20.2, 26.5, dLake);
    scratchB.copy(SHORE_COLOR).multiplyScalar(0.9 + noise * 0.22);
    scratch.lerp(scratchB, shore * 0.82);
    if (y < WATER_LEVEL + 0.02) {
      const underwater = 1 - smoothstep(WATER_LEVEL - 0.55, WATER_LEVEL + 0.02, y);
      scratch.lerp(BED_COLOR, underwater * 0.85);
    }
  }

  // A barely-there trodden trace makes the meadow-to-forest route readable.
  const trail = trailDistanceAt(x, z);
  if (trail < 4.2 && y > WATER_LEVEL + 0.3) {
    const trailBlend = (1 - smoothstep(1.1, 3.6, trail)) * 0.55;
    scratchB.copy(TRAIL_COLOR).multiplyScalar(0.9 + noise * 0.2);
    scratch.lerp(scratchB, trailBlend);
  }

  const shade = 0.92 + noise * 0.16;
  terrainColors[i * 3] = scratch.r * shade;
  terrainColors[i * 3 + 1] = scratch.g * shade;
  terrainColors[i * 3 + 2] = scratch.b * shade;
}

terrainGeometry.setAttribute(
  "color",
  new THREE.BufferAttribute(terrainColors, 3)
);
terrainGeometry.computeVertexNormals();
terrainGeometry.computeBoundingSphere();

const terrainMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.98,
  metalness: 0,
  dithering: true,
});
const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
terrain.name = "terrain";
terrain.receiveShadow = true;
terrain.castShadow = false;
terrain.matrixAutoUpdate = false;
terrain.updateMatrix();
envRoot.add(terrain);

// ---------------------------------------------------------------------------
// Water: two static discs, no collision, shoreline hidden under the bank
// ---------------------------------------------------------------------------
const waterRoot = new THREE.Group();
waterRoot.name = "water";
envRoot.add(waterRoot);

function makeWaterDisc(radius, hexA, hexB, opacity, name, renderOrder) {
  const geo = new THREE.CircleGeometry(radius, 96);
  geo.rotateX(-Math.PI / 2);
  const p = geo.getAttribute("position");
  const colors = new Float32Array(p.count * 3);
  const ca = new THREE.Color(hexA);
  const cb = new THREE.Color(hexB);
  for (let i = 0; i < p.count; i += 1) {
    const d = Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / radius);
    scratch.copy(ca).lerp(cb, Math.pow(d, 1.6));
    colors[i * 3] = scratch.r;
    colors[i * 3 + 1] = scratch.g;
    colors[i * 3 + 2] = scratch.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity,
    roughness: 0.58,
    metalness: 0.01,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(LAKE.x, WATER_LEVEL, LAKE.z);
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  mesh.userData.collision = false;
  mesh.renderOrder = renderOrder;
  return mesh;
}

const deepWater = makeWaterDisc(16.2, 0x33525c, 0x2b4750, 0.88, "lake-deep", 2);
const shallowWater = makeWaterDisc(
  20.45,
  0x527476,
  0x416365,
  0.44,
  "lake-shallows",
  3
);
waterRoot.add(shallowWater, deepWater);

// ---------------------------------------------------------------------------
// Shared low-poly vegetation and rock sources
// ---------------------------------------------------------------------------
const trunkSource = new THREE.CylinderGeometry(0.22, 0.34, 1, 7, 1, false);
trunkSource.translate(0, 0.5, 0);
const logSource = new THREE.CylinderGeometry(0.34, 0.42, 1, 7, 1, false);
const coneSource = new THREE.ConeGeometry(1, 1, 8, 1, false);
coneSource.translate(0, 0.5, 0);
const blobSource = new THREE.IcosahedronGeometry(1, 1);
const rockSource = new THREE.IcosahedronGeometry(1, 1);

const trunkParts = [];
const foliageParts = [];
const shrubParts = [];
const rockParts = [];
const pebbleParts = [];
const grassParts = [];
const flowerParts = [];

const TRUNK_COLORS = [0x574735, 0x4b3d2e, 0x62513c, 0x45382b];
const CONIFER_COLORS = [0x34522f, 0x3b5c36, 0x2e4a2b, 0x426338];
const BROADLEAF_COLORS = [0x486737, 0x537641, 0x3f5c31, 0x5c7d47];
const SHRUB_COLORS = [0x455f37, 0x52703f, 0x3b5330];
const ROCK_COLORS = [0x6f6759, 0x7b7365, 0x5f584e, 0x746b5b, 0x686155];

function makeRockGeometry() {
  let g = rockSource.index ? rockSource.toNonIndexed() : rockSource.clone();
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n =
      1 +
      0.26 * Math.sin(x * 4.1 + y * 2.7 + z * 3.3) +
      0.16 * Math.cos(x * 7.3 - z * 5.1);
    p.setXYZ(i, x * n, y * (0.86 + 0.2 * Math.sin(z * 3.1 + x * 2.2)), z * n);
  }
  return g;
}

function addConifer(x, z, scale) {
  const ground = heightAt(x, z) - 0.18;
  const height = rand(6.0, 9.0) * scale;
  const radius = rand(0.95, 1.32) * scale;
  const trunkShade = rand(0.82, 1.12);
  trunkParts.push(
    bakePart(
      trunkSource,
      makeMatrix(x, ground, z, 0, rand(0, Math.PI * 2), 0, radius, height, radius),
      pick(TRUNK_COLORS),
      trunkShade
    )
  );

  const crownBase = ground + height * rand(0.5, 0.58);
  const tiers = 3;
  let tierBase = crownBase;
  let tierRadius = rand(2.3, 3.15) * scale;
  let tierHeight = rand(3.9, 5.0) * scale;
  const color = pick(CONIFER_COLORS);
  for (let t = 0; t < tiers; t += 1) {
    foliageParts.push(
      bakePart(
        coneSource,
        makeMatrix(
          x,
          tierBase,
          z,
          0,
          rand(0, Math.PI * 2),
          0,
          tierRadius,
          tierHeight,
          tierRadius
        ),
        color,
        rand(0.86, 1.14)
      )
    );
    tierBase += tierHeight * 0.52;
    tierRadius *= 0.7;
    tierHeight *= 0.78;
  }
}

function addBroadleaf(x, z, scale) {
  const ground = heightAt(x, z) - 0.18;
  const height = rand(4.6, 6.4) * scale;
  const radius = rand(0.95, 1.3) * scale;
  trunkParts.push(
    bakePart(
      trunkSource,
      makeMatrix(x, ground, z, 0, rand(0, Math.PI * 2), 0, radius, height, radius),
      pick(TRUNK_COLORS),
      rand(0.82, 1.12)
    )
  );

  const color = pick(BROADLEAF_COLORS);
  const blobs = 3;
  for (let b = 0; b < blobs; b += 1) {
    const aa = rand(0, Math.PI * 2);
    const rr = b === 0 ? 0 : rand(0.7, 1.7) * scale;
    const bx = x + Math.cos(aa) * rr;
    const bz = z + Math.sin(aa) * rr;
    const by = ground + height + rand(-0.25, 0.9) * scale;
    const br = rand(1.75, 2.65) * scale;
    foliageParts.push(
      bakePart(
        blobSource,
        makeMatrix(bx, by, bz, rand(-0.3, 0.3), rand(0, Math.PI), rand(-0.3, 0.3), br, br * rand(0.8, 1.0), br),
        color,
        rand(0.86, 1.14)
      )
    );
  }
}

function addShrub(x, z, scale) {
  const ground = heightAt(x, z) - 0.08;
  const color = pick(SHRUB_COLORS);
  const blobs = 2 + Math.floor(rng() * 2);
  for (let b = 0; b < blobs; b += 1) {
    const bx = x + rand(-0.35, 0.35);
    const bz = z + rand(-0.35, 0.35);
    const br = rand(0.5, 0.9) * scale;
    shrubParts.push(
      bakePart(
        blobSource,
        makeMatrix(bx, ground + br * 0.5, bz, 0, rand(0, Math.PI), 0, br, br * 0.72, br),
        color,
        rand(0.85, 1.15)
      )
    );
  }
}

function addRock(x, z, size, flatness = 1) {
  const ground = heightAt(x, z);
  const geometry = makeRockGeometry();
  const color = pick(ROCK_COLORS);
  const y = ground - size * 0.42 * flatness;
  rockParts.push(
    bakePart(
      geometry,
      makeMatrix(
        x,
        y,
        z,
        rand(-0.28, 0.28),
        rand(0, Math.PI * 2),
        rand(-0.22, 0.22),
        size * rand(0.85, 1.35),
        size * rand(0.65, 1.05) * flatness,
        size * rand(0.85, 1.35)
      ),
      color,
      rand(0.84, 1.16)
    )
  );
}

function addPebble(x, z, size) {
  const ground = heightAt(x, z);
  pebbleParts.push(
    bakePart(
      makeRockGeometry(),
      makeMatrix(
        x,
        ground - size * 0.25,
        z,
        rand(-0.2, 0.2),
        rand(0, Math.PI * 2),
        0,
        size * rand(0.8, 1.4),
        size * rand(0.5, 0.9),
        size * rand(0.8, 1.4)
      ),
      pick([0x746d5d, 0x817968, 0x686254]),
      rand(0.9, 1.1)
    )
  );
}

// ---------------------------------------------------------------------------
// Tree placement
// ---------------------------------------------------------------------------
function treeAllowed(x, z) {
  if (Math.abs(x) > 87 || Math.abs(z) > 87) return false;
  const dOrigin = Math.hypot(x, z);
  if (dOrigin < 33) return false;
  if (lakeDistanceAt(x, z) < 27) return false;
  if (Math.hypot(x - PATROL.x, z - PATROL.z) < 12.2) return false;
  if (trailDistanceAt(x, z) < 2.8) return false;
  const h = heightAt(x, z);
  if (h < WATER_LEVEL + 0.35) return false;
  if (normalYAt(x, z) < 0.7) return false;
  const hd = hillDistanceAt(x, z);
  if (hd < 0.4 && h > 8.5) return false;
  return true;
}

const TREE_SPACING = 6.2;
for (let gx = -88; gx <= 88; gx += TREE_SPACING) {
  for (let gz = -88; gz <= 88; gz += TREE_SPACING) {
    const x = gx + rand(-1.2, 1.2);
    const z = gz + rand(-1.2, 1.2);
    if (!treeAllowed(x, z)) continue;

    const r = Math.hypot(x, z);
    let probability = 0;
    if (z > 16 && z < 76 && x > -84 && x < 86) probability = 0.85;
    if (r > 64) probability = Math.max(probability, 0.92);
    if (probability === 0) {
      const west = x < -26 && z > -30 && z < 45;
      const east = x > 26 && z < 20;
      const south = z < -18;
      if (west) probability = 0.34;
      if (east) probability = 0.2;
      if (south) probability = 0.25;
    }
    if (rng() > probability) continue;

    const scale = rand(0.82, 1.22);
    const coniferChance = z > 18 ? 0.72 : 0.46;
    if (rng() < coniferChance) {
      addConifer(x, z, scale);
    } else {
      addBroadleaf(x, z, scale);
    }
  }
}

// A handful of fallen logs adds forest structure without blocking main routes.
const LOG_SPOTS = [
  [-24, 38],
  [22, 32],
  [-42, 48],
  [58, 30],
  [-16, -28],
  [36, -36],
  [-52, -8],
];
for (const [x, z] of LOG_SPOTS) {
  if (!treeAllowed(x + 3, z + 3)) continue;
  const y = heightAt(x, z) + 0.28;
  trunkParts.push(
    bakePart(
      logSource,
      makeMatrix(x, y, z, 0, rand(0, Math.PI * 2), Math.PI / 2, 0.85, rand(3.5, 5.6), 0.85),
      0x51422f,
      rand(0.9, 1.1)
    )
  );
}

// ---------------------------------------------------------------------------
// Shrubs, grass and flowers
// ---------------------------------------------------------------------------
const SHRUB_SPACING = 5.4;
for (let gx = -84; gx <= 84; gx += SHRUB_SPACING) {
  for (let gz = -84; gz <= 84; gz += SHRUB_SPACING) {
    const x = gx + rand(-1.8, 1.8);
    const z = gz + rand(-1.8, 1.8);
    if (Math.hypot(x, z) < 32) continue;
    if (lakeDistanceAt(x, z) < 23.5) continue;
    if (Math.hypot(x - PATROL.x, z - PATROL.z) < 10.5) continue;
    if (trailDistanceAt(x, z) < 2.2) continue;
    if (heightAt(x, z) < WATER_LEVEL + 0.3) continue;
    if (normalYAt(x, z) < 0.72) continue;
    const r = Math.hypot(x, z);
    let probability = r > 62 ? 0.2 : z > 16 ? 0.3 : 0.16;
    if (hillDistanceAt(x, z) < 0.5 && heightAt(x, z) > 9) probability = 0.05;
    if (rng() > probability) continue;
    addShrub(x, z, rand(0.8, 1.35));
  }
}

function makeGrassTuft() {
  const positions = [];
  const colors = [];
  const blades = 5 + Math.floor(rng() * 3);
  const baseColor = new THREE.Color(pick([0x4f6b3a, 0x5a7843, 0x446033, 0x627d47]));
  for (let b = 0; b < blades; b += 1) {
    const angle = rand(0, Math.PI * 2);
    const lean = rand(0.12, 0.32);
    const width = rand(0.035, 0.06);
    const height = rand(0.22, 0.48);
    const dirX = Math.cos(angle);
    const dirZ = Math.sin(angle);
    const sideX = -dirZ * width;
    const sideZ = dirX * width;
    positions.push(
      sideX, 0, sideZ,
      -sideX, 0, -sideZ,
      dirX * lean, height, dirZ * lean
    );
    const shade = rand(0.8, 1.15);
    for (let v = 0; v < 3; v += 1) {
      colors.push(baseColor.r * shade, baseColor.g * shade, baseColor.b * shade);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

for (let i = 0; i < 1500; i += 1) {
  const angle = rand(0, Math.PI * 2);
  const radius = Math.sqrt(rng()) * 54;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  if (lakeDistanceAt(x, z) < 21.5) continue;
  if (heightAt(x, z) < WATER_LEVEL + 0.15) continue;
  if (slopeAt(x, z) > 1.0) continue;
  if (trailDistanceAt(x, z) < 0.9) continue;
  if (hillDistanceAt(x, z) < 0.5 && heightAt(x, z) > 10) continue;
  const s = rand(0.8, 1.45);
  grassParts.push(
    bakePart(
      makeGrassTuft(),
      makeMatrix(x, heightAt(x, z), z, 0, rand(0, Math.PI * 2), 0, s, s, s),
      0xffffff,
      1,
      true
    )
  );
}

for (let i = 0; i < 260; i += 1) {
  const angle = rand(0, Math.PI * 2);
  const radius = Math.sqrt(rng()) * 44;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  if (lakeDistanceAt(x, z) < 21.5) continue;
  if (heightAt(x, z) < WATER_LEVEL + 0.25) continue;
  if (trailDistanceAt(x, z) < 1.4) continue;
  if (slopeAt(x, z) > 0.75) continue;
  const size = rand(0.045, 0.085);
  flowerParts.push(
    bakePart(
      new THREE.OctahedronGeometry(1, 0),
      makeMatrix(
        x,
        heightAt(x, z) + rand(0.16, 0.3),
        z,
        0,
        rand(0, Math.PI),
        0,
        size,
        size * 0.6,
        size
      ),
      pick([0xe9e3c8, 0xe4d06a, 0xd7dce0]),
      rand(0.9, 1.1)
    )
  );
}

// ---------------------------------------------------------------------------
// Rock placement: north-east hill bands, boundary clusters and shore pebbles
// ---------------------------------------------------------------------------
const HILL_ROCK_ANCHORS = [
  [30, 45],
  [42, 48],
  [52, 55],
  [56, 66],
  [40, 70],
  [28, 60],
  [62, 46],
  [72, 62],
];
for (const [ax, az] of HILL_ROCK_ANCHORS) {
  const count = 4 + Math.floor(rng() * 4);
  for (let i = 0; i < count; i += 1) {
    const x = ax + rand(-6.5, 6.5);
    const z = az + rand(-6.5, 6.5);
    const h = heightAt(x, z);
    if (h < 1.4) continue;
    if (Math.hypot(x, z) < 34) continue;
    if (Math.hypot(x - PATROL.x, z - PATROL.z) < 12) continue;
    if (trailDistanceAt(x, z) < 3.2) continue;
    const size = rand(0.9, 3.1);
    addRock(x, z, size, rand(0.8, 1.25));
  }
}

const OUTER_ROCK_SPOTS = [
  [66, -18],
  [74, 8],
  [58, -52],
  [30, -66],
  [-4, -70],
  [-38, -58],
  [-66, -40],
  [-72, -6],
  [-68, 30],
  [-58, 58],
  [-30, 72],
  [12, 78],
  [78, 34],
  [80, -34],
];
for (const [sx, sz] of OUTER_ROCK_SPOTS) {
  const count = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i += 1) {
    const x = sx + rand(-4.5, 4.5);
    const z = sz + rand(-4.5, 4.5);
    if (Math.hypot(x, z) < 36) continue;
    if (lakeDistanceAt(x, z) < 24) continue;
    if (Math.hypot(x - PATROL.x, z - PATROL.z) < 12) continue;
    if (trailDistanceAt(x, z) < 3) continue;
    if (normalYAt(x, z) < 0.5) continue;
    addRock(x, z, rand(1.0, 3.2), rand(0.8, 1.2));
  }
}

// Scattered small boulders keep the open east/south woodland from feeling empty.
for (let i = 0; i < 34; i += 1) {
  const angle = rand(0, Math.PI * 2);
  const radius = rand(38, 70);
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  if (lakeDistanceAt(x, z) < 26) continue;
  if (Math.hypot(x - PATROL.x, z - PATROL.z) < 13) continue;
  if (z > 18 && randomBoolean(0.55)) continue;
  if (trailDistanceAt(x, z) < 2.6) continue;
  addRock(x, z, rand(0.55, 1.5), rand(0.8, 1.15));
}

function randomBoolean(p) {
  return rng() < p;
}

// Pebbles and wet gravel along the lake rim (decorative, no collision).
for (let i = 0; i < 120; i += 1) {
  const angle = rand(0, Math.PI * 2);
  const radius = rand(20.2, 24.2);
  const x = LAKE.x + Math.cos(angle) * radius;
  const z = LAKE.z + Math.sin(angle) * radius;
  addPebble(x, z, rand(0.18, 0.62));
}

// ---------------------------------------------------------------------------
// Merge and add environment meshes
// ---------------------------------------------------------------------------
const trunkMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.96,
  metalness: 0,
});
const foliageMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.9,
  metalness: 0,
  flatShading: true,
});
const rockMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.94,
  metalness: 0,
  flatShading: true,
});
const grassMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.92,
  metalness: 0,
  side: THREE.DoubleSide,
});
const flowerMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.8,
  metalness: 0,
});

const trunksMesh = buildMerged(trunkParts, trunkMaterial, "tree-trunks", {
  collision: true,
});
const foliageMesh = buildMerged(foliageParts, foliageMaterial, "tree-canopy", {
  collision: false,
});
const shrubsMesh = buildMerged(shrubParts, foliageMaterial, "shrubs", {
  collision: false,
});
const rocksMesh = buildMerged(rockParts, rockMaterial, "rock-formations", {
  collision: true,
});
const pebblesMesh = buildMerged(pebbleParts, rockMaterial, "shore-pebbles", {
  collision: false,
});
const grassMesh = buildMerged(grassParts, grassMaterial, "grass-tufts", {
  collision: false,
  castShadow: false,
});
const flowersMesh = buildMerged(flowerParts, flowerMaterial, "wildflowers", {
  collision: false,
  castShadow: false,
});

if (trunksMesh) envRoot.add(trunksMesh);
if (foliageMesh) envRoot.add(foliageMesh);
if (shrubsMesh) envRoot.add(shrubsMesh);
if (rocksMesh) envRoot.add(rocksMesh);
if (pebblesMesh) envRoot.add(pebblesMesh);
if (grassMesh) envRoot.add(grassMesh);
if (flowersMesh) envRoot.add(flowersMesh);

// ---------------------------------------------------------------------------
// Overcast, cold forest lighting
// ---------------------------------------------------------------------------
const hemisphere = new THREE.HemisphereLight(0xcbd9e3, 0x465238, 1.9);
hemisphere.name = "overcast-hemisphere";
scene.add(hemisphere);

const keyLight = new THREE.DirectionalLight(0xeef4f8, 1.35);
keyLight.name = "overcast-key";
keyLight.position.set(72, 96, 44);
keyLight.target.position.set(0, 0, 0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -105;
keyLight.shadow.camera.right = 105;
keyLight.shadow.camera.top = 105;
keyLight.shadow.camera.bottom = -105;
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 320;
keyLight.shadow.bias = -0.0006;
keyLight.shadow.normalBias = 0.35;
keyLight.shadow.radius = 3;
scene.add(keyLight, keyLight.target);

const fillLight = new THREE.DirectionalLight(0xb4c6d2, 0.55);
fillLight.name = "cool-fill";
fillLight.position.set(-80, 45, -60);
scene.add(fillLight);

// ---------------------------------------------------------------------------
// Camera and export contract
// ---------------------------------------------------------------------------
const camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.5, 600);
camera.name = "scene-camera";
camera.position.set(58, 76, -86);
camera.lookAt(-6, 1, 10);

const renderSettings = {
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.08,
  outputColorSpace: THREE.SRGBColorSpace,
  shadowMap: true,
};

window.__gddExport = {
  scene,
  camera,
  modules: [],
  renderSettings,
};
