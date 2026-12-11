import * as THREE from 'three';
import { getTerrainHeight, LANDMARKS, WATER_Y, HALF_WORLD } from './world.js';
import { getTexture } from './textures.js';
import { sound } from './audio.js';

function buildBoatMesh() {
  const root = new THREE.Group();
  const camoMat = new THREE.MeshStandardMaterial({ map: getTexture('boatCamo'), roughness: 0.78 });
  const hullFloorMat = new THREE.MeshStandardMaterial({ color: 0x353c2f, roughness: 0.85 });
  const woodBenchMat = new THREE.MeshStandardMaterial({ map: getTexture('logWood'), roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x222624, metalness: 0.4, roughness: 0.6 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc2983e, metalness: 0.75, roughness: 0.3 });

  // Flat-bottom hunting skiff floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 3.6), hullFloorMat);
  floor.position.set(0, 0.1, -0.1);
  floor.receiveShadow = true;
  floor.castShadow = true;

  // Tapered Camo Bow Deck
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.06, 1.35, 4), camoMat);
  bow.rotation.y = Math.PI / 4;
  bow.rotation.x = Math.PI / 2;
  bow.scale.set(1.25, 1.0, 0.42);
  bow.position.set(0, 0.28, 2.05);
  bow.castShadow = true;

  // Camo Hull Sides (Left, Right, Transom Stern)
  const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 3.7), camoMat);
  leftSide.position.set(-0.88, 0.34, -0.08);
  leftSide.rotation.z = -0.14;
  leftSide.castShadow = true;

  const rightSide = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 3.7), camoMat);
  rightSide.position.set(0.88, 0.34, -0.08);
  rightSide.rotation.z = 0.14;
  rightSide.castShadow = true;

  const transom = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.58, 0.16), camoMat);
  transom.position.set(0, 0.32, -1.9);
  transom.castShadow = true;

  // Wooden Gunwale Trim & Hunting Benches
  const frontBench = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 0.48), woodBenchMat);
  frontBench.position.set(0, 0.36, 0.65);
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 0.48), woodBenchMat);
  rearBench.position.set(0, 0.36, -1.05);

  // Outboard Motor + Spinning Propeller
  const motorGroup = new THREE.Group();
  motorGroup.position.set(0, 0.56, -2.02);
  const cowling = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.42), trimMat);
  cowling.position.set(0, 0.2, -0.1);
  cowling.castShadow = true;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.68, 8), trimMat);
  shaft.position.set(0, -0.22, -0.12);
  const tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 6), trimMat);
  tiller.rotation.x = Math.PI / 2 - 0.25;
  tiller.position.set(0.08, 0.14, 0.22);

  const propHub = new THREE.Group();
  propHub.position.set(0, -0.52, -0.22);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.02), brassMat);
    blade.rotation.z = (i * Math.PI * 2) / 3;
    propHub.add(blade);
  }
  motorGroup.add(cowling, shaft, tiller, propHub);

  // Wake splash puffs
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xeaf8ff, transparent: true, opacity: 0.65 });
  const wakes = [];
  for (let i = 0; i < 6; i++) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), wakeMat);
    w.visible = false;
    root.add(w);
    wakes.push(w);
  }

  root.add(floor, bow, leftSide, rightSide, transom, frontBench, rearBench, motorGroup);
  return { root, motorGroup, propHub, wakes };
}

export function createBoatManager(worldRoot) {
  const docks = [
    {
      id: 'lake_boat',
      name: 'Lake Camo Boat',
      spawnX: LANDMARKS.lakeDock.x + 2.2,
      spawnZ: LANDMARKS.lakeDock.z + 4.5,
      yaw: 0.15
    },
    {
      id: 'swamp_boat',
      name: 'Swamp Camo Boat',
      spawnX: LANDMARKS.swampDock.x + 4.5,
      spawnZ: LANDMARKS.swampDock.z + 2.2,
      yaw: Math.PI * 0.45
    }
  ];

  const boats = docks.map((d) => {
    const built = buildBoatMesh();
    built.root.position.set(d.spawnX, WATER_Y, d.spawnZ);
    built.root.rotation.y = d.yaw;
    worldRoot.add(built.root);
    return {
      id: d.id,
      name: d.name,
      mesh: built.root,
      parts: built,
      pos: built.root.position,
      yaw: d.yaw,
      speed: 0,
      steer: 0,
      occupied: false,
      firstPerson: false
    };
  });

  function getActiveBoat() {
    return boats.find((b) => b.occupied) || null;
  }

  function findNearestBoardable(pos, maxDist = 5.4) {
    let best = null;
    let bestD = maxDist;
    for (const b of boats) {
      const d = Math.hypot(b.pos.x - pos.x, b.pos.z - pos.z);
      if (d < bestD) {
        best = b;
        bestD = d;
      }
    }
    return best;
  }

  // Find dry bank/dock near the boat for smooth disembarkation
  function findNearestDryLand(boat) {
    let best = null;
    let bestD = 999;
    for (let r = 1.8; r <= 7.5; r += 0.9) {
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        const tx = boat.pos.x + Math.cos(ang) * r;
        const tz = boat.pos.z + Math.sin(ang) * r;
        const gy = getTerrainHeight(tx, tz);
        if (gy >= 0.08) {
          if (r < bestD) {
            bestD = r;
            best = new THREE.Vector3(tx, gy, tz);
          }
        }
      }
      if (best) return best;
    }
    // Check dock proximity fallback
    for (const dk of [LANDMARKS.lakeDock, LANDMARKS.swampDock]) {
      const d = Math.hypot(boat.pos.x - dk.x, boat.pos.z - dk.z);
      if (d < 9.5) {
        return new THREE.Vector3(dk.x, Math.max(0.45, getTerrainHeight(dk.x, dk.z)), dk.z);
      }
    }
    return null;
  }

  function updateBoats(dt, time, input) {
    const active = getActiveBoat();
    sound.updateBoatEngine(Boolean(active), active ? Math.abs(active.speed) / 11 : 0);

    for (const b of boats) {
      if (b.occupied) {
        const accel = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
        const steerIn = (input.left ? 1 : 0) - (input.right ? 1 : 0);

        if (accel !== 0) {
          b.speed += accel * (accel > 0 ? 11.5 : 7.5) * dt;
        } else {
          b.speed *= Math.max(0, 1 - dt * 2.2);
        }
        b.speed = Math.max(-4.5, Math.min(11.5, b.speed));

        b.steer += (steerIn * 0.45 - b.steer) * Math.min(1, dt * 8);
        const turnScale = Math.min(1, Math.max(0.28, Math.abs(b.speed) / 3.5)) * (b.speed >= -0.1 ? 1 : -1);
        b.yaw += b.steer * 1.9 * turnScale * dt;
      } else {
        b.speed *= Math.max(0, 1 - dt * 3.5);
      }

      if (Math.abs(b.speed) > 0.04) {
        const nx = b.pos.x + Math.sin(b.yaw) * b.speed * dt;
        const nz = b.pos.z + Math.cos(b.yaw) * b.speed * dt;
        const margin = HALF_WORLD - 16;
        const inBounds = nx > -margin && nx < margin && nz > -margin && nz < margin;
        // Boat glides over water or shallow mudbars (< 0.12m)
        const gy = getTerrainHeight(nx, nz);
        if (inBounds && gy < 0.12) {
          b.pos.x = nx;
          b.pos.z = nz;
        } else {
          b.speed *= -0.25;
        }
      }

      // Gentle buoyant wave bob & motor/prop animation
      b.pos.y = WATER_Y + Math.sin(time * 2.3 + b.pos.x * 0.2) * 0.04;
      b.mesh.rotation.y = b.yaw;
      b.mesh.rotation.x = Math.sin(time * 1.9) * 0.025 - b.speed * 0.01;
      b.mesh.rotation.z = Math.cos(time * 1.7) * 0.025 + b.steer * (b.speed * 0.03);

      b.parts.motorGroup.rotation.y = -b.steer * 0.7;
      b.parts.propHub.rotation.z += (b.occupied ? 4 + Math.abs(b.speed) * 3 : 0.2) * dt;

      b.parts.wakes.forEach((w, idx) => {
        w.visible = Math.abs(b.speed) > 1.4;
        if (w.visible) {
          const t = ((time * 3 + idx * 0.35) % 1);
          w.position.set((idx % 2 === 0 ? -0.45 : 0.45) * (1 + t), 0.02, -2.1 - t * 2.2);
          w.scale.setScalar(0.6 + t * 1.2);
        }
      });
    }
  }

  function getPlayerEyePos(boat) {
    const local = boat.firstPerson ? new THREE.Vector3(0, 1.45, 0.9) : new THREE.Vector3(0, 1.55, -0.85);
    return local.applyAxisAngle(new THREE.Vector3(0, 1, 0), boat.yaw).add(boat.pos);
  }

  function getChaseCameraPos(boat) {
    const behind = new THREE.Vector3(-Math.sin(boat.yaw) * 6.2, 2.8, -Math.cos(boat.yaw) * 6.2);
    return boat.pos.clone().add(behind);
  }

  return {
    boats,
    getActiveBoat,
    findNearestBoardable,
    findNearestDryLand,
    updateBoats,
    getPlayerEyePos,
    getChaseCameraPos
  };
}
