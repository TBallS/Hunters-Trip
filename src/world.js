import * as THREE from 'three';

export const WORLD_SIZE = 480;
export const HALF_WORLD = WORLD_SIZE / 2;
export const WATER_Y = 0.0;

export const LANDMARKS = {
  lodge: { x: 0, z: -115, name: 'Hunting Lodge' },
  atvSpawn: { x: 8.2, z: -101, name: 'ATV' },
  plains: { x: -95, z: 10, name: 'Bison Plains' },
  duckBlind: { x: 10, z: 31, name: 'Lake Duck Blind' },
  swampStand: { x: 108, z: 22, name: 'Croc Swamp Stand' }
};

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
  // Lodge yard to fork
  [0, -98, 0, -65],
  // Fork to Bison Plains
  [0, -65, -45, -40],
  [-45, -40, -88, -5],
  // Fork to Lake Duck Blind
  [0, -65, 8, -15],
  [8, -15, 10, 25],
  // Fork to Swamp Stand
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
  // Base gentle rolling hills
  let h =
    4.6 +
    2.1 * Math.sin(x * 0.021) * Math.cos(z * 0.019) +
    1.15 * Math.sin(x * 0.052 + z * 0.041) +
    0.45 * Math.cos(x * 0.11 - z * 0.085);

  // Open Plains (West/SW): smooth rolling meadow ideal for Bison spotting
  const plainsMask =
    (1 - smoothstep(50, 92, Math.hypot((x + 102) / 1.15, (z - 18) / 1.45)));
  const plainsH = 5.0 + 1.4 * Math.sin(x * 0.032 + 0.5) * Math.cos(z * 0.028);
  h = lerp(h, plainsH, plainsMask * 0.82);

  // Lodge clearing plateau at (0, -115)
  const lodgeDist = Math.hypot(x - LANDMARKS.lodge.x, z - LANDMARKS.lodge.z);
  const lodgeMask = 1 - smoothstep(21, 40, lodgeDist);
  h = lerp(h, 6.0, lodgeMask);

  // Lake & River basin centered around (10, 84) with clear shoreline right in front of Duck Blind (z=31)
  const lx = (x - 10) / 56;
  const lz = (z - 84) / 58;
  const lakeRadial = Math.hypot(lx, lz);
  const wobble = 0.08 * Math.sin(x * 0.07) + 0.06 * Math.cos(z * 0.065);
  const lakeMask = 1 - smoothstep(0.62, 1.04, lakeRadial + wobble);
  if (lakeMask > 0) {
    h = lerp(h, -2.35, lakeMask);
  }

  // Flowing River arm winding southwest from the Lake
  const riverZ = 128 + 14 * Math.sin((x + 40) * 0.045);
  if (x < -18 && x > -185) {
    const riverDist = Math.abs(z - riverZ);
    const riverMask = (1 - smoothstep(7, 19, riverDist)) * smoothstep(-190, -145, x);
    if (riverMask > 0) {
      h = lerp(h, -1.75, riverMask);
    }
  }

  // Smooth shore shelf & sightline channel between Duck Blind (10, 31) and Lake water (z >= 35)
  const blindCorridorX = Math.abs(x - LANDMARKS.duckBlind.x);
  if (blindCorridorX < 20 && z > 20 && z < 48) {
    const xBlend = 1 - smoothstep(8, 20, blindCorridorX);
    const zShoreTarget = z <= 33 ? 0.85 : lerp(0.85, -1.65, smoothstep(33, 44, z));
    h = lerp(h, zShoreTarget, xBlend);
  }

  // Swamp biome (East / SE): shallow murky channels + mossy mud islands
  const sx = (x - 134) / 56;
  const sz = (z - 48) / 78;
  const swampRadial = Math.hypot(sx, sz);
  const swampMask = 1 - smoothstep(0.65, 1.05, swampRadial);
  if (swampMask > 0) {
    const channels = Math.sin(x * 0.072 + z * 0.048) * 0.85 + Math.cos(x * 0.045 - z * 0.075) * 0.45;
    const swampTarget = -0.3 + channels * 0.95; // channels dip to ~ -1.4, islands rise to ~ +0.85
    h = lerp(h, swampTarget, swampMask);
  }

  // Solid bank for Swamp Stand at (108, 22)
  const standDist = Math.hypot(x - LANDMARKS.swampStand.x, z - LANDMARKS.swampStand.z);
  const standMask = 1 - smoothstep(5.5, 13.0, standDist);
  if (standMask > 0) {
    h = lerp(h, 0.95, standMask);
  }

  // Perimeter mountain rim outside radius 202m
  const edgeDist = Math.max(Math.abs(x), Math.abs(z));
  const rim = smoothstep(196, 238, edgeDist);
  if (rim > 0) {
    h += rim * rim * 26 + rim * 2.5 * Math.sin(x * 0.09 + z * 0.08);
  }

  return h;
}

export function isInWater(x, z) {
  return getTerrainHeight(x, z) < WATER_Y - 0.16;
}

export function getBiomeAt(x, z) {
  if (Math.hypot(x - LANDMARKS.lodge.x, z - LANDMARKS.lodge.z) < 34) return 'Lodge';
  if (x > 66 && z > -42 && z < 150) return 'Swamp';
  if (Math.hypot((x - 10) / 56, (z - 86) / 60) < 1.12) return 'Lake';
  if (x < -25 && z > -70 && z < 135) return 'Plains';
  return 'Forest';
}

export function createWorld(scene) {
  const colliders = [];

  // Summer morning atmosphere
  const normalSkyTop = new THREE.Color(0x4f97d8);
  const normalSkyHorizon = new THREE.Color(0xffe0b2);
  const normalFogColor = new THREE.Color(0xdce8dc);
  const thermalFogColor = new THREE.Color(0x0b1a2e);

  scene.background = normalFogColor.clone();
  const fog = new THREE.FogExp2(normalFogColor.getHex(), 0.0031);
  scene.fog = fog;

  // Sky Dome (vertex gradient: warm sunrise peach/gold horizon -> crisp summer morning blue)
  const skyGeo = new THREE.SphereGeometry(420, 24, 16);
  const skyPos = skyGeo.attributes.position;
  const skyColors = new Float32Array(skyPos.count * 3);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < skyPos.count; i++) {
    const py = skyPos.getY(i);
    const t = Math.max(0, Math.min(1, (py + 20) / 260));
    tmpColor.copy(normalSkyHorizon).lerp(normalSkyTop, Math.pow(t, 0.55));
    skyColors[i * 3] = tmpColor.r;
    skyColors[i * 3 + 1] = tmpColor.g;
    skyColors[i * 3 + 2] = tmpColor.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Morning Sun Disc (East-Southeast warm sunlight illuminating Lodge front porch & Lake)
  const sunDir = new THREE.Vector3(0.65, 0.54, 0.53).normalize();
  const sunGroup = new THREE.Group();
  const sunOrb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(18, 1),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })
  );
  const sunGlow = new THREE.Mesh(
    new THREE.IcosahedronGeometry(26, 1),
    new THREE.MeshBasicMaterial({
      color: 0xffc864,
      transparent: true,
      opacity: 0.35,
      fog: false
    })
  );
  sunGroup.add(sunOrb, sunGlow);
  sunGroup.position.copy(sunDir).multiplyScalar(360);
  scene.add(sunGroup);

  // Low-poly drifting clouds
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshLambertMaterial({
    color: 0xfff8ee,
    flatShading: true
  });
  const clouds = [];
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(6 + ((i + p) % 4) * 2.2, 0),
        cloudMat
      );
      m.position.set((p - 1) * 7, (p % 2) * 1.6, ((p * 3) % 3) * 2.5);
      m.scale.set(1.3, 0.58, 0.95);
      cg.add(m);
    }
    const cx = -210 + (i * 53) % 420;
    const cz = -190 + (i * 97) % 380;
    const cy = 72 + (i % 5) * 9;
    cg.position.set(cx, cy, cz);
    cloudsGroup.add(cg);
    clouds.push({ mesh: cg, speed: 1.2 + (i % 4) * 0.45 });
  }
  scene.add(cloudsGroup);

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xaad8ff, 0x56693a, 0.95);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffe7bd, 1.85);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 10;
  dirLight.shadow.camera.far = 260;
  const shadowHalf = 75;
  dirLight.shadow.camera.left = -shadowHalf;
  dirLight.shadow.camera.right = shadowHalf;
  dirLight.shadow.camera.top = shadowHalf;
  dirLight.shadow.camera.bottom = -shadowHalf;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);
  scene.add(dirLight.target);

  // Faceted Low-Poly Terrain Mesh
  const segs = 136;
  const rawGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
  rawGeo.rotateX(-Math.PI / 2);
  const posAttr = rawGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, getTerrainHeight(x, z));
  }
  const terrainGeo = rawGeo.toNonIndexed();
  terrainGeo.computeVertexNormals();

  // Color each triangle flatly by biome, slope, trail, and elevation
  const tPos = terrainGeo.attributes.position;
  const tNorm = terrainGeo.attributes.normal;
  const tColors = new Float32Array(tPos.count * 3);

  const cGrass = new THREE.Color(0x639a3b);
  const cPlains = new THREE.Color(0x88a846);
  const cForest = new THREE.Color(0x4b7d34);
  const cTrail = new THREE.Color(0xa67e4f);
  const cSand = new THREE.Color(0xc2a973);
  const cSwampMud = new THREE.Color(0x4f5a33);
  const cRock = new THREE.Color(0x757c7d);
  const cWork = new THREE.Color();

  for (let i = 0; i < tPos.count; i += 3) {
    const cx = (tPos.getX(i) + tPos.getX(i + 1) + tPos.getX(i + 2)) / 3;
    const cy = (tPos.getY(i) + tPos.getY(i + 1) + tPos.getY(i + 2)) / 3;
    const cz = (tPos.getZ(i) + tPos.getZ(i + 1) + tPos.getZ(i + 2)) / 3;
    const ny = tNorm.getY(i);

    const biome = getBiomeAt(cx, cz);
    const trail = getTrailFactor(cx, cz);
    const jitter = ((Math.sin(cx * 0.37 + cz * 0.51) + 1) * 0.5 - 0.5) * 0.055;

    if (cy < 0.35) {
      cWork.copy(biome === 'Swamp' ? cSwampMud : cSand);
    } else if (ny < 0.78 || cy > 15) {
      cWork.copy(cRock);
    } else if (biome === 'Swamp') {
      cWork.copy(cSwampMud).lerp(cForest, smoothstep(0.35, 1.5, cy) * 0.65);
    } else if (biome === 'Plains') {
      cWork.copy(cPlains).lerp(cGrass, 0.35);
    } else if (biome === 'Lodge') {
      cWork.copy(cGrass).lerp(cPlains, 0.45);
    } else {
      cWork.copy(cForest).lerp(cGrass, 0.35);
    }

    if (trail > 0.05 && cy > 0.25) {
      cWork.lerp(cTrail, trail * 0.85);
    }

    cWork.offsetHSL(0, 0, jitter);
    for (let k = 0; k < 3; k++) {
      const idx = (i + k) * 3;
      tColors[idx] = cWork.r;
      tColors[idx + 1] = cWork.g;
      tColors[idx + 2] = cWork.b;
    }
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));

  const terrainMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Animated Low-Poly Lake & River Water
  const lakeGeo = new THREE.PlaneGeometry(250, 155, 36, 26);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeBaseY = new Float32Array(lakeGeo.attributes.position.count);
  for (let i = 0; i < lakeBaseY.length; i++) {
    lakeBaseY[i] = lakeGeo.attributes.position.getY(i);
  }
  const lakeMat = new THREE.MeshPhongMaterial({
    color: 0x2d8fbf,
    emissive: 0x0a2e42,
    specular: 0xfff1c4,
    shininess: 70,
    transparent: true,
    opacity: 0.84,
    flatShading: true
  });
  const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
  lakeMesh.position.set(-55, WATER_Y, 92);
  lakeMesh.receiveShadow = true;
  scene.add(lakeMesh);

  // Murky Olive Swamp Water
  const swampGeo = new THREE.PlaneGeometry(132, 175, 22, 26);
  swampGeo.rotateX(-Math.PI / 2);
  const swampMat = new THREE.MeshPhongMaterial({
    color: 0x2f5f41,
    emissive: 0x0e2418,
    specular: 0x8fb38a,
    shininess: 35,
    transparent: true,
    opacity: 0.86,
    flatShading: true
  });
  const swampMesh = new THREE.Mesh(swampGeo, swampMat);
  swampMesh.position.set(134, WATER_Y - 0.04, 48);
  swampMesh.receiveShadow = true;
  scene.add(swampMesh);

  // === INSTANCED VEGETATION & PROPS ===
  const dummy = new THREE.Object3D();

  // Deterministic seeded RNG for clean repeatable world
  let seed = 42197;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  function isClearForTree(x, z) {
    if (getTrailFactor(x, z) > 0.12) return false;
    if (Math.hypot(x - LANDMARKS.lodge.x, z - LANDMARKS.lodge.z) < 25) return false;
    if (Math.hypot(x - LANDMARKS.duckBlind.x, z - LANDMARKS.duckBlind.z) < 16) return false;
    // Keep clear view from Duck Blind across lake
    if (x > -24 && x < 44 && z > 22 && z < 75) return false;
    if (Math.hypot(x - LANDMARKS.swampStand.x, z - LANDMARKS.swampStand.z) < 14) return false;
    // Keep clear sightline from Swamp Stand into croc channels
    if (x > 100 && x < 145 && z > 15 && z < 52) return false;
    return true;
  }

  // Gather placements
  const pineList = [];
  const oakList = [];
  const cypressList = [];
  const rockList = [];
  const reedList = [];
  const lilyList = [];
  const grassList = [];
  const flowerList = [];

  for (let i = 0; i < 650; i++) {
    const x = (rand() - 0.5) * 440;
    const z = (rand() - 0.5) * 440;
    const y = getTerrainHeight(x, z);
    const biome = getBiomeAt(x, z);
    if (!isClearForTree(x, z)) continue;

    // Keep Bison Plains mostly open with scattered perimeter trees
    if (biome === 'Plains' && rand() < 0.78) continue;

    if (biome === 'Swamp') {
      if (y > -0.25 && y < 3.0 && cypressList.length < 75) {
        cypressList.push({ x, y, z, s: 0.85 + rand() * 0.55, r: rand() * Math.PI * 2 });
        if (y > 0.2) colliders.push({ x, z, r: 0.7 });
      }
      continue;
    }

    if (y > 0.65 && y < 24) {
      if (rand() < 0.72 && pineList.length < 260) {
        const s = 0.8 + rand() * 0.85;
        pineList.push({ x, y, z, s, r: rand() * Math.PI * 2 });
        colliders.push({ x, z, r: 0.55 * s });
      } else if (oakList.length < 90) {
        const s = 0.85 + rand() * 0.65;
        oakList.push({ x, y, z, s, r: rand() * Math.PI * 2 });
        colliders.push({ x, z, r: 0.6 * s });
      }
    }
  }

  // Rocks
  for (let i = 0; i < 240; i++) {
    const x = (rand() - 0.5) * 420;
    const z = (rand() - 0.5) * 420;
    const y = getTerrainHeight(x, z);
    if (y < 0.25 || !isClearForTree(x, z)) continue;
    const s = 0.55 + rand() * 1.45;
    rockList.push({ x, y, z, s, r: rand() * Math.PI * 2 });
    if (s > 1.05) colliders.push({ x, z, r: 0.85 * s });
  }

  // Cattails / Reeds near water edges & swamp
  for (let i = 0; i < 420; i++) {
    const x = -60 + rand() * 255;
    const z = -20 + rand() * 175;
    const y = getTerrainHeight(x, z);
    if (y > -0.45 && y < 0.55 && Math.hypot(x - LANDMARKS.duckBlind.x, z - LANDMARKS.duckBlind.z) > 6) {
      reedList.push({ x, y, z, s: 0.8 + rand() * 0.6, r: rand() * Math.PI * 2 });
    }
  }

  // Lily pads in swamp & lake edge
  for (let i = 0; i < 180; i++) {
    const x = 75 + rand() * 110;
    const z = -20 + rand() * 140;
    const y = getTerrainHeight(x, z);
    if (y < -0.18) {
      lilyList.push({ x, y: WATER_Y - 0.01, z, s: 0.7 + rand() * 0.7, r: rand() * Math.PI * 2 });
    }
  }

  // Grass tufts & summer wildflowers
  for (let i = 0; i < 950; i++) {
    const x = (rand() - 0.5) * 340;
    const z = (rand() - 0.5) * 340;
    const y = getTerrainHeight(x, z);
    if (y < 0.45 || y > 13 || getTrailFactor(x, z) > 0.25) continue;
    if (Math.hypot(x - LANDMARKS.lodge.x, z - LANDMARKS.lodge.z) < 12) continue;
    if (rand() < 0.22 && flowerList.length < 220) {
      flowerList.push({ x, y, z, s: 0.8 + rand() * 0.5, r: rand() * Math.PI * 2 });
    } else if (grassList.length < 700) {
      grassList.push({ x, y, z, s: 0.75 + rand() * 0.65, r: rand() * Math.PI * 2 });
    }
  }

  // Helper to build InstancedMesh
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
    scene.add(mesh);
    return mesh;
  }

  // Pine Trees (Trunk + 3 tiered cones)
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b472b, flatShading: true });
  const pineLeafMat1 = new THREE.MeshLambertMaterial({ color: 0x2f6b35, flatShading: true });
  const pineLeafMat2 = new THREE.MeshLambertMaterial({ color: 0x3a7d3e, flatShading: true });
  spawnInstances(new THREE.CylinderGeometry(0.24, 0.42, 3.2, 6), trunkMat, pineList, (p) => 1.5 * p.s);
  spawnInstances(new THREE.ConeGeometry(2.3, 3.6, 7), pineLeafMat1, pineList, (p) => 3.7 * p.s);
  spawnInstances(new THREE.ConeGeometry(1.8, 3.1, 7), pineLeafMat2, pineList, (p) => 5.4 * p.s);
  spawnInstances(new THREE.ConeGeometry(1.2, 2.5, 7), pineLeafMat1, pineList, (p) => 6.9 * p.s);

  // Oak / Deciduous Summer Trees
  const oakLeafMat = new THREE.MeshLambertMaterial({ color: 0x578f36, flatShading: true });
  spawnInstances(new THREE.CylinderGeometry(0.26, 0.44, 3.0, 6), trunkMat, oakList, (p) => 1.4 * p.s);
  spawnInstances(new THREE.DodecahedronGeometry(2.1, 0), oakLeafMat, oakList, (p) => 3.9 * p.s);

  // Swamp Cypress Trees (flared mossy trunks + wide olive crown)
  const cypressTrunkMat = new THREE.MeshLambertMaterial({ color: 0x574a38, flatShading: true });
  const cypressLeafMat = new THREE.MeshLambertMaterial({ color: 0x567839, flatShading: true });
  spawnInstances(new THREE.CylinderGeometry(0.22, 0.72, 4.4, 6), cypressTrunkMat, cypressList, (p) => 2.0 * p.s);
  spawnInstances(new THREE.CylinderGeometry(2.2, 1.3, 2.0, 7), cypressLeafMat, cypressList, (p) => 4.8 * p.s);

  // Rocks
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x80878a, flatShading: true });
  spawnInstances(new THREE.DodecahedronGeometry(0.85, 0), rockMat, rockList, (p) => 0.32 * p.s);

  // Swamp Reeds / Cattails
  const reedMat = new THREE.MeshLambertMaterial({ color: 0x5a7f34, flatShading: true });
  const cattailMat = new THREE.MeshLambertMaterial({ color: 0x59341d, flatShading: true });
  spawnInstances(new THREE.CylinderGeometry(0.03, 0.04, 1.4, 4), reedMat, reedList, (p) => 0.65 * p.s, false);
  spawnInstances(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 5), cattailMat, reedList, (p) => 1.25 * p.s, false);

  // Lily Pads
  const lilyMat = new THREE.MeshLambertMaterial({ color: 0x458b3c, flatShading: true });
  spawnInstances(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 7), lilyMat, lilyList, () => 0.02, false);

  // Grass Tufts & Wildflowers
  const grassTuftMat = new THREE.MeshLambertMaterial({ color: 0x6ea63e, flatShading: true });
  spawnInstances(new THREE.ConeGeometry(0.18, 0.55, 4), grassTuftMat, grassList, (p) => 0.22 * p.s, false);
  const flowerMat = new THREE.MeshLambertMaterial({ color: 0xf7d046, flatShading: true });
  spawnInstances(new THREE.DodecahedronGeometry(0.13, 0), flowerMat, flowerList, (p) => 0.35 * p.s, false);

  function setThermalMode(enabled) {
    if (enabled) {
      scene.background.copy(thermalFogColor);
      fog.color.copy(thermalFogColor);
      fog.density = 0.0055;
      hemiLight.intensity = 0.35;
      dirLight.intensity = 0.3;
    } else {
      scene.background.copy(normalFogColor);
      fog.color.copy(normalFogColor);
      fog.density = 0.0031;
      hemiLight.intensity = 0.95;
      dirLight.intensity = 1.85;
    }
  }

  function updateWorld(dt, time, focusPos) {
    // Drift clouds gently across morning sky
    for (const c of clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 240) c.mesh.position.x = -240;
    }

    // Subtle wave animation on Lake low-poly vertices
    const lPos = lakeGeo.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const vx = lPos.getX(i);
      const vz = lPos.getZ(i);
      lPos.setY(i, lakeBaseY[i] + Math.sin(vx * 0.14 + time * 1.8) * 0.045 + Math.cos(vz * 0.16 + time * 1.4) * 0.04);
    }
    lPos.needsUpdate = true;

    // Snap directional shadow frustum to texel grid around focus position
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
    dirLight
  };
}
