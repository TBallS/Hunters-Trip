import * as THREE from 'three';
import { getTerrainHeight, WATER_Y } from './world.js';
import { sound } from './audio.js';

export function createDog(scene, startPos) {
  const root = new THREE.Group();
  const furMat = new THREE.MeshLambertMaterial({ color: 0xd99b43, flatShading: true });
  const chestMat = new THREE.MeshLambertMaterial({ color: 0xf2cf8d, flatShading: true });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x261d17, flatShading: true });
  const collarMat = new THREE.MeshLambertMaterial({ color: 0xc9312b, flatShading: true });
  const earMat = new THREE.MeshLambertMaterial({ color: 0xb37429, flatShading: true });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.78), furMat);
  body.position.set(0, 0.44, 0);
  body.castShadow = true;

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.25), chestMat);
  chest.position.set(0, 0.42, 0.32);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.08, 6), collarMat);
  collar.position.set(0, 0.56, 0.34);
  collar.rotation.x = 0.35;

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.42);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.3), furMat);
  head.castShadow = true;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), chestMat);
  snout.position.set(0, -0.05, 0.22);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.06), darkMat);
  nose.position.set(0, -0.01, 0.33);

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.14), earMat);
    ear.position.set(s * 0.17, 0.0, -0.02);
    ear.rotation.z = s * 0.18;
    headGroup.add(ear);

    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), darkMat);
    eye.position.set(s * 0.08, 0.05, 0.15);
    headGroup.add(eye);
  });

  // Mouth anchor for carrying retrieved duck/goose
  const mouthAnchor = new THREE.Group();
  mouthAnchor.position.set(0, -0.08, 0.3);
  headGroup.add(head, snout, nose, mouthAnchor);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.56, -0.38);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.42), furMat);
  tail.position.set(0, 0.08, -0.18);
  tail.rotation.x = 0.55;
  tailPivot.add(tail);

  const legs = [];
  [
    [-0.14, 0.34, 0.26],
    [0.14, 0.34, 0.26],
    [-0.14, 0.34, -0.26],
    [0.14, 0.34, -0.26]
  ].forEach(([lx, ly, lz]) => {
    const lp = new THREE.Group();
    lp.position.set(lx, ly, lz);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), furMat);
    leg.position.set(0, -0.17, 0);
    leg.castShadow = true;
    lp.add(leg);
    root.add(lp);
    legs.push(lp);
  });

  root.add(body, chest, collar, headGroup, tailPivot);
  root.position.copy(startPos);
  scene.add(root);

  const state = {
    mesh: root,
    mode: 'follow', // 'follow' | 'stay' | 'fetching' | 'returning'
    targetBird: null,
    yaw: 0,
    phase: 0,
    sitBlend: 0,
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

  function updateDog(dt, time, playerGroundPos, playerForward, dogBoost = 1.0, animalManager, onBirdReturned, onStatus) {
    // Auto-detect unretrieved downed ducks/geese unless strictly set to stay
    if (state.mode === 'follow') {
      const nextBird = animalManager.getNextBirdToFetch();
      if (nextBird) {
        startFetch(nextBird);
        if (onStatus) onStatus(`Buster spotted your ${nextBird.label} and is fetching it!`);
      }
    }

    const boostSpeed = Math.max(1.0, dogBoost);
    let targetPos = null;
    let maxSpeed = 7.4 * boostSpeed;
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
          // Pick up bird in mouth!
          b.mesh.visible = false;
          if (b.beacon) b.beacon.visible = false;
          // Create small bird trophy indicator in mouth
          const carried = new THREE.Mesh(
            new THREE.DodecahedronGeometry(b.species === 'goose' ? 0.22 : 0.16, 0),
            new THREE.MeshLambertMaterial({ color: b.species === 'goose' ? 0x7d654d : 0x6c543e, flatShading: true })
          );
          carried.scale.set(0.8, 0.7, 1.3);
          mouthAnchor.add(carried);
          state.mode = 'returning';
          sound.playBark(true);
        }
      }
    } else if (state.mode === 'returning' && state.targetBird) {
      targetPos = playerGroundPos.clone().addScaledVector(playerForward, 1.8);
      maxSpeed = 10.2 * boostSpeed;
      const d = Math.hypot(root.position.x - playerGroundPos.x, root.position.z - playerGroundPos.z);
      if (d < 2.9) {
        // Drop bird cleanly in front of player & trigger harvest callback!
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
    } else if (state.mode === 'stay') {
      isSitting = true;
    } else {
      // Follow at friendly offset ahead-left so Buster is clearly visible and never blocks the gun
      const rightVec = new THREE.Vector3(-playerForward.z, 0, playerForward.x).normalize();
      targetPos = playerGroundPos.clone().addScaledVector(rightVec, -2.1).addScaledVector(playerForward, 2.2);
      const dist = Math.hypot(targetPos.x - root.position.x, targetPos.z - root.position.z);
      if (dist > 34) {
        // Catch up teleport smoothly if player drove ATV fast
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
    // Dog swims smoothly if water is deep
    const swimming = gy < WATER_Y - 0.15;
    root.position.y = (swimming ? WATER_Y - 0.22 : gy) + hopY;
    root.rotation.y = state.yaw;

    // Animate legs & cheerful tail wag
    tailPivot.rotation.y = Math.sin(time * (moving || state.hopTimer > 0 ? 15 : 7)) * 0.48;
    if (moving) {
      state.phase += dt * 15;
      const s = Math.sin(state.phase) * 0.6;
      legs[0].rotation.x = s;
      legs[1].rotation.x = -s;
      legs[2].rotation.x = -s;
      legs[3].rotation.x = s;
      body.position.y = 0.44 + Math.abs(Math.sin(state.phase)) * 0.05;
    } else {
      legs.forEach((l) => (l.rotation.x *= 0.85));
      body.position.y = isSitting ? 0.36 : 0.44;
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
