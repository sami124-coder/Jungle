const THREE = require('three');

// ---------------------------------------------------------------------------
// 白花奇幻树 · 设计说明
// 参考：月泉水晶花园，亭子两侧的白花树。
// 轮廓：4.4 m 高、4.4 m 冠幅；1.3 m 处分为 4 根主枝，再分两级细枝；
//       外缘花簇小而疏，内部花簇大而密，部分外侧枝条下垂形成垂枝。
// 支撑：金色偏棕树干与根部盘根，落在 0.9 m 半径浅灰石质树池内，池内蓝紫地被。
// 材质：树皮 #B08A5A 纵向纹理 roughness 0.6；花簇 #FFFDF6 主色 + 15% #A98BE8，
//       轻微自发光表现夜色莹白；石池浅灰粗糙石材。
// 细节：每团花簇由 25-38 朵低面五瓣花与少量发光花蕾组成，不做光滑球。
// ---------------------------------------------------------------------------
const ASSET_BRIEF = {
  identity: {
    objectClass: 'fantasy blossom tree',
    confidence: 1,
    assumptions: [
      '冠幅按最大花簇外缘计约 4.4 m',
      '树池顶面约 0.12 m，与花园 y=0 地面齐平',
    ],
  },
  orientation: {
    up: '+Y',
    front: '+Z',
  },
  silhouette: {
    primaryMasses: ['TreeTrunk', 'CanopyPivot', 'StonePool'],
    proportions:
      'trunk split at 1.3 m; canopy from about 1.7 m to 4.4 m; canopy spread 4.4 m; pool radius 0.9 m',
    identityCues: [
      'four golden-brown primaries with visible forks',
      '30 airy blossom puffs, small at rim and large inside',
      'drooping outer twigs',
      'pale stone tree pool with blue-violet groundcover',
    ],
  },
  parts: [
    {
      id: 'TreeTrunk',
      level: 'macro',
      role: 'support, scale and warm golden-brown vertical',
      parent: 'ModelRoot',
      geometryStrategy: 'tapered swept trunk with twist, bark texture and root spurs',
      materialRole: 'bark',
      moving: false,
    },
    {
      id: 'CanopyPivot',
      level: 'macro',
      role: 'branches, blossom puffs and canopy silhouette',
      parent: 'ModelRoot',
      geometryStrategy:
        'four tapered curved primaries, eight secondaries and twenty-four twigs; 30 blossom clusters of low-poly five-petal flowers',
      materialRole: 'bark, blossomWhite, blossomPurple, glowBud',
      moving: false,
    },
    {
      id: 'StonePool',
      level: 'meso',
      role: 'ground contact and readable planter',
      parent: 'ModelRoot',
      geometryStrategy: 'low tapered stone cylinder with rounded torus lip and recessed soil',
      materialRole: 'stone, soil',
      moving: false,
    },
    {
      id: 'Groundcover',
      level: 'micro',
      role: 'blue-violet carpet inside the tree pool',
      parent: 'ModelRoot',
      geometryStrategy: 'instanced low-poly blossoms and leaf mounds between trunk and rim',
      materialRole: 'groundPurple, groundPale, groundLeaf',
      moving: false,
    },
  ],
  materialRoles: {
    bark: {
      baseColor: 0xb08a5a,
      roughness: 0.6,
      metalness: 0.02,
      detail: 'procedural vertical grain, darker fissures, faint gold highlight',
    },
    blossomWhite: {
      baseColor: 0xfffdf6,
      roughness: 0.72,
      metalness: 0,
      emissive: 0xfffdf6,
      emissiveIntensity: 0.15,
    },
    blossomPurple: {
      baseColor: 0xa98be8,
      roughness: 0.7,
      metalness: 0,
      emissive: 0x7f5fc4,
      emissiveIntensity: 0.12,
    },
    glowBud: {
      baseColor: 0xfff6dc,
      roughness: 0.4,
      metalness: 0,
      emissive: 0xfff3d6,
      emissiveIntensity: 0.85,
    },
    stone: {
      baseColor: 0xd6d0c2,
      roughness: 0.85,
      metalness: 0.02,
      detail: 'mottled pale limestone with lichen flecks',
    },
    soil: {
      baseColor: 0x3b2e24,
      roughness: 0.98,
      metalness: 0,
    },
    groundPurple: {
      baseColor: 0x8e6bd6,
      roughness: 0.76,
      metalness: 0,
    },
    groundPale: {
      baseColor: 0x9fa8e8,
      roughness: 0.72,
      metalness: 0,
    },
    groundLeaf: {
      baseColor: 0x3f6a5c,
      roughness: 0.82,
      metalness: 0,
    },
  },
  details: [
    {
      id: 'TrunkTwist',
      region: 'TreeTrunk',
      kind: 'ridge',
      affects: 'geometry',
      implementation: 'swept rings with twisted frame plus vertical bark grain map',
      scale: 'full trunk height',
      confidence: 1,
    },
    {
      id: 'RootFlare',
      region: 'TreeTrunk/base',
      kind: 'ridge',
      affects: 'geometry',
      implementation: 'five tapered root spurs flowing onto the soil',
      scale: '0.55 m radius',
      confidence: 1,
    },
    {
      id: 'BlossomHeads',
      region: 'CanopyPivot',
      kind: 'geometry',
      affects: 'geometry',
      implementation:
        '25-38 instanced five-petal blossoms per cluster, scattered on an open ellipsoid shell',
      scale: '0.35-0.82 m clusters',
      confidence: 1,
    },
    {
      id: 'GlowBuds',
      region: 'CanopyPivot',
      kind: 'emissive',
      affects: 'material',
      implementation: 'five tiny emissive buds inside each cluster',
      scale: '0.03 m',
      confidence: 1,
    },
    {
      id: 'PoolLichen',
      region: 'StonePool',
      kind: 'material',
      affects: 'material',
      implementation: 'sparse olive flecks inside the stone texture',
      scale: 'micro',
      confidence: 0.9,
    },
  ],
  detailBudget: {
    must: [
      '4.4 m height and 4.4 m canopy spread',
      '4 primaries with two further twig levels',
      '30 blossom clusters with gaps, 15% purple',
      'drooping outer branches',
      '0.9 m stone pool with blue-violet groundcover',
    ],
    optional: ['glow buds', 'root spurs', 'leaf mounds'],
  },
};

const UP = new THREE.Vector3(0, 1, 0);
const SPLIT_Y = 1.28;
const TARGET_HEIGHT = 4.4;
const TARGET_CANOPY_WIDTH = 4.4;

function mulberry32(seed) {
  let state = seed >>> 0;
  return function random() {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function perpendicularTo(vector) {
  const reference =
    Math.abs(vector.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  return new THREE.Vector3().crossVectors(vector, reference).normalize();
}

// Sweep a tapered, irregular closed tube through a polyline.
function createLimbGeometry(points, radii, radialSegments, options = {}) {
  const {
    twist = 0,
    irregular = 0.045,
    vScale = 1.6,
    seed = 1,
    capStart = true,
    capEnd = true,
  } = options;

  const random = mulberry32(seed);
  const phases = [random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2];

  const tangents = points.map((point, index) => {
    const previous = points[Math.max(0, index - 1)];
    const next = points[Math.min(points.length - 1, index + 1)];
    const tangent = new THREE.Vector3().subVectors(next, previous);
    if (tangent.lengthSq() < 1e-10) {
      return new THREE.Vector3(0, 1, 0);
    }
    return tangent.normalize();
  });

  const frames = [];
  let normal = perpendicularTo(tangents[0]);
  for (let index = 0; index < points.length; index += 1) {
    if (index > 0) {
      const rotation = new THREE.Quaternion().setFromUnitVectors(
        tangents[index - 1],
        tangents[index],
      );
      normal = normal.clone().applyQuaternion(rotation).normalize();
    }
    const binormal = new THREE.Vector3().crossVectors(tangents[index], normal).normalize();
    frames.push({ normal: normal.clone(), binormal });
  }

  const lengths = [0];
  for (let index = 1; index < points.length; index += 1) {
    lengths.push(lengths[index - 1] + points[index].distanceTo(points[index - 1]));
  }

  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const ringCount = points.length;

  for (let ring = 0; ring < ringCount; ring += 1) {
    const point = points[ring];
    const frame = frames[ring];
    const angleOffset = twist * (ring / Math.max(1, ringCount - 1));
    for (let segment = 0; segment < radialSegments; segment += 1) {
      const angle = (segment / radialSegments) * Math.PI * 2 + angleOffset;
      const wobble =
        1 +
        irregular *
          (Math.sin(angle * 5 + phases[0] + ring * 1.7) * 0.55 +
            Math.sin(angle * 3 + phases[1] - ring * 0.9) * 0.3 +
            Math.sin(angle * 8 + phases[2] + ring * 0.4) * 0.15);
      const radius = radii[ring] * wobble;
      const direction = new THREE.Vector3()
        .addScaledVector(frame.normal, Math.cos(angle))
        .addScaledVector(frame.binormal, Math.sin(angle))
        .normalize();
      positions.push(
        point.x + direction.x * radius,
        point.y + direction.y * radius,
        point.z + direction.z * radius,
      );
      normals.push(direction.x, direction.y, direction.z);
      uvs.push(segment / radialSegments, lengths[ring] * vScale);
    }
  }

  for (let ring = 0; ring < ringCount - 1; ring += 1) {
    for (let segment = 0; segment < radialSegments; segment += 1) {
      const nextSegment = (segment + 1) % radialSegments;
      const a = ring * radialSegments + segment;
      const b = ring * radialSegments + nextSegment;
      const c = (ring + 1) * radialSegments + segment;
      const d = (ring + 1) * radialSegments + nextSegment;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  if (capStart) {
    const centerIndex = positions.length / 3;
    positions.push(points[0].x, points[0].y, points[0].z);
    normals.push(-tangents[0].x, -tangents[0].y, -tangents[0].z);
    uvs.push(0.5, 0);
    for (let segment = 0; segment < radialSegments; segment += 1) {
      const nextSegment = (segment + 1) % radialSegments;
      indices.push(centerIndex, nextSegment, segment);
    }
  }

  if (capEnd) {
    const lastRing = ringCount - 1;
    const centerIndex = positions.length / 3;
    positions.push(
      points[lastRing].x,
      points[lastRing].y,
      points[lastRing].z,
    );
    normals.push(tangents[lastRing].x, tangents[lastRing].y, tangents[lastRing].z);
    uvs.push(0.5, lengths[lastRing] * vScale);
    for (let segment = 0; segment < radialSegments; segment += 1) {
      const nextSegment = (segment + 1) % radialSegments;
      const a = lastRing * radialSegments + segment;
      const b = lastRing * radialSegments + nextSegment;
      indices.push(centerIndex, a, b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

function makeCurvePoints(origin, azimuthDeg, elevationDeg, length, droop, segments, wobble, seed) {
  const random = mulberry32(seed);
  const azimuth = THREE.MathUtils.degToRad(azimuthDeg);
  const elevation = THREE.MathUtils.degToRad(elevationDeg);
  const horizontalX = Math.sin(azimuth);
  const horizontalZ = Math.cos(azimuth);
  const sideX = horizontalZ;
  const sideZ = -horizontalX;
  const phase = random() * Math.PI * 2;
  const points = [];
  for (let index = 0; index <= segments; index += 1) {
    const t = index / segments;
    const horizontal = Math.cos(elevation) * length * t;
    const vertical = Math.sin(elevation) * length * t - droop * t * t;
    const lateral = Math.sin(t * Math.PI * 1.35 + phase) * wobble * t;
    points.push(
      new THREE.Vector3(
        origin.x + horizontalX * horizontal + sideX * lateral,
        origin.y + vertical,
        origin.z + horizontalZ * horizontal + sideZ * lateral,
      ),
    );
  }
  return points;
}

function taperRadii(count, startRadius, endRadius, baseBulge = 0.1) {
  const radii = [];
  for (let index = 0; index < count; index += 1) {
    const t = index / (count - 1);
    const radius = startRadius + (endRadius - startRadius) * Math.pow(t, 0.78);
    radii.push(radius * (1 + baseBulge * Math.exp(-t * 6)));
  }
  return radii;
}

function samplePolyline(points, t) {
  const scaled = clamp(t, 0, 1) * (points.length - 1);
  const low = Math.floor(scaled);
  const high = Math.min(points.length - 1, low + 1);
  const mix = scaled - low;
  return new THREE.Vector3().lerpVectors(points[low], points[high], mix);
}

function createBlossomGeometry() {
  const positions = [];
  const normals = [];

  const pushFace = (a, b, c, hint) => {
    const ab = new THREE.Vector3().subVectors(b, a);
    const ac = new THREE.Vector3().subVectors(c, a);
    const normal = new THREE.Vector3().crossVectors(ab, ac);
    if (normal.lengthSq() < 1e-12) return;
    normal.normalize();
    const flip = normal.dot(hint) < 0;
    const vertices = flip ? [a, c, b] : [a, b, c];
    const faceNormal = flip ? normal.multiplyScalar(-1) : normal;
    vertices.forEach((vertex) => {
      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(faceNormal.x, faceNormal.y, faceNormal.z);
    });
  };

  const petalCount = 5;
  for (let petal = 0; petal < petalCount; petal += 1) {
    const angle = (petal / petalCount) * Math.PI * 2;
    const dir = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const side = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
    const inner = new THREE.Vector3(dir.x * 0.014, 0.018, dir.z * 0.014);
    const left = new THREE.Vector3(
      dir.x * 0.052 - side.x * 0.03,
      0.009,
      dir.z * 0.052 - side.z * 0.03,
    );
    const right = new THREE.Vector3(
      dir.x * 0.052 + side.x * 0.03,
      0.009,
      dir.z * 0.052 + side.z * 0.03,
    );
    const tip = new THREE.Vector3(dir.x * 0.095, 0.035, dir.z * 0.095);

    pushFace(inner, left, tip, UP);
    pushFace(inner, tip, right, UP);
    pushFace(inner, right, left, new THREE.Vector3(0, -1, 0));
    pushFace(left, right, tip, dir.clone().setY(0.25).normalize());
  }

  const centerTop = new THREE.Vector3(0, 0.046, 0);
  const ring = [];
  for (let index = 0; index < 3; index += 1) {
    const angle = (index / 3) * Math.PI * 2 + Math.PI / 6;
    ring.push(new THREE.Vector3(Math.cos(angle) * 0.02, 0.012, Math.sin(angle) * 0.02));
  }
  const budCenter = new THREE.Vector3(0, 0.026, 0);
  for (let index = 0; index < 3; index += 1) {
    const current = ring[index];
    const next = ring[(index + 1) % 3];
    const hint = current
      .clone()
      .add(next)
      .add(centerTop)
      .multiplyScalar(1 / 3)
      .sub(budCenter);
    pushFace(current, next, centerTop, hint);
    pushFace(next, current, budCenter, hint);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

function mergeGeometryEntries(entries) {
  if (!entries || entries.length === 0) return null;

  const identity = new THREE.Matrix4();
  let totalVertices = 0;
  let hasColor = false;
  let hasUv = false;
  const prepared = entries.map((entry) => {
    const source = entry.geometry;
    const geometry = source.index ? source.toNonIndexed() : source;
    const count = geometry.attributes.position.count;
    totalVertices += count;
    if (entry.color) hasColor = true;
    if (geometry.attributes.uv) hasUv = true;
    return {
      geometry,
      count,
      matrix: entry.matrix || identity,
      color: entry.color || null,
    };
  });

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const colors = hasColor ? new Float32Array(totalVertices * 3) : null;
  const uvs = hasUv ? new Float32Array(totalVertices * 2) : null;
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  const white = new THREE.Color(0xffffff);
  let offset = 0;

  prepared.forEach((entry) => {
    const positionAttribute = entry.geometry.attributes.position;
    const normalAttribute = entry.geometry.attributes.normal;
    const uvAttribute = entry.geometry.attributes.uv;
    normalMatrix.getNormalMatrix(entry.matrix);
    for (let index = 0; index < entry.count; index += 1) {
      vertex.fromBufferAttribute(positionAttribute, index).applyMatrix4(entry.matrix);
      positions[offset * 3] = vertex.x;
      positions[offset * 3 + 1] = vertex.y;
      positions[offset * 3 + 2] = vertex.z;

      if (normalAttribute) {
        normal
          .fromBufferAttribute(normalAttribute, index)
          .applyMatrix3(normalMatrix)
          .normalize();
        normals[offset * 3] = normal.x;
        normals[offset * 3 + 1] = normal.y;
        normals[offset * 3 + 2] = normal.z;
      }

      if (colors) {
        const color = entry.color || white;
        colors[offset * 3] = color.r;
        colors[offset * 3 + 1] = color.g;
        colors[offset * 3 + 2] = color.b;
      }

      if (uvs) {
        if (uvAttribute) {
          uvs[offset * 2] = uvAttribute.getX(index);
          uvs[offset * 2 + 1] = uvAttribute.getY(index);
        } else {
          uvs[offset * 2] = 0;
          uvs[offset * 2 + 1] = 0;
        }
      }

      offset += 1;
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  if (colors) {
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  if (uvs) {
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  }
  geometry.computeBoundingSphere();
  return geometry;
}

function mergeMeshChildrenByMaterial(group, prefix) {
  const buckets = new Map();
  group.children.slice().forEach((child) => {
    if (!child.isMesh) return;
    child.updateMatrix();
    const material = child.material;
    const key = material && material.name ? material.name : 'material';
    if (!buckets.has(key)) {
      buckets.set(key, { material, entries: [] });
    }
    buckets.get(key).entries.push({
      geometry: child.geometry,
      matrix: child.matrix.clone(),
    });
    group.remove(child);
  });

  buckets.forEach((bucket, key) => {
    const geometry = mergeGeometryEntries(bucket.entries);
    if (!geometry) return;
    const mesh = new THREE.Mesh(geometry, bucket.material);
    mesh.name = `${prefix}_${key}`;
    group.add(mesh);
  });
}

function createBarkMaps() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 512;
  const context = colorCanvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is required for bark texture');

  context.fillStyle = '#B08A5A';
  context.fillRect(0, 0, 256, 512);

  const random = mulberry32(4242);
  for (let index = 0; index < 185; index += 1) {
    const x = random() * 256;
    const width = 2 + random() * 11;
    const dark = random() > 0.42;
    context.strokeStyle = dark
      ? `rgba(78, 50, 24, ${0.22 + random() * 0.42})`
      : `rgba(236, 202, 146, ${0.14 + random() * 0.32})`;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(x, -10);
    let currentX = x;
    for (let y = 0; y <= 522; y += 34) {
      currentX += (random() - 0.5) * 11;
      context.lineTo(currentX, y);
    }
    context.stroke();
  }

  for (let index = 0; index < 36; index += 1) {
    const x = random() * 256;
    const width = 5 + random() * 12;
    context.strokeStyle = `rgba(62, 39, 18, ${0.24 + random() * 0.26})`;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(x, -10);
    let currentX = x;
    for (let y = 0; y <= 522; y += 52) {
      currentX += (random() - 0.5) * 7;
      context.lineTo(currentX, y);
    }
    context.stroke();
  }

  for (let index = 0; index < 340; index += 1) {
    const x = random() * 256;
    const y = random() * 512;
    const height = 6 + random() * 34;
    context.strokeStyle =
      random() > 0.5 ? 'rgba(84, 58, 34, 0.24)' : 'rgba(238, 210, 160, 0.18)';
    context.lineWidth = 0.8 + random() * 1.2;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + (random() - 0.5) * 3, y + height);
    context.stroke();
  }

  for (let index = 0; index < 9; index += 1) {
    const x = 20 + random() * 216;
    const y = 40 + random() * 430;
    context.strokeStyle = 'rgba(78, 52, 30, 0.35)';
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(x, y, 3 + random() * 5, 7 + random() * 12, random() * Math.PI, 0, Math.PI * 2);
    context.stroke();
  }

  const colorTexture = new THREE.CanvasTexture(colorCanvas);
  colorTexture.colorSpace = THREE.SRGBColorSpace;
  colorTexture.wrapS = THREE.RepeatWrapping;
  colorTexture.wrapT = THREE.RepeatWrapping;
  colorTexture.anisotropy = 4;
  colorTexture.needsUpdate = true;

  const roughnessCanvas = document.createElement('canvas');
  roughnessCanvas.width = 128;
  roughnessCanvas.height = 256;
  const roughnessContext = roughnessCanvas.getContext('2d');
  if (!roughnessContext) throw new Error('Canvas 2D context is required for bark roughness');
  roughnessContext.fillStyle = '#9A9A9A';
  roughnessContext.fillRect(0, 0, 128, 256);
  const roughRandom = mulberry32(9911);
  for (let index = 0; index < 260; index += 1) {
    const value = 120 + Math.floor(roughRandom() * 80);
    roughRandom();
    roughnessContext.strokeStyle = `rgba(${value}, ${value}, ${value}, 0.5)`;
    roughContextLine(roughnessContext, roughRandom);
  }

  const roughnessTexture = new THREE.CanvasTexture(roughnessCanvas);
  roughnessTexture.colorSpace = THREE.NoColorSpace;
  roughnessTexture.wrapS = THREE.RepeatWrapping;
  roughnessTexture.wrapT = THREE.RepeatWrapping;
  roughnessTexture.needsUpdate = true;

  return { colorTexture, roughnessTexture };
}

function roughContextLine(context, random) {
  const x = random() * 128;
  const y = random() * 256;
  context.lineWidth = 1 + random() * 3;
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x + (random() - 0.5) * 4, y + 10 + random() * 40);
  context.stroke();
}

function createStoneMaps() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 256;
  const context = colorCanvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is required for stone texture');

  context.fillStyle = '#BDB4A2';
  context.fillRect(0, 0, 256, 256);
  const random = mulberry32(7311);

  for (let index = 0; index < 110; index += 1) {
    const x = random() * 256;
    const y = random() * 256;
    const radius = 4 + random() * 28;
    const warm = random() > 0.55;
    context.fillStyle = warm
      ? `rgba(164, 151, 128, ${0.12 + random() * 0.2})`
      : `rgba(240, 235, 222, ${0.1 + random() * 0.18})`;
    context.beginPath();
    context.ellipse(x, y, radius, radius * (0.5 + random() * 0.7), random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }

  for (let index = 0; index < 620; index += 1) {
    const value = random();
    context.fillStyle =
      value > 0.85
        ? 'rgba(108, 102, 90, 0.45)'
        : value > 0.5
          ? 'rgba(154, 146, 132, 0.5)'
          : 'rgba(252, 248, 238, 0.42)';
    const size = 0.6 + random() * 1.9;
    context.fillRect(random() * 256, random() * 256, size, size);
  }

  for (let index = 0; index < 5; index += 1) {
    const x = 12 + index * 51;
    context.strokeStyle = 'rgba(104, 97, 84, 0.5)';
    context.lineWidth = 1.8;
    context.beginPath();
    context.moveTo(x, -4);
    context.bezierCurveTo(x + 3, 80, x - 3, 170, x + 1, 260);
    context.stroke();
  }

  context.strokeStyle = 'rgba(112, 105, 92, 0.35)';
  context.lineWidth = 1.2;
  for (let index = 0; index < 3; index += 1) {
    const y = 24 + index * 84;
    context.beginPath();
    context.moveTo(-4, y);
    context.bezierCurveTo(80, y + 2, 176, y - 2, 260, y + 1);
    context.stroke();
  }

  for (let index = 0; index < 26; index += 1) {
    const x = random() * 256;
    const y = random() * 256;
    context.fillStyle = `rgba(126, 138, 108, ${0.12 + random() * 0.18})`;
    context.beginPath();
    context.arc(x, y, 1 + random() * 4, 0, Math.PI * 2);
    context.fill();
  }

  for (let index = 0; index < 7; index += 1) {
    context.strokeStyle = 'rgba(150, 143, 128, 0.35)';
    context.lineWidth = 0.8;
    context.beginPath();
    const x = random() * 256;
    const y = random() * 256;
    context.moveTo(x, y);
    context.lineTo(x + (random() - 0.5) * 60, y + (random() - 0.5) * 60);
    context.stroke();
  }

  const colorTexture = new THREE.CanvasTexture(colorCanvas);
  colorTexture.colorSpace = THREE.SRGBColorSpace;
  colorTexture.wrapS = THREE.RepeatWrapping;
  colorTexture.wrapT = THREE.RepeatWrapping;
  colorTexture.repeat.set(2.5, 1.4);
  colorTexture.anisotropy = 4;
  colorTexture.needsUpdate = true;

  const roughnessCanvas = document.createElement('canvas');
  roughnessCanvas.width = 128;
  roughnessCanvas.height = 128;
  const roughnessContext = roughnessCanvas.getContext('2d');
  if (!roughnessContext) throw new Error('Canvas 2D context is required for stone roughness');
  roughnessContext.fillStyle = '#D2D2D2';
  roughnessContext.fillRect(0, 0, 128, 128);
  const roughRandom = mulberry32(5519);
  for (let index = 0; index < 500; index += 1) {
    const value = 170 + Math.floor(roughRandom() * 55);
    roughnessContext.fillStyle = `rgba(${value}, ${value}, ${value}, 0.4)`;
    roughnessContext.fillRect(roughRandom() * 128, roughRandom() * 128, 1.5, 1.5);
  }
  const roughnessTexture = new THREE.CanvasTexture(roughnessCanvas);
  roughnessTexture.colorSpace = THREE.NoColorSpace;
  roughnessTexture.wrapS = THREE.RepeatWrapping;
  roughnessTexture.wrapT = THREE.RepeatWrapping;
  roughnessTexture.repeat.set(2.5, 1.4);
  roughnessTexture.needsUpdate = true;

  return { colorTexture, roughnessTexture };
}

function createMaterials() {
  const barkMaps = createBarkMaps();
  const stoneMaps = createStoneMaps();

  const bark = new THREE.MeshStandardMaterial({
    color: 0xefe0c9,
    map: barkMaps.colorTexture,
    roughnessMap: barkMaps.roughnessTexture,
    roughness: 1,
    metalness: 0.02,
  });
  bark.name = 'bark';

  const barkTwig = new THREE.MeshStandardMaterial({
    color: 0xd9bc8c,
    map: barkMaps.colorTexture,
    roughness: 0.62,
    metalness: 0.01,
  });
  barkTwig.name = 'barkTwig';

  const stone = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stoneMaps.colorTexture,
    roughnessMap: stoneMaps.roughnessTexture,
    roughness: 1,
    metalness: 0.02,
  });
  stone.name = 'stone';

  const stoneDark = new THREE.MeshStandardMaterial({
    color: 0x9c9484,
    roughness: 0.92,
    metalness: 0.02,
  });
  stoneDark.name = 'stoneDark';

  const soil = new THREE.MeshStandardMaterial({
    color: 0x3b2e24,
    roughness: 0.98,
    metalness: 0,
  });
  soil.name = 'soil';

  const blossomWhite = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0,
    emissive: 0xfffdf6,
    emissiveIntensity: 0.15,
  });
  blossomWhite.name = 'blossomWhite';

  const blossomPurple = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.7,
    metalness: 0,
    emissive: 0x8f6fe0,
    emissiveIntensity: 0.12,
  });
  blossomPurple.name = 'blossomPurple';

  const glowBud = new THREE.MeshStandardMaterial({
    color: 0xfff6dc,
    roughness: 0.4,
    metalness: 0,
    emissive: 0xfff3d6,
    emissiveIntensity: 0.85,
  });
  glowBud.name = 'glowBud';

  const groundPurple = new THREE.MeshStandardMaterial({
    color: 0x8e6bd6,
    roughness: 0.76,
    metalness: 0,
    emissive: 0x5b3fa0,
    emissiveIntensity: 0.06,
  });
  groundPurple.name = 'groundPurple';

  const groundPale = new THREE.MeshStandardMaterial({
    color: 0x9fa8e8,
    roughness: 0.72,
    metalness: 0,
    emissive: 0x5c6bb0,
    emissiveIntensity: 0.05,
  });
  groundPale.name = 'groundPale';

  const groundLeaf = new THREE.MeshStandardMaterial({
    color: 0x3f6a5c,
    roughness: 0.82,
    metalness: 0,
  });
  groundLeaf.name = 'groundLeaf';

  return {
    bark,
    barkTwig,
    stone,
    stoneDark,
    soil,
    blossomWhite,
    blossomPurple,
    glowBud,
    groundPurple,
    groundPale,
    groundLeaf,
  };
}

module.exports = function previewModule(moduleRoot, runtime) {
  const { helpers, logger } = runtime;
  helpers.clearGroup(moduleRoot);

  const root = new THREE.Group();
  root.name = 'ModelRoot';
  root.userData.assetBrief = ASSET_BRIEF;
  moduleRoot.add(root);

  const materials = createMaterials();

  const trunkGroup = new THREE.Group();
  trunkGroup.name = 'TreeTrunk';
  root.add(trunkGroup);

  const canopyPivot = new THREE.Group();
  canopyPivot.name = 'CanopyPivot';
  canopyPivot.position.y = SPLIT_Y;
  root.add(canopyPivot);

  const canopyFit = new THREE.Group();
  canopyFit.name = 'CanopyFit';
  canopyPivot.add(canopyFit);

  const branchGroup = new THREE.Group();
  branchGroup.name = 'CanopyBranches';
  canopyFit.add(branchGroup);

  const poolGroup = new THREE.Group();
  poolGroup.name = 'StonePool';
  root.add(poolGroup);

  const groundcoverGroup = new THREE.Group();
  groundcoverGroup.name = 'Groundcover';
  root.add(groundcoverGroup);

  // Limbs are merged per parent/material after construction, so the tree ships
  // as a couple of static meshes instead of one GameObject per branch.
  const limbBuckets = new Map();
  const addLimb = (parent, name, points, radii, radialSegments, material, options) => {
    const geometry = createLimbGeometry(points, radii, radialSegments, options);
    const key = `${parent.name}|${material.name}`;
    if (!limbBuckets.has(key)) {
      limbBuckets.set(key, { parent, material, geometries: [] });
    }
    limbBuckets.get(key).geometries.push(geometry);
    return null;
  };

  const flushLimbBuckets = () => {
    limbBuckets.forEach((bucket) => {
      const geometry = mergeGeometryEntries(
        bucket.geometries.map((limbGeometry) => ({ geometry: limbGeometry })),
      );
      if (!geometry) return;
      const suffix = bucket.material.name === 'barkTwig' ? 'Twigs' : 'Bark';
      const mesh = new THREE.Mesh(geometry, bucket.material);
      mesh.name = `${bucket.parent.name}_${suffix}`;
      bucket.parent.add(mesh);
    });
    limbBuckets.clear();
  };

  // -------------------------------------------------------------------------
  // Trunk and root flare
  // -------------------------------------------------------------------------
  const trunkPoints = [
    new THREE.Vector3(0, 0.14, 0),
    new THREE.Vector3(0.03, 0.28, 0.016),
    new THREE.Vector3(-0.018, 0.5, 0.032),
    new THREE.Vector3(0.032, 0.72, -0.018),
    new THREE.Vector3(-0.026, 0.96, 0.022),
    new THREE.Vector3(0.018, 1.16, -0.008),
    new THREE.Vector3(0, 1.34, 0),
  ];
  const trunkRadii = [0.4, 0.345, 0.292, 0.256, 0.23, 0.208, 0.19];
  addLimb(
    trunkGroup,
    'TreeTrunk_Trunk',
    trunkPoints,
    trunkRadii,
    24,
    materials.bark,
    { twist: 0.62, irregular: 0.115, vScale: 1.7, seed: 701, capStart: true, capEnd: true },
  );

  const roots = [
    { azimuth: 8, startY: 0.54, elevation: -32, length: 0.82, radius: 0.16 },
    { azimuth: 63, startY: 0.46, elevation: -29, length: 0.72, radius: 0.14 },
    { azimuth: 121, startY: 0.52, elevation: -28, length: 0.88, radius: 0.15 },
    { azimuth: 187, startY: 0.42, elevation: -26, length: 0.66, radius: 0.13 },
    { azimuth: 249, startY: 0.5, elevation: -30, length: 0.8, radius: 0.15 },
    { azimuth: 314, startY: 0.47, elevation: -31, length: 0.7, radius: 0.14 },
  ];
  roots.forEach((root, index) => {
    const start = new THREE.Vector3(0, root.startY, 0);
    const points = makeCurvePoints(
      start,
      root.azimuth,
      root.elevation,
      root.length,
      0.03,
      6,
      0.05,
      5100 + index * 17,
    );
    points[0].set(0, root.startY + 0.02, 0);
    const radii = taperRadii(points.length, root.radius, 0.03, 0.1);
    addLimb(
      trunkGroup,
      `TreeTrunk_RootSpur_${index + 1}`,
      points,
      radii,
      8,
      materials.bark,
      { twist: 0.1, irregular: 0.07, vScale: 1.8, seed: 5200 + index * 9 },
    );
  });

  const stubs = [
    { y: 0.58, azimuth: 42, elevation: 24, length: 0.24, radius: 0.052 },
    { y: 0.83, azimuth: 172, elevation: 16, length: 0.2, radius: 0.042 },
    { y: 1.02, azimuth: 262, elevation: 30, length: 0.19, radius: 0.036 },
  ];
  stubs.forEach((stub, index) => {
    const azimuth = THREE.MathUtils.degToRad(stub.azimuth);
    const start = new THREE.Vector3(
      Math.sin(azimuth) * 0.17,
      stub.y,
      Math.cos(azimuth) * 0.17,
    );
    const points = makeCurvePoints(
      start,
      stub.azimuth,
      stub.elevation,
      stub.length,
      0.015,
      3,
      0.012,
      6100 + index * 23,
    );
    addLimb(
      trunkGroup,
      `TreeTrunk_KnotStub_${index + 1}`,
      points,
      taperRadii(points.length, stub.radius, 0.014, 0.05),
      7,
      materials.bark,
      { twist: 0.2, irregular: 0.08, vScale: 2.2, seed: 6200 + index * 11 },
    );
  });

  // -------------------------------------------------------------------------
  // Branch skeleton and blossom cluster centers
  // -------------------------------------------------------------------------
  const clusterSpecs = [];
  const addCluster = (position, radius) => {
    clusterSpecs.push({
      position: position.clone(),
      radius,
    });
  };

  const primaries = [
    { azimuth: 18, elevation: 68, length: 1.7, seed: 2101, size: 1 },
    { azimuth: 108, elevation: 58, length: 1.58, seed: 2203, size: 0.95 },
    { azimuth: 200, elevation: 66, length: 1.66, seed: 2309, size: 1.03 },
    { azimuth: 292, elevation: 61, length: 1.62, seed: 2411, size: 0.97 },
  ];

  primaries.forEach((primary, primaryIndex) => {
    const primaryStart = new THREE.Vector3(0, 0, 0);
    const primaryPoints = makeCurvePoints(
      primaryStart,
      primary.azimuth,
      primary.elevation,
      primary.length,
      0.055,
      9,
      0.07,
      primary.seed,
    );
    const primaryRadii = taperRadii(primaryPoints.length, 0.158, 0.07, 0.16);
    addLimb(
      branchGroup,
      `CanopyBranches_Primary_${primaryIndex + 1}`,
      primaryPoints,
      primaryRadii,
      11,
      materials.bark,
      {
        twist: 0.5,
        irregular: 0.05,
        vScale: 1.9,
        seed: primary.seed + 5,
      },
    );

    const primaryTip = primaryPoints[primaryPoints.length - 1];
    const primaryOutward = new THREE.Vector3(
      primaryTip.x,
      0,
      primaryTip.z,
    ).normalize();
    addCluster(
      primaryTip.clone().addScaledVector(primaryOutward, 0.06).add(new THREE.Vector3(0, 0.02, 0)),
      0.78 * primary.size,
    );

    // Two secondaries: one spreading outward (drooping at the tip), one rising.
    const secondaryDefs = [
      {
        fraction: 0.52,
        azimuth: primary.azimuth + 45,
        elevation: 21,
        length: 1.35,
        droop: 0.24,
        seed: primary.seed + 31,
        rising: false,
      },
      {
        fraction: 0.8,
        azimuth: primary.azimuth - 38,
        elevation: 57,
        length: 1.24,
        droop: 0.02,
        seed: primary.seed + 47,
        rising: true,
      },
    ];

    secondaryDefs.forEach((secondary, secondaryIndex) => {
      const secondaryStart = samplePolyline(primaryPoints, secondary.fraction);
      const secondaryPoints = makeCurvePoints(
        secondaryStart,
        secondary.azimuth,
        secondary.elevation,
        secondary.length,
        secondary.droop,
        8,
        0.08,
        secondary.seed,
      );
      const secondaryRadii = taperRadii(secondaryPoints.length, 0.071, 0.028, 0.1);
      addLimb(
        branchGroup,
        `CanopyBranches_Secondary_${primaryIndex + 1}_${secondaryIndex + 1}`,
        secondaryPoints,
        secondaryRadii,
        8,
        materials.bark,
        {
          twist: 0.42,
          irregular: 0.05,
          vScale: 2.1,
          seed: secondary.seed + 3,
        },
      );

      const makeTwig = (fraction, azimuthOffset, elevation, length, droop, nameSuffix, radius, seed) => {
        const twigStart = samplePolyline(secondaryPoints, fraction);
        const twigPoints = makeCurvePoints(
          twigStart,
          secondary.azimuth + azimuthOffset,
          elevation,
          length,
          droop,
          5,
          0.05,
          seed,
        );
        const twigRadii = taperRadii(twigPoints.length, 0.026, 0.009, 0.12);
        addLimb(
          branchGroup,
          `CanopyBranches_Twig_${primaryIndex + 1}_${secondaryIndex + 1}_${nameSuffix}`,
          twigPoints,
          twigRadii,
          6,
          materials.barkTwig,
          { twist: 0.3, irregular: 0.055, vScale: 2.4, seed: seed + 2 },
        );
        const tip = twigPoints[twigPoints.length - 1];
        const outward = new THREE.Vector3(tip.x, 0, tip.z);
        if (outward.lengthSq() > 1e-6) outward.normalize();
        addCluster(tip.clone().addScaledVector(outward, 0.045), radius);
      };

      if (!secondary.rising) {
        makeTwig(0.5, 18, 11, 0.56, 0.07, '1', 0.68 * primary.size, secondary.seed + 71);
        makeTwig(0.8, -20, -15, 0.52, 0.12, '2', 0.62 * primary.size, secondary.seed + 83);
        const tip = secondaryPoints[secondaryPoints.length - 1];
        const outward = new THREE.Vector3(tip.x, 0, tip.z);
        if (outward.lengthSq() > 1e-6) outward.normalize();
        addCluster(tip.clone().addScaledVector(outward, 0.05), 0.72 * primary.size);
      } else {
        makeTwig(0.48, 22, 66, 0.68, 0.005, '1', 0.7 * primary.size, secondary.seed + 71);
        makeTwig(0.74, -18, 73, 0.62, 0.005, '2', 0.64 * primary.size, secondary.seed + 83);
        makeTwig(0.88, 4, 82, 0.58, 0.005, '3', 0.82 * primary.size, secondary.seed + 97);
      }
    });

    // Dense inner foliage supported by the limb itself.
    if (primaryIndex === 1 || primaryIndex === 3) {
      const innerAnchor = samplePolyline(primaryPoints, primaryIndex === 1 ? 0.42 : 0.5);
      addCluster(
        innerAnchor.clone().add(
          new THREE.Vector3(
            (primaryIndex === 1 ? -1 : 1) * 0.16,
            0.18,
            (primaryIndex === 1 ? 1 : -1) * 0.12,
          ),
        ),
        0.9,
      );
    }
  });

  // -------------------------------------------------------------------------
  // Blossom instances
  // -------------------------------------------------------------------------
  const blossomGeometry = createBlossomGeometry();
  const whiteMatrices = [];
  const purpleMatrices = [];
  const whiteColors = [];
  const purpleColors = [];
  const budMatrices = [];

  const whiteBase = new THREE.Color(0xfffdf6);
  const whiteCool = new THREE.Color(0xf1eeff);
  const purpleBase = new THREE.Color(0xa98be8);
  const purpleLight = new THREE.Color(0xd3c4f7);
  const dummy = new THREE.Object3D();
  const orientationQuaternion = new THREE.Quaternion();
  const spinQuaternion = new THREE.Quaternion();
  const tiltQuaternion = new THREE.Quaternion();
  const tiltAxis = new THREE.Vector3();

  clusterSpecs.forEach((spec, clusterIndex) => {
    const random = mulberry32(9001 + clusterIndex * 131);
    const center = spec.position;
    const radius = spec.radius;
    const blossomCount = Math.round(33 + radius * 32);

    // Three overlapping sub-puffs keep each cluster lumpy instead of a smooth ball.
    const lobes = [];
    for (let lobeIndex = 0; lobeIndex < 3; lobeIndex += 1) {
      const angle = random() * Math.PI * 2;
      const vertical = random() * 2 - 1;
      const ring = Math.sqrt(Math.max(0, 1 - vertical * vertical));
      const offset = radius * 0.34;
      lobes.push(
        new THREE.Vector3(
          center.x + Math.cos(angle) * ring * offset,
          center.y + vertical * offset * 0.7,
          center.z + Math.sin(angle) * ring * offset,
        ),
      );
    }

    const addBlossom = (position, referenceCenter, hanging) => {
      const outward = new THREE.Vector3().subVectors(position, referenceCenter);
      if (outward.lengthSq() < 1e-8) outward.copy(UP);
      outward.normalize();
      orientationQuaternion.setFromUnitVectors(UP, outward);

      if (random() < 0.5) {
        tiltAxis.set(random() - 0.5, random() - 0.5, random() - 0.5);
        if (tiltAxis.lengthSq() < 1e-8) tiltAxis.set(0, 1, 0);
        tiltAxis.normalize();
        tiltQuaternion.setFromAxisAngle(tiltAxis, random() * 0.5);
        orientationQuaternion.premultiply(tiltQuaternion);
      }

      spinQuaternion.setFromAxisAngle(UP, random() * Math.PI * 2);
      orientationQuaternion.multiply(spinQuaternion);

      const scale = (1.0 + random() * 0.45) * (hanging ? 0.86 : 1);
      dummy.position.copy(position);
      dummy.quaternion.copy(orientationQuaternion);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();

      const isPurple = random() < 0.15;
      if (isPurple) {
        purpleMatrices.push(dummy.matrix.clone());
        purpleColors.push(purpleBase.clone().lerp(purpleLight, random() * 0.5));
      } else {
        whiteMatrices.push(dummy.matrix.clone());
        const color = whiteBase.clone().lerp(whiteCool, random() * 0.45);
        color.offsetHSL(0, 0, (random() - 0.5) * 0.04);
        whiteColors.push(color);
      }
    };

    for (let index = 0; index < blossomCount; index += 1) {
      const lobe = lobes[index % lobes.length];
      let position;
      if (index % 7 === 0) {
        position = new THREE.Vector3(
          center.x + (random() - 0.5) * radius * 0.72,
          center.y + (random() - 0.5) * radius * 0.46,
          center.z + (random() - 0.5) * radius * 0.72,
        );
      } else {
        const vertical = random() * 2 - 1;
        const phi = random() * Math.PI * 2;
        const ring = Math.sqrt(Math.max(0, 1 - vertical * vertical));
        const shell = radius * 0.64 * (0.5 + 0.5 * Math.pow(random(), 0.5));
        position = new THREE.Vector3(
          lobe.x + Math.cos(phi) * ring * shell,
          lobe.y + vertical * shell * 0.72,
          lobe.z + Math.sin(phi) * ring * shell,
        );
      }
      addBlossom(position, lobe, false);
    }

    for (let index = 0; index < 4; index += 1) {
      const lobe = lobes[index % lobes.length];
      const vertical = random() * 2 - 1;
      const phi = random() * Math.PI * 2;
      const ring = Math.sqrt(Math.max(0, 1 - vertical * vertical));
      const shell = radius * 0.5;
      dummy.position.set(
        lobe.x + Math.cos(phi) * ring * shell,
        lobe.y + vertical * shell * 0.8,
        lobe.z + Math.sin(phi) * ring * shell,
      );
      dummy.quaternion.setFromAxisAngle(UP, random() * Math.PI * 2);
      dummy.scale.setScalar(0.7 + random() * 0.55);
      dummy.updateMatrix();
      budMatrices.push(dummy.matrix.clone());
    }
  });

  flushLimbBuckets();

  // -------------------------------------------------------------------------
  // Fit the canopy from the real blossom matrices so the exported bounds
  // measure 4.4 m tall and 4.4 m wide, independent of cluster estimates.
  // -------------------------------------------------------------------------
  const blossomPosition = blossomGeometry.attributes.position;
  const corner = new THREE.Vector3();
  let canopyHalfWidth = 0.3;
  let canopyTop = 0.3;
  const fitMatrices = whiteMatrices.concat(purpleMatrices);
  fitMatrices.forEach((matrix) => {
    for (let index = 0; index < blossomPosition.count; index += 1) {
      corner.fromBufferAttribute(blossomPosition, index).applyMatrix4(matrix);
      canopyHalfWidth = Math.max(canopyHalfWidth, Math.abs(corner.x), Math.abs(corner.z));
      canopyTop = Math.max(canopyTop, corner.y);
    }
  });
  const spreadScale = (TARGET_CANOPY_WIDTH * 0.5) / canopyHalfWidth;
  const heightScale = (TARGET_HEIGHT - SPLIT_Y) / canopyTop;
  canopyFit.scale.set(spreadScale, heightScale, spreadScale);

  const makeMergedMesh = (name, geometry, material, matrices, colors, parent) => {
    if (matrices.length === 0) return null;
    const entries = matrices.map((matrix, index) => ({
      geometry,
      matrix,
      color: colors && colors.length === matrices.length ? colors[index] : null,
    }));
    const mergedGeometry = mergeGeometryEntries(entries);
    const mesh = new THREE.Mesh(mergedGeometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  makeMergedMesh(
    'Canopy_WhiteBlossoms',
    blossomGeometry,
    materials.blossomWhite,
    whiteMatrices,
    whiteColors,
    canopyFit,
  );
  makeMergedMesh(
    'Canopy_PurpleBlossoms',
    blossomGeometry,
    materials.blossomPurple,
    purpleMatrices,
    purpleColors,
    canopyFit,
  );
  const budGeometry = new THREE.OctahedronGeometry(0.028, 0);
  makeMergedMesh(
    'Canopy_GlowBuds',
    budGeometry,
    materials.glowBud,
    budMatrices,
    null,
    canopyFit,
  );

  // -------------------------------------------------------------------------
  // Stone pool
  // -------------------------------------------------------------------------
  const poolPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.955, 0.985, 0.035, 48), materials.stoneDark);
  poolPlinth.name = 'StonePool_Plinth';
  poolPlinth.position.y = 0.0195;
  poolGroup.add(poolPlinth);

  const poolBody = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.94, 0.098, 48), materials.stone);
  poolBody.name = 'StonePool_Body';
  poolBody.position.y = 0.049;
  poolGroup.add(poolBody);

  const poolLip = new THREE.Mesh(new THREE.TorusGeometry(0.858, 0.026, 8, 48), materials.stone);
  poolLip.name = 'StonePool_Lip';
  poolLip.rotation.x = -Math.PI / 2;
  poolLip.position.y = 0.098;
  poolGroup.add(poolLip);

  const poolBaseRing = new THREE.Mesh(new THREE.TorusGeometry(0.938, 0.02, 8, 48), materials.stoneDark);
  poolBaseRing.name = 'StonePool_BaseRing';
  poolBaseRing.rotation.x = -Math.PI / 2;
  poolBaseRing.position.y = 0.026;
  poolGroup.add(poolBaseRing);

  const grooveUpper = new THREE.Mesh(new THREE.TorusGeometry(0.917, 0.012, 6, 48), materials.stoneDark);
  grooveUpper.name = 'StonePool_Groove_1';
  grooveUpper.rotation.x = -Math.PI / 2;
  grooveUpper.position.y = 0.072;
  poolGroup.add(grooveUpper);

  const grooveLower = new THREE.Mesh(new THREE.TorusGeometry(0.932, 0.012, 6, 48), materials.stoneDark);
  grooveLower.name = 'StonePool_Groove_2';
  grooveLower.rotation.x = -Math.PI / 2;
  grooveLower.position.y = 0.038;
  poolGroup.add(grooveLower);

  const poolInnerLip = new THREE.Mesh(new THREE.TorusGeometry(0.832, 0.012, 6, 48), materials.stoneDark);
  poolInnerLip.name = 'StonePool_InnerLip';
  poolInnerLip.rotation.x = -Math.PI / 2;
  poolInnerLip.position.y = 0.112;
  poolGroup.add(poolInnerLip);

  const poolSoil = new THREE.Mesh(new THREE.CylinderGeometry(0.836, 0.836, 0.03, 40), materials.soil);
  poolSoil.name = 'StonePool_Soil';
  poolSoil.position.y = 0.088;
  poolGroup.add(poolSoil);

  // A few stone pebbles tucked against the trunk base.
  const pebbleGeometry = new THREE.DodecahedronGeometry(1, 0);
  const pebbleRandom = mulberry32(3307);
  for (let index = 0; index < 4; index += 1) {
    const angle = (index / 5) * Math.PI * 2 + 0.4;
    const radius = 0.5 + pebbleRandom() * 0.16;
    const pebble = new THREE.Mesh(pebbleGeometry, materials.stone);
    pebble.name = `StonePool_Pebble_${index + 1}`;
    pebble.position.set(Math.cos(angle) * radius, 0.118, Math.sin(angle) * radius);
    pebble.scale.set(0.07 + pebbleRandom() * 0.04, 0.026 + pebbleRandom() * 0.016, 0.06 + pebbleRandom() * 0.035);
    pebble.rotation.set(pebbleRandom() * 0.25, pebbleRandom() * Math.PI, pebbleRandom() * 0.25);
    poolGroup.add(pebble);
  }

  // Merge the planter's stones and soil into one mesh per material.
  mergeMeshChildrenByMaterial(poolGroup, 'StonePool');

  // -------------------------------------------------------------------------
  // Blue-violet groundcover inside the pool
  // -------------------------------------------------------------------------
  const groundRandom = mulberry32(6721);
  const groundLeafGeometry = new THREE.IcosahedronGeometry(1, 0);
  const leafMatrices = [];
  for (let index = 0; index < 22; index += 1) {
    const angle = groundRandom() * Math.PI * 2;
    const radius = 0.32 + groundRandom() * 0.5;
    dummy.position.set(Math.cos(angle) * radius, 0.106, Math.sin(angle) * radius);
    dummy.rotation.set(0, groundRandom() * Math.PI, 0);
    dummy.scale.set(
      0.07 + groundRandom() * 0.08,
      0.024 + groundRandom() * 0.03,
      0.06 + groundRandom() * 0.07,
    );
    dummy.updateMatrix();
    leafMatrices.push(dummy.matrix.clone());
  }
  makeMergedMesh(
    'Groundcover_LeafMounds',
    groundLeafGeometry,
    materials.groundLeaf,
    leafMatrices,
    null,
    groundcoverGroup,
  );

  const purpleFlowerMatrices = [];
  const paleFlowerMatrices = [];
  for (let index = 0; index < 200; index += 1) {
    const angle = groundRandom() * Math.PI * 2;
    const radius = 0.3 + Math.pow(groundRandom(), 0.62) * 0.56;
    const isPurple = index % 5 !== 0;
    dummy.position.set(
      Math.cos(angle) * radius,
      0.11 + groundRandom() * 0.045,
      Math.sin(angle) * radius,
    );
    dummy.rotation.set(
      (groundRandom() - 0.5) * 0.55,
      groundRandom() * Math.PI * 2,
      (groundRandom() - 0.5) * 0.55,
    );
    dummy.scale.setScalar(0.46 + groundRandom() * 0.32);
    dummy.updateMatrix();
    if (isPurple) purpleFlowerMatrices.push(dummy.matrix.clone());
    else paleFlowerMatrices.push(dummy.matrix.clone());
  }

  for (let index = 0; index < 40; index += 1) {
    const angle = groundRandom() * Math.PI * 2;
    const radius = 0.66 + groundRandom() * 0.2;
    dummy.position.set(
      Math.cos(angle) * radius,
      0.112 + groundRandom() * 0.03,
      Math.sin(angle) * radius,
    );
    dummy.rotation.set(
      (groundRandom() - 0.5) * 0.6,
      groundRandom() * Math.PI * 2,
      (groundRandom() - 0.5) * 0.6,
    );
    dummy.scale.setScalar(0.34 + groundRandom() * 0.26);
    dummy.updateMatrix();
    if (index % 4 === 0) paleFlowerMatrices.push(dummy.matrix.clone());
    else purpleFlowerMatrices.push(dummy.matrix.clone());
  }

  for (let index = 0; index < 4; index += 1) {
    const angle = groundRandom() * Math.PI * 2;
    const radius = 0.84 + groundRandom() * 0.045;
    dummy.position.set(
      Math.cos(angle) * radius,
      0.128 + groundRandom() * 0.018,
      Math.sin(angle) * radius,
    );
    dummy.rotation.set(
      (groundRandom() - 0.5) * 0.7,
      groundRandom() * Math.PI * 2,
      (groundRandom() - 0.5) * 0.7,
    );
    dummy.scale.setScalar(0.3 + groundRandom() * 0.2);
    dummy.updateMatrix();
    if (index % 3 === 0) paleFlowerMatrices.push(dummy.matrix.clone());
    else purpleFlowerMatrices.push(dummy.matrix.clone());
  }
  makeMergedMesh(
    'Groundcover_PurpleFlowers',
    blossomGeometry,
    materials.groundPurple,
    purpleFlowerMatrices,
    null,
    groundcoverGroup,
  );
  makeMergedMesh(
    'Groundcover_PaleFlowers',
    blossomGeometry,
    materials.groundPale,
    paleFlowerMatrices,
    null,
    groundcoverGroup,
  );

  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  let triangleCount = 0;
  root.traverse((object) => {
    if (!object.isMesh || !object.geometry) return;
    const geometry = object.geometry;
    const baseTriangles = geometry.index
      ? geometry.index.count / 3
      : geometry.getAttribute('position').count / 3;
    triangleCount += baseTriangles;
  });

  logger.info(
    `白花奇幻树: ${clusterSpecs.length} 花簇, ${whiteMatrices.length + purpleMatrices.length} 朵花, ` +
      `尺寸 ${size.x.toFixed(2)} x ${size.y.toFixed(2)} x ${size.z.toFixed(2)} m, ` +
      `三角面约 ${Math.round(triangleCount)}`,
  );
};
