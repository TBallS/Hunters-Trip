import * as THREE from 'three';
import { getTerrainHeight, LANDMARKS, HALF_WORLD } from './world.js';
import { sound } from './audio.js';

export function createAtv(scene) {
  const root = new THREE.Group();

  const redMat = new THREE.MeshLambertMaterial({ color: 0xc93529, flatShading: true });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x26292e, flatShading: true });
  const metalMat = new THREE.MeshLambertMaterial({ color: 0x9aa2aa, flatShading: true });
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x1b1d20, flatShading: true });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff5c0 });

  // Chassis & fenders
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 1.85), darkMat);
  chassis.position.set(0, 0.5, 0);
  chassis.castShadow = true;

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.3, 1.65), redMat);
  body.position.set(0, 0.72, 0);
  body.castShadow = true;

  const frontNose = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.55), redMat);
  frontNose.position.set(0, 0.78, 0.85);
  frontNose.rotation.x = 0.25;

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.92), darkMat);
  seat.position.set(0, 0.92, -0.18);

  // Cargo racks (front & rear)
  const frontRack = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.42), metalMat);
  frontRack.position.set(0, 0.9, 0.82);
  const rearRack = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.48), metalMat);
  rearRack.position.set(0, 0.9, -0.82);

  // Headlight
  const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.12), lampMat);
  headlight.position.set(0, 0.88, 1.06);

  // Steering Column + Handlebars
  const steerPivot = new THREE.Group();
  steerPivot.position.set(0, 0.95, 0.45);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6), metalMat);
  stem.position.set(0, 0.18, 0);
  stem.rotation.x = -0.25;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.06), metalMat);
  bar.position.set(0, 0.38, -0.05);
  [-0.44, 0.44].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), darkMat);
    grip.position.set(gx, 0.38, -0.05);
    steerPivot.add(grip);
  });
  steerPivot.add(stem, bar);

  // 4 Knobby Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.28, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.3, 8);
  hubGeo.rotateZ(Math.PI / 2);

  const wheels = [];
  const frontSteerPivots = [];
  [
    [-0.64, 0.34, 0.68, true],
    [0.64, 0.34, 0.68, true],
    [-0.64, 0.34, -0.68, false],
    [0.64, 0.34, -0.68, false]
  ].forEach(([wx, wy, wz, isFront]) => {
    const sp = new THREE.Group();
    sp.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, metalMat);
    const spinGroup = new THREE.Group();
    spinGroup.add(tire, hub);
    sp.add(spinGroup);
    root.add(sp);
    wheels.push(spinGroup);
    if (isFront) frontSteerPivots.push(sp);
  });

  root.add(chassis, body, frontNose, seat, frontRack, rearRack, headlight, steerPivot);

  const sx = LANDMARKS.atvSpawn.x;
  const sz = LANDMARKS.atvSpawn.z;
  root.position.set(sx, getTerrainHeight(sx, sz), sz);
  root.rotation.order = 'YXZ';
  const state = {
    mesh: root,
    pos: root.position,
    yaw: Math.PI * 0.92,
    speed: 0,
    steer: 0,
    occupied: false,
    firstPerson: false
  };
  root.rotation.y = state.yaw;
  scene.add(root);

  function updateAtv(dt, input, colliders, wallColliders) {
    if (!state.occupied) {
      // Gentle coast to stop when unoccupied
      state.speed *= Math.max(0, 1 - dt * 5);
      sound.updateAtvEngine(false, 0);
    } else {
      const accel = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
      const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);

      if (input.brake) {
        state.speed *= Math.max(0, 1 - dt * 7);
      } else if (accel !== 0) {
        state.speed += accel * (accel > 0 ? 18 : 11) * dt;
      } else {
        state.speed *= Math.max(0, 1 - dt * 2.8);
      }
      state.speed = Math.max(-7, Math.min(18.5, state.speed));

      const targetSteer = steerInput * 0.42;
      state.steer += (targetSteer - state.steer) * Math.min(1, dt * 10);

      const turnFactor = Math.min(1, Math.abs(state.speed) / 4.5) * (state.speed >= 0 ? 1 : -1);
      state.yaw += state.steer * 2.8 * turnFactor * dt;

      sound.updateAtvEngine(true, Math.abs(state.speed) / 18.5);
    }

    if (Math.abs(state.speed) > 0.05) {
      const nx = state.pos.x + Math.sin(state.yaw) * state.speed * dt;
      const nz = state.pos.z + Math.cos(state.yaw) * state.speed * dt;
      const margin = HALF_WORLD - 16;
      let blocked =
        nx < -margin ||
        nx > margin ||
        nz < -margin ||
        nz > margin ||
        getTerrainHeight(nx, nz) < -0.32; // Don't drive into deep water

      if (!blocked) {
        for (const w of wallColliders) {
          if (nx > w.minX - 0.8 && nx < w.maxX + 0.8 && nz > w.minZ - 0.8 && nz < w.maxZ + 0.8) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked) {
        for (const c of colliders) {
          if (Math.hypot(nx - c.x, nz - c.z) < c.r + 0.85) {
            blocked = true;
            break;
          }
        }
      }

      if (blocked) {
        state.speed *= -0.25;
      } else {
        state.pos.x = nx;
        state.pos.z = nz;
      }
    }

    // Align chassis smoothly to terrain pitch & roll
    const fx = Math.sin(state.yaw);
    const fz = Math.cos(state.yaw);
    const rx = fz;
    const rz = -fx;
    const hCenter = getTerrainHeight(state.pos.x, state.pos.z);
    const hFront = getTerrainHeight(state.pos.x + fx * 0.8, state.pos.z + fz * 0.8);
    const hBack = getTerrainHeight(state.pos.x - fx * 0.8, state.pos.z - fz * 0.8);
    const hLeft = getTerrainHeight(state.pos.x - rx * 0.65, state.pos.z - rz * 0.65);
    const hRight = getTerrainHeight(state.pos.x + rx * 0.65, state.pos.z + rz * 0.65);

    state.pos.y = hCenter;
    root.rotation.y = state.yaw;
    const pitch = Math.atan2(hBack - hFront, 1.6);
    const roll = Math.atan2(hLeft - hRight, 1.3);
    root.rotation.x += (pitch - root.rotation.x) * Math.min(1, dt * 10);
    root.rotation.z += (roll - root.rotation.z) * Math.min(1, dt * 10);

    // Spin & steer wheels
    const wheelSpin = (state.speed / 0.34) * dt;
    wheels.forEach((w) => (w.rotation.x += wheelSpin));
    frontSteerPivots.forEach((p) => (p.rotation.y = state.steer));
    steerPivot.rotation.y = state.steer * 0.9;
  }

  function getSeatEyePos() {
    const local = new THREE.Vector3(0, 1.55, 0.1);
    return local.applyEuler(root.rotation).add(state.pos);
  }

  function getChaseCameraPos() {
    const behind = new THREE.Vector3(-Math.sin(state.yaw) * 4.8, 2.35, -Math.cos(state.yaw) * 4.8);
    const target = state.pos.clone().add(behind);
    const minY = getTerrainHeight(target.x, target.z) + 1.1;
    if (target.y < minY) target.y = minY;
    return target;
  }

  function getDismountPos() {
    const sideX = state.pos.x - Math.cos(state.yaw) * 1.9;
    const sideZ = state.pos.z + Math.sin(state.yaw) * 1.9;
    return new THREE.Vector3(sideX, getTerrainHeight(sideX, sideZ), sideZ);
  }

  return {
    mesh: root,
    state,
    updateAtv,
    getSeatEyePos,
    getChaseCameraPos,
    getDismountPos
  };
}
