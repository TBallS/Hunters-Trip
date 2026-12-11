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

  // Sculpted Golden Retriever torso (deep chest -> tucked waist -> hips)
  const torsoPts = [
    [-0.36, 0.01], [-0.3, 0.14], [-0.14, 0.165], [0.05, 0.175], [0.24, 0.2], [0.35, 0.14], [0.39, 0.01]
  ].map(([z, r]) => new THREE.Vector2(r, z));
  const body = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 16), furMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(0.88, 1, 1.04);
  body.position.set(0, 0.45, 0);
  body.castShadow = true;

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), chestMat);
  chest.scale.set(0.86, 1.04, 0.95);
  chest.position.set(0, 0.43, 0.24);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.24, 12), furMat);
  neck.position.set(0, 0.58, 0.31);
  neck.rotation.x = 0.42;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2 + 0.38;
  collar.position.set(0, 0.56, 0.33);

  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 10), tagMat);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, 0.49, 0.45);

  // Rounded anatomical retriever head & sculpted tapered muzzle
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.71, 0.41);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), furMat);
  head.scale.set(0.95, 0.92, 1.06);
  head.castShadow = true;

  const snoutPts = [
    [0.0, 0.105], [0.08, 0.088], [0.16, 0.068], [0.22, 0.048], [0.245, 0.01]
  ].map(([z, r]) => new THREE.Vector2(r, z));
  const snout = new THREE.Mesh(new THREE.LatheGeometry(snoutPts, 12), chestMat);
  snout.rotation.x = Math.PI / 2;
  snout.scale.set(1.02, 1, 0.82);
  snout.position.set(0, -0.04, 0.06);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), darkMat);
  nose.scale.set(1.15, 0.82, 0.85);
  nose.position.set(0, -0.015, 0.295);

  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.11, 6, 8), earMat);
    ear.scale.set(0.45, 1.05, 1.32);
    ear.position.set(s * 0.145, -0.025, -0.02);
    ear.rotation.z = s * 0.26;
    ear.rotation.x = 0.18;
    headGroup.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), darkMat);
    eye.position.set(s * 0.074, 0.045, 0.13);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 5), shineMat);
    shine.position.set(s * 0.08, 0.053, 0.15);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.035, 4, 6), furMat);
    brow.rotation.z = Math.PI / 2 - s * 0.2;
    brow.position.set(s * 0.072, 0.074, 0.125);
    headGroup.add(eye, shine, brow);
  });

  const mouthAnchor = new THREE.Group();
  mouthAnchor.position.set(0, -0.07, 0.28);
  headGroup.add(head, snout, nose, mouthAnchor);

  // Curved feathered retriever tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.49, -0.29);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.03, -0.14),
    new THREE.Vector3(0, 0.12, -0.26),
    new THREE.Vector3(0, 0.22, -0.32)
  ]);
  const tailGeo = new THREE.TubeGeometry(tailCurve, 10, 0.04, 8, false);
  const tailPos = tailGeo.attributes.position;
  const tv = new THREE.Vector3();
  const tc = new THREE.Vector3();
  for (let i = 0; i < tailPos.count; i++) {
    const t = Math.floor(i / 9) / 10;
    tailCurve.getPointAt(Math.min(1, t), tc);
    tv.fromBufferAttribute(tailPos, i).sub(tc).multiplyScalar(1 - t * 0.65).add(tc);
    tailPos.setXYZ(i, tv.x, tv.y, tv.z);
  }
  tailGeo.computeVertexNormals();
  const tail = new THREE.Mesh(tailGeo, furMat);
  tailPivot.add(tail);

  // 4 Articulated 2-segment retriever legs
  const legs = [];
  [
    [-0.12, 0.34, 0.24, false],
    [0.12, 0.34, 0.24, false],
    [-0.12, 0.34, -0.24, true],
    [0.12, 0.34, -0.24, true]
  ].forEach(([lx, ly, lz, isHind]) => {
    const lp = new THREE.Group();
    lp.position.set(lx, ly, lz);
    const kneeAng = isHind ? -0.2 : 0.1;
    const shinAng = isHind ? 0.16 : -0.05;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.044, 0.18, 10), furMat);
    upper.position.set(0, -0.08, Math.sin(kneeAng) * 0.06);
    upper.rotation.x = kneeAng;
    upper.castShadow = true;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.15, 10), furMat);
    lower.position.set(0, -0.23, Math.sin(kneeAng) * 0.13 + Math.sin(shinAng) * 0.05);
    lower.rotation.x = shinAng;
    lower.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), chestMat);
    paw.scale.set(1.0, 0.58, 1.28);
    paw.position.set(0, -0.315, Math.sin(kneeAng) * 0.13 + Math.sin(shinAng) * 0.11 + 0.02);
    lp.add(upper, lower, paw);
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
