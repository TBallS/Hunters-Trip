import * as THREE from 'three';
import { getTerrainHeight, WATER_Y } from './world.js';
import { getTexture } from './textures.js';
import { sound } from './audio.js';

export function createDog(worldRoot, startPos) {
  const root = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ map: getTexture('dogFur'), roughness: 0.85 });
  const chestMat = new THREE.MeshStandardMaterial({ color: 0xf2cf8d, roughness: 0.86 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: 0.45 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xb82924, roughness: 0.65 });
  const tagMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 0.7, roughness: 0.3 });
  const earMat = new THREE.MeshStandardMaterial({ color: 0xb5762a, roughness: 0.85 });

  // Sculpted Golden Retriever torso & chest
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.46, 8, 10), furMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.45, 0);
  body.castShadow = true;

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), chestMat);
  chest.scale.set(0.9, 1.0, 0.95);
  chest.position.set(0, 0.44, 0.25);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.22, 10), furMat);
  neck.position.set(0, 0.58, 0.32);
  neck.rotation.x = 0.4;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 7, 14), collarMat);
  collar.rotation.x = Math.PI / 2 + 0.35;
  collar.position.set(0, 0.56, 0.34);

  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.01, 8), tagMat);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, 0.49, 0.46);

  // Rounded anatomical retriever head & tapered muzzle
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.71, 0.42);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), furMat);
  head.scale.set(0.95, 0.92, 1.05);
  head.castShadow = true;

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.095, 0.22, 10), chestMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, 0.18);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), darkMat);
  nose.position.set(0, -0.01, 0.29);

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 5, 6), earMat);
    ear.scale.set(0.55, 1, 1.25);
    ear.position.set(s * 0.145, -0.02, -0.02);
    ear.rotation.z = s * 0.24;
    ear.rotation.x = 0.15;
    headGroup.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), darkMat);
    eye.position.set(s * 0.075, 0.045, 0.13);
    headGroup.add(eye);
  });

  const mouthAnchor = new THREE.Group();
  mouthAnchor.position.set(0, -0.07, 0.28);
  headGroup.add(head, snout, nose, mouthAnchor);

  // Tapered feathered retriever tail anchored smoothly into torso
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.5, -0.28);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.3, 5, 8), furMat);
  tail.rotation.x = Math.PI / 2 - 0.48;
  tail.position.set(0, 0.06, -0.15);
  tailPivot.add(tail);

  // 4 Articulated retriever legs
  const legs = [];
  [
    [-0.12, 0.34, 0.24],
    [0.12, 0.34, 0.24],
    [-0.12, 0.34, -0.25],
    [0.12, 0.34, -0.25]
  ].forEach(([lx, ly, lz]) => {
    const lp = new THREE.Group();
    lp.position.set(lx, ly, lz);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.24, 5, 8), furMat);
    leg.position.set(0, -0.16, 0);
    leg.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), chestMat);
    paw.scale.set(1, 0.65, 1.2);
    paw.position.set(0, -0.31, 0.02);
    lp.add(leg, paw);
    root.add(lp);
    legs.push(lp);
  });

  root.add(body, chest, neck, collar, tag, headGroup, tailPivot);
  root.position.copy(startPos);
  worldRoot.add(root);

  const state = {
    mesh: root,
    mode: 'follow',
    targetBird: null,
    yaw: 0,
    phase: 0,
    hopTimer: 0
  };

  function cycleCommand(animalManager, notifyFn) {
    if (state.mode === 'fetching' || state.mode === 'returning') {
      sound.playBark(true);
      notifyFn('Buster is already fetching a bird!');
      return;
    }
    const bird = animalManager.getNextBirdToFetch();
    if (bird) {
      startFetch(bird);
      sound.playBark(true);
      notifyFn(`Buster: Fetching downed ${bird.label}!`);
      return;
    }
    state.mode = state.mode === 'follow' ? 'stay' : 'follow';
    sound.playBark(false);
    notifyFn(state.mode === 'follow' ? 'Buster: Following you!' : 'Buster: Staying put.');
  }

  function startFetch(bird) {
    bird.claimedByDog = true;
    state.targetBird = bird;
    state.mode = 'fetching';
    sound.playBark(true);
  }

  function updateDog(dt, time, playerGroundPos, playerForward, dogBoost = 1.0, animalManager, onBirdReturned, onStatus, waitOnShore = false) {
    if (state.mode === 'follow' && !waitOnShore) {
      const nextBird = animalManager.getNextBirdToFetch();
      if (nextBird) {
        startFetch(nextBird);
        if (onStatus) onStatus(`Buster spotted your ${nextBird.label} and is fetching it!`);
      }
    }

    const boostSpeed = Math.max(1.0, dogBoost);
    let targetPos = null;
    let maxSpeed = 7.6 * boostSpeed;
    let isSitting = false;

    if (state.mode === 'fetching' && state.targetBird) {
      const b = state.targetBird;
      if (b.harvested || !b.mesh.visible) {
        state.targetBird = null;
        state.mode = 'follow';
      } else {
        targetPos = b.mesh.position.clone();
        maxSpeed = 10.5 * boostSpeed;
        const d = root.position.distanceTo(targetPos);
        if (d < 1.35) {
          b.mesh.visible = false;
          if (b.beacon) b.beacon.visible = false;
          const carried = new THREE.Mesh(
            new THREE.SphereGeometry(b.species === 'goose' ? 0.2 : 0.15, 8, 6),
            new THREE.MeshStandardMaterial({
              map: getTexture(b.species === 'goose' ? 'gooseFeathers' : 'duckFeathers'),
              roughness: 0.8
            })
          );
          carried.scale.set(0.8, 0.7, 1.35);
          mouthAnchor.add(carried);
          state.mode = 'returning';
          sound.playBark(true);
        }
      }
    } else if (state.mode === 'returning' && state.targetBird) {
      targetPos = playerGroundPos.clone().addScaledVector(playerForward, 1.8);
      maxSpeed = 10.2 * boostSpeed;
      const d = Math.hypot(root.position.x - playerGroundPos.x, root.position.z - playerGroundPos.z);
      if (d < 3.1) {
        while (mouthAnchor.children.length > 0) mouthAnchor.remove(mouthAnchor.children[0]);
        const delivered = state.targetBird;
        delivered.mesh.position.set(
          root.position.x,
          Math.max(WATER_Y + 0.05, getTerrainHeight(root.position.x, root.position.z)),
          root.position.z
        );
        delivered.mesh.visible = true;
        if (delivered.beacon) {
          delivered.beacon.position.set(delivered.mesh.position.x, delivered.mesh.position.y + 1.5, delivered.mesh.position.z);
          delivered.beacon.visible = true;
        }
        state.targetBird = null;
        state.mode = 'follow';
        state.hopTimer = boostSpeed > 1.5 ? 1.2 : 0.4;
        sound.playBark(true);
        if (onBirdReturned) onBirdReturned(delivered);
      }
    } else if (state.mode === 'stay' || waitOnShore) {
      isSitting = true;
    } else {
      const rightVec = new THREE.Vector3(-playerForward.z, 0, playerForward.x).normalize();
      targetPos = playerGroundPos.clone().addScaledVector(rightVec, -2.1).addScaledVector(playerForward, 2.2);
      const dist = Math.hypot(targetPos.x - root.position.x, targetPos.z - root.position.z);
      if (dist > 34) {
        root.position.set(targetPos.x, Math.max(WATER_Y, getTerrainHeight(targetPos.x, targetPos.z)), targetPos.z);
      } else if (dist < 1.35) {
        isSitting = true;
      }
    }

    let moving = false;
    if (targetPos && !isSitting) {
      const dx = targetPos.x - root.position.x;
      const dz = targetPos.z - root.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.35) {
        moving = true;
        const speed = Math.min(maxSpeed, Math.max(3.5, d * 2.2));
        root.position.x += (dx / d) * speed * dt;
        root.position.z += (dz / d) * speed * dt;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - state.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.yaw += diff * Math.min(1, dt * 8);
      }
    }

    const gy = getTerrainHeight(root.position.x, root.position.z);
    let hopY = 0;
    if (state.hopTimer > 0) {
      state.hopTimer -= dt;
      hopY = Math.abs(Math.sin(time * 16)) * 0.45;
    }
    const swimming = gy < WATER_Y - 0.15;
    root.position.y = (swimming ? WATER_Y - 0.22 : gy) + hopY;
    root.rotation.y = state.yaw;

    tailPivot.rotation.y = Math.sin(time * (moving || state.hopTimer > 0 ? 15 : 7)) * 0.48;
    if (moving) {
      state.phase += dt * 15;
      const s = Math.sin(state.phase) * 0.6;
      legs[0].rotation.x = s;
      legs[1].rotation.x = -s;
      legs[2].rotation.x = -s;
      legs[3].rotation.x = s;
      body.position.y = 0.45 + Math.abs(Math.sin(state.phase)) * 0.04;
    } else {
      legs.forEach((l) => (l.rotation.x *= 0.85));
      body.position.y = isSitting ? 0.38 : 0.45;
    }
  }

  function getStatusText() {
    if (state.mode === 'fetching') return 'Fetching Bird!';
    if (state.mode === 'returning') return 'Returning Bird!';
    if (state.mode === 'stay') return 'Staying';
    return 'Following';
  }

  return {
    mesh: root,
    state,
    cycleCommand,
    startFetch,
    updateDog,
    getStatusText
  };
}
