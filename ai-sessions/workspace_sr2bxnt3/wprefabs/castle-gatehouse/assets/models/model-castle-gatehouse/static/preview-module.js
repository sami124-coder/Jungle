const THREE = require('three');

// ---------------------------------------------------------------------------
// å°åž‹å¯æŽ¢ç´¢åŸŽå ¡é—¨æ¥¼
// å±€éƒ¨åæ ‡ï¼š+Y å‘ä¸Šï¼Œ+Z ä¸ºä¸»å…¥å£æœå‘ï¼Œå…¥å£é—¨æ§›å®Œæˆé¢ Y = 0ã€‚
// å åœ° 8.0 x 7.2ï¼Œä¸€å±‚å‡€é«˜ 2.9ï¼ŒäºŒå±‚éœ²å° Y = 3.2ï¼Œå¡”æ¥¼å±‹é¡¶è„Šçº¿çº¦ Y = 8.0ã€‚
// ---------------------------------------------------------------------------

const ASSET_BRIEF = {
  identity: {
    objectClass: 'enterable fairy-tale castle gatehouse',
    confidence: 1,
    assumptions: [
      'Scale follows the 0.84m player avatar used by the current project',
      'Entrance threshold is local Y = 0 and front is +Z',
    ],
  },
  orientation: { up: '+Y', front: '+Z' },
  silhouette: {
    primaryMasses: ['GateBlock', 'Battlements', 'TowerBlock', 'TowerRoof'],
    proportions: '8.0m wide x 7.2m deep; wall top 4.2m; tower roof apex about 8.0m',
    identityCues: ['arch gate', 'corner buttresses', 'crenellated parapet', 'blue-gray tower roof'],
  },
  parts: [
    { id: 'GateBlock', role: 'ground hall shell with real arched entrance', materialRole: 'stoneWall' },
    { id: 'HallFloor', role: 'solid ground floor and threshold', materialRole: 'floorStone' },
    { id: 'UpperSlab', role: 'solid upper floor with L-shaped stair opening', materialRole: 'terraceStone' },
    { id: 'StairFlightA', role: 'first stair run along west wall', materialRole: 'stoneMid' },
    { id: 'StairFlightB', role: 'second stair run along back wall', materialRole: 'stoneMid' },
    { id: 'Battlements', role: 'parapet, merlons, stairwell railing', materialRole: 'stoneLight' },
    { id: 'TowerBlock', role: 'upper lookout room', materialRole: 'stoneWall' },
    { id: 'TowerRoof', role: 'four-sided blue-gray roof', materialRole: 'roofBlue' },
    { id: 'Torches', role: 'iron brackets with emissive flame', materialRole: 'flame' },
  ],
  materialRoles: {
    stoneWall: 'ivory main masonry',
    stoneLight: 'trim, parapet caps, arches',
    stoneMid: 'base course, buttresses, stair treads',
    stoneDark: 'deep reveals',
    roofBlue: 'tower roof planes',
    wood: 'doors, rails, beams, frames',
    iron: 'hardware, torch brackets',
    glass: 'window panes',
    banner: 'cloth banners',
  },
  readiness: {
    colliderIntent: [
      { partId: 'GateBlock', type: 'mesh' },
      { partId: 'HallFloor', type: 'box' },
      { partId: 'UpperSlab', type: 'box' },
      { partId: 'StairFlightA', type: 'mesh' },
      { partId: 'StairFlightB', type: 'mesh' },
    ],
  },
  detailBudget: {
    must: ['arched gate', 'solid stair with landing', 'walkable terrace with railing', 'tower room', 'blue-gray roof'],
    optional: ['torches', 'banners', 'bench', 'crate', 'barrel'],
  },
};

const P = {
  halfX: 4.0,
  halfZ: 3.6,
  wallT: 0.5,
  wallTop: 3.2,
  slabBottom: 2.9,
  slabTop: 3.2,
  parapetTop: 4.2,
  merlonTop: 4.56,
  gateHalf: 1.0,
  gateSpring: 1.5,
  gateApex: 2.5,
  stairRise: 0.2,
  stairTread: 0.3,
  stairWidth: 1.2,
  tower: {
    west: 1.2,
    east: 4.0,
    back: -3.6,
    front: 0.15,
    top: 5.9,
    roofApex: 8.0,
  },
};

module.exports = function (moduleRoot, runtime) {
  const helpers = runtime && runtime.helpers;
  if (helpers && typeof helpers.clearGroup === 'function') {
    helpers.clearGroup(moduleRoot);
  } else {
    while (moduleRoot.children.length > 0) moduleRoot.remove(moduleRoot.children[0]);
  }

  const root = new THREE.Group();
  root.name = 'CastleGatehouse';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const mats = createMaterials();
  const groups = {
    foundation: makeGroup('Foundation', root),
    shell: makeGroup('GateBlock', root),
    floor: makeGroup('HallFloor', root),
    upperSlab: makeGroup('UpperSlab', root),
    stairs: makeGroup('Stairs', root),
    battlements: makeGroup('Battlements', root),
    tower: makeGroup('TowerBlock', root),
    roof: makeGroup('TowerRoof', root),
    openings: makeGroup('Openings', root),
    details: makeGroup('Details', root),
  };

  buildFoundationAndFloor();
  buildGroundWalls();
  buildGateArch();
  buildGateDoors();
  buildGroundWindows();
  buildUpperSlab();
  buildStairs();
  buildStairBalustrade();
  buildStairwellRailing();
  buildParapet();
  buildButtresses();
  buildStringCourse();
  buildTower();
  buildTowerRoof();
  buildInteriorFurnishings();
  buildTorches();

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  if (runtime && runtime.logger) {
    runtime.logger.info('Castle gatehouse built: enterable hall, L stair, terrace, tower room');
  }

  // -------------------------------------------------------------------------
  // helpers
  // -------------------------------------------------------------------------

  function createMaterials() {
    const make = (name, color, roughness, metalness, extra) => {
      const material = new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness: metalness || 0,
        side: THREE.FrontSide,
      });
      material.name = name;
      if (extra) Object.assign(material, extra);
      return material;
    };

    const glass = new THREE.MeshStandardMaterial({
      color: 0x4a6070,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    glass.name = 'glass';

    const flame = new THREE.MeshStandardMaterial({
      color: 0xff8a2a,
      roughness: 0.55,
      metalness: 0,
      emissive: 0xffc46a,
      emissiveIntensity: 1.6,
      side: THREE.FrontSide,
    });
    flame.name = 'flame';

    return {
      stoneWall: make('stoneWall', 0xede6d6, 0.92),
      stoneLight: make('stoneLight', 0xf6f0e3, 0.88),
      stoneMid: make('stoneMid', 0xc8c3b7, 0.92),
      stoneDark: make('stoneDark', 0x9a958a, 0.94),
      roofBlue: make('roofBlue', 0x5a7692, 0.74),
      roofTrim: make('roofTrim', 0x66839d, 0.72),
      wood: make('wood', 0x6b5137, 0.85),
      woodLight: make('woodLight', 0x8a6c4a, 0.82),
      iron: make('iron', 0x3a3f45, 0.45, 0.55),
      banner: make('banner', 0x7a9bc0, 1.0),
      floorStone: make('floorStone', 0xd8cfbd, 0.95),
      terraceStone: make('terraceStone', 0xe4dccb, 0.95),
      glass,
      flame,
    };
  }

  function makeGroup(name, parent) {
    const group = new THREE.Group();
    group.name = name;
    parent.add(group);
    return group;
  }

  function box(name, w, h, d, material, x, y, z, parent) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    (parent || root).add(mesh);
    return mesh;
  }

  // Builds a wall in local X/Y with real rectangular openings, then places it.
  function buildWall(spec) {
    const group = new THREE.Group();
    group.name = spec.name;
    group.position.set(spec.x, spec.baseY || 0, spec.z);
    group.rotation.y = spec.along === 'z' ? -Math.PI / 2 : 0;
    root.add(group);

    const width = spec.width;
    const height = spec.height;
    const thickness = spec.thickness;
    const holes = spec.holes || [];

    const cuts = [0, width];
    holes.forEach((hole) => {
      cuts.push(Math.max(0, Math.min(width, hole.x0)));
      cuts.push(Math.max(0, Math.min(width, hole.x1)));
    });
    const unique = Array.from(new Set(cuts.map((v) => Math.round(v * 1000) / 1000)))
      .filter((v) => v >= 0 && v <= width)
      .sort((a, b) => a - b);

    for (let i = 0; i < unique.length - 1; i += 1) {
      const left = unique[i];
      const right = unique[i + 1];
      if (right - left < 0.003) continue;
      const mid = (left + right) / 2;

      const spans = holes
        .filter((hole) => mid > hole.x0 - 0.001 && mid < hole.x1 + 0.001)
        .map((hole) => ({
          y0: Math.max(0, hole.y0),
          y1: Math.min(height, hole.y1),
        }))
        .filter((span) => span.y1 - span.y0 > 0.003)
        .sort((a, b) => a.y0 - b.y0);

      const fills = [];
      let cursor = 0;
      spans.forEach((span) => {
        if (span.y0 > cursor + 0.003) fills.push([cursor, span.y0]);
        cursor = Math.max(cursor, span.y1);
      });
      if (cursor < height - 0.003) fills.push([cursor, height]);

      fills.forEach((span, index) => {
        box(
          `${spec.name}_Panel_${i}_${index}`,
          right - left,
          span[1] - span[0],
          thickness,
          spec.material,
          (left + right) / 2,
          (span[0] + span[1]) / 2,
          0,
          group,
        );
      });
    }
    return group;
  }

  function windowDressing(spec) {
    // spec: { x, y, z, width, height, axis: 'x'|'z', outward: 1|-1, face }
    const { x, y, z, width, height, axis, outward, face } = spec;
    const isZ = axis === 'z';
    const glassW = isZ ? width : 0.08;
    const glassD = isZ ? 0.08 : width;
    box(`WindowGlass`, glassW, height, glassD, mats.glass, x, y, z, groups.openings);

    const frameT = 0.07;
    const frameDepth = 0.12;
    const frameOffset = face - outward * 0.06;
    const trimOffset = face + outward * 0.03;
    const sillOffset = face + outward * 0.1;
    if (isZ) {
      box('WindowFrame_Top', width + 0.14, frameT, frameDepth, mats.wood, x, y + height / 2, frameOffset, groups.openings);
      box('WindowFrame_Bottom', width + 0.14, frameT, frameDepth, mats.wood, x, y - height / 2, frameOffset, groups.openings);
      box('WindowFrame_Left', frameT, height, frameDepth, mats.wood, x - width / 2, y, frameOffset, groups.openings);
      box('WindowFrame_Right', frameT, height, frameDepth, mats.wood, x + width / 2, y, frameOffset, groups.openings);
      box('WindowMullion', 0.045, height - 0.1, frameDepth * 0.8, mats.wood, x, y, frameOffset, groups.openings);
      box('WindowTrimTop', width + 0.34, 0.12, 0.12, mats.stoneLight, x, y + height / 2 + 0.06, trimOffset, groups.openings);
      box('WindowTrimBottom', width + 0.34, 0.12, 0.12, mats.stoneLight, x, y - height / 2 - 0.06, trimOffset, groups.openings);
      box('WindowTrimLeft', 0.12, height + 0.24, 0.12, mats.stoneLight, x - width / 2 - 0.11, y, trimOffset, groups.openings);
      box('WindowTrimRight', 0.12, height + 0.24, 0.12, mats.stoneLight, x + width / 2 + 0.11, y, trimOffset, groups.openings);
      box('WindowSill', width + 0.4, 0.1, 0.28, mats.stoneLight, x, y - height / 2 - 0.11, sillOffset, groups.openings);
    } else {
      box('WindowFrame_Top', frameDepth, frameT, width + 0.14, mats.wood, frameOffset, y + height / 2, z, groups.openings);
      box('WindowFrame_Bottom', frameDepth, frameT, width + 0.14, mats.wood, frameOffset, y - height / 2, z, groups.openings);
      box('WindowFrame_Left', frameDepth, height, frameT, mats.wood, frameOffset, y, z - width / 2, groups.openings);
      box('WindowFrame_Right', frameDepth, height, frameT, mats.wood, frameOffset, y, z + width / 2, groups.openings);
      box('WindowMullion', frameDepth * 0.8, height - 0.1, 0.045, mats.wood, frameOffset, y, z, groups.openings);
      box('WindowTrimTop', 0.12, 0.12, width + 0.34, mats.stoneLight, trimOffset, y + height / 2 + 0.06, z, groups.openings);
      box('WindowTrimBottom', 0.12, 0.12, width + 0.34, mats.stoneLight, trimOffset, y - height / 2 - 0.06, z, groups.openings);
      box('WindowTrimLeft', 0.12, height + 0.24, 0.12, mats.stoneLight, trimOffset, y, z - width / 2 - 0.11, groups.openings);
      box('WindowTrimRight', 0.12, height + 0.24, 0.12, mats.stoneLight, trimOffset, y, z + width / 2 + 0.11, groups.openings);
      box('WindowSill', 0.28, 0.1, width + 0.4, mats.stoneLight, sillOffset, y - height / 2 - 0.11, z, groups.openings);
    }
  }

  function addTorch(x, y, z, dirX, dirZ) {
    const g = new THREE.Group();
    g.name = 'Torch';
    g.position.set(x, y, z);
    g.rotation.y = Math.atan2(dirX, dirZ);
    groups.details.add(g);

    box('TorchPlate', 0.16, 0.22, 0.06, mats.iron, 0, 0.06, 0.03, g);
    box('TorchArm', 0.07, 0.07, 0.26, mats.iron, 0, 0.12, 0.17, g);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.16, 10), mats.iron);
    cup.name = 'TorchCup';
    cup.position.set(0, 0.24, 0.28);
    g.add(cup);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 10), mats.flame);
    flame.name = 'TorchFlame';
    flame.position.set(0, 0.44, 0.28);
    g.add(flame);

    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mats.flame);
    ember.name = 'TorchEmber';
    ember.position.set(0, 0.33, 0.28);
    g.add(ember);
  }

  function addMerlons(name, startX, startZ, direction, length, material) {
    const count = Math.max(1, Math.floor(length / 1.15));
    const spacing = length / count;
    const merlonWidth = Math.min(0.56, spacing * 0.55);
    for (let i = 0; i < count; i += 1) {
      const offset = spacing * (i + 0.5);
      const x = direction === 'x' ? startX + offset : startX;
      const z = direction === 'z' ? startZ + offset : startZ;
      const w = direction === 'x' ? merlonWidth : 0.3;
      const d = direction === 'z' ? merlonWidth : 0.3;
      box(`${name}_Merlon_${i}`, w, 0.36, d, material, x, P.parapetTop + 0.18, z, groups.battlements);
      box(`${name}_MerlonCap_${i}`, w + 0.06, 0.07, d + 0.06, mats.stoneLight, x, P.parapetTop + 0.395, z, groups.battlements);
    }
  }

  // -------------------------------------------------------------------------
  // floor, foundation
  // -------------------------------------------------------------------------

  function buildFoundationAndFloor() {
    box('FoundationPlinth', 8.5, 0.42, 7.7, mats.stoneMid, 0, -0.21, 0, groups.foundation);

    // solid hall floor, top face exactly at Y = 0
    box('HallFloorSlab', 7.0, 0.35, 6.2, mats.floorStone, 0, -0.175, 0, groups.floor);
    // threshold through the gate wall thickness
    box('GateThreshold', 2.0, 0.35, 0.5, mats.floorStone, 0, -0.175, 3.35, groups.floor);
    // exterior arrival stone, flush with inside floor
    box('EntryApron', 2.6, 0.32, 0.7, mats.stoneMid, 0, -0.16, 3.95, groups.floor);
  }

  // -------------------------------------------------------------------------
  // ground floor shell
  // -------------------------------------------------------------------------

  function buildGroundWalls() {
    const H = P.wallTop;
    const T = P.wallT;

    // front wall with arched gate opening + two narrow windows
    buildWall({
      name: 'FrontWall',
      material: mats.stoneWall,
      x: -P.halfX,
      z: 3.35,
      along: 'x',
      width: 8.0,
      height: H,
      thickness: T,
      holes: [
        { x0: 3.0, x1: 5.0, y0: 0.0, y1: P.gateApex },
        { x0: 1.15, x1: 1.75, y0: 1.4, y1: 2.6 },
        { x0: 6.25, x1: 6.85, y0: 1.4, y1: 2.6 },
      ],
    });

    // back wall with a high window
    buildWall({
      name: 'BackWall',
      material: mats.stoneWall,
      x: -P.halfX,
      z: -3.35,
      along: 'x',
      width: 8.0,
      height: H,
      thickness: T,
      holes: [
        { x0: 5.75, x1: 6.65, y0: 1.7, y1: 2.7 },
      ],
    });

    // side walls
    buildWall({
      name: 'WestWall',
      material: mats.stoneWall,
      x: -3.75,
      z: -P.halfZ,
      along: 'z',
      width: 7.2,
      height: H,
      thickness: T,
      holes: [
        { x0: 1.55, x1: 2.45, y0: 1.3, y1: 2.7 },
        { x0: 4.35, x1: 5.25, y0: 1.3, y1: 2.7 },
      ],
    });

    buildWall({
      name: 'EastWall',
      material: mats.stoneWall,
      x: 3.75,
      z: -P.halfZ,
      along: 'z',
      width: 7.2,
      height: H,
      thickness: T,
      holes: [
        { x0: 1.55, x1: 2.45, y0: 1.3, y1: 2.7 },
        { x0: 4.35, x1: 5.25, y0: 1.3, y1: 2.7 },
      ],
    });

    // deep reveal liners around the gate passage
    box('GateRevealWest', 0.09, P.gateApex, 0.5, mats.stoneDark, -1.0, P.gateApex / 2, 3.35, groups.openings);
    box('GateRevealEast', 0.09, P.gateApex, 0.5, mats.stoneDark, 1.0, P.gateApex / 2, 3.35, groups.openings);
  }

  function buildGateArch() {
    // two solid infills turn the rectangular opening into a real arch
    const depth = 0.5;
    const radius = P.gateHalf;

    const left = new THREE.Shape();
    left.moveTo(-radius, P.gateSpring);
    left.absarc(0, P.gateSpring, radius, Math.PI, Math.PI / 2, true);
    left.lineTo(-radius, P.gateApex);
    const leftGeo = new THREE.ExtrudeGeometry(left, { depth, bevelEnabled: false, curveSegments: 28 });
    const leftMesh = new THREE.Mesh(leftGeo, mats.stoneWall);
    leftMesh.name = 'GateArchInfillLeft';
    leftMesh.position.set(0, 0, 3.1);
    groups.shell.add(leftMesh);

    const right = new THREE.Shape();
    right.moveTo(radius, P.gateSpring);
    right.lineTo(radius, P.gateApex);
    right.lineTo(0, P.gateApex);
    right.absarc(0, P.gateSpring, radius, Math.PI / 2, 0, true);
    const rightGeo = new THREE.ExtrudeGeometry(right, { depth, bevelEnabled: false, curveSegments: 28 });
    const rightMesh = new THREE.Mesh(rightGeo, mats.stoneWall);
    rightMesh.name = 'GateArchInfillRight';
    rightMesh.position.set(0, 0, 3.1);
    groups.shell.add(rightMesh);

    // voussoir band on the facade
    const band = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.09, 0.11, 8, 30, Math.PI), mats.stoneLight);
    band.name = 'GateVoussoirBand';
    band.position.set(0, P.gateSpring, 3.63);
    groups.openings.add(band);

    box('GateKeystone', 0.26, 0.4, 0.2, mats.stoneLight, 0, P.gateApex + 0.06, 3.66, groups.openings);
    box('GateJambWest', 0.22, P.gateSpring, 0.16, mats.stoneMid, -1.11, P.gateSpring / 2, 3.65, groups.openings);
    box('GateJambEast', 0.22, P.gateSpring, 0.16, mats.stoneMid, 1.11, P.gateSpring / 2, 3.65, groups.openings);
    box('GateThresholdStone', 2.3, 0.08, 0.3, mats.stoneLight, 0, 0.04, 3.62, groups.openings);

    // facade pilasters flanking the gate
    box('GatePilasterWest', 0.32, 3.05, 0.18, mats.stoneLight, -1.42, 1.525, 3.68, groups.shell);
    box('GatePilasterEast', 0.32, 3.05, 0.18, mats.stoneLight, 1.42, 1.525, 3.68, groups.shell);
    box('GatePilasterCapWest', 0.42, 0.14, 0.28, mats.stoneMid, -1.42, 3.12, 3.68, groups.shell);
    box('GatePilasterCapEast', 0.42, 0.14, 0.28, mats.stoneMid, 1.42, 3.12, 3.68, groups.shell);
  }

  function buildGateDoors() {
    [-1, 1].forEach((side) => {
      const leaf = new THREE.Group();
      leaf.name = side < 0 ? 'GateDoorLeafWest' : 'GateDoorLeafEast';
      leaf.position.set(side * 2.02, 0, 3.02);
      groups.details.add(leaf);

      box('DoorPanel', 1.0, 2.2, 0.08, mats.wood, side * -0.5, 1.1, 0, leaf);
      [0.45, 1.1, 1.75].forEach((y, index) => {
        box(`DoorStrap_${index}`, 0.92, 0.07, 0.03, mats.iron, side * -0.5, y, -0.05, leaf);
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 14), mats.iron);
      ring.name = 'DoorRing';
      ring.position.set(side * -0.92, 1.05, -0.06);
      leaf.add(ring);
    });
  }

  function buildGroundWindows() {
    // front wall narrow windows
    windowDressing({ x: -2.55, y: 2.0, z: 3.35, width: 0.6, height: 1.2, axis: 'z', outward: 1, face: 3.6 });
    windowDressing({ x: 2.55, y: 2.0, z: 3.35, width: 0.6, height: 1.2, axis: 'z', outward: 1, face: 3.6 });
    // back wall
    windowDressing({ x: 2.2, y: 2.2, z: -3.35, width: 0.9, height: 1.0, axis: 'z', outward: -1, face: -3.6 });
    // west wall (z centers 2.0 and 4.8 - 3.6 = world z -1.6 and 1.2)
    windowDressing({ x: -3.75, y: 2.0, z: -1.6, width: 0.9, height: 1.4, axis: 'x', outward: -1, face: -4.0 });
    windowDressing({ x: -3.75, y: 2.0, z: 1.2, width: 0.9, height: 1.4, axis: 'x', outward: -1, face: -4.0 });
    // east wall
    windowDressing({ x: 3.75, y: 2.0, z: -1.6, width: 0.9, height: 1.4, axis: 'x', outward: 1, face: 4.0 });
    windowDressing({ x: 3.75, y: 2.0, z: 1.2, width: 0.9, height: 1.4, axis: 'x', outward: 1, face: 4.0 });
  }

  // -------------------------------------------------------------------------
  // upper slab
  // -------------------------------------------------------------------------

  function buildUpperSlab() {
    const y = (P.slabBottom + P.slabTop) / 2;
    const h = P.slabTop - P.slabBottom;
    // east block
    box('UpperSlabEast', 4.0, h, 7.2, mats.terraceStone, 2.0, y, 0, groups.upperSlab);
    // front-west strip
    box('UpperSlabFront', 4.0, h, 1.9, mats.terraceStone, -2.0, y, 2.65, groups.upperSlab);

    // service edge under the slab along the stair opening
    box('SlabEdgeTrim', 0.12, 0.2, 4.8, mats.stoneLight, 0.06, P.slabBottom - 0.1, -0.6, groups.upperSlab);
  }

  // -------------------------------------------------------------------------
  // stairs (solid blocks, exact rise/tread)
  // -------------------------------------------------------------------------

  function buildStairs() {
    const rise = P.stairRise;
    const tread = P.stairTread;
    const width = P.stairWidth;

    // Flight A: 9 risers along west wall, from z = 1.7 toward -Z
    for (let i = 0; i < 9; i += 1) {
      const top = rise * (i + 1);
      const zNear = 1.7 - tread * i;
      const zCenter = zNear - tread / 2;
      box(
        `StairA_Step_${i}`,
        width,
        top,
        tread,
        i % 2 === 0 ? mats.stoneMid : mats.stoneLight,
        -2.9,
        top / 2,
        zCenter,
        groups.stairs,
      );
    }

    // landing at 1.8
    box('StairLanding', 1.4, 1.8, 1.4, mats.stoneLight, -2.8, 0.9, -1.7, groups.stairs);

    // Flight B: 7 risers along back wall, from x = -2.1 toward +X
    for (let j = 0; j < 7; j += 1) {
      const top = 1.8 + rise * (j + 1);
      const xNear = -2.1 + tread * j;
      const xCenter = xNear + tread / 2;
      box(
        `StairB_Step_${j}`,
        tread,
        top,
        width,
        j % 2 === 0 ? mats.stoneMid : mats.stoneLight,
        xCenter,
        top / 2,
        -2.5,
        groups.stairs,
      );
    }

    // low stone stringer under flight A for a clean silhouette
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 3.0), mats.stoneMid);
    stringer.name = 'StairStringerA';
    stringer.position.set(-2.28, 0.6, 0.2);
    groups.stairs.add(stringer);

    // stair carpet strip (thin, inset below tread tops)
    for (let i = 0; i < 9; i += 1) {
      const top = rise * (i + 1);
      const zNear = 1.7 - tread * i;
      box('StairCarpetA', 0.55, 0.01, 0.28, mats.banner, -2.9, top + 0.005, zNear - tread / 2, groups.stairs);
    }
    for (let j = 0; j < 7; j += 1) {
      const top = 1.8 + rise * (j + 1);
      const xNear = -2.1 + tread * j;
      box('StairCarpetB', 0.28, 0.01, 0.55, mats.banner, xNear + tread / 2, top + 0.005, -2.5, groups.stairs);
    }
  }

  function buildStairBalustrade() {
    // closed stringer walls give the stair a clean diagonal silhouette
    const flightA = [[1.72, 0], [-1.02, 1.8], [-1.02, 0]];
    const meshA = createPrismMesh('StairStringerA', flightA, 0.16, mats.stoneLight);
    meshA.position.set(-2.18, 0, 0);
    meshA.rotation.y = -Math.PI / 2;
    groups.stairs.add(meshA);

    const flightB = [[-2.12, 0], [0.02, 0], [0.02, 3.2], [-2.12, 1.8]];
    const meshB = createPrismMesh('StairStringerB', flightB, 0.16, mats.stoneLight);
    meshB.position.set(0, 0, -1.94);
    groups.stairs.add(meshB);

    // guard above the turning landing
    box('LandingBalustrade', 0.16, 0.95, 1.44, mats.stoneLight, -2.14, 1.8 + 0.475, -1.7, groups.stairs);
    box('LandingBalustradeCap', 0.22, 0.07, 1.5, mats.stoneMid, -2.14, 2.785, -1.7, groups.stairs);

    // newel at the foot of flight A
    box('StairNewelFoot', 0.26, 1.3, 0.26, mats.stoneMid, -2.26, 0.65, 1.84, groups.stairs);
    box('StairNewelFootCap', 0.34, 0.08, 0.34, mats.stoneLight, -2.26, 1.34, 1.84, groups.stairs);

    // open railing following flight A
    const lineA = (z) => ((1.7 - z) / 2.7) * 1.8;
    [1.5, 0.7, -0.1, -0.9].forEach((z, index) => {
      box(`StairARailPost_${index}`, 0.06, 0.86, 0.06, mats.iron, -2.26, lineA(z) + 0.43, z, groups.stairs);
    });
    const railA = box('StairAHandrail', 0.11, 0.08, 2.9, mats.wood, -2.26, 0.933 + 0.93, 0.35, groups.stairs);
    railA.rotation.x = Math.atan2(1.8, 2.7);

    // open railing following flight B
    const lineB = (x) => 1.8 + ((x + 2.1) / 2.1) * 1.4;
    [-1.95, -1.35, -0.75, -0.15].forEach((x, index) => {
      box(`StairBRailPost_${index}`, 0.06, 0.86, 0.06, mats.iron, x, lineB(x) + 0.43, -1.86, groups.stairs);
    });
    const railB = box('StairBHandrail', 2.45, 0.08, 0.11, mats.wood, -0.98, 2.53 + 0.93, -1.86, groups.stairs);
    railB.rotation.z = Math.atan2(1.4, 2.1);

    box('StairHeadNewel', 0.24, 1.15, 0.24, mats.stoneMid, 0.05, 3.2 + 0.575, -1.78, groups.stairs);
    box('StairHeadNewelCap', 0.32, 0.08, 0.32, mats.stoneLight, 0.05, 3.2 + 1.19, -1.78, groups.stairs);
  }

  function createPrismMesh(name, points, thickness, material) {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i += 1) shape.lineTo(points[i][0], points[i][1]);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    return mesh;
  }
  function buildStairwellRailing() {
    const railY = P.slabTop + 0.95;

    function post(x, z) {
      box('RailingPost', 0.1, 0.95, 0.1, mats.stoneMid, x, P.slabTop + 0.475, z, groups.battlements);
      box('RailingPostCap', 0.16, 0.07, 0.16, mats.stoneLight, x, P.slabTop + 0.98, z, groups.battlements);
    }

    // along x = 0 edge, from z 1.7 to -1.9 (stairs arrive at z < -1.9)
    for (let z = 1.6; z >= -1.85; z -= 0.575) {
      post(0.05, z);
    }
    box('RailingRailX', 0.12, 0.09, 3.6, mats.wood, 0.05, railY, -0.1, groups.battlements);

    // along z = 1.7 edge, from x -3.5 to 0
    for (let x = -3.45; x <= -0.1; x += 0.56) {
      post(x, 1.76);
    }
    box('RailingRailZ', 3.6, 0.09, 0.12, mats.wood, -1.75, railY, 1.76, groups.battlements);

    // protect the landing edge as well
    box('LandingGuard', 1.2, 0.06, 0.06, mats.iron, -2.9, 2.6, -1.0, groups.stairs);
    box('LandingGuardPostA', 0.06, 0.8, 0.06, mats.iron, -3.45, 2.2, -1.0, groups.stairs);
    box('LandingGuardPostB', 0.06, 0.8, 0.06, mats.iron, -2.35, 2.2, -1.0, groups.stairs);
  }

  // -------------------------------------------------------------------------
  // parapet and facade
  // -------------------------------------------------------------------------

  function buildParapet() {
    const h = P.parapetTop - P.slabTop;
    const y = P.slabTop + h / 2;

    box('ParapetFront', 8.0, h, 0.35, mats.stoneWall, 0, y, 3.425, groups.battlements);
    box('ParapetWest', 0.3, h, 7.2, mats.stoneWall, -3.85, y, 0, groups.battlements);
    box('ParapetEast', 0.3, h, 3.45, mats.stoneWall, 3.85, y, 1.875, groups.battlements);
    box('ParapetBack', 5.2, h, 0.3, mats.stoneWall, -1.4, y, -3.45, groups.battlements);

    // continuous cap
    box('ParapetCapFront', 8.14, 0.1, 0.47, mats.stoneLight, 0, P.parapetTop + 0.05, 3.425, groups.battlements);
    box('ParapetCapWest', 0.44, 0.1, 7.34, mats.stoneLight, -3.85, P.parapetTop + 0.05, 0, groups.battlements);
    box('ParapetCapEast', 0.44, 0.1, 3.5, mats.stoneLight, 3.85, P.parapetTop + 0.05, 1.875, groups.battlements);
    box('ParapetCapBack', 5.3, 0.1, 0.44, mats.stoneLight, -1.4, P.parapetTop + 0.05, -3.45, groups.battlements);

    addMerlons('FrontParapet', -3.8, 3.425, 'x', 7.75, mats.stoneWall);
    addMerlons('WestParapet', -3.85, -3.3, 'z', 6.7, mats.stoneWall);
    addMerlons('EastParapet', 3.85, 0.35, 'z', 3.1, mats.stoneWall);
    addMerlons('BackParapet', -3.75, -3.45, 'x', 4.9, mats.stoneWall);
  }

  function buildButtresses() {
    const corners = [
      [-3.9, -3.45],
      [3.9, -3.45],
      [-3.9, 3.45],
      [3.9, 3.45],
    ];
    corners.forEach((corner, index) => {
      box(`Buttress_${index}`, 0.62, 4.55, 0.62, mats.stoneMid, corner[0], 1.925, corner[1], groups.shell);
      box(`ButtressFoot_${index}`, 0.78, 0.55, 0.78, mats.stoneDark, corner[0], -0.12, corner[1], groups.shell);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.42, 4), mats.stoneLight);
      cap.name = `ButtressCap_${index}`;
      cap.rotation.y = Math.PI / 4;
      cap.position.set(corner[0], P.parapetTop + 0.21, corner[1]);
      groups.shell.add(cap);
    });
  }

  function buildStringCourse() {
    const y = 2.94;
    box('StringCourseFront', 8.24, 0.16, 0.18, mats.stoneLight, 0, y, 3.66, groups.shell);
    box('StringCourseBack', 8.24, 0.16, 0.18, mats.stoneLight, 0, y, -3.66, groups.shell);
    box('StringCourseWest', 0.18, 0.16, 7.4, mats.stoneLight, -4.06, y, 0, groups.shell);
    box('StringCourseEast', 0.18, 0.16, 7.4, mats.stoneLight, 4.06, y, 0, groups.shell);
  }

  // -------------------------------------------------------------------------
  // tower
  // -------------------------------------------------------------------------

  function buildTower() {
    const top = P.tower.top;
    const h = top - P.slabTop;
    const y = P.slabTop + h / 2;
    const T = 0.3;

    // tower walls on west and south; the outer shell provides east and back
    buildWall({
      name: 'TowerWestWall',
      material: mats.stoneWall,
      x: 1.35,
      z: P.tower.back,
      along: 'z',
      baseY: P.slabTop,
      width: 3.75,
      height: h,
      thickness: T,
      holes: [
        { x0: 0.75, x1: 1.45, y0: 1.1, y1: 2.2 },
        { x0: 1.95, x1: 2.65, y0: 1.1, y1: 2.2 },
      ],
    });

    buildWall({
      name: 'TowerSouthWall',
      material: mats.stoneWall,
      x: P.tower.west,
      z: 0.0,
      along: 'x',
      baseY: P.slabTop,
      width: 2.8,
      height: h,
      thickness: T,
      holes: [
        { x0: 0.9, x1: 1.9, y0: 0.0, y1: 1.9 },
      ],
    });

    // extended east outer wall (tower side, full 0.5 thickness)
    buildWall({
      name: 'TowerEastWall',
      material: mats.stoneWall,
      x: 3.75,
      z: P.tower.back,
      along: 'z',
      baseY: P.slabTop,
      width: 3.75,
      height: h,
      thickness: 0.5,
      holes: [
        { x0: 1.2, x1: 2.0, y0: 1.1, y1: 2.3 },
      ],
    });

    // extended back outer wall
    buildWall({
      name: 'TowerBackWall',
      material: mats.stoneWall,
      x: P.tower.west,
      z: -3.35,
      along: 'x',
      baseY: P.slabTop,
      width: 2.8,
      height: h,
      thickness: 0.5,
      holes: [
        { x0: 0.9, x1: 1.7, y0: 1.2, y1: 2.2 },
      ],
    });

    // outer wall of the tower keeps the same string course line
    box('TowerBeltEast', 0.16, 0.14, 3.75, mats.stoneLight, 4.06, P.slabTop + 0.09, -1.725, groups.tower);
    box('TowerBeltBack', 2.8, 0.14, 0.16, mats.stoneLight, 2.6, P.slabTop + 0.09, -3.66, groups.tower);

    // door trim and leaf (door centre at x = 2.6)
    box('TowerDoorFrameTop', 1.2, 0.12, 0.36, mats.woodLight, 2.6, P.slabTop + 1.96, 0.0, groups.tower);
    box('TowerDoorFrameWest', 0.1, 1.9, 0.36, mats.woodLight, 2.1, P.slabTop + 0.95, 0.0, groups.tower);
    box('TowerDoorFrameEast', 0.1, 1.9, 0.36, mats.woodLight, 3.1, P.slabTop + 0.95, 0.0, groups.tower);
    box('TowerDoorLeaf', 0.96, 1.86, 0.06, mats.wood, 2.6, P.slabTop + 0.93, -0.21, groups.tower);
    box('TowerDoorStrap', 0.84, 0.06, 0.02, mats.iron, 2.6, P.slabTop + 1.5, -0.25, groups.tower);

    // tower windows (west, east and back)
    windowDressing({ x: 1.35, y: P.slabTop + 1.65, z: -2.5, width: 0.7, height: 1.1, axis: 'x', outward: -1, face: 1.2 });
    windowDressing({ x: 1.35, y: P.slabTop + 1.65, z: -1.3, width: 0.7, height: 1.1, axis: 'x', outward: -1, face: 1.2 });
    windowDressing({ x: 3.75, y: P.slabTop + 1.7, z: -2.0, width: 0.8, height: 1.2, axis: 'x', outward: 1, face: 4.0 });
    windowDressing({ x: 2.5, y: P.slabTop + 1.7, z: -3.35, width: 0.8, height: 1.0, axis: 'z', outward: -1, face: -3.6 });

    // top lintel band and roof base ceiling
    box('TowerTopBand', 3.0, 0.2, 3.95, mats.stoneLight, 2.6, top - 0.1, -1.725, groups.tower);
    box('TowerCeiling', 2.5, 0.22, 3.45, mats.stoneMid, 2.6, top - 0.35, -1.725, groups.tower);

    [ -2.7, -1.7, -0.7 ].forEach((z, index) => {
      box(`TowerCeilingBeam_${index}`, 2.4, 0.14, 0.16, mats.wood, 2.6, top - 0.5, z, groups.tower);
    });
  }

  function buildTowerRoof() {
    const baseY = P.tower.top;
    const cx = 2.6;
    const cz = -1.725;

    // eave slab with overhang
    box('RoofEaveSlab', 3.7, 0.16, 4.55, mats.stoneLight, cx, baseY + 0.08, cz, groups.roof);
    box('RoofEaveFrieze', 3.5, 0.1, 4.35, mats.roofTrim, cx, baseY + 0.21, cz, groups.roof);

    const roof = new THREE.Mesh(
      createPyramidGeometry(3.5, 4.35, P.tower.roofApex - (baseY + 0.26)),
      mats.roofBlue,
    );
    roof.name = 'TowerRoofPyramid';
    roof.position.set(cx, baseY + 0.26, cz);
    groups.roof.add(roof);

    // hip caps along the four edges (thin, inset into the roof plane)
    const capMaterial = mats.roofTrim;
    const apexY = P.tower.roofApex;
    const corners = [
      [cx - 1.75, baseY + 0.26, cz - 2.175],
      [cx + 1.75, baseY + 0.26, cz - 2.175],
      [cx + 1.75, baseY + 0.26, cz + 2.175],
      [cx - 1.75, baseY + 0.26, cz + 2.175],
    ];
    corners.forEach((corner, index) => {
      const cap = box(
        `RoofHipCap_${index}`,
        0.09,
        Math.hypot(1.75, 2.175, apexY - (baseY + 0.26)) * 0.98,
        0.09,
        capMaterial,
        0,
        0,
        0,
        groups.roof,
      );
      const from = new THREE.Vector3(corner[0], corner[1], corner[2]);
      const to = new THREE.Vector3(cx, apexY, cz);
      const mid = from.clone().add(to).multiplyScalar(0.5);
      cap.position.copy(mid);
      cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    });

    // finial and flag
    box('RoofFinialBase', 0.22, 0.16, 0.22, mats.roofTrim, cx, apexY + 0.06, cz, groups.roof);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8), mats.iron);
    pole.name = 'RoofFlagPole';
    pole.position.set(cx, apexY + 0.57, cz);
    groups.roof.add(pole);
    box('RoofFlag', 0.46, 0.3, 0.03, mats.banner, cx + 0.26, apexY + 0.86, cz, groups.roof);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mats.stoneLight);
    finial.name = 'RoofFinial';
    finial.position.set(cx, apexY + 1.03, cz);
    groups.roof.add(finial);
  }

  function createPyramidGeometry(width, depth, height) {
    const w = width / 2;
    const d = depth / 2;
    const vertices = [
      // front
      [-w, 0, d], [w, 0, d], [0, height, 0],
      // right
      [w, 0, d], [w, 0, -d], [0, height, 0],
      // back
      [w, 0, -d], [-w, 0, -d], [0, height, 0],
      // left
      [-w, 0, -d], [-w, 0, d], [0, height, 0],
      // base
      [-w, 0, -d], [w, 0, -d], [w, 0, d],
      [-w, 0, -d], [w, 0, d], [-w, 0, d],
    ];
    const positions = new Float32Array(vertices.length * 3);
    vertices.forEach((vertex, index) => {
      positions[index * 3] = vertex[0];
      positions[index * 3 + 1] = vertex[1];
      positions[index * 3 + 2] = vertex[2];
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }

  // -------------------------------------------------------------------------
  // interior furnishing
  // -------------------------------------------------------------------------

  function buildInteriorFurnishings() {
    // ceiling beams
    [ -2.4, -1.2, 0, 1.2 ].forEach((z, index) => {
      box(`HallBeam_${index}`, 3.4, 0.18, 0.18, mats.wood, 1.78, P.slabBottom - 0.09, z, groups.details);
    });
    box('HallBeamFront', 7.0, 0.18, 0.18, mats.wood, 0, P.slabBottom - 0.09, 2.4, groups.details);

    // banner on the back wall
    box('BannerRod', 0.9, 0.07, 0.07, mats.iron, 1.1, 2.62, -3.03, groups.details);
    box('BannerCloth', 0.78, 1.62, 0.04, mats.banner, 1.1, 1.77, -3.05, groups.details);
    box('BannerStripe', 0.78, 0.1, 0.05, mats.stoneLight, 1.1, 1.1, -3.06, groups.details);

    // stone bench with wood seat on the east wall
    box('BenchSeat', 0.4, 0.09, 1.6, mats.woodLight, 3.22, 0.55, 1.0, groups.details);
    box('BenchLegA', 0.3, 0.5, 0.16, mats.stoneMid, 3.22, 0.25, 0.35, groups.details);
    box('BenchLegB', 0.3, 0.5, 0.16, mats.stoneMid, 3.22, 0.25, 1.65, groups.details);

    // crate and barrel
    box('Crate', 0.58, 0.58, 0.58, mats.woodLight, 2.55, 0.29, -2.2, groups.details);
    box('CrateBandA', 0.62, 0.07, 0.07, mats.wood, 2.55, 0.45, -1.9, groups.details);
    box('CrateBandB', 0.62, 0.07, 0.07, mats.wood, 2.55, 0.12, -1.9, groups.details);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.66, 14), mats.wood);
    barrel.name = 'BarrelBody';
    barrel.position.set(3.0, 0.33, 2.45);
    groups.details.add(barrel);
    [-0.2, 0.2].forEach((offset, index) => {
      const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.05, 14), mats.iron);
      hoop.name = `BarrelHoop_${index}`;
      hoop.position.set(3.0, 0.33 + offset, 2.45);
      groups.details.add(hoop);
    });

    // iron ring chandelier in the hall (fully under the ceiling slab)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 20), mats.iron);
    ring.name = 'HallChandelierRing';
    ring.rotation.x = Math.PI / 2;
    ring.position.set(1.5, 2.35, 0.6);
    groups.details.add(ring);
    for (let i = 0; i < 4; i += 1) {
      const angle = (Math.PI / 2) * i;
      const cx = 1.5 + Math.cos(angle) * 0.42;
      const cz = 0.6 + Math.sin(angle) * 0.42;
      box('ChandelierCandle', 0.06, 0.14, 0.06, mats.stoneLight, cx, 2.42, cz, groups.details);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), mats.flame);
      flame.name = 'ChandelierFlame';
      flame.position.set(cx, 2.54, cz);
      groups.details.add(flame);
    }
    box('ChandelierChain', 0.03, 0.42, 0.03, mats.iron, 1.5, 2.68, 0.6, groups.details);

    // tower room furniture
    box('TowerChest', 0.7, 0.42, 0.44, mats.wood, 3.1, P.slabTop + 0.21, -2.75, groups.details);
    box('TowerChestLid', 0.74, 0.06, 0.48, mats.woodLight, 3.1, P.slabTop + 0.45, -2.75, groups.details);
    box('TowerChestStrap', 0.72, 0.05, 0.03, mats.iron, 3.1, P.slabTop + 0.3, -2.52, groups.details);

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.26, 8), mats.iron);
    lantern.name = 'TowerLantern';
    lantern.position.set(2.55, P.slabTop + 1.95, -1.7);
    groups.details.add(lantern);
    const lanternFlame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), mats.flame);
    lanternFlame.name = 'TowerLanternFlame';
    lanternFlame.position.set(2.55, P.slabTop + 1.99, -1.7);
    groups.details.add(lanternFlame);
    box('TowerLanternChain', 0.025, 0.5, 0.025, mats.iron, 2.55, P.slabTop + 2.33, -1.7, groups.details);

    // crest above the tower door
    box('TowerCrestBack', 0.8, 0.64, 0.06, mats.stoneLight, 2.6, 5.5, 0.19, groups.tower);
    box('TowerCrestPlate', 0.64, 0.5, 0.07, mats.banner, 2.6, 5.5, 0.23, groups.tower);
    const crestMark = box('TowerCrestMark', 0.18, 0.18, 0.03, mats.stoneLight, 2.6, 5.52, 0.28, groups.tower);
    crestMark.rotation.z = Math.PI / 4;

    // stone base course breaks up the long facade walls
    box('BaseCourseFrontWest', 2.9, 0.1, 0.16, mats.stoneLight, -2.55, 1.1, 3.62, groups.shell);
    box('BaseCourseFrontEast', 2.9, 0.1, 0.16, mats.stoneLight, 2.55, 1.1, 3.62, groups.shell);
    box('BaseCourseBack', 8.2, 0.1, 0.16, mats.stoneLight, 0, 1.1, -3.62, groups.shell);
    box('BaseCourseWest', 0.16, 0.1, 7.35, mats.stoneLight, -4.02, 1.1, 0, groups.shell);
    box('BaseCourseEast', 0.16, 0.1, 7.35, mats.stoneLight, 4.02, 1.1, 0, groups.shell);

    // floor border inlay, leaving the gate threshold clear
    box('FloorBorderWest', 0.3, 0.025, 6.2, mats.stoneMid, -3.35, 0.0125, 0, groups.floor);
    box('FloorBorderEast', 0.3, 0.025, 6.2, mats.stoneMid, 3.35, 0.0125, 0, groups.floor);
    box('FloorBorderBack', 6.4, 0.025, 0.3, mats.stoneMid, 0, 0.0125, -2.95, groups.floor);
    box('FloorBorderFrontWest', 2.2, 0.025, 0.3, mats.stoneMid, -2.4, 0.0125, 2.95, groups.floor);
    box('FloorBorderFrontEast', 2.2, 0.025, 0.3, mats.stoneMid, 2.4, 0.0125, 2.95, groups.floor);

    // terrace flag poles
    [-3.2, 3.2].forEach((x, index) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.0, 8), mats.wood);
      pole.name = `TerraceFlagPole_${index}`;
      pole.position.set(x, P.slabTop + 1.0, 3.25);
      groups.details.add(pole);
      box(`TerraceFlag_${index}`, 0.42, 0.3, 0.03, mats.banner, x + 0.24, P.slabTop + 1.72, 3.25, groups.details);
    });
  }

  function buildTorches() {
    addTorch(-1.8, 2.0, 3.68, 0, 1);
    addTorch(1.8, 2.0, 3.68, 0, 1);
    addTorch(-3.44, 1.85, 0.3, 1, 0);
    addTorch(3.44, 1.85, 0.3, -1, 0);
    addTorch(-3.44, 2.5, -0.9, 1, 0);
    addTorch(3.42, P.slabTop + 1.5, -0.85, -1, 0);
  }
};



