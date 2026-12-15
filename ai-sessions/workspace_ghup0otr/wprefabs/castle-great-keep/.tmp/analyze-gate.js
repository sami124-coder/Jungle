// Headless geometry probe: builds preview-module.js with the bundled three and lists meshes blocking the gate passage.
const path = require('path');
const Module = require('module');

const SKILL_LIB = 'C:/Users/Administrator/AppData/Local/Programs/\u9020\u4e16\u754c\u7f16\u8f91\u5668/resources/addon/agent-runtime/lib/cli';

(async () => {
  const adapterMod = await import('file:///' + path.join(SKILL_LIB, 'chunk-LOWIL6RQ.mjs').replace(/\\/g, '/'));
  const THREE = adapterMod.resourceThreeAdapter.THREE;
  if (!THREE || !THREE.Group) throw new Error('three not resolved');

  const fakeThree = path.join(__dirname, 'fake-three.js');
  require('fs').writeFileSync(fakeThree, 'module.exports = globalThis.__THREE__;\n');

  const origResolve = Module._resolveFilename;
  Module._resolveFilename = function (request, ...rest) {
    if (request === 'three') return fakeThree;
    return origResolve.call(this, request, ...rest);
  };
  globalThis.__THREE__ = THREE;

  const modulePath = path.join(__dirname, '..', 'assets', 'models', 'model-castle-keep', 'static', 'preview-module.js');
  const build = require(modulePath);

  const root = new THREE.Group();
  const helpers = {
    clearGroup(g) { while (g.children.length) g.remove(g.children[0]); },
  };
  const logger = { info() {}, warn() {}, error() {} };
  build(root, { helpers, logger });
  root.updateWorldMatrix(true, true);

  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();

  // Passage test volume: inside the gate corridor, from just inside the inner gate to just outside the main gate.
  const x0 = -1.35, x1 = 1.35, y0 = 0.02, y1 = 2.3, z0 = 4.9, z1 = 7.25;
  const hits = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    box.setFromObject(o);
    if (!isFinite(box.min.x)) return;
    const inter = !(box.max.x < x0 || box.min.x > x1 || box.max.y < y0 || box.min.y > y1 || box.max.z < z0 || box.min.z > z1);
    if (!inter) return;
    box.getSize(size);
    box.getCenter(center);
    hits.push({
      name: o.name,
      min: [box.min.x, box.min.y, box.min.z].map((v) => +v.toFixed(2)),
      max: [box.max.x, box.max.y, box.max.z].map((v) => +v.toFixed(2)),
      size: [size.x, size.y, size.z].map((v) => +v.toFixed(2)),
      center: [center.x, center.y, center.z].map((v) => +v.toFixed(2)),
    });
  });

  hits.sort((a, b) => a.min[1] - b.min[1]);
  console.log('meshes intersecting passage volume:', hits.length);
  for (const h of hits) {
    console.log(`${h.name}  min=${JSON.stringify(h.min)} max=${JSON.stringify(h.max)} size=${JSON.stringify(h.size)}`);
  }

  // Also list any mesh whose AABB covers the center line at low height.
  console.log('--- low centerline meshes (y<2.2, |x|<=1.2, 4.8<z<7.3) ---');
  const centerHits = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    box.setFromObject(o);
    if (!isFinite(box.min.x)) return;
    if (box.min.y > 2.2 || box.max.y < 0.02) return;
    if (box.max.x < -1.2 || box.min.x > 1.2) return;
    if (box.max.z < 4.8 || box.min.z > 7.3) return;
    centerHits.push({ name: o.name, min: box.min.toArray().map((v) => +v.toFixed(2)), max: box.max.toArray().map((v) => +v.toFixed(2)) });
  });
  centerHits.sort((a, b) => a.min[1] - b.min[1]);
  for (const h of centerHits) console.log(`${h.name}  min=${JSON.stringify(h.min)} max=${JSON.stringify(h.max)}`);

  console.log('--- east stair door volume (x 6.35..7.25, y 0..2.5, z 1.8..4.2) ---');
  const ex0 = 6.35, ex1 = 7.25, ez0 = 1.8, ez1 = 4.2, ey0 = 0.02, ey1 = 2.5;
  const eastHits = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    box.setFromObject(o);
    if (!isFinite(box.min.x)) return;
    const inter = !(box.max.x < ex0 || box.min.x > ex1 || box.max.y < ey0 || box.min.y > ey1 || box.max.z < ez0 || box.min.z > ez1);
    if (!inter) return;
    eastHits.push({ name: o.name, min: box.min.toArray().map((v) => +v.toFixed(2)), max: box.max.toArray().map((v) => +v.toFixed(2)) });
  });
  eastHits.sort((a, b) => a.min[1] - b.min[1]);
  for (const h of eastHits) console.log(`${h.name}  min=${JSON.stringify(h.min)} max=${JSON.stringify(h.max)}`);
})().catch((e) => { console.error(e); process.exit(1); });
