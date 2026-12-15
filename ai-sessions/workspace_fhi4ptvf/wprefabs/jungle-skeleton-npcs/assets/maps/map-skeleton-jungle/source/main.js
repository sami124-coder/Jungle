import * as THREE from "three";

/* ============================================================
 * 蓝花骷髅丛林 —— 静态场景（纯静态网格，无实例化 / 点精灵）
 * 中央平坦林间空地（半径 14m，y=0），四周蓝花山坡，
 * 右侧巨树、右中木屋、右前水晶岩，左侧与后方苔藓岩拱。
 * ============================================================ */

const TAU = Math.PI * 2;

/* ---------------- 确定性噪声 ---------------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function vnoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x, y) {
  let v = 0;
  let amp = 0.55;
  let f = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * (vnoise(x * f, y * f) * 2 - 1);
    amp *= 0.5;
    f *= 2.03;
  }
  return v;
}

function clamp(v, a, b) {
  return Math.min(b, Math.max(a, v));
}

/* ---------------- 地形高度场 ---------------- */
const INNER_FLAT = 14.0; // 完全水平范围（空地半径）

function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  if (r <= INNER_FLAT) return 0;
  const t = clamp((r - INNER_FLAT) / 14, 0, 1);
  const s = t * t * (3 - 2 * t);
  let h = 2.7 * s;
  if (r > 30) {
    const u = clamp((r - 30) / 34, 0, 1);
    h += 8.0 * u * u;
  }
  // 视觉左侧（+X，见相机朝向）山坡更高，呼应参考图左侧蓝花坡
  h += 2.0 * s * clamp(x / Math.max(r, 1) + 0.25, 0, 1);
  h += fbm(x * 0.055, z * 0.055) * 1.85 * s;
  if (r > 16) {
    h += fbm(x * 0.21 + 5.3, z * 0.21 - 2.1) * 0.18 * clamp((r - 16) / 8, 0, 1);
  }
  return h;
}

/* ---------------- 场景 / 相机 ---------------- */
const scene = new THREE.Scene();
const SKY = 0xd2e2ef;
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 52, 150);

const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 500);
camera.position.set(0, 2.1, -15.5);
camera.lookAt(0, 1.35, 6.5);

/* ---------------- 光照 ---------------- */
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x51603f, 1.5));
const sun = new THREE.DirectionalLight(0xfff4e2, 2.6);
sun.position.set(26, 36, -10);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xb2cde9, 0.7);
fill.position.set(-24, 14, 28);
scene.add(fill);
scene.add(new THREE.AmbientLight(0x8a9dab, 0.5));

/* ---------------- 合并静态网格工具 ----------------
 * 把同一几何体的多次摆放烘焙为单个 BufferGeometry，
 * 支持逐顶点颜色；不使用 InstancedMesh，保证环境导出稳定。
 */
function buildMergedMesh(geometry, items, material) {
  const src = geometry.index ? geometry.toNonIndexed() : geometry;
  const posAttr = src.attributes.position;
  const nrmAttr = src.attributes.normal;
  const vCount = posAttr.count;
  const total = vCount * items.length;

  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);

  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  const col = new THREE.Color();

  let o = 0;
  for (let k = 0; k < items.length; k++) {
    const item = items[k];
    const m = item.matrix;
    nm.getNormalMatrix(m);
    const baseColor = item.color || null;
    for (let i = 0; i < vCount; i++) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(m);
      positions[o * 3] = v.x;
      positions[o * 3 + 1] = v.y;
      positions[o * 3 + 2] = v.z;

      n.fromBufferAttribute(nrmAttr, i).applyMatrix3(nm).normalize();
      normals[o * 3] = n.x;
      normals[o * 3 + 1] = n.y;
      normals[o * 3 + 2] = n.z;

      if (baseColor) {
        colors[o * 3] = baseColor.r;
        colors[o * 3 + 1] = baseColor.g;
        colors[o * 3 + 2] = baseColor.b;
      } else {
        colors[o * 3] = 1;
        colors[o * 3 + 1] = 1;
        colors[o * 3 + 2] = 1;
      }
      o++;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  const mesh = new THREE.Mesh(geo, material);
  mesh.userData.collision = false;
  return mesh;
}

function makeMatrix(x, y, z, sx, sy, sz, ry, rx, rz) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(rx || 0, ry || 0, rz || 0);
  q.setFromEuler(e);
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  return m;
}

/* ---------------- 地形网格 ---------------- */
const groundGeo = new THREE.PlaneGeometry(200, 200, 160, 160);
groundGeo.rotateX(-Math.PI / 2);

{
  const pos = groundGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cA = new THREE.Color(0x323e37);
  const cB = new THREE.Color(0x47543f);
  const cC = new THREE.Color(0x424d40);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const y = terrainHeight(x, z);
    pos.setY(i, y);

    const patch = (fbm(x * 0.34 + 3.1, z * 0.34 - 1.7) + 1) * 0.5;
    tmp.copy(cA).lerp(cB, patch * 0.85);
    // 空地被踩踏过的较亮苔藓泥地
    if (r < 15.5) {
      const worn = 0.42 * (1 - clamp(r / 15.5, 0, 1));
      tmp.lerp(cC, worn + 0.16);
    }
    const dark = clamp((fbm(x * 0.9 - 8, z * 0.9 + 4) + 0.4) * 0.12, 0, 0.12);
    tmp.offsetHSL(0, 0, -dark);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  groundGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  groundGeo.computeVertexNormals();
}

const groundMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.97,
  metalness: 0.0,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.name = "ground";
scene.add(ground);

/* ---------------- 材质 ---------------- */
const rockMat = new THREE.MeshStandardMaterial({
  color: 0x6d6a60,
  roughness: 0.95,
  flatShading: true,
});
const rockDarkMat = new THREE.MeshStandardMaterial({
  color: 0x4c4a43,
  roughness: 0.96,
  flatShading: true,
});
const mossMat = new THREE.MeshStandardMaterial({
  color: 0x55703a,
  roughness: 1.0,
  flatShading: true,
});
const mossLightMat = new THREE.MeshStandardMaterial({
  color: 0x6b8545,
  roughness: 1.0,
  flatShading: true,
});
const barkMat = new THREE.MeshStandardMaterial({
  color: 0x8a7355,
  roughness: 0.92,
  flatShading: true,
  vertexColors: true,
});
const leafMat = new THREE.MeshStandardMaterial({
  color: 0x2f4b30,
  roughness: 0.95,
  flatShading: true,
});
const leafLightMat = new THREE.MeshStandardMaterial({
  color: 0x41643a,
  roughness: 0.95,
  flatShading: true,
});
const flowerMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.62,
  flatShading: true,
  vertexColors: true,
  emissive: 0x1b2a86,
  emissiveIntensity: 0.17,
});
const grassMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.95,
  flatShading: true,
  vertexColors: true,
});
const shardMat = new THREE.MeshStandardMaterial({
  color: 0xd8a428,
  roughness: 0.32,
  metalness: 0.08,
  flatShading: true,
  emissive: 0x5c3f06,
  emissiveIntensity: 0.42,
});
const mossLumpMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 1.0,
  flatShading: true,
  vertexColors: true,
});

/* ---------------- 接触阴影贴片 ---------------- */
const shadowBaseMat = new THREE.MeshBasicMaterial({
  color: 0x1a231c,
  transparent: true,
  opacity: 0.3,
  depthWrite: false,
});
function addContactShadow(x, z, radiusX, radiusZ, opacity) {
  const geo = new THREE.CircleGeometry(1, 24);
  const mesh = new THREE.Mesh(geo, shadowBaseMat.clone());
  mesh.material.opacity = opacity !== undefined ? opacity : 0.3;
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(radiusX, radiusZ, 1);
  mesh.position.set(x, terrainHeight(x, z) + 0.03, z);
  mesh.renderOrder = 2;
  mesh.userData.collision = false;
  scene.add(mesh);
  return mesh;
}

/* ---------------- 蓝色花海（合并静态网格） ---------------- */
{
  const rng = mulberry32(918273);
  const palettes = [
    new THREE.Color(0x5a74f0),
    new THREE.Color(0x7290fa),
    new THREE.Color(0x4a63e2),
    new THREE.Color(0x8f97f8),
    new THREE.Color(0xa7a6f8),
    new THREE.Color(0xc0c0fb),
    new THREE.Color(0xe6ecff),
  ];
  const items = [];
  const clumps = 340;
  for (let c = 0; c < clumps; c++) {
    const angle = rng() * TAU;
    const r = 17.5 + Math.pow(rng(), 0.7) * 30;
    const cx = Math.cos(angle) * r;
    const cz = Math.sin(angle) * r;
    // 视觉左侧（+X）与后方花簇更密（参考图左侧大片蓝花）
    const prefer = clamp(Math.cos(angle) * 0.7 - Math.sin(angle) * 0.35 + 0.62, 0, 1);
    if (rng() > 0.32 + 0.68 * prefer) continue;
    const spread = 1.1 + rng() * 2.6;
    const count = 22 + Math.floor(rng() * 24);
    for (let k = 0; k < count; k++) {
      const a = rng() * TAU;
      const rr = Math.sqrt(rng()) * spread;
      const x = cx + Math.cos(a) * rr;
      const z = cz + Math.sin(a) * rr;
      if (Math.hypot(x, z) < 16) continue;
      const scale = 0.17 + rng() * 0.17;
      const idx = Math.min(palettes.length - 1, Math.floor(rng() * rng() * palettes.length));
      const color = palettes[idx].clone();
      color.offsetHSL(0, 0, (rng() - 0.5) * 0.07);
      items.push({
        matrix: makeMatrix(
          x,
          terrainHeight(x, z) + scale * 0.6,
          z,
          scale,
          scale * 0.85,
          scale,
          rng() * TAU,
          (rng() - 0.5) * 0.5,
          (rng() - 0.5) * 0.5
        ),
        color,
      });
    }
  }
  const flowerGeo = new THREE.OctahedronGeometry(1, 0);
  const flowers = buildMergedMesh(flowerGeo, items, flowerMat);
  flowers.name = "blue-flowers";
  scene.add(flowers);
}

/* ---------------- 苔藓丛（地面细节，合并静态网格） ---------------- */
{
  const rng = mulberry32(606060);
  const items = [];
  const tones = [new THREE.Color(0x3e4d33), new THREE.Color(0x4a5b3a), new THREE.Color(0x36452f), new THREE.Color(0x55673f)];
  for (let i = 0; i < 1500; i++) {
    const a = rng() * TAU;
    const r = 1.5 + Math.pow(rng(), 0.7) * 40;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    // 空地中心区域稀疏，边缘与坡地更密
    if (r < 8 && rng() > 0.35) continue;
    const scale = 0.18 + rng() * 0.34;
    const color = tones[Math.floor(rng() * tones.length)].clone();
    color.offsetHSL(0, 0, (rng() - 0.5) * 0.05);
    items.push({
      matrix: makeMatrix(
        x,
        terrainHeight(x, z) + scale * 0.1,
        z,
        scale,
        scale * 0.28,
        scale * (0.7 + rng() * 0.6),
        rng() * TAU
      ),
      color,
    });
  }
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const mossLumps = buildMergedMesh(geo, items, mossLumpMat);
  mossLumps.name = "moss-patches";
  scene.add(mossLumps);
}

/* ---------------- 碎石（合并静态网格） ---------------- */
{
  const rng = mulberry32(8080);
  const items = [];
  for (let i = 0; i < 150; i++) {
    const a = rng() * TAU;
    const r = 3 + Math.pow(rng(), 0.7) * 36;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const sc = 0.05 + rng() * 0.11;
    const color = new THREE.Color(0x5d6058).offsetHSL(0, 0, (rng() - 0.5) * 0.06);
    items.push({
      matrix: makeMatrix(x, terrainHeight(x, z) + sc * 0.35, z, sc * (0.9 + rng() * 0.6), sc * 0.7, sc, rng() * TAU),
      color,
    });
  }
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const pebbles = buildMergedMesh(geo, items, mossLumpMat);
  pebbles.name = "pebbles";
  scene.add(pebbles);
}

/* ---------------- 草丛集（合并静态网格） ---------------- */
function buildGrassTufts(list) {
  const geo = new THREE.ConeGeometry(0.075, 0.46, 4);
  geo.translate(0, 0.23, 0);
  const items = [];
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    const sc = t.scale;
    items.push({
      matrix: makeMatrix(t.x, t.y, t.z, sc, sc * (0.8 + t.tall * 0.7), sc, t.rot, (t.tiltX || 0), (t.tiltZ || 0)),
      color: t.color,
    });
  }
  return buildMergedMesh(geo, items, grassMat);
}

{
  const rng = mulberry32(424242);
  const list = [];
  const tones = [new THREE.Color(0x4e6b39), new THREE.Color(0x5d7a41), new THREE.Color(0x445f33)];
  for (let i = 0; i < 1000; i++) {
    const a = rng() * TAU;
    const r = 16.5 + Math.pow(rng(), 0.8) * 24;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    list.push({
      x,
      y: terrainHeight(x, z),
      z,
      scale: 0.6 + rng() * 0.9,
      tall: rng(),
      rot: rng() * TAU,
      tiltX: (rng() - 0.5) * 0.35,
      tiltZ: (rng() - 0.5) * 0.35,
      color: tones[Math.floor(rng() * tones.length)].clone(),
    });
  }
  const grass = buildGrassTufts(list);
  grass.name = "grass";
  scene.add(grass);
}

/* ---------------- 岩石 ---------------- */
function displaceRock(geo, seed, amount) {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm(v.x * 0.9 + seed, v.z * 0.9 + v.y * 0.7 - seed);
    const k = 1 + n * amount;
    v.multiplyScalar(k);
    v.y *= 0.82;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function addMossCap(parent, x, y, z, sx, sy, sz, light) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const mesh = new THREE.Mesh(geo, light ? mossLightMat : mossMat);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.y = (Math.abs(x) * 1.7 + Math.abs(z) * 2.3) % TAU;
  mesh.userData.collision = false;
  parent.add(mesh);
  return mesh;
}

function addFlowerDots(parent, center, radius, count, seed) {
  const rng = mulberry32(seed);
  const palettes = [
    new THREE.Color(0x5c74f0),
    new THREE.Color(0x7b83f4),
    new THREE.Color(0x4a63e2),
    new THREE.Color(0xa3a0f4),
  ];
  const items = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU;
    const rr = Math.sqrt(rng()) * radius;
    const h = (rng() - 0.2) * radius * 0.5;
    const sc = 0.12 + rng() * 0.12;
    items.push({
      matrix: makeMatrix(
        center.x + Math.cos(a) * rr,
        center.y + h,
        center.z + Math.sin(a) * rr,
        sc,
        sc * 0.85,
        sc,
        rng() * TAU
      ),
      color: palettes[Math.floor(rng() * palettes.length)],
    });
  }
  const geo = new THREE.OctahedronGeometry(1, 0);
  const mesh = buildMergedMesh(geo, items, flowerMat);
  parent.add(mesh);
  return mesh;
}

function createBoulder(x, z, radius, seed, mossy) {
  const group = new THREE.Group();
  const baseY = terrainHeight(x, z);
  group.position.set(x, baseY, z);

  const geo = displaceRock(new THREE.IcosahedronGeometry(radius, 1), seed, 0.28);
  const rock = new THREE.Mesh(geo, seed % 2 > 0.5 ? rockMat : rockDarkMat);
  rock.position.y = radius * 0.62;
  group.add(rock);

  if (mossy !== false) {
    addMossCap(group, radius * 0.12, radius * 1.18, radius * 0.05, radius * 0.68, radius * 0.28, radius * 0.62, false);
    addMossCap(group, -radius * 0.42, radius * 0.98, -radius * 0.26, radius * 0.36, radius * 0.24, radius * 0.32, true);
    addMossCap(group, radius * 0.46, radius * 0.92, radius * 0.38, radius * 0.3, radius * 0.22, radius * 0.27, true);
    addMossCap(group, radius * 0.1, radius * 1.05, radius * 0.72, radius * 0.24, radius * 0.2, radius * 0.2, false);
    addMossCap(group, -radius * 0.22, radius * 1.1, radius * 0.5, radius * 0.2, radius * 0.16, radius * 0.18, true);
    addFlowerDots(group, new THREE.Vector3(radius * 0.1, radius * 1.42, radius * 0.05), radius * 0.6, 26, seed + 7);
    const rng = mulberry32(seed + 31);
    const tufts = [];
    const tones = [new THREE.Color(0x4e6b39), new THREE.Color(0x5d7a41)];
    for (let i = 0; i < 22; i++) {
      const a = rng() * TAU;
      const rr = Math.sqrt(rng()) * radius * 0.62;
      tufts.push({
        x: Math.cos(a) * rr,
        y: radius * 1.32 - rr * 0.22,
        z: Math.sin(a) * rr,
        scale: 0.7 + rng() * 0.9,
        tall: rng(),
        rot: rng() * TAU,
        color: tones[Math.floor(rng() * tones.length)].clone(),
      });
    }
    const grass = buildGrassTufts(tufts);
    group.add(grass);
  }

  scene.add(group);
  addContactShadow(x, z, radius * 1.15, radius * 1.05, 0.32);
  return group;
}

/* 左侧与后方的岩石 / 苔藓岩拱（相机朝 +Z，视觉左侧为 +X） */
createBoulder(16.4, 4.5, 2.3, 12);
createBoulder(20.5, 11.0, 3.0, 44);
createBoulder(15.5, 18.0, 1.9, 91);
createBoulder(23.0, 19.0, 2.4, 78);

// 远处的岩石露头（视线尽头，增加层次）
createBoulder(-3.5, 26.0, 3.6, 210);
createBoulder(-10.5, 28.5, 2.3, 233);
createBoulder(6.0, 30.0, 2.6, 256);

/* 苔藓岩拱 */
function createArch(x, z, radius, seed, rotY) {
  const group = new THREE.Group();
  const baseY = terrainHeight(x, z);
  group.position.set(x, baseY, z);
  group.rotation.y = rotY !== undefined ? rotY : -0.55;

  const geo = new THREE.TorusGeometry(radius, radius * 0.3, 9, 22, Math.PI);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm(v.x * 0.7 + seed, v.y * 0.7 + v.z * 0.9);
    v.multiplyScalar(1 + n * 0.18);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const arch = new THREE.Mesh(geo, rockMat);
  arch.position.y = radius * 0.34;
  group.add(arch);

  addMossCap(group, 0, radius * 0.34 + radius * 1.28, 0, radius * 0.62, radius * 0.2, radius * 0.5, false);
  addMossCap(group, -radius * 0.95, radius * 0.34 + radius * 0.42, 0, radius * 0.34, radius * 0.22, radius * 0.36, true);
  addMossCap(group, radius * 0.95, radius * 0.34 + radius * 0.42, 0, radius * 0.3, radius * 0.2, radius * 0.32, true);
  addFlowerDots(group, new THREE.Vector3(0, radius * 1.62, 0), radius * 0.45, 30, seed + 13);
  addFlowerDots(group, new THREE.Vector3(-radius * 0.9, radius * 0.68, 0), radius * 0.3, 16, seed + 23);

  scene.add(group);
  addContactShadow(x, z, radius * 1.1, radius * 0.5, 0.25);
  return group;
}
createArch(18.5, 8.5, 3.4, 5.7, 0.28);
createArch(-16.5, 27.0, 2.4, 9.3, -0.4);

/* ---------------- 巨树 ---------------- */
function createGiantTree(x, z, scale, seed) {
  const group = new THREE.Group();
  const baseY = terrainHeight(x, z);
  group.position.set(x, baseY, z);

  const rng = mulberry32(seed);
  const segments = 7;
  const totalH = 15.5 * scale;
  let radius = 2.15 * scale;
  let curY = 0;
  let leanX = 0;
  let leanZ = 0;

  for (let i = 0; i < segments; i++) {
    const h = totalH / segments;
    const rBottom = radius;
    const rTop = radius * 0.86;
    const geo = new THREE.CylinderGeometry(rTop, rBottom, h, 16, 3);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    const colors = new Float32Array(pos.count * 3);
    const barkA = new THREE.Color(0x6f5a41);
    const barkB = new THREE.Color(0xa08a68);
    const tmp = new THREE.Color();
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k);
      const ang = Math.atan2(v.z, v.x);
      const n = fbm(ang * 1.9 + i * 1.7 + seed, v.y * 0.9);
      const ridge = 1 + n * 0.11;
      pos.setXYZ(k, v.x * ridge, v.y, v.z * ridge);
      tmp.copy(barkA).lerp(barkB, clamp((n + 0.45) * 0.9, 0, 1));
      colors[k * 3] = tmp.r;
      colors[k * 3 + 1] = tmp.g;
      colors[k * 3 + 2] = tmp.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, barkMat);
    mesh.position.set(leanX, curY + h / 2, leanZ);
    group.add(mesh);

    curY += h;
    radius = rTop * 0.94;
    leanX += (rng() - 0.5) * 0.16 * scale;
    leanZ += (rng() - 0.5) * 0.16 * scale;
  }

  // 板根
  const rootMat = new THREE.MeshStandardMaterial({ color: 0x6a5640, roughness: 0.94, flatShading: true });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.35;
    const geo = new THREE.ConeGeometry(0.9 * scale, 3.4 * scale, 5);
    const root = new THREE.Mesh(geo, rootMat);
    root.position.set(Math.cos(a) * 1.8 * scale, 0.9 * scale, Math.sin(a) * 1.8 * scale);
    root.rotation.z = Math.cos(a) * 0.95;
    root.rotation.x = -Math.sin(a) * 0.95;
    group.add(root);
  }

  // 树冠（不参与碰撞）
  const canopyY = curY;
  const blobs = 12;
  for (let i = 0; i < blobs; i++) {
    const a = (i / blobs) * TAU + rng() * 0.6;
    const rr = (0.6 + rng() * 2.6) * scale;
    const geo = new THREE.IcosahedronGeometry((2.0 + rng() * 1.6) * scale, 1);
    const mesh = new THREE.Mesh(geo, i % 3 === 0 ? leafLightMat : leafMat);
    mesh.position.set(
      leanX + Math.cos(a) * rr,
      canopyY + (rng() - 0.25) * 3.4 * scale,
      leanZ + Math.sin(a) * rr
    );
    mesh.scale.y = 0.78;
    mesh.userData.collision = false;
    group.add(mesh);
  }
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(3.1 * scale, 1), leafMat);
  crown.position.set(leanX, canopyY + 1.4 * scale, leanZ);
  crown.scale.set(1.15, 0.8, 1.1);
  crown.userData.collision = false;
  group.add(crown);

  scene.add(group);
  addContactShadow(x, z, 3.6 * scale, 3.4 * scale, 0.4);
  return group;
}

createGiantTree(-20.0, 8.0, 1.4, 3);
// 远景小树，增加纵深
createGiantTree(-29, 22, 0.62, 17);
createGiantTree(27, 24, 0.55, 29);

/* ---------------- 木屋 ---------------- */
function createCottage(x, z, rotY) {
  const group = new THREE.Group();
  group.position.set(x, terrainHeight(x, z), z);
  group.rotation.y = rotY;

  const W = 7.4;
  const D = 5.6;
  const baseH = 0.95;
  const wallH = 2.55;
  const roofH = 2.15;
  const overhang = 0.55;
  const roofY = baseH + wallH;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.97, flatShading: true });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 0.92 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 0.86 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x4d5761, roughness: 0.88, flatShading: true });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x33414f, roughness: 0.25, metalness: 0.15 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x5a3f28, roughness: 0.85 });

  function box(w, h, d, px, py, pz, mat) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(px, py, pz);
    group.add(mesh);
    return mesh;
  }

  // 石砌基座
  box(W + 0.35, baseH, D + 0.35, 0, baseH / 2 - 0.1, 0, stoneMat);
  // 基座石块
  const rng = mulberry32(7781);
  for (let i = 0; i < 26; i++) {
    const w = 0.55 + rng() * 0.7;
    const h = 0.28 + rng() * 0.28;
    const face = Math.floor(rng() * 4);
    const t = (rng() - 0.5) * (face < 2 ? W : D) * 0.92;
    const off = (face < 2 ? D : W) / 2 + 0.2;
    if (face === 0) box(w, h, 0.16, t, 0.2 + rng() * (baseH - 0.4), off, stoneMat);
    if (face === 1) box(w, h, 0.16, t, 0.2 + rng() * (baseH - 0.4), -off, stoneMat);
    if (face === 2) box(0.16, h, w, off, 0.2 + rng() * (baseH - 0.4), t, stoneMat);
    if (face === 3) box(0.16, h, w, -off, 0.2 + rng() * (baseH - 0.4), t, stoneMat);
  }

  // 墙体
  box(W, wallH, D, 0, baseH + wallH / 2, 0, plasterMat);

  // 木构架
  const t = 0.17;
  const yTop = baseH + wallH - 0.16;
  const yMid = baseH + wallH * 0.62;
  const yLow = baseH + 0.28;

  for (const zz of [D / 2 + 0.02, -D / 2 - 0.02]) {
    box(W + 0.1, t, 0.12, 0, yTop, zz, beamMat);
    box(W + 0.1, t * 0.8, 0.1, 0, yMid, zz, beamMat);
    box(W + 0.1, t * 0.8, 0.1, 0, yLow, zz, beamMat);
  }
  for (const xx of [W / 2 + 0.02, -W / 2 - 0.02]) {
    box(0.12, t, D + 0.1, xx, yTop, 0, beamMat);
    box(0.1, t * 0.8, D + 0.1, xx, yMid, 0, beamMat);
    box(0.1, t * 0.8, D + 0.1, xx, yLow, 0, beamMat);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(t, wallH, t, sx * (W / 2 - 0.04), baseH + wallH / 2, sz * (D / 2 - 0.04), beamMat);
    }
  }
  for (const xx of [-2.55, -1.35, 1.35, 2.55]) {
    box(t * 0.85, wallH - 0.2, 0.1, xx, baseH + wallH / 2, D / 2 + 0.04, beamMat);
  }
  for (const sx of [-1, 1]) {
    const brace = box(t * 0.8, 1.8, 0.1, sx * 2.55, baseH + 1.65, D / 2 + 0.05, beamMat);
    brace.rotation.z = sx * 0.62;
  }
  for (const sx of [-1, 1]) {
    const brace = box(0.1, 1.7, t * 0.8, sx * (W / 2 + 0.03), baseH + 1.6, -D / 2 + 0.9, beamMat);
    brace.rotation.x = sx * 0.55;
  }

  // 窗户
  function windowAt(px, py, pz, ry) {
    const win = new THREE.Group();
    win.position.set(px, py, pz);
    win.rotation.y = ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.2, 0.12), beamMat);
    win.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.0, 0.06), glassMat);
    glass.position.z = 0.05;
    win.add(glass);
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.09), beamMat);
    mullV.position.z = 0.08;
    win.add(mullV);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.09), beamMat);
    mullH.position.z = 0.08;
    win.add(mullH);
    win.userData.collision = false;
    group.add(win);
  }
  windowAt(-2.0, baseH + 1.6, D / 2 + 0.07, 0);
  windowAt(2.0, baseH + 1.6, D / 2 + 0.07, 0);
  windowAt(W / 2 + 0.07, baseH + 1.6, 0.6, Math.PI / 2);
  windowAt(-W / 2 - 0.07, baseH + 1.6, -0.4, -Math.PI / 2);

  // 门（朝向 +Z 即空地）
  box(1.15, 2.05, 0.12, 0, baseH + 1.02, D / 2 + 0.07, doorMat);
  box(1.4, 0.14, 0.16, 0, baseH + 2.12, D / 2 + 0.09, beamMat);
  box(1.7, 0.18, 0.85, 0, baseH - 0.02, D / 2 + 0.48, stoneMat);

  // 屋顶两坡
  const angle = Math.atan2(roofH, D / 2 + overhang);
  const slabLen = Math.hypot(D / 2 + overhang, roofH);
  for (const sz of [1, -1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 1.05, 0.16, slabLen), roofMat);
    slab.position.set(0, roofY + roofH / 2, (sz * (D / 2 + overhang)) / 2);
    slab.rotation.x = sz * angle;
    group.add(slab);
  }
  box(W + 1.15, 0.16, 0.28, 0, roofY + roofH + 0.02, 0, roofMat);

  // 山墙
  const shape = new THREE.Shape();
  shape.moveTo(-D / 2, 0);
  shape.lineTo(D / 2, 0);
  shape.lineTo(0, roofH);
  shape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
  for (const sx of [-1, 1]) {
    const gable = new THREE.Mesh(gableGeo, plasterMat);
    gable.rotation.y = Math.PI / 2;
    gable.position.set(sx * (W / 2 - 0.08), roofY, 0);
    group.add(gable);
  }
  for (const sx of [-1, 1]) {
    box(0.12, 0.12, D * 0.8, sx * (W / 2 + 0.03), roofY + 0.55, 0, beamMat);
  }

  // 烟囱
  box(0.95, 2.5, 0.95, 2.3, roofY + 1.15, -1.1, stoneMat);
  box(1.14, 0.18, 1.14, 2.3, roofY + 2.42, -1.1, stoneMat);

  scene.add(group);
  addContactShadow(x, z, 4.9, 4.1, 0.35);
  return group;
}
createCottage(-11.0, 16.0, Math.atan2(11, -16));

/* ---------------- 水晶岩簇 ---------------- */
function createCrystals(x, z, seed) {
  const group = new THREE.Group();
  const baseY = terrainHeight(x, z);
  group.position.set(x, baseY, z);
  const rng = mulberry32(seed);

  const baseGeo = displaceRock(new THREE.IcosahedronGeometry(2.1, 1), seed, 0.22);
  const base = new THREE.Mesh(baseGeo, rockDarkMat);
  base.position.y = 0.35;
  base.scale.y = 0.55;
  group.add(base);

  for (let i = 0; i < 9; i++) {
    const a = rng() * TAU;
    const rr = rng() * 1.6;
    const h = 1.3 + rng() * 2.4;
    const rad = 0.22 + rng() * 0.26;
    const geo = new THREE.CylinderGeometry(rad * 0.12, rad, h, 5, 1);
    const shard = new THREE.Mesh(geo, shardMat);
    shard.position.set(Math.cos(a) * rr, h / 2 + 0.55 + rng() * 0.4, Math.sin(a) * rr);
    shard.rotation.z = (rng() - 0.5) * 0.7;
    shard.rotation.x = (rng() - 0.5) * 0.7;
    shard.rotation.y = rng() * TAU;
    group.add(shard);
  }
  scene.add(group);
  addContactShadow(x, z, 2.5, 2.2, 0.3);
  return group;
}
createCrystals(-16.2, 3.2, 613);
createCrystals(-19.5, 13.5, 812);

/* ---------------- 导出注册 ---------------- */
window.__gddExport = {
  scene,
  camera,
  modules: [],
};
