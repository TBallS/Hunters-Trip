import * as THREE from 'three';
import { getTexture } from './textures.js';

export const WORLD_SIZE = 480;
export const HALF_WORLD = WORLD_SIZE / 2;
export const WATER_Y = 0.0;

export const MAP_CONFIGS = {
  valley: {
    id: 'valley',
    name: 'Summer Valley',
    desc: 'Pine woods, bison plains, crystal lake & crocodile swamp.',
    skyTop: 0x4b93d6,
    skyHorizon: 0xffe2b5,
    fogColor: 0xd8e6d8,
    fogDensity: 0.0026,
    sunColor: 0xffe8bf,
    sunIntensity: 2.05,
    hemiSky: 0xb6deff,
    hemiGround: 0x5c6e3b,
    hemiIntensity: 1.15,
    lakeColor: 0x2682b0,
    swampColor: 0x2f593b,
    lodgeTitle: 'HUNTERS TRIP LODGE',
    biomes: {
      lodge: 'Lodge',
      plains: 'Bison Plains',
      lake: 'Crystal Lake',
      swamp: 'Croc Swamp',
      forest: 'Pine Forest'
    },
    landmarks: {
      lodge: { x: 0, z: -115, name: 'Hunting Lodge' },
      helipad: { x: -26, z: -102, name: 'Lodge Helipad' },
      atvSpawn: { x: 8.2, z: -101, name: 'Trail ATV' },
      plains: { x: -95, z: 10, name: 'Bison Plains' },
      duckBlind: { x: 10, z: 31, name: 'Lake Duck Blind' },
      lakeDock: { x: -4, z: 36, name: 'Lake Boat Dock' },
      swampStand: { x: 108, z: 22, name: 'Croc Swamp Stand' },
      swampDock: { x: 117, z: 25, name: 'Swamp Boat Dock' }
    }
  },
  safari: {
    id: 'safari',
    name: 'African Safari',
    desc: 'Golden savannas, acacia trees, wildebeest, buffalo, lions & tigers.',
    skyTop: 0x4b8ec9,
    skyHorizon: 0xffcf87,
    fogColor: 0xe6d4af,
    fogDensity: 0.0024,
    sunColor: 0xffd796,
    sunIntensity: 2.25,
    hemiSky: 0xffe2b0,
    hemiGround: 0x8f6b3a,
    hemiIntensity: 1.18,
    lakeColor: 0x358285,
    swampColor: 0x4d6b3f,
    lodgeTitle: 'SAFARI CAMP LODGE',
    biomes: {
      lodge: 'Safari Camp',
      plains: 'Great Savanna',
      lake: 'Watering Hole',
      swamp: 'Crocodile River',
      forest: 'Acacia Bush'
    },
    landmarks: {
      lodge: { x: 0, z: -115, name: 'Safari Camp Lodge' },
      helipad: { x: -26, z: -102, name: 'Savanna Helipad' },
      atvSpawn: { x: 8.2, z: -101, name: 'Safari ATV' },
      plains: { x: -95, z: 10, name: 'Great Savanna' },
      duckBlind: { x: 10, z: 31, name: 'Watering Hole Blind' },
      lakeDock: { x: -4, z: 36, name: 'Waterhole Boat Dock' },
      swampStand: { x: 108, z: 22, name: 'River Watchtower' },
      swampDock: { x: 117, z: 25, name: 'Croc River Dock' }
    }
  },
  canada: {
    id: 'canada',
    name: 'Canadian Wilderness',
    desc: 'Snow-capped peaks, spruce timber, moose, black bears, bison & geese.',
    skyTop: 0x4589cf,
    skyHorizon: 0xfff0d6,
    fogColor: 0xcfe0ea,
    fogDensity: 0.0027,
    sunColor: 0xfff0cc,
    sunIntensity: 1.98,
    hemiSky: 0xc2e2ff,
    hemiGround: 0x455c42,
    hemiIntensity: 1.18,
    lakeColor: 0x1d7aa6,
    swampColor: 0x335244,
    lodgeTitle: 'NORTHERN TIMBER LODGE',
    biomes: {
      lodge: 'Timber Lodge',
      plains: 'Bison Meadow',
      lake: 'Glacier Lake',
      swamp: 'Moose Bog',
      forest: 'Spruce Timber'
    },
    landmarks: {
      lodge: { x: 0, z: -115, name: 'Northern Timber Lodge' },
      helipad: { x: -26, z: -102, name: 'Alpine Helipad' },
      atvSpawn: { x: 8.2, z: -101, name: 'Wilderness ATV' },
      plains: { x: -95, z: 10, name: 'Bison & Moose Meadow' },
      duckBlind: { x: 10, z: 31, name: 'Alpine Goose Blind' },
      lakeDock: { x: -4, z: 36, name: 'Glacier Boat Dock' },
      swampStand: { x: 108, z: 22, name: 'Moose Bog Stand' },
      swampDock: { x: 117, z: 25, name: 'Bog Boat Dock' }
    }
  }
};

let activeMapId = 'valley';
export const LANDMARKS = { ...MAP_CONFIGS.valley.landmarks };

export function setActiveMap(mapId) {
  activeMapId = MAP_CONFIGS[mapId] ? mapId : 'valley';
  const cfg = MAP_CONFIGS[activeMapId];
  for (const k of Object.keys(cfg.landmarks)) {
    LANDMARKS[k] = { ...cfg.landmarks[k] };
  }
  return cfg;
}

export function getActiveMapConfig() {
  return MAP_CONFIGS[activeMapId] || MAP_CONFIGS.valley;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  const dx = px - (ax + vx * t);
  const dz = pz - (az + vz * t);
  return Math.hypot(dx, dz);
}

const TRAIL_SEGMENTS = [
  [0, -98, 0, -65],
  [0, -65, -45, -40],
  [-45, -40, -88, -5],
  [0, -65, 8, -15],
  [8, -15, 10, 25],
  [0, -65, 55, -35],
  [55, -35, 98, 12],
  [98, 12, 106, 20]
];

export function getTrailFactor(x, z) {
  let minD = 999;
  for (const [ax, az, bx, bz] of TRAIL_SEGMENTS) {
    const d = distToSegment(x, z, ax, az, bx, bz);
    if (d < minD) minD = d;
  }
  return 1 - smoothstep(1.8, 5.0, minD);
}

export function getTerrainHeight(x, z) {
  let h =
    4.6 +
    2.1 * Math.sin(x * 0.021) * Math.cos(z * 0.019) +
    1.15 * Math.sin(x * 0.052 + z * 0.041) +
    0.45 * Math.cos(x * 0.11 - z * 0.085);

  if (activeMapId === 'safari') {
    h =
      3.8 +
      1.6 * Math.sin(x * 0.018) * Math.cos(z * 0.017) +
      0.85 * Math.sin(x * 0.048 + z * 0.036);
  } else if (activeMapId === 'canada') {
    h += 1.4 * Math.sin(x * 0.028 - z * 0.022);
  }

  // Open Plains / Savanna / Meadow
  const plainsMask = 1 - smoothstep(50, 92, Math.hypot((x + 102) / 1.15, (z - 18) / 1.45));
  const plainsH = (activeMapId === 'safari' ? 4.2 : 5.0) + 1.25 * Math.sin(x * 0.032 + 0.5) * Math.cos(z * 0.028);
  h = lerp(h, plainsH, plainsMask * 0.84);

  // Lodge + Helipad plateau at (-10..15, -115)
  const lodgeDist = Math.hypot((x + 8) / 1.35, z - LANDMARKS.lodge.z);
  const lodgeMask = 1 - smoothstep(24, 42, lodgeDist);
  h = lerp(h, 6.0, lodgeMask);

  // Main Lake basin centered around (10, 84)
  const lx = (x - 10) / 56;
  const lz = (z - 84) / 58;
  const lakeRadial = Math.hypot(lx, lz);
  const wobble = 0.08 * Math.sin(x * 0.07) + 0.06 * Math.cos(z * 0.065);
  const lakeMask = 1 - smoothstep(0.62, 1.04, lakeRadial + wobble);
  if (lakeMask > 0) {
    h = lerp(h, -2.45, lakeMask);
  }

  // Flowing River arm winding southwest from Lake
  const riverZ = 128 + 14 * Math.sin((x + 40) * 0.045);
  if (x < -18 && x > -185) {
    const riverDist = Math.abs(z - riverZ);
    const riverMask = (1 - smoothstep(7, 19, riverDist)) * smoothstep(-190, -145, x);
    if (riverMask > 0) {
      h = lerp(h, -1.8, riverMask);
    }
  }

  // Smooth shore shelf for Duck Blind & Lake Boat Dock
  const blindCorridorX = Math.abs(x - 3);
  if (blindCorridorX < 24 && z > 20 && z < 50) {
    const xBlend = 1 - smoothstep(10, 24, blindCorridorX);
    const zShoreTarget = z <= 33 ? 0.85 : lerp(0.85, -1.75, smoothstep(33, 44, z));
    h = lerp(h, zShoreTarget, xBlend);
  }

  // East Swamp / Croc River / Moose Bog basin with connected boatable main channel
  const sx = (x - 138) / 58;
  const sz = (z - 48) / 78;
  const swampRadial = Math.hypot(sx, sz);
  const swampMask = 1 - smoothstep(0.66, 1.05, swampRadial);
  if (swampMask > 0) {
    const channels = Math.sin(x * 0.068 + z * 0.042) * 0.78 + Math.cos(x * 0.042 - z * 0.07) * 0.35;
    let swampTarget = -0.45 + channels * 0.85;
    // Open navigable boat channel sweeping east/south from Swamp Dock (117, 25) -> (145, 78)
    const chDist = Math.min(
      distToSegment(x, z, 118, 25, 136, 42),
      distToSegment(x, z, 136, 42, 138, 86)
    );
    const chMask = 1 - smoothstep(6, 15, chDist);
    swampTarget = lerp(swampTarget, -1.35, chMask);
    h = lerp(h, swampTarget, swampMask);
  }

  // Solid bank for Swamp Stand (108, 22) sloping cleanly to Swamp Boat Dock (117, 25)
  const standDist = Math.hypot(x - 108, z - 22);
  const standMask = 1 - smoothstep(5.0, 11.5, standDist);
  if (standMask > 0) {
    h = lerp(h, 0.95, standMask);
  }

  // Perimeter mountain rim (taller snow-capped alpine peaks in Canada!)
  const edgeDist = Math.max(Math.abs(x), Math.abs(z));
  const rim = smoothstep(194, 238, edgeDist);
  if (rim > 0) {
    const peakMult = activeMapId === 'canada' ? 40 : activeMapId === 'safari' ? 20 : 28;
    h += rim * rim * peakMult + rim * 3.5 * Math.sin(x * 0.085 + z * 0.075);
  }

  return h;
}

export function isInWater(x, z) {
  return getTerrainHeight(x, z) < WATER_Y - 0.16;
}

export function getBiomeAt(x, z) {
  const b = getActiveMapConfig().biomes;
  if (Math.hypot(x - LANDMARKS.lodge.x, z - LANDMARKS.lodge.z) < 38) return b.lodge;
  if (x > 66 && z > -42 && z < 150) return b.swamp;
  if (Math.hypot((x - 10) / 56, (z - 86) / 60) < 1.12) return b.lake;
  if (x < -25 && z > -70 && z < 135) return b.plains;
  return b.forest;
}

export function createWorld(worldRoot, scene, mapId = 'valley') {
  const cfg = setActiveMap(mapId);
  const colliders = [];

  const normalFogColor = new THREE.Color(cfg.fogColor);
  const thermalFogColor = new THREE.Color(0x0b1a2e);

  scene.background = normalFogColor.clone();
  const fog = new THREE.FogExp2(normalFogColor.getHex(), cfg.fogDensity);
  scene.fog = fog;

  // Sky Dome
  const skyGeo = new THREE.SphereGeometry(430, 28, 18);
  const skyPos = skyGeo.attributes.position;
  const skyColors = new Float32Array(skyPos.count * 3);
  const cHorizon = new THREE.Color(cfg.skyHorizon);
  const cTop = new THREE.Color(cfg.skyTop);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < skyPos.count; i++) {
    const py = skyPos.getY(i);
    const t = Math.max(0, Math.min(1, (py + 20) / 260));
    tmpColor.copy(cHorizon).lerp(cTop, Math.pow(t, 0.55));
    skyColors[i * 3] = tmpColor.r;
    skyColors[i * 3 + 1] = tmpColor.g;
    skyColors[i * 3 + 2] = tmpColor.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyDome = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false })
  );
  worldRoot.add(skyDome);

  // Morning Sun Disc
  const sunDir = new THREE.Vector3(0.65, 0.54, 0.53).normalize();
  const sunGroup = new THREE.Group();
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(18, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })
  );
  const sunGlow = new THREE.Mesh(
    new THREE.SphereGeometry(28, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffc864, transparent: true, opacity: 0.32, fog: false })
  );
  sunGroup.add(sunOrb, sunGlow);
  sunGroup.position.copy(sunDir).multiplyScalar(365);
  worldRoot.add(sunGroup);

  // Soft Volumetric-Style Clouds
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xfff8ee });
  const clouds = [];
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(6.5 + ((i + p) % 4) * 2.2, 8, 6),
        cloudMat
      );
      m.position.set((p - 1) * 7.2, (p % 2) * 1.4, ((p * 3) % 3) * 2.5);
      m.scale.set(1.4, 0.52, 0.95);
      cg.add(m);
    }
    cg.position.set(-210 + ((i * 53) % 420), 76 + (i % 5) * 9, -190 + ((i * 97) % 380));
    worldRoot.add(cg);
    clouds.push({ mesh: cg, speed: 1.1 + (i % 4) * 0.4 });
  }

  // Lighting
  const hemiLight = new THREE.HemisphereLight(cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity);
  worldRoot.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 10;
  dirLight.shadow.camera.far = 260;
  const shadowHalf = 78;
  dirLight.shadow.camera.left = -shadowHalf;
  dirLight.shadow.camera.right = shadowHalf;
  dirLight.shadow.camera.top = shadowHalf;
  dirLight.shadow.camera.bottom = -shadowHalf;
  dirLight.shadow.bias = -0.0005;
  worldRoot.add(dirLight);
  worldRoot.add(dirLight.target);

  // Smooth Realistic Terrain Mesh (indexed + textured detail + smooth normals)
  const segs = 148;
  const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, getTerrainHeight(x, z));
  }
  terrainGeo.computeVertexNormals();

  const tNorm = terrainGeo.attributes.normal;
  const tColors = new Float32Array(posAttr.count * 3);

  const pal =
    activeMapId === 'safari'
      ? {
          grass: new THREE.Color(0xb89c48),
          plains: new THREE.Color(0xcfa952),
          forest: new THREE.Color(0x9a823c),
          trail: new THREE.Color(0xad643c),
          sand: new THREE.Color(0xd1b379),
          swamp: new THREE.Color(0x5c6b39),
          rock: new THREE.Color(0x8a735c),
          snow: new THREE.Color(0xb39468)
        }
      : activeMapId === 'canada'
      ? {
          grass: new THREE.Color(0x527d3b),
          plains: new THREE.Color(0x7c9648),
          forest: new THREE.Color(0x315e35),
          trail: new THREE.Color(0x8c6d4b),
          sand: new THREE.Color(0xb5a684),
          swamp: new THREE.Color(0x40543a),
          rock: new THREE.Color(0x6d757a),
          snow: new THREE.Color(0xf0f6fa)
        }
      : {
          grass: new THREE.Color(0x5b943a),
          plains: new THREE.Color(0x84a644),
          forest: new THREE.Color(0x457532),
          trail: new THREE.Color(0xa67e4f),
          sand: new THREE.Color(0xc4ab76),
          swamp: new THREE.Color(0x4b5932),
          rock: new THREE.Color(0x747b7d),
          snow: new THREE.Color(0x88918f)
        };

  const cWork = new THREE.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const ny = tNorm.getY(i);
    const biome = getBiomeAt(vx, vz);
    const trail = getTrailFactor(vx, vz);
    const noiseJit = Math.sin(vx * 0.17 + vz * 0.23) * 0.035;

    if (vy < 0.32) {
      cWork.copy(biome === cfg.biomes.swamp ? pal.swamp : pal.sand);
    } else if (activeMapId === 'canada' && vy > 18.5) {
      cWork.copy(pal.rock).lerp(pal.snow, smoothstep(18.5, 24.5, vy));
    } else if (ny < 0.78 || vy > 15.5) {
      cWork.copy(pal.rock);
    } else if (biome === cfg.biomes.swamp) {
      cWork.copy(pal.swamp).lerp(pal.forest, smoothstep(0.35, 1.5, vy) * 0.65);
    } else if (biome === cfg.biomes.plains) {
      cWork.copy(pal.plains).lerp(pal.grass, 0.3);
    } else if (biome === cfg.biomes.lodge) {
      cWork.copy(pal.grass).lerp(pal.plains, 0.4);
    } else {
      cWork.copy(pal.forest).lerp(pal.grass, 0.35);
    }

    if (trail > 0.05 && vy > 0.25) {
      cWork.lerp(pal.trail, trail * 0.85);
    }
    cWork.offsetHSL(0, 0, noiseJit);
    tColors[i * 3] = cWork.r;
    tColors[i * 3 + 1] = cWork.g;
    tColors[i * 3 + 2] = cWork.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: getTexture('terrainDetail'),
      roughness: 0.92,
      metalness: 0.02
    })
  );
  terrainMesh.receiveShadow = true;
  worldRoot.add(terrainMesh);

  // Realistic Shimmering Lake Water with Bump Ripples
  const waterBump = getTexture('waterBump');
  const lakeGeo = new THREE.PlaneGeometry(250, 155, 42, 30);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeBaseY = new Float32Array(lakeGeo.attributes.position.count);
  for (let i = 0; i < lakeBaseY.length; i++) lakeBaseY[i] = lakeGeo.attributes.position.getY(i);
  const lakeMat = new THREE.MeshStandardMaterial({
    color: cfg.lakeColor,
    roughness: 0.14,
    metalness: 0.35,
    bumpMap: waterBump,
    bumpScale: 0.08,
    transparent: true,
    opacity: 0.86
  });
  const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
  lakeMesh.position.set(-55, WATER_Y, 92);
  lakeMesh.receiveShadow = true;
  worldRoot.add(lakeMesh);

  // Realistic Swamp / River Water
  const swampGeo = new THREE.PlaneGeometry(136, 175, 24, 26);
  swampGeo.rotateX(-Math.PI / 2);
  const swampMat = new THREE.MeshStandardMaterial({
    color: cfg.swampColor,
    roughness: 0.22,
    metalness: 0.25,
    bumpMap: waterBump,
    bumpScale: 0.06,
    transparent: true,
    opacity: 0.88
  });
  const swampMesh = new THREE.Mesh(swampGeo, swampMat);
  swampMesh.position.set(136, WATER_Y - 0.03, 48);
  swampMesh.receiveShadow = true;
  worldRoot.add(swampMesh);

  // === REALISTIC INSTANCED TREES & PROPS ===
  const dummy = new THREE.Object3D();
  let seed = activeMapId === 'safari' ? 91373 : activeMapId === 'canada' ? 77119 : 42197;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  function isClearForTree(x, z) {
    if (getTrailFactor(x, z) > 0.12) return false;
    if (Math.hypot(x - LANDMARKS.lodge.x, z - LANDMARKS.lodge.z) < 25) return false;
    if (Math.hypot(x - LANDMARKS.helipad.x, z - LANDMARKS.helipad.z) < 12) return false;
    if (Math.hypot(x - LANDMARKS.duckBlind.x, z - LANDMARKS.duckBlind.z) < 15) return false;
    if (Math.hypot(x - LANDMARKS.lakeDock.x, z - LANDMARKS.lakeDock.z) < 11) return false;
    if (x > -24 && x < 44 && z > 22 && z < 75) return false;
    if (Math.hypot(x - LANDMARKS.swampStand.x, z - LANDMARKS.swampStand.z) < 13) return false;
    if (Math.hypot(x - LANDMARKS.swampDock.x, z - LANDMARKS.swampDock.z) < 10) return false;
    if (x > 100 && x < 146 && z > 15 && z < 56) return false;
    return true;
  }

  const coniferList = [];
  const broadleafList = [];
  const cypressList = [];
  const rockList = [];
  const reedList = [];
  const lilyList = [];
  const grassList = [];

  for (let i = 0; i < 680; i++) {
    const x = (rand() - 0.5) * 440;
    const z = (rand() - 0.5) * 440;
    const y = getTerrainHeight(x, z);
    const biome = getBiomeAt(x, z);
    if (!isClearForTree(x, z)) continue;

    if (biome === cfg.biomes.plains && rand() < 0.8) continue;

    if (biome === cfg.biomes.swamp) {
      if (y > -0.22 && y < 3.0 && cypressList.length < 75) {
        cypressList.push({ x, y, z, s: 0.85 + rand() * 0.55, r: rand() * Math.PI * 2 });
        if (y > 0.2) colliders.push({ x, z, r: 0.7 });
      }
      continue;
    }

    if (y > 0.65 && y < 23) {
      if (activeMapId === 'safari') {
        if (broadleafList.length < 150) {
          const s = 0.9 + rand() * 0.75;
          broadleafList.push({ x, y, z, s, r: rand() * Math.PI * 2 });
          colliders.push({ x, z, r: 0.55 * s });
        }
      } else {
        const coniferBias = activeMapId === 'canada' ? 0.86 : 0.72;
        if (rand() < coniferBias && coniferList.length < 270) {
          const s = 0.85 + rand() * 0.85;
          coniferList.push({ x, y, z, s, r: rand() * Math.PI * 2 });
          colliders.push({ x, z, r: 0.52 * s });
        } else if (broadleafList.length < 95) {
          const s = 0.85 + rand() * 0.65;
          broadleafList.push({ x, y, z, s, r: rand() * Math.PI * 2 });
          colliders.push({ x, z, r: 0.55 * s });
        }
      }
    }
  }

  for (let i = 0; i < 250; i++) {
    const x = (rand() - 0.5) * 420;
    const z = (rand() - 0.5) * 420;
    const y = getTerrainHeight(x, z);
    if (y < 0.25 || !isClearForTree(x, z)) continue;
    const s = (activeMapId === 'safari' ? 0.8 : 0.55) + rand() * 1.45;
    rockList.push({ x, y, z, s, r: rand() * Math.PI * 2 });
    if (s > 1.0) colliders.push({ x, z, r: 0.85 * s });
  }

  for (let i = 0; i < 400; i++) {
    const x = -60 + rand() * 255;
    const z = -20 + rand() * 175;
    const y = getTerrainHeight(x, z);
    if (y > -0.45 && y < 0.55 && Math.hypot(x - LANDMARKS.duckBlind.x, z - LANDMARKS.duckBlind.z) > 6) {
      reedList.push({ x, y, z, s: 0.8 + rand() * 0.6, r: rand() * Math.PI * 2 });
    }
  }

  for (let i = 0; i < 160; i++) {
    const x = 75 + rand() * 110;
    const z = -20 + rand() * 140;
    const y = getTerrainHeight(x, z);
    if (y < -0.25) {
      lilyList.push({ x, y: WATER_Y - 0.01, z, s: 0.7 + rand() * 0.65, r: rand() * Math.PI * 2 });
    }
  }

  for (let i = 0; i < 900; i++) {
    const x = (rand() - 0.5) * 340;
    const z = (rand() - 0.5) * 340;
    const y = getTerrainHeight(x, z);
    if (y < 0.45 || y > 13 || getTrailFactor(x, z) > 0.25) continue;
    if (Math.hypot(x - LANDMARKS.lodge.x, z - LANDMARKS.lodge.z) < 16) continue;
    if (Math.hypot(x - LANDMARKS.helipad.x, z - LANDMARKS.helipad.z) < 7.5) continue;
    if (Math.hypot(x - LANDMARKS.duckBlind.x, z - LANDMARKS.duckBlind.z) < 6) continue;
    if (Math.hypot(x - LANDMARKS.swampStand.x, z - LANDMARKS.swampStand.z) < 6) continue;
    if (grassList.length < 780) {
      grassList.push({ x, y, z, s: 0.75 + rand() * 0.65, r: rand() * Math.PI * 2 });
    }
  }

  function spawnInstances(geo, mat, list, yOffsetFn = () => 0, castShadow = true) {
    if (!list.length) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    list.forEach((item, idx) => {
      dummy.position.set(item.x, item.y + yOffsetFn(item), item.z);
      dummy.rotation.set(0, item.r, 0);
      dummy.scale.setScalar(item.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    worldRoot.add(mesh);
    return mesh;
  }

  const barkMat = new THREE.MeshStandardMaterial({ map: getTexture('bark'), roughness: 0.92 });
  const pineCol1 = activeMapId === 'canada' ? 0x244f2c : 0x2b6331;
  const pineCol2 = activeMapId === 'canada' ? 0x2f6338 : 0x39783c;
  const pineLeaf1 = new THREE.MeshStandardMaterial({ color: pineCol1, roughness: 0.85 });
  const pineLeaf2 = new THREE.MeshStandardMaterial({ color: pineCol2, roughness: 0.85 });

  // Detailed Pine / Spruce trees (4 tiered soft cones)
  if (coniferList.length) {
    spawnInstances(new THREE.CylinderGeometry(0.22, 0.4, 3.4, 8), barkMat, coniferList, (p) => 1.5 * p.s);
    spawnInstances(new THREE.ConeGeometry(2.3, 3.4, 10), pineLeaf1, coniferList, (p) => 3.5 * p.s);
    spawnInstances(new THREE.ConeGeometry(1.9, 3.0, 10), pineLeaf2, coniferList, (p) => 5.0 * p.s);
    spawnInstances(new THREE.ConeGeometry(1.4, 2.6, 10), pineLeaf1, coniferList, (p) => 6.4 * p.s);
    spawnInstances(new THREE.ConeGeometry(0.85, 2.0, 9), pineLeaf2, coniferList, (p) => 7.6 * p.s);
  }

  // Broadleaf Oak / Birch OR Flat-top African Acacia
  if (broadleafList.length) {
    if (activeMapId === 'safari') {
      const acaciaMat = new THREE.MeshStandardMaterial({ color: 0x5c7d32, roughness: 0.85 });
      spawnInstances(new THREE.CylinderGeometry(0.2, 0.36, 4.2, 8), barkMat, broadleafList, (p) => 2.0 * p.s);
      const canopyGeo = new THREE.CylinderGeometry(3.3, 1.5, 1.15, 12);
      spawnInstances(canopyGeo, acaciaMat, broadleafList, (p) => 4.3 * p.s);
      const upperGeo = new THREE.CylinderGeometry(2.2, 1.6, 0.75, 10);
      spawnInstances(upperGeo, acaciaMat, broadleafList, (p) => 4.9 * p.s);
    } else {
      const oakBark = activeMapId === 'canada'
        ? new THREE.MeshStandardMaterial({ color: 0xdedad0, roughness: 0.85 })
        : barkMat;
      const oakLeaf = new THREE.MeshStandardMaterial({
        color: activeMapId === 'canada' ? 0xc29e38 : 0x528832,
        roughness: 0.84
      });
      spawnInstances(new THREE.CylinderGeometry(0.24, 0.42, 3.2, 8), oakBark, broadleafList, (p) => 1.5 * p.s);
      spawnInstances(new THREE.SphereGeometry(2.0, 10, 8), oakLeaf, broadleafList, (p) => 4.1 * p.s);
      spawnInstances(new THREE.SphereGeometry(1.4, 9, 7), oakLeaf, broadleafList, (p) => 4.9 * p.s);
    }
  }

  // Swamp Cypress / River Trees
  if (cypressList.length) {
    const cLeaf = new THREE.MeshStandardMaterial({ color: 0x507335, roughness: 0.86 });
    spawnInstances(new THREE.CylinderGeometry(0.22, 0.75, 4.5, 8), barkMat, cypressList, (p) => 2.0 * p.s);
    spawnInstances(new THREE.SphereGeometry(2.1, 10, 7), cLeaf, cypressList, (p) => 4.7 * p.s);
  }

  // Smooth Natural Rocks
  const rockMat = new THREE.MeshStandardMaterial({
    color: activeMapId === 'safari' ? 0x8f7458 : 0x7a8082,
    roughness: 0.9
  });
  spawnInstances(new THREE.DodecahedronGeometry(0.85, 1), rockMat, rockList, (p) => 0.3 * p.s);

  // Reeds & Cattails
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x567832, roughness: 0.85 });
  const cattailMat = new THREE.MeshStandardMaterial({ color: 0x59341d, roughness: 0.85 });
  spawnInstances(new THREE.CylinderGeometry(0.03, 0.04, 1.4, 5), reedMat, reedList, (p) => 0.65 * p.s, false);
  spawnInstances(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 6), cattailMat, reedList, (p) => 1.25 * p.s, false);

  // Lily Pads
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x458b3c, roughness: 0.75 });
  spawnInstances(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 10), lilyMat, lilyList, () => 0.02, false);

  // Grass Tufts
  const grassCol = activeMapId === 'safari' ? 0xc2a148 : 0x6ba13c;
  const grassTuftMat = new THREE.MeshStandardMaterial({ color: grassCol, roughness: 0.9 });
  spawnInstances(new THREE.ConeGeometry(0.18, 0.55, 5), grassTuftMat, grassList, (p) => 0.22 * p.s, false);

  function setThermalMode(enabled) {
    if (enabled) {
      scene.background.copy(thermalFogColor);
      fog.color.copy(thermalFogColor);
      fog.density = 0.0052;
      hemiLight.intensity = 0.35;
      dirLight.intensity = 0.32;
    } else {
      scene.background.copy(normalFogColor);
      fog.color.copy(normalFogColor);
      fog.density = cfg.fogDensity;
      hemiLight.intensity = cfg.hemiIntensity;
      dirLight.intensity = cfg.sunIntensity;
    }
  }

  function updateWorld(dt, time, focusPos) {
    for (const c of clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 240) c.mesh.position.x = -240;
    }

    waterBump.offset.x = (time * 0.022) % 1;
    waterBump.offset.y = (time * 0.015) % 1;

    const lPos = lakeGeo.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const vx = lPos.getX(i);
      const vz = lPos.getZ(i);
      lPos.setY(i, lakeBaseY[i] + Math.sin(vx * 0.14 + time * 1.8) * 0.04 + Math.cos(vz * 0.16 + time * 1.4) * 0.035);
    }
    lPos.needsUpdate = true;

    if (focusPos) {
      const texelSize = (shadowHalf * 2) / 2048;
      const fx = Math.round(focusPos.x / texelSize) * texelSize;
      const fz = Math.round(focusPos.z / texelSize) * texelSize;
      dirLight.target.position.set(fx, 2, fz);
      dirLight.position.set(fx + sunDir.x * 110, 2 + sunDir.y * 110, fz + sunDir.z * 110);
      dirLight.target.updateMatrixWorld();
    }
  }

  return {
    colliders,
    updateWorld,
    setThermalMode,
    dirLight,
    config: cfg
  };
}
