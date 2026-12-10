import * as THREE from 'three';
import { getTerrainHeight, WATER_Y, LANDMARKS } from './world.js';
import { sound } from './audio.js';

export const SPECIES_INFO = {
  bison: {
    label: 'American Bison',
    minKg: 560,
    maxKg: 980,
    baseCash: 135,
    hp: 100,
    vitalRadius: 0.72,
    bodyRadius: 1.45,
    vitalLocalOffset: new THREE.Vector3(0, 1.32, 0.52),
    bodyLocalOffset: new THREE.Vector3(0, 1.25, 0)
  },
  croc: {
    label: 'Swamp Crocodile',
    minKg: 170,
    maxKg: 480,
    baseCash: 145,
    hp: 90,
    vitalRadius: 0.55,
    bodyRadius: 1.25,
    vitalLocalOffset: new THREE.Vector3(0, 0.38, 0.65),
    bodyLocalOffset: new THREE.Vector3(0, 0.35, 0)
  },
  duck: {
    label: 'Mallard Duck',
    minKg: 1.1,
    maxKg: 2.2,
    baseCash: 65,
    hp: 20,
    vitalRadius: 0.75,
    bodyRadius: 1.25,
    vitalLocalOffset: new THREE.Vector3(0, 0.08, 0.08),
    bodyLocalOffset: new THREE.Vector3(0, 0.05, 0)
  },
  goose: {
    label: 'Canada Goose',
    minKg: 3.4,
    maxKg: 6.8,
    baseCash: 95,
    hp: 28,
    vitalRadius: 0.9,
    bodyRadius: 1.55,
    vitalLocalOffset: new THREE.Vector3(0, 0.12, 0.1),
    bodyLocalOffset: new THREE.Vector3(0, 0.1, 0)
  }
};

function buildBisonMesh() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x5d391e, flatShading: true });
  const shaggyMat = new THREE.MeshLambertMaterial({ color: 0x331d0f, flatShading: true });
  const hornMat = new THREE.MeshLambertMaterial({ color: 0xe6dcc2, flatShading: true });
  const hoofMat = new THREE.MeshLambertMaterial({ color: 0x1d1714, flatShading: true });

  // Torso & iconic shoulder hump
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 1.85), bodyMat);
  torso.position.set(0, 1.18, -0.15);
  torso.castShadow = true;

  const hump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.84, 0), shaggyMat);
  hump.scale.set(0.92, 1.05, 0.95);
  hump.position.set(0, 1.52, 0.45);
  hump.castShadow = true;

  // Head + beard
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.25, 0.98);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.68, 0.62), shaggyMat);
  head.position.set(0, -0.05, 0.28);
  head.castShadow = true;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.3), hoofMat);
  snout.position.set(0, -0.22, 0.56);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 5), shaggyMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.44, 0.38);
  headPivot.add(head, snout, beard);

  [-1, 1].forEach((s) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 5), hornMat);
    horn.position.set(s * 0.38, 0.24, 0.25);
    horn.rotation.z = -s * 0.65;
    horn.rotation.x = 0.25;
    headPivot.add(horn);
  });

  // 4 Animated legs
  const legs = [];
  const legCoords = [
    [-0.38, 0.52, 0.56],
    [0.38, 0.52, 0.56],
    [-0.36, 0.52, -0.78],
    [0.36, 0.52, -0.78]
  ];
  legCoords.forEach(([lx, ly, lz]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.85, lz);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.28), shaggyMat);
    leg.position.set(0, -0.39, 0);
    leg.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.28), hoofMat);
    hoof.position.set(0, -0.78, 0.02);
    legPivot.add(leg, hoof);
    g.add(legPivot);
    legs.push(legPivot);
  });

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.55, 5), shaggyMat);
  tail.position.set(0, 1.25, -1.16);
  tail.rotation.x = -0.35;

  g.add(torso, hump, headPivot, tail);
  return { root: g, legs, headPivot, wings: [], tail };
}

function buildCrocMesh() {
  const g = new THREE.Group();
  const scaleMat = new THREE.MeshLambertMaterial({ color: 0x3f632e, flatShading: true });
  const bellyMat = new THREE.MeshLambertMaterial({ color: 0x8fa362, flatShading: true });
  const ridgeMat = new THREE.MeshLambertMaterial({ color: 0x28421c, flatShading: true });
  const toothMat = new THREE.MeshLambertMaterial({ color: 0xf7f5eb, flatShading: true });
  const eyeMat = new THREE.MeshLambertMaterial({ color: 0xf0d22b, flatShading: true });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 1.75), scaleMat);
  body.position.set(0, 0.28, 0);
  body.castShadow = true;

  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 1.65), bellyMat);
  belly.position.set(0, 0.14, 0);

  // Dorsal scutes
  for (let i = 0; i < 6; i++) {
    const scute = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.15, 4), ridgeMat);
    scute.position.set(0, 0.52, 0.65 - i * 0.27);
    g.add(scute);
  }

  // Head & toothed snout
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.28, 0.88);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.5), scaleMat);
  skull.position.set(0, 0.04, 0.22);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.78), scaleMat);
  snout.position.set(0, -0.01, 0.76);
  snout.castShadow = true;
  for (let i = 0; i < 4; i++) {
    [-1, 1].forEach((s) => {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.075, 4), toothMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(s * 0.14, -0.1, 0.48 + i * 0.17);
      headPivot.add(tooth);
    });
  }
  [-1, 1].forEach((s) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), eyeMat);
    eye.position.set(s * 0.19, 0.2, 0.34);
    headPivot.add(eye);
  });

  // Segmented Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.25, -0.88);
  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.95), scaleMat);
  tail1.position.set(0, 0, -0.45);
  const tail2 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.0, 4), ridgeMat);
  tail2.rotation.x = -Math.PI / 2;
  tail2.position.set(0, -0.02, -1.25);
  tailPivot.add(tail1, tail2);

  // Splayed legs
  const legs = [];
  [
    [-0.45, 0.2, 0.56],
    [0.45, 0.2, 0.56],
    [-0.45, 0.2, -0.56],
    [0.45, 0.2, -0.56]
  ].forEach(([lx, ly, lz]) => {
    const lp = new THREE.Group();
    lp.position.set(lx, ly, lz);
    const limb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.22), scaleMat);
    limb.position.set(Math.sign(lx) * 0.12, -0.08, 0);
    lp.add(limb);
    g.add(lp);
    legs.push(lp);
  });

  g.add(body, belly, headPivot, tailPivot);
  return { root: g, legs, headPivot, wings: [], tail: tailPivot };
}

function buildBirdMesh(isGoose) {
  const g = new THREE.Group();
  const s = isGoose ? 1.45 : 1.0;

  const bodyCol = isGoose ? 0x7d654d : 0x6c543e;
  const wingCol = isGoose ? 0x5c4734 : 0x4f3e2e;
  const headCol = isGoose ? 0x202020 : 0x17683a;
  const billCol = isGoose ? 0x222222 : 0xeda922;

  const bodyMat = new THREE.MeshLambertMaterial({ color: bodyCol, flatShading: true });
  const wingMat = new THREE.MeshLambertMaterial({ color: wingCol, flatShading: true });
  const headMat = new THREE.MeshLambertMaterial({ color: headCol, flatShading: true });
  const billMat = new THREE.MeshLambertMaterial({ color: billCol, flatShading: true });

  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 * s, 0), bodyMat);
  body.scale.set(0.82, 0.72, 1.45);
  body.castShadow = true;

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055 * s, 0.08 * s, (isGoose ? 0.42 : 0.2) * s, 5),
    headMat
  );
  neck.position.set(0, (isGoose ? 0.22 : 0.15) * s, 0.28 * s);
  neck.rotation.x = 0.55;

  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 * s, 0), headMat);
  head.position.set(0, (isGoose ? 0.39 : 0.24) * s, 0.41 * s);

  if (isGoose) {
    const cheek = new THREE.Mesh(
      new THREE.BoxGeometry(0.18 * s, 0.07 * s, 0.09 * s),
      new THREE.MeshLambertMaterial({ color: 0xf4f4ef, flatShading: true })
    );
    cheek.position.set(0, 0.36 * s, 0.39 * s);
    g.add(cheek);
  } else {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072 * s, 0.072 * s, 0.03 * s, 6),
      new THREE.MeshLambertMaterial({ color: 0xf4f4ef, flatShading: true })
    );
    ring.position.set(0, 0.14 * s, 0.27 * s);
    ring.rotation.x = 0.55;
    g.add(ring);
  }

  const bill = new THREE.Mesh(new THREE.ConeGeometry(0.048 * s, 0.15 * s, 4), billMat);
  bill.rotation.x = Math.PI / 2;
  bill.position.set(0, (isGoose ? 0.37 : 0.22) * s, 0.54 * s);

  // Flapping Wings
  const wings = [];
  [-1, 1].forEach((side) => {
    const wp = new THREE.Group();
    wp.position.set(side * 0.14 * s, 0.08 * s, 0.04 * s);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.56 * s, 0.045 * s, 0.28 * s), wingMat);
    wing.position.set(side * 0.27 * s, 0, -0.02 * s);
    wing.castShadow = true;
    wp.add(wing);
    g.add(wp);
    wings.push(wp);
  });

  g.add(body, neck, head, bill);
  return { root: g, legs: [], headPivot: head, wings, tail: null };
}

export function createAnimalManager(scene) {
  const animals = [];
  const tracks = []; // Visible footprints/blood-free glowing trail dots for wounded animals
  const beacons = []; // Subtle golden beacon on downed animals so kids find them easily

  const thermalMat = new THREE.MeshBasicMaterial({ color: 0xff6a00 });
  let thermalActive = false;

  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffd24a,
    transparent: true,
    opacity: 0.42
  });

  const trackMat = new THREE.MeshBasicMaterial({
    color: 0x59e3ff,
    transparent: true,
    opacity: 0.72
  });

  function spawnAnimal(species, idx) {
    const info = SPECIES_INFO[species];
    let built;
    if (species === 'bison') built = buildBisonMesh();
    else if (species === 'croc') built = buildCrocMesh();
    else built = buildBirdMesh(species === 'goose');

    // Store original materials for Thermal swap
    built.root.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.origMat = obj.material;
      }
    });

    const a = {
      id: `${species}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      species,
      label: info.label,
      mesh: built.root,
      parts: built,
      hp: info.hp,
      maxHp: info.hp,
      state: 'idle', // idle | walk | alert | flee | falling | downed | retrieved
      isFlying: false,
      home: new THREE.Vector3(),
      target: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      stateTimer: 1 + Math.random() * 4,
      animPhase: Math.random() * Math.PI * 2,
      flightOrbitCenter: new THREE.Vector3(LANDMARKS.duckBlind.x + 2, 12, LANDMARKS.duckBlind.z + 36),
      flightRadius: 24 + Math.random() * 28,
      flightHeight: 10 + Math.random() * 11,
      flightSpeed: species === 'goose' ? 11.5 : 10.0,
      flightAngle: Math.random() * Math.PI * 2,
      weightKg: +(info.minKg + Math.random() * (info.maxKg - info.minKg)).toFixed(1),
      hitVital: false,
      hitDistance: 0,
      harvested: false,
      respawnTimer: 0,
      beacon: null,
      claimedByDog: false,
      trackCooldown: 0
    };

    placeAnimalHome(a, idx);
    scene.add(a.mesh);
    animals.push(a);
    return a;
  }

  function placeAnimalHome(a, idx = 0) {
    if (a.species === 'bison') {
      // Spread bison herds across the Plains (-160..-40, z: -45..100)
      const clusterCenters = [
        [-95, 10],
        [-125, -20],
        [-75, 58]
      ];
      const c = clusterCenters[idx % clusterCenters.length];
      const rx = c[0] + (Math.random() - 0.5) * 34;
      const rz = c[1] + (Math.random() - 0.5) * 34;
      a.home.set(rx, getTerrainHeight(rx, rz), rz);
      a.mesh.position.copy(a.home);
      a.target.copy(a.home);
      a.isFlying = false;
      a.state = 'idle';
    } else if (a.species === 'croc') {
      // Place crocs in Swamp channels & banks near Swamp Stand (115..165, z: 5..95)
      const spots = [
        [124, 30],
        [136, 42],
        [122, 56],
        [146, 24],
        [140, 74],
        [152, 52]
      ];
      const sp = spots[idx % spots.length];
      const rx = sp[0] + (Math.random() - 0.5) * 10;
      const rz = sp[1] + (Math.random() - 0.5) * 10;
      const gy = Math.max(WATER_Y - 0.12, getTerrainHeight(rx, rz));
      a.home.set(rx, gy, rz);
      a.mesh.position.copy(a.home);
      a.target.copy(a.home);
      a.isFlying = false;
      a.state = 'idle';
    } else if (a.species === 'duck') {
      const flying = idx % 2 === 1;
      a.isFlying = flying;
      if (flying) {
        a.flightOrbitCenter.set(LANDMARKS.duckBlind.x + 2, 0, LANDMARKS.duckBlind.z + 32);
        a.flightRadius = 20 + (idx % 4) * 6;
        a.flightHeight = 8 + (idx % 3) * 3.5;
        a.flightAngle = idx * 0.9;
        const fx = a.flightOrbitCenter.x + Math.cos(a.flightAngle) * a.flightRadius;
        const fz = a.flightOrbitCenter.z + Math.sin(a.flightAngle) * a.flightRadius;
        a.home.set(fx, a.flightHeight, fz);
        a.mesh.position.copy(a.home);
        a.state = 'fly';
      } else {
        const rx = LANDMARKS.duckBlind.x + (Math.random() - 0.5) * 44;
        const rz = LANDMARKS.duckBlind.z + 18 + Math.random() * 48;
        a.home.set(rx, WATER_Y + 0.04, rz);
        a.mesh.position.copy(a.home);
        a.target.copy(a.home);
        a.state = 'idle';
      }
    } else if (a.species === 'goose') {
      // Geese mostly soar in sweeping loops across the Lake Duck Blind sky
      a.isFlying = true;
      a.flightOrbitCenter.set(LANDMARKS.duckBlind.x + 4, 0, LANDMARKS.duckBlind.z + 38);
      a.flightRadius = 24 + (idx % 4) * 7;
      a.flightHeight = 11 + (idx % 4) * 3.2;
      a.flightAngle = idx * 0.78;
      const fx = a.flightOrbitCenter.x + Math.cos(a.flightAngle) * a.flightRadius;
      const fz = a.flightOrbitCenter.z + Math.sin(a.flightAngle) * a.flightRadius;
      a.home.set(fx, a.flightHeight, fz);
      a.mesh.position.copy(a.home);
      a.state = 'fly';
    }
    a.hp = a.maxHp;
    a.harvested = false;
    a.claimedByDog = false;
    a.hitVital = false;
    a.mesh.rotation.set(0, a.yaw, 0);
    a.mesh.visible = true;
  }

  for (let i = 0; i < 10; i++) spawnAnimal('bison', i);
  for (let i = 0; i < 6; i++) spawnAnimal('croc', i);
  for (let i = 0; i < 10; i++) spawnAnimal('duck', i);
  for (let i = 0; i < 8; i++) spawnAnimal('goose', i);

  function setThermalHighlight(enabled) {
    if (thermalActive === enabled) return;
    thermalActive = enabled;
    for (const a of animals) {
      const useThermal = enabled && a.state !== 'downed' && a.state !== 'retrieved' && a.mesh.visible;
      a.mesh.traverse((obj) => {
        if (obj.isMesh && obj.userData.origMat) {
          obj.material = useThermal ? thermalMat : obj.userData.origMat;
        }
      });
    }
  }

  function addBeacon(a) {
    if (a.beacon) return;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.25, 3.2, 6), beaconMat);
    cone.position.set(a.mesh.position.x, a.mesh.position.y + 1.6, a.mesh.position.z);
    scene.add(cone);
    a.beacon = cone;
    beacons.push(cone);
  }

  function removeBeacon(a) {
    if (a.beacon) {
      scene.remove(a.beacon);
      a.beacon = null;
    }
  }

  function dropTrack(pos) {
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 6), trackMat);
    dot.position.set(pos.x, getTerrainHeight(pos.x, pos.z) + 0.05, pos.z);
    scene.add(dot);
    tracks.push({ mesh: dot, life: 22 });
  }

  function triggerNoise(origin, radius, stealthMult = 1) {
    const effRadius = radius * stealthMult;
    for (const a of animals) {
      if (a.state === 'downed' || a.state === 'falling' || a.state === 'retrieved' || !a.mesh.visible) continue;
      const d = a.mesh.position.distanceTo(origin);
      if (d < effRadius) {
        if (a.species === 'duck' && !a.isFlying) {
          // Swimming duck flushes into the air!
          a.isFlying = true;
          a.state = 'fly';
          a.flightHeight = 10 + Math.random() * 8;
          a.mesh.position.y += 0.4;
        } else if (a.state !== 'flee' && !a.isFlying) {
          a.state = d < effRadius * 0.65 ? 'flee' : 'alert';
          a.stateTimer = a.state === 'flee' ? 6.5 : 2.5;
          const away = a.mesh.position.clone().sub(origin);
          away.y = 0;
          if (away.lengthSq() < 0.01) away.set(1, 0, 0);
          away.normalize();
          a.target.copy(a.mesh.position).addScaledVector(away, 38);
          a.target.x = Math.max(-185, Math.min(185, a.target.x));
          a.target.z = Math.max(-155, Math.min(165, a.target.z));
        }
      }
    }
  }

  function lureAnimals(playerPos, weaponKey) {
    let lured = 0;
    for (const a of animals) {
      if (a.state === 'downed' || a.state === 'falling' || !a.mesh.visible) continue;
      const d = a.mesh.position.distanceTo(playerPos);
      if (d > 105) continue;
      if (weaponKey === 'shotgun' && (a.species === 'duck' || a.species === 'goose')) {
        // Bring flying birds' orbit center closer to player
        a.flightOrbitCenter.lerp(new THREE.Vector3(playerPos.x, 0, playerPos.z + 22), 0.5);
        a.flightRadius = Math.max(16, Math.min(28, a.flightRadius * 0.85));
        lured++;
      } else if (weaponKey === 'rifle' && (a.species === 'bison' || a.species === 'croc')) {
        if (a.state === 'idle' || a.state === 'walk') {
          a.state = 'alert';
          a.stateTimer = 3.5;
          // Turn curiosity toward player!
          const toP = playerPos.clone().sub(a.mesh.position);
          a.yaw = Math.atan2(toP.x, toP.z);
          lured++;
        }
      }
    }
    return lured;
  }

  function applyDamage(a, dmg, vital, distanceM) {
    if (a.state === 'downed' || a.state === 'falling' || a.state === 'retrieved') return false;
    const mult = vital ? 2.15 : 1.0;
    a.hp -= dmg * mult;
    if (vital) a.hitVital = true;
    a.hitDistance = Math.round(distanceM);

    if (a.hp <= 0) {
      a.hp = 0;
      if (a.isFlying || a.mesh.position.y > getTerrainHeight(a.mesh.position.x, a.mesh.position.z) + 1.2) {
        a.state = 'falling';
        a.vel.set(Math.sin(a.yaw) * 4, 1.5, Math.cos(a.yaw) * 4);
      } else {
        markDowned(a);
      }
      return true;
    } else {
      // Wounded & fleeing
      if (a.species === 'duck' && !a.isFlying) {
        a.isFlying = true;
        a.state = 'fly';
      } else if (!a.isFlying) {
        a.state = 'flee';
        a.stateTimer = 7.0;
      }
      return false;
    }
  }

  function markDowned(a) {
    a.state = 'downed';
    a.isFlying = false;
    const gy = getTerrainHeight(a.mesh.position.x, a.mesh.position.z);
    if (a.species === 'duck' || a.species === 'goose') {
      a.mesh.position.y = Math.max(WATER_Y + 0.06, gy + 0.08);
      a.mesh.rotation.z = Math.PI * 0.45;
    } else {
      a.mesh.position.y = Math.max(WATER_Y - 0.1, gy);
      a.mesh.rotation.z = Math.PI * 0.46;
    }
    addBeacon(a);
  }

  function harvestAnimal(a) {
    a.harvested = true;
    a.state = 'retrieved';
    a.mesh.visible = false;
    removeBeacon(a);
    a.respawnTimer = 26 + Math.random() * 14;
  }

  // Exact ray-sphere test for crisp rifle/shotgun/binoculars targeting
  function raycastAnimals(origin, dir, maxDist = 260) {
    let best = null;
    let bestDist = maxDist;
    const tmpV = new THREE.Vector3();

    for (const a of animals) {
      if (!a.mesh.visible || a.state === 'downed' || a.state === 'falling' || a.state === 'retrieved') continue;
      const info = SPECIES_INFO[a.species];

      // Transform local offsets by animal yaw
      const bodyCenter = info.bodyLocalOffset.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a.yaw).add(a.mesh.position);
      const toBody = tmpV.copy(bodyCenter).sub(origin);
      const tProj = toBody.dot(dir);
      if (tProj < 0.8 || tProj > bestDist) continue;

      const closest = origin.clone().addScaledVector(dir, tProj);
      const distSqBody = closest.distanceToSquared(bodyCenter);
      if (distSqBody <= info.bodyRadius * info.bodyRadius) {
        const vitalCenter = info.vitalLocalOffset.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a.yaw).add(a.mesh.position);
        const vitalHit = closest.distanceToSquared(vitalCenter) <= info.vitalRadius * info.vitalRadius;
        best = { animal: a, distance: tProj, hitPoint: closest, vital: vitalHit };
        bestDist = tProj;
      }
    }
    return best;
  }

  function updateAnimals(dt, time, playerPos, playerStealthFactor = 1.0) {
    // Update fading tracks
    for (let i = tracks.length - 1; i >= 0; i--) {
      tracks[i].life -= dt;
      if (tracks[i].life <= 0) {
        scene.remove(tracks[i].mesh);
        tracks.splice(i, 1);
      }
    }

    for (const a of animals) {
      if (a.state === 'retrieved') {
        a.respawnTimer -= dt;
        if (a.respawnTimer <= 0) {
          placeAnimalHome(a, Math.floor(Math.random() * 10));
        }
        continue;
      }

      if (a.state === 'downed') {
        if (a.beacon) {
          a.beacon.position.y = a.mesh.position.y + 1.5 + Math.sin(time * 3) * 0.15;
          a.beacon.rotation.y += dt * 1.4;
        }
        continue;
      }

      if (a.state === 'falling') {
        a.vel.y -= 16 * dt;
        a.mesh.position.addScaledVector(a.vel, dt);
        a.mesh.rotation.x += dt * 5;
        a.mesh.rotation.z += dt * 4;
        const floor = Math.max(WATER_Y + 0.05, getTerrainHeight(a.mesh.position.x, a.mesh.position.z));
        if (a.mesh.position.y <= floor) {
          a.mesh.position.y = floor;
          a.mesh.rotation.x = 0;
          markDowned(a);
        }
        continue;
      }

      a.animPhase += dt * (a.state === 'flee' ? 12 : a.isFlying ? 11 : 4.5);

      if (a.isFlying) {
        // Graceful aerial loop around the Lake & Duck Blind!
        const angSpeed = a.flightSpeed / Math.max(12, a.flightRadius);
        a.flightAngle += angSpeed * dt;
        const nx = a.flightOrbitCenter.x + Math.cos(a.flightAngle) * a.flightRadius;
        const nz = a.flightOrbitCenter.z + Math.sin(a.flightAngle) * a.flightRadius;
        const ny = a.flightHeight + Math.sin(time * 1.3 + a.flightAngle * 2) * 1.6;
        const dx = nx - a.mesh.position.x;
        const dz = nz - a.mesh.position.z;
        a.yaw = Math.atan2(dx, dz);
        a.mesh.position.set(nx, ny, nz);
        a.mesh.rotation.set(0, a.yaw, Math.sin(a.flightAngle) * 0.14);

        const flap = Math.sin(a.animPhase) * 0.65;
        if (a.parts.wings[0]) a.parts.wings[0].rotation.z = flap;
        if (a.parts.wings[1]) a.parts.wings[1].rotation.z = -flap;
        continue;
      }

      // Ground / Swamp / Swimming animals
      const distPlayer = a.mesh.position.distanceTo(playerPos);
      const spookDist = (a.species === 'croc' ? 19 : 25) * playerStealthFactor;

      if (distPlayer < spookDist && a.state !== 'flee') {
        if (a.species === 'duck') {
          a.isFlying = true;
          a.state = 'fly';
          a.flightHeight = 9 + Math.random() * 6;
          sound.playAnimalSound('duck');
          continue;
        }
        a.state = distPlayer < spookDist * 0.72 ? 'flee' : 'alert';
        a.stateTimer = a.state === 'flee' ? 5.5 : 2.2;
        if (a.state === 'flee') {
          const away = a.mesh.position.clone().sub(playerPos).setY(0).normalize();
          a.target.copy(a.mesh.position).addScaledVector(away, 34);
          a.target.x = Math.max(-185, Math.min(185, a.target.x));
          a.target.z = Math.max(-155, Math.min(165, a.target.z));
          sound.playAnimalSound(a.species);
        }
      }

      a.stateTimer -= dt;
      if (a.state === 'idle') {
        // Grazing head bob or gentle croc tail swish
        if (a.species === 'bison' && a.parts.headPivot) {
          a.parts.headPivot.rotation.x = 0.28 + Math.sin(time * 1.5 + a.animPhase * 0.1) * 0.15;
        }
        if (a.species === 'croc' && a.parts.tail) {
          a.parts.tail.rotation.y = Math.sin(time * 2.1 + a.animPhase * 0.1) * 0.16;
        }
        if (a.stateTimer <= 0) {
          a.state = 'walk';
          a.stateTimer = 3.5 + Math.random() * 4;
          const rAngle = Math.random() * Math.PI * 2;
          const rDist = 6 + Math.random() * 14;
          a.target.set(
            a.home.x + Math.cos(rAngle) * rDist,
            0,
            a.home.z + Math.sin(rAngle) * rDist
          );
        }
      } else if (a.state === 'alert') {
        if (a.parts.headPivot) a.parts.headPivot.rotation.x = -0.12;
        const toP = playerPos.clone().sub(a.mesh.position);
        const targetYaw = Math.atan2(toP.x, toP.z);
        a.yaw += (targetYaw - a.yaw) * Math.min(1, dt * 4);
        a.mesh.rotation.y = a.yaw;
        if (a.stateTimer <= 0) {
          a.state = 'idle';
          a.stateTimer = 3;
        }
      } else if (a.state === 'walk' || a.state === 'flee') {
        const toT = a.target.clone().sub(a.mesh.position);
        toT.y = 0;
        const distT = toT.length();
        if (distT < 1.6 || a.stateTimer <= 0) {
          a.state = 'idle';
          a.stateTimer = 2.5 + Math.random() * 4;
        } else {
          toT.normalize();
          let speed = a.species === 'bison' ? 2.6 : a.species === 'croc' ? 1.8 : 1.4;
          if (a.state === 'flee') speed *= 3.1;
          a.mesh.position.x += toT.x * speed * dt;
          a.mesh.position.z += toT.z * speed * dt;

          const gy = getTerrainHeight(a.mesh.position.x, a.mesh.position.z);
          if (a.species === 'duck') {
            a.mesh.position.y = WATER_Y + 0.04;
          } else if (a.species === 'croc') {
            a.mesh.position.y = Math.max(WATER_Y - 0.14, gy);
          } else {
            // Keep bison out of deep lake water
            if (gy < 0.25) {
              a.mesh.position.x -= toT.x * speed * dt;
              a.mesh.position.z -= toT.z * speed * dt;
              a.target.copy(a.home);
            } else {
              a.mesh.position.y = gy;
            }
          }

          a.yaw = Math.atan2(toT.x, toT.z);
          a.mesh.rotation.y = a.yaw;

          // Animate legs
          const stride = Math.sin(a.animPhase) * (a.state === 'flee' ? 0.58 : 0.32);
          if (a.parts.legs.length >= 4) {
            a.parts.legs[0].rotation.x = stride;
            a.parts.legs[1].rotation.x = -stride;
            a.parts.legs[2].rotation.x = -stride;
            a.parts.legs[3].rotation.x = stride;
          }
          if (a.parts.tail && a.species === 'croc') {
            a.parts.tail.rotation.y = Math.sin(a.animPhase) * 0.28;
          }

          // Drop visible tracks if wounded and fleeing
          if (a.hp < a.maxHp && a.state === 'flee') {
            a.trackCooldown -= dt;
            if (a.trackCooldown <= 0) {
              a.trackCooldown = 0.8;
              dropTrack(a.mesh.position);
            }
          }
        }
      }
    }
  }

  function getNearestHarvestable(playerPos, maxDist = 4.2) {
    let best = null;
    let bestD = maxDist;
    for (const a of animals) {
      if (a.state !== 'downed' || a.harvested || !a.mesh.visible) continue;
      // Ducks/geese that landed in deep water are fetched by dog, unless close to shore
      const d = a.mesh.position.distanceTo(playerPos);
      if (d < bestD) {
        best = a;
        bestD = d;
      }
    }
    return best;
  }

  function getNextBirdToFetch() {
    return animals.find(
      (a) =>
        a.state === 'downed' &&
        !a.harvested &&
        !a.claimedByDog &&
        (a.species === 'duck' || a.species === 'goose')
    ) || null;
  }

  return {
    animals,
    updateAnimals,
    raycastAnimals,
    applyDamage,
    triggerNoise,
    lureAnimals,
    harvestAnimal,
    getNearestHarvestable,
    getNextBirdToFetch,
    setThermalHighlight
  };
}
