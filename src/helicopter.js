import * as THREE from 'three';
import { getTerrainHeight, LANDMARKS, HALF_WORLD, WATER_Y } from './world.js';
import { sound } from './audio.js';

export function createHelicopter(worldRoot) {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b4d34, roughness: 0.55, metalness: 0.25 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.45 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x22262b, metalness: 0.7, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7ec4e8,
    roughness: 0.15,
    metalness: 0.4,
    transparent: true,
    opacity: 0.52
  });

  // Main contoured fuselage
  const cabin = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 1.65, 10, 14), bodyMat);
  cabin.rotation.x = Math.PI / 2;
  cabin.scale.set(0.95, 1.0, 0.92);
  cabin.position.set(0, 1.25, 0.1);
  cabin.castShadow = true;

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 1.8), stripeMat);
  stripe.position.set(0, 1.05, 0.05);

  // Translucent cockpit canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.92, 12, 10), glassMat);
  canopy.scale.set(0.92, 0.85, 1.22);
  canopy.position.set(0, 1.38, 1.15);

  // Twin Landing Skids
  [-0.95, 0.95].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.6, 8), darkMetalMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.06, 0.25);
    skid.castShadow = true;
    root.add(skid);

    [-0.7, 0.95].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.78, 6), darkMetalMat);
      strut.position.set(sx * 0.78, 0.42, sz);
      strut.rotation.z = Math.sign(sx) * 0.4;
      root.add(strut);
    });
  });

  // Tail Boom + Stabilizers + Tail Rotor
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 3.6, 10), bodyMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 1.32, -2.55);
  tailBoom.castShadow = true;

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.38), stripeMat);
  hStab.position.set(0, 1.35, -3.75);

  const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.52), bodyMat);
  vFin.position.set(0, 1.72, -4.15);
  vFin.rotation.x = -0.25;

  const tailRotorHub = new THREE.Group();
  tailRotorHub.position.set(0.14, 1.72, -4.22);
  for (let i = 0; i < 2; i++) {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.78, 0.08), darkMetalMat);
    tb.rotation.x = (i * Math.PI) / 2;
    tailRotorHub.add(tb);
  }

  // Main Rotor Mast + 4 Blades + Blur Disc
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.52, 10), darkMetalMat);
  mast.position.set(0, 2.25, -0.05);

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.52, -0.05);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 3.6), darkMetalMat);
    blade.rotation.y = (i * Math.PI) / 2;
    blade.position.set(Math.sin(blade.rotation.y) * 1.8, 0, Math.cos(blade.rotation.y) * 1.8);
    blade.castShadow = true;
    mainRotor.add(blade);
  }
  const blurDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(3.55, 3.55, 0.02, 20),
    new THREE.MeshBasicMaterial({ color: 0x22262b, transparent: true, opacity: 0.14 })
  );
  mainRotor.add(blurDisc);

  root.add(cabin, stripe, canopy, tailBoom, hStab, vFin, tailRotorHub, mast, mainRotor);

  const hx = LANDMARKS.helipad.x;
  const hz = LANDMARKS.helipad.z;
  const hy = getTerrainHeight(hx, hz) + 0.18;
  root.position.set(hx, hy, hz);
  root.rotation.order = 'YXZ';

  const state = {
    mesh: root,
    pos: root.position,
    yaw: 0.35,
    vel: new THREE.Vector3(),
    rotorSpeed: 0.5,
    occupied: false,
    firstPerson: false,
    pitchTilt: 0,
    rollTilt: 0
  };
  root.rotation.y = state.yaw;
  worldRoot.add(root);

  function updateHeli(dt, input) {
    const groundY = Math.max(WATER_Y + 0.1, getTerrainHeight(state.pos.x, state.pos.z) + 0.16);
    const alt = state.pos.y - groundY;

    if (state.occupied) {
      state.rotorSpeed += (18.0 - state.rotorSpeed) * Math.min(1, dt * 2.5);
      const throttle = Math.min(1, Math.max(0.2, alt / 25 + Math.hypot(state.vel.x, state.vel.z) / 28));
      sound.updateHeliEngine(true, throttle);

      const yawRate = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      state.yaw += yawRate * 1.65 * dt;

      const fwdIn = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
      const liftIn = (input.up ? 1 : 0) - (input.down ? 1 : 0);

      const fwdX = Math.sin(state.yaw);
      const fwdZ = Math.cos(state.yaw);

      if (fwdIn !== 0) {
        state.vel.x += fwdX * fwdIn * 24 * dt;
        state.vel.z += fwdZ * fwdIn * 24 * dt;
      } else {
        state.vel.x *= Math.max(0, 1 - dt * 1.8);
        state.vel.z *= Math.max(0, 1 - dt * 1.8);
      }

      const hSpeed = Math.hypot(state.vel.x, state.vel.z);
      if (hSpeed > 30) {
        state.vel.x *= 30 / hSpeed;
        state.vel.z *= 30 / hSpeed;
      }

      if (liftIn !== 0) {
        state.vel.y += liftIn * 26 * dt;
      } else {
        // Gentle hover stabilization when no vertical input
        state.vel.y *= Math.max(0, 1 - dt * 4.0);
      }
      state.vel.y = Math.max(-15, Math.min(18, state.vel.y));

      const margin = HALF_WORLD - 22;
      state.pos.x = Math.max(-margin, Math.min(margin, state.pos.x + state.vel.x * dt));
      state.pos.z = Math.max(-margin, Math.min(margin, state.pos.z + state.vel.z * dt));

      const nextGroundY = Math.max(WATER_Y + 0.1, getTerrainHeight(state.pos.x, state.pos.z) + 0.16);
      state.pos.y = Math.min(nextGroundY + 78, Math.max(nextGroundY, state.pos.y + state.vel.y * dt));
      if (state.pos.y <= nextGroundY + 0.02) {
        state.pos.y = nextGroundY;
        state.vel.y = Math.max(0, state.vel.y);
      }

      const targetPitch = fwdIn * 0.16;
      const targetRoll = yawRate * 0.18;
      state.pitchTilt += (targetPitch - state.pitchTilt) * Math.min(1, dt * 6);
      state.rollTilt += (targetRoll - state.rollTilt) * Math.min(1, dt * 6);
    } else {
      sound.updateHeliEngine(false, 0);
      state.rotorSpeed += (0 - state.rotorSpeed) * Math.min(1, dt * 1.4);
      state.vel.multiplyScalar(Math.max(0, 1 - dt * 3));
      if (alt > 0.05) {
        state.pos.y = Math.max(groundY, state.pos.y - 6.0 * dt);
      }
      state.pitchTilt *= Math.max(0, 1 - dt * 5);
      state.rollTilt *= Math.max(0, 1 - dt * 5);
    }

    mainRotor.rotation.y += state.rotorSpeed * dt;
    tailRotorHub.rotation.x += state.rotorSpeed * 1.7 * dt;
    blurDisc.visible = state.rotorSpeed > 7;

    root.rotation.y = state.yaw;
    root.rotation.x = state.pitchTilt;
    root.rotation.z = state.rollTilt;
  }

  function canLandAndExit() {
    const gy = getTerrainHeight(state.pos.x, state.pos.z);
    const alt = state.pos.y - gy;
    return gy >= 0.05 && alt < 4.8;
  }

  function getDismountPos() {
    const sx = state.pos.x + Math.cos(state.yaw) * 2.5;
    const sz = state.pos.z - Math.sin(state.yaw) * 2.5;
    return new THREE.Vector3(sx, getTerrainHeight(sx, sz), sz);
  }

  function getCockpitEyePos() {
    return new THREE.Vector3(0, 1.42, 1.05).applyEuler(root.rotation).add(state.pos);
  }

  function getChaseCameraPos() {
    const behind = new THREE.Vector3(-Math.sin(state.yaw) * 9.5, 4.0, -Math.cos(state.yaw) * 9.5);
    const target = state.pos.clone().add(behind);
    const minY = getTerrainHeight(target.x, target.z) + 1.4;
    if (target.y < minY) target.y = minY;
    return target;
  }

  return {
    mesh: root,
    state,
    updateHeli,
    canLandAndExit,
    getDismountPos,
    getCockpitEyePos,
    getChaseCameraPos
  };
}
