import * as THREE from "three";
import { MAP_SIZE, GROUND_Y } from "./terrain.js";

// ---------------------------------------------------------------------------
// Scene and environment root
// The battlefield must read as completely empty space: no vegetation, rocks,
// water, hills, buildings, decorations, walls or sky geometry. Sky and lighting
// come from the WPrefab runtime; this scene only provides the invisible walkable
// floor that the player and the hunter stand on.
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.name = "战斗测试场";
// Preview-only backdrop; the runtime sky comes from the WPrefab Environment.
scene.background = new THREE.Color(0xa9bdc9);
scene.userData.mapSize = MAP_SIZE;

const envRoot = new THREE.Group();
envRoot.name = "战斗测试场环境";
scene.add(envRoot);

// ---------------------------------------------------------------------------
// Ground: one flat plane, top face at y = 0, 320 x 320 m.
// The mesh is kept (and keeps its collider) while its material is fully
// transparent, so nothing is drawn but the walkable surface still exists.
// Collision is declared through userData.collision for the map exporter.
// ---------------------------------------------------------------------------
const TERRAIN_SEGMENTS = 128;

const terrainGeometry = new THREE.PlaneGeometry(
  MAP_SIZE,
  MAP_SIZE,
  TERRAIN_SEGMENTS,
  TERRAIN_SEGMENTS
);
terrainGeometry.rotateX(-Math.PI / 2);

const positions = terrainGeometry.getAttribute("position");
for (let i = 0; i < positions.count; i += 1) {
  positions.setY(i, GROUND_Y);
}
positions.needsUpdate = true;

terrainGeometry.computeVertexNormals();
terrainGeometry.computeBoundingSphere();

const terrainMaterial = new THREE.MeshStandardMaterial({
  color: 0x000000,
  roughness: 1,
  metalness: 0,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  // Not a glTF flag, but it guarantees the preview draws no ground pixels.
  colorWrite: false,
  dithering: false,
});

const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
terrain.name = "terrain";
terrain.castShadow = false;
terrain.receiveShadow = false;
terrain.userData.collision = true;
terrain.matrixAutoUpdate = false;
terrain.updateMatrix();
envRoot.add(terrain);

// ---------------------------------------------------------------------------
// Preview lighting (runtime sky and sun live in the WPrefab, not in the map)
// ---------------------------------------------------------------------------
const hemisphere = new THREE.HemisphereLight(0xcbd9e3, 0x465238, 1.9);
hemisphere.name = "overcast-hemisphere";
scene.add(hemisphere);

const keyLight = new THREE.DirectionalLight(0xeef4f8, 1.35);
keyLight.name = "overcast-key";
keyLight.position.set(72, 96, 44);
// target stays at the world origin; adding its helper node to the scene would
// export an empty object into the map GLB.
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
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xb4c6d2, 0.55);
fillLight.name = "cool-fill";
fillLight.position.set(-80, 45, -60);
scene.add(fillLight);

// ---------------------------------------------------------------------------
// Camera and export contract
// ---------------------------------------------------------------------------
const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 1600);
camera.name = "scene-camera";
camera.position.set(158, 296, 232);
camera.lookAt(0, 0, 4);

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
