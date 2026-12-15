// Pure terrain math shared by the scene builder and verification scripts.
// World units are meters, +Y is up, the map is 180 x 180 centered on the origin.

export const MAP_SIZE = 180;
export const WATER_LEVEL = -0.32;
export const LAKE = { x: -45, z: 5, radius: 20.2 };
export const HILL = { x: 44, z: 54, rx: 40, rz: 32, height: 24 };
export const PATROL = { x: 0, z: 55 };

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function smoothstep(edge0, edge1, value) {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function rolling(x, z) {
  return (
    0.52 * Math.sin(x * 0.052) * Math.cos(z * 0.047) +
    0.3 * Math.sin(x * 0.11 + z * 0.073 + 1.7) +
    0.16 * Math.cos(x * 0.19 - z * 0.14)
  );
}

function rawHeight(x, z) {
  const meadowDistance = Math.hypot(x, z);
  const lakeDistance = Math.hypot(x - LAKE.x, z - LAKE.z);

  // The central meadow is truly flat (y = 0) inside a ~57 m circle, then blends
  // smoothly into the surrounding forest floor.
  const meadowFlat = 1 - smoothstep(28, 38, meadowDistance);
  const lakeDamp = 1 - smoothstep(15, 34, lakeDistance);
  let h = rolling(x, z) * (1 - meadowFlat) * (1 - 0.82 * lakeDamp);

  // Lake basin: flat-ish deep bottom, then a bank that rises above the water
  // plane just before the 19.5 m water disc ends, keeping a natural shoreline.
  const bank = smoothstep(16, 21.5, lakeDistance);
  const bed = -2.05 + 2.35 * bank;
  h += bed * (1 - smoothstep(21.5, 29, lakeDistance));

  // North-east rocky hill, a smooth heightfield with no vertical faces.
  const hx = (x - HILL.x) / HILL.rx;
  const hz = (z - HILL.z) / HILL.rz;
  const hillDistance = Math.hypot(hx, hz);
  const hillMask = 1 - smoothstep(0.1, 1.0, hillDistance);
  let hill =
    HILL.height * Math.pow(hillMask, 1.45) +
    0.55 * hillMask * Math.sin(hillDistance * 9.0 + x * 0.05);

  // A broad saddle on the south-west flank keeps the hill crossable on foot:
  // the slope there is noticeably gentler while the north-east face stays rocky.
  const hillAngle = Math.atan2(z - HILL.z, x - HILL.x);
  const saddleDelta = Math.atan2(
    Math.sin(hillAngle + 2.35),
    Math.cos(hillAngle + 2.35)
  );
  const saddle =
    Math.exp(-(saddleDelta * saddleDelta) / 0.605) *
    smoothstep(0.18, 0.62, hillDistance);
  hill *= 1 - 0.36 * saddle;
  h += hill;

  // Outer ridge ring: the visual border of the ~70 m territory.
  const radius = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const ridge = smoothstep(68, 88, radius);
  h +=
    ridge *
    (11.0 +
      4.0 * Math.sin(theta * 3 + 0.9) +
      2.2 * Math.cos(theta * 5 - 1.2) +
      1.6 * Math.sin(theta * 7 + 2.1));

  // Raise the square map edges so the 180 m tile reads as a closed valley
  // instead of an abrupt cut-off.
  const edge = smoothstep(80, 90, Math.max(Math.abs(x), Math.abs(z)));
  h += edge * (5.5 + 2.0 * Math.sin(x * 0.08 + z * 0.06));

  // Gentle forest-floor roughness, kept away from the meadow and lake bed.
  h +=
    (1 - meadowFlat) *
    (1 - lakeDamp) *
    0.28 *
    Math.sin(x * 0.29 + z * 0.17) *
    Math.cos(z * 0.21 - x * 0.13);

  return h;
}

// The hunter patrols around (0, 55); flatten a small clearing there so the
// spawn/patrol point is unambiguously walkable and free of steps.
const PATROL_BASE_HEIGHT = rawHeight(PATROL.x, PATROL.z);

export function heightAt(x, z) {
  let h = rawHeight(x, z);
  const d = Math.hypot(x - PATROL.x, z - PATROL.z);
  const blend = 1 - smoothstep(6.5, 11.5, d);
  h = h * (1 - blend) + PATROL_BASE_HEIGHT * blend;
  return h;
}

export function slopeAt(x, z, epsilon = 0.9) {
  const dx = (heightAt(x + epsilon, z) - heightAt(x - epsilon, z)) / (2 * epsilon);
  const dz = (heightAt(x, z + epsilon) - heightAt(x, z - epsilon)) / (2 * epsilon);
  return Math.hypot(dx, dz);
}

export function normalYAt(x, z, epsilon = 0.9) {
  const s = slopeAt(x, z, epsilon);
  return 1 / Math.sqrt(1 + s * s);
}

export function lakeDistanceAt(x, z) {
  return Math.hypot(x - LAKE.x, z - LAKE.z);
}

export function distanceToPolyline(x, z, points) {
  let best = Infinity;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const wx = x - ax;
    const wz = z - az;
    const len2 = vx * vx + vz * vz;
    const t = len2 === 0 ? 0 : clamp01((wx * vx + wz * vz) / len2);
    const px = ax + vx * t;
    const pz = az + vz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) best = d;
  }
  return best;
}

// Two faint walking traces help read the routes without becoming geometry.
export const TRAILS = [
  [
    [-9, -2],
    [-3, 12],
    [-1, 28],
    [0, 44],
    [0, 57],
    [7, 68],
  ],
  [
    [-11, 1],
    [-20, 3],
    [-27, 5],
  ],
];

export function trailDistanceAt(x, z) {
  return Math.min(...TRAILS.map((line) => distanceToPolyline(x, z, line)));
}
