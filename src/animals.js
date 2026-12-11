import * as THREE from 'three';
import { getTerrainHeight, WATER_Y, LANDMARKS } from './world.js';
import { getTexture } from './textures.js';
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
    label: 'Crocodile',
    minKg: 180,
    maxKg: 520,
    baseCash: 155,
    hp: 90,
    vitalRadius: 0.58,
    bodyRadius: 1.32,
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
  },
  moose: {
    label: 'Bull Moose',
    minKg: 420,
    maxKg: 720,
    baseCash: 175,
    hp: 110,
    vitalRadius: 0.75,
    bodyRadius: 1.5,
    vitalLocalOffset: new THREE.Vector3(0, 1.55, 0.55),
    bodyLocalOffset: new THREE.Vector3(0, 1.48, 0)
  },
  bear: {
    label: 'Black Bear',
    minKg: 140,
    maxKg: 310,
    baseCash: 165,
    hp: 95,
    vitalRadius: 0.68,
    bodyRadius: 1.32,
    vitalLocalOffset: new THREE.Vector3(0, 0.95, 0.45),
    bodyLocalOffset: new THREE.Vector3(0, 0.9, 0)
  },
  wildebeest: {
    label: 'Wildebeest',
    minKg: 165,
    maxKg: 275,
    baseCash: 140,
    hp: 82,
    vitalRadius: 0.62,
    bodyRadius: 1.28,
    vitalLocalOffset: new THREE.Vector3(0, 1.12, 0.45),
    bodyLocalOffset: new THREE.Vector3(0, 1.05, 0)
  },
  buffalo: {
    label: 'Cape Buffalo',
    minKg: 580,
    maxKg: 910,
    baseCash: 195,
    hp: 120,
    vitalRadius: 0.74,
    bodyRadius: 1.48,
    vitalLocalOffset: new THREE.Vector3(0, 1.28, 0.52),
    bodyLocalOffset: new THREE.Vector3(0, 1.2, 0)
  },
  lion: {
    label: 'African Lion',
    minKg: 160,
    maxKg: 250,
    baseCash: 220,
    hp: 95,
    vitalRadius: 0.62,
    bodyRadius: 1.28,
    vitalLocalOffset: new THREE.Vector3(0, 0.92, 0.45),
    bodyLocalOffset: new THREE.Vector3(0, 0.88, 0)
  },
  tiger: {
    label: 'Bengal Tiger',
    minKg: 180,
    maxKg: 270,
    baseCash: 235,
    hp: 100,
    vitalRadius: 0.64,
    bodyRadius: 1.32,
    vitalLocalOffset: new THREE.Vector3(0, 0.94, 0.45),
    bodyLocalOffset: new THREE.Vector3(0, 0.9, 0)
  }
};

function addJointedLeg(root, x, hipY, z, len, rTop, rBot, furMat, footMat) {
  const lp = new THREE.Group();
  lp.position.set(x, hipY, z);
  const limb = new THREE.Mesh(new THREE.CapsuleGeometry(rTop, len * 0.65, 6, 8), furMat);
  limb.position.y = -len * 0.45;
  limb.castShadow = true;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(rBot * 0.95, rBot * 1.1, len * 0.2, 8), footMat);
  foot.position.set(0, -len * 0.88, 0.02);
  lp.add(limb, foot);
  root.add(lp);
  return lp;
}

function buildBisonMesh() {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ map: getTexture('bisonFur'), roughness: 0.9 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x29180d, roughness: 0.92 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xe3d8be, roughness: 0.45 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.6 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.05, 8, 12), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 1.18, -0.15);
  torso.castShadow = true;

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), darkMat);
  hump.scale.set(0.86, 1.08, 1.05);
  hump.position.set(0, 1.42, 0.42);
  hump.castShadow = true;

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.24, 0.96);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), darkMat);
  head.scale.set(0.9, 1.05, 1.12);
  head.position.set(0, -0.04, 0.28);
  head.castShadow = true;
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), hoofMat);
  snout.position.set(0, -0.2, 0.56);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 7), darkMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.42, 0.36);
  headPivot.add(head, snout, beard);

  [-1, 1].forEach((s) => {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 7, 10, Math.PI * 0.72), hornMat);
    horn.position.set(s * 0.28, 0.12, 0.26);
    horn.rotation.y = s === 1 ? -Math.PI / 2 : Math.PI / 2;
    horn.rotation.x = -0.3;
    headPivot.add(horn);
  });

  const legs = [
    addJointedLeg(g, -0.36, 0.92, 0.54, 0.92, 0.14, 0.11, darkMat, hoofMat),
    addJointedLeg(g, 0.36, 0.92, 0.54, 0.92, 0.14, 0.11, darkMat, hoofMat),
    addJointedLeg(g, -0.34, 0.92, -0.74, 0.92, 0.13, 0.1, furMat, hoofMat),
    addJointedLeg(g, 0.34, 0.92, -0.74, 0.92, 0.13, 0.1, furMat, hoofMat)
  ];

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.56, 6), darkMat);
  tail.position.set(0, 1.24, -1.16);
  tail.rotation.x = -0.35;

  g.add(torso, hump, headPivot, tail);
  return { root: g, legs, headPivot, wings: [], tail };
}

function buildMooseMesh() {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ map: getTexture('mooseFur'), roughness: 0.88 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x6b5846, roughness: 0.88 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.6 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe3d6bd, roughness: 0.55 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.12, 8, 12), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 1.48, -0.1);
  torso.castShadow = true;

  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), furMat);
  shoulder.scale.set(0.9, 1.1, 1.0);
  shoulder.position.set(0, 1.66, 0.45);
  shoulder.castShadow = true;

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.68, 0.96);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.56, 10), furMat);
  neck.rotation.x = 0.82;
  neck.position.set(0, -0.02, 0.18);
  const skull = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.38, 6, 8), furMat);
  skull.rotation.x = Math.PI / 2 + 0.3;
  skull.position.set(0, 0.08, 0.54);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), furMat);
  muzzle.scale.set(0.95, 0.85, 1.25);
  muzzle.position.set(0, -0.02, 0.78);
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), furMat);
  bell.rotation.x = Math.PI;
  bell.position.set(0, -0.22, 0.34);
  headPivot.add(neck, skull, muzzle, bell);

  // Sweeping Palmate Moose Antlers with Tines
  [-1, 1].forEach((s) => {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.35, 6), antlerMat);
    beam.position.set(s * 0.24, 0.3, 0.38);
    beam.rotation.z = -s * 0.85;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.32), antlerMat);
    palm.position.set(s * 0.52, 0.44, 0.36);
    palm.rotation.z = s * 0.42;
    palm.rotation.y = s * 0.2;
    headPivot.add(beam, palm);
    for (let t = 0; t < 3; t++) {
      const tine = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.22, 5), antlerMat);
      tine.position.set(s * (0.52 + t * 0.09), 0.56 + t * 0.03, 0.25 + t * 0.11);
      tine.rotation.z = -s * 0.3;
      headPivot.add(tine);
    }
  });

  const legs = [
    addJointedLeg(g, -0.32, 1.24, 0.52, 1.24, 0.11, 0.09, legMat, hoofMat),
    addJointedLeg(g, 0.32, 1.24, 0.52, 1.24, 0.11, 0.09, legMat, hoofMat),
    addJointedLeg(g, -0.3, 1.24, -0.68, 1.24, 0.11, 0.09, legMat, hoofMat),
    addJointedLeg(g, 0.3, 1.24, -0.68, 1.24, 0.11, 0.09, legMat, hoofMat)
  ];

  g.add(torso, shoulder, headPivot);
  return { root: g, legs, headPivot, wings: [], tail: null };
}

function buildBearMesh() {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ map: getTexture('bearFur'), roughness: 0.9 });
  const muzzleMat = new THREE.MeshStandardMaterial({ color: 0x876847, roughness: 0.82 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x141212, roughness: 0.5 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 0.88, 8, 12), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.88, -0.05);
  torso.castShadow = true;

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.54, 10, 8), furMat);
  rump.position.set(0, 0.9, -0.4);
  rump.castShadow = true;

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.98, 0.72);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), furMat);
  head.position.set(0, 0.02, 0.18);
  head.castShadow = true;
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.26, 8), muzzleMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.05, 0.44);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), clawMat);
  nose.position.set(0, -0.02, 0.56);
  headPivot.add(head, snout, nose);

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), furMat);
    ear.position.set(s * 0.22, 0.25, 0.14);
    headPivot.add(ear);
  });

  const legs = [
    addJointedLeg(g, -0.34, 0.72, 0.45, 0.72, 0.16, 0.14, furMat, clawMat),
    addJointedLeg(g, 0.34, 0.72, 0.45, 0.72, 0.16, 0.14, furMat, clawMat),
    addJointedLeg(g, -0.34, 0.72, -0.52, 0.72, 0.16, 0.14, furMat, clawMat),
    addJointedLeg(g, 0.34, 0.72, -0.52, 0.72, 0.16, 0.14, furMat, clawMat)
  ];

  g.add(torso, rump, headPivot);
  return { root: g, legs, headPivot, wings: [], tail: null };
}

function buildWildebeestMesh() {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ map: getTexture('wildebeestFur'), roughness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x211d1a, roughness: 0.9 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x38322c, roughness: 0.5 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.95, 8, 12), furMat);
  torso.rotation.x = Math.PI / 2 - 0.12; // Iconic sloped wildebeest back!
  torso.position.set(0, 1.06, -0.05);
  torso.castShadow = true;

  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.6), darkMat);
  mane.position.set(0, 1.38, 0.45);
  mane.rotation.x = 0.55;

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.18, 0.78);
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.32, 6, 8), darkMat);
  head.rotation.x = Math.PI / 2 + 0.55;
  head.position.set(0, -0.06, 0.25);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 6), darkMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.26, 0.18);
  headPivot.add(head, beard);

  [-1, 1].forEach((s) => {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 7, 10, Math.PI * 0.82), hornMat);
    horn.position.set(s * 0.22, 0.14, 0.18);
    horn.rotation.y = s * Math.PI * 0.35;
    headPivot.add(horn);
  });

  const legs = [
    addJointedLeg(g, -0.26, 0.92, 0.45, 0.92, 0.09, 0.075, furMat, darkMat),
    addJointedLeg(g, 0.26, 0.92, 0.45, 0.92, 0.09, 0.075, furMat, darkMat),
    addJointedLeg(g, -0.24, 0.84, -0.58, 0.84, 0.09, 0.075, furMat, darkMat),
    addJointedLeg(g, 0.24, 0.84, -0.58, 0.84, 0.09, 0.075, furMat, darkMat)
  ];

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.55, 6), darkMat);
  tail.position.set(0, 1.0, -0.88);
  tail.rotation.x = -0.3;

  g.add(torso, mane, headPivot, tail);
  return { root: g, legs, headPivot, wings: [], tail };
}

function buildBuffaloMesh() {
  const g = new THREE.Group();
  const hideMat = new THREE.MeshStandardMaterial({ map: getTexture('buffaloHide'), roughness: 0.82 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x36312d, roughness: 0.45 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 1.08, 8, 12), hideMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 1.15, -0.05);
  torso.castShadow = true;

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.18, 0.88);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), hideMat);
  head.scale.set(0.95, 0.95, 1.25);
  head.position.set(0, -0.04, 0.25);
  const boss = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.22), hornMat);
  boss.position.set(0, 0.2, 0.24);
  headPivot.add(head, boss);

  [-1, 1].forEach((s) => {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 7, 10, Math.PI * 0.88), hornMat);
    horn.position.set(s * 0.36, 0.16, 0.24);
    horn.rotation.y = s * Math.PI * 0.45;
    horn.rotation.x = 0.2;
    headPivot.add(horn);
  });

  const legs = [
    addJointedLeg(g, -0.34, 0.88, 0.5, 0.88, 0.14, 0.11, hideMat, hornMat),
    addJointedLeg(g, 0.34, 0.88, 0.5, 0.88, 0.14, 0.11, hideMat, hornMat),
    addJointedLeg(g, -0.34, 0.88, -0.64, 0.88, 0.14, 0.11, hideMat, hornMat),
    addJointedLeg(g, 0.34, 0.88, -0.64, 0.88, 0.14, 0.11, hideMat, hornMat)
  ];

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.62, 6), hideMat);
  tail.position.set(0, 1.18, -1.04);
  tail.rotation.x = -0.3;

  g.add(torso, headPivot, tail);
  return { root: g, legs, headPivot, wings: [], tail };
}

function buildBigCatMesh(isTiger) {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    map: getTexture(isTiger ? 'tigerStripes' : 'lionFur'),
    roughness: 0.78
  });
  const bellyMat = new THREE.MeshStandardMaterial({ color: isTiger ? 0xf5efe6 : 0xebd6af, roughness: 0.82 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x693e16, roughness: 0.92 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x261d1a, roughness: 0.5 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.92, 8, 12), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.82, -0.05);
  torso.castShadow = true;

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), bellyMat);
  chest.position.set(0, 0.72, 0.42);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.94, 0.72);
  if (!isTiger) {
    const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 1), maneMat);
    mane.scale.set(0.95, 1.08, 0.85);
    mane.position.set(0, 0.02, 0.06);
    mane.castShadow = true;
    headPivot.add(mane);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), coatMat);
  head.position.set(0, 0.02, 0.22);
  head.castShadow = true;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.2), bellyMat);
  snout.position.set(0, -0.05, 0.42);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), noseMat);
  nose.position.set(0, -0.01, 0.52);
  headPivot.add(head, snout, nose);

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), coatMat);
    ear.position.set(s * 0.18, 0.2, 0.18);
    headPivot.add(ear);
  });

  const legs = [
    addJointedLeg(g, -0.24, 0.72, 0.42, 0.72, 0.12, 0.1, coatMat, bellyMat),
    addJointedLeg(g, 0.24, 0.72, 0.42, 0.72, 0.12, 0.1, coatMat, bellyMat),
    addJointedLeg(g, -0.24, 0.72, -0.52, 0.72, 0.12, 0.1, coatMat, bellyMat),
    addJointedLeg(g, 0.24, 0.72, -0.52, 0.72, 0.12, 0.1, coatMat, bellyMat)
  ];

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.85, -0.72);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.85, 7), coatMat);
  tail.rotation.x = -0.8;
  tail.position.set(0, -0.18, -0.34);
  tailPivot.add(tail);

  g.add(torso, chest, headPivot, tailPivot);
  return { root: g, legs, headPivot, wings: [], tail: tailPivot };
}

function buildCrocMesh() {
  const g = new THREE.Group();
  const scaleMat = new THREE.MeshStandardMaterial({ map: getTexture('crocScales'), roughness: 0.65 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0x8ea362, roughness: 0.75 });
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x253b18, roughness: 0.75 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xf7f5eb, roughness: 0.35 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xf0d22b, roughness: 0.25 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.35, 8, 12), scaleMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.15, 1, 0.62);
  body.position.set(0, 0.28, 0);
  body.castShadow = true;

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 1.25, 6, 10), bellyMat);
  belly.rotation.x = Math.PI / 2;
  belly.scale.set(1.05, 1, 0.4);
  belly.position.set(0, 0.14, 0);

  // Twin armored dorsal scale rows
  for (let i = 0; i < 7; i++) {
    [-0.12, 0.12].forEach((rx) => {
      const scute = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.13, 5), ridgeMat);
      scute.position.set(rx, 0.48, 0.65 - i * 0.24);
      g.add(scute);
    });
  }

  // Sculpted Skull + Tapered Toothed Jaws
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.28, 0.9);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), scaleMat);
  skull.scale.set(1.05, 0.6, 1.15);
  skull.position.set(0, 0.04, 0.2);
  const upperJaw = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.19, 0.85, 8), scaleMat);
  upperJaw.rotation.x = Math.PI / 2;
  upperJaw.scale.set(1.15, 1, 0.45);
  upperJaw.position.set(0, 0.02, 0.78);
  upperJaw.castShadow = true;
  const lowerJaw = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.17, 0.82, 8), bellyMat);
  lowerJaw.rotation.x = Math.PI / 2;
  lowerJaw.scale.set(1.1, 1, 0.35);
  lowerJaw.position.set(0, -0.07, 0.76);

  for (let i = 0; i < 5; i++) {
    [-1, 1].forEach((s) => {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 5), toothMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(s * (0.14 - i * 0.015), -0.04, 0.45 + i * 0.14);
      headPivot.add(tooth);
    });
  }
  [-1, 1].forEach((s) => {
    const ridge = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), scaleMat);
    ridge.position.set(s * 0.16, 0.15, 0.28);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), eyeMat);
    eye.position.set(s * 0.17, 0.16, 0.3);
    headPivot.add(ridge, eye);
  });
  headPivot.add(skull, upperJaw, lowerJaw);

  // Tapered Segmented Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.24, -0.88);
  const tail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.9, 8), scaleMat);
  tail1.rotation.x = Math.PI / 2;
  tail1.scale.set(1, 1, 0.65);
  tail1.position.set(0, 0, -0.45);
  const tail2 = new THREE.Mesh(new THREE.ConeGeometry(0.17, 1.1, 8), ridgeMat);
  tail2.rotation.x = -Math.PI / 2;
  tail2.position.set(0, -0.02, -1.35);
  tailPivot.add(tail1, tail2);

  // Splayed Muscular Limbs
  const legs = [];
  [
    [-0.4, 0.22, 0.56],
    [0.4, 0.22, 0.56],
    [-0.4, 0.22, -0.54],
    [0.4, 0.22, -0.54]
  ].forEach(([lx, ly, lz]) => {
    const lp = new THREE.Group();
    lp.position.set(lx, ly, lz);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.22, 5, 7), scaleMat);
    limb.rotation.z = Math.sign(lx) * 0.9;
    limb.position.set(Math.sign(lx) * 0.14, -0.06, 0);
    lp.add(limb);
    g.add(lp);
    legs.push(lp);
  });

  g.add(body, belly, headPivot, tailPivot);
  return { root: g, legs, headPivot, wings: [], tail: tailPivot };
}

function buildBirdMesh(isGoose) {
  const g = new THREE.Group();
  const s = isGoose ? 1.48 : 1.0;

  const bodyMat = new THREE.MeshStandardMaterial({
    map: getTexture(isGoose ? 'gooseFeathers' : 'duckFeathers'),
    roughness: 0.78
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: isGoose ? 0x524030 : 0x47382b,
    roughness: 0.8
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: isGoose ? 0x1b1b1d : 0x15683b,
    roughness: 0.55
  });
  const billMat = new THREE.MeshStandardMaterial({
    color: isGoose ? 0x1e1e1e : 0xf0aa24,
    roughness: 0.45
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 12, 10), bodyMat);
  body.scale.set(0.84, 0.72, 1.52);
  body.castShadow = true;

  const tailFeather = new THREE.Mesh(new THREE.ConeGeometry(0.11 * s, 0.28 * s, 7), wingMat);
  tailFeather.rotation.x = -Math.PI / 2 - 0.15;
  tailFeather.position.set(0, 0.04 * s, -0.36 * s);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052 * s, 0.08 * s, (isGoose ? 0.44 : 0.21) * s, 8),
    headMat
  );
  neck.position.set(0, (isGoose ? 0.22 : 0.15) * s, 0.28 * s);
  neck.rotation.x = 0.55;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105 * s, 10, 8), headMat);
  head.scale.set(0.95, 0.95, 1.15);
  head.position.set(0, (isGoose ? 0.39 : 0.24) * s, 0.41 * s);

  if (isGoose) {
    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.095 * s, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.8 })
    );
    cheek.scale.set(1.12, 0.65, 0.72);
    cheek.position.set(0, 0.35 * s, 0.39 * s);
    g.add(cheek);
  } else {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.068 * s, 0.015 * s, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.8 })
    );
    ring.rotation.x = Math.PI / 2 + 0.4;
    ring.position.set(0, 0.14 * s, 0.27 * s);
    g.add(ring);
  }

  const bill = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * s, 0.048 * s, 0.15 * s, 8), billMat);
  bill.rotation.x = Math.PI / 2;
  bill.scale.set(1.1, 1, 0.52);
  bill.position.set(0, (isGoose ? 0.37 : 0.22) * s, 0.54 * s);

  // Two-Segment Feathered Wings
  const wings = [];
  [-1, 1].forEach((side) => {
    const wp = new THREE.Group();
    wp.position.set(side * 0.14 * s, 0.08 * s, 0.04 * s);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.36 * s, 0.035 * s, 0.25 * s), bodyMat);
    inner.position.set(side * 0.18 * s, 0, -0.02 * s);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13 * s, 0.34 * s, 6), wingMat);
    tip.rotation.z = -side * Math.PI / 2;
    tip.scale.set(0.25, 1, 0.85);
    tip.position.set(side * 0.48 * s, 0, -0.05 * s);
    wp.add(inner, tip);
    g.add(wp);
    wings.push(wp);
  });

  g.add(body, tailFeather, neck, head, bill);
  return { root: g, legs: [], headPivot: head, wings, tail: null };
}

const MAP_SPAWNS = {
  valley: [
    ['bison', 8],
    ['croc', 7],
    ['duck', 10],
    ['goose', 8],
    ['moose', 5],
    ['bear', 4]
  ],
  safari: [
    ['wildebeest', 10],
    ['buffalo', 7],
    ['lion', 5],
    ['tiger', 5],
    ['croc', 5]
  ],
  canada: [
    ['moose', 8],
    ['bear', 6],
    ['bison', 8],
    ['goose', 12],
    ['duck', 6]
  ]
};

export function createAnimalManager(worldRoot, mapId = 'valley') {
  const animals = [];
  const tracks = [];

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
    else if (species === 'moose') built = buildMooseMesh();
    else if (species === 'bear') built = buildBearMesh();
    else if (species === 'wildebeest') built = buildWildebeestMesh();
    else if (species === 'buffalo') built = buildBuffaloMesh();
    else if (species === 'lion') built = buildBigCatMesh(false);
    else if (species === 'tiger') built = buildBigCatMesh(true);
    else if (species === 'croc') built = buildCrocMesh();
    else built = buildBirdMesh(species === 'goose');

    built.root.traverse((obj) => {
      if (obj.isMesh) obj.userData.origMat = obj.material;
    });

    const a = {
      id: `${species}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      species,
      label: info.label,
      mesh: built.root,
      parts: built,
      hp: info.hp,
      maxHp: info.hp,
      state: 'idle',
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
    worldRoot.add(a.mesh);
    animals.push(a);
    return a;
  }

  function placeAnimalHome(a, idx = 0) {
    const sp = a.species;
    if (sp === 'bison' || sp === 'wildebeest' || sp === 'buffalo') {
      const clusters = [
        [-95, 10],
        [-125, -20],
        [-75, 58]
      ];
      const c = clusters[idx % clusters.length];
      const rx = c[0] + (Math.random() - 0.5) * 38;
      const rz = c[1] + (Math.random() - 0.5) * 38;
      a.home.set(rx, Math.max(0.4, getTerrainHeight(rx, rz)), rz);
      a.mesh.position.copy(a.home);
      a.target.copy(a.home);
      a.isFlying = false;
      a.state = 'idle';
    } else if (sp === 'moose') {
      // Moose graze near Bog/Swamp edges and Northern Meadows
      const spots = [
        [118, -10],
        [94, 48],
        [-62, -72],
        [-115, 65],
        [128, 72]
      ];
      const c = spots[idx % spots.length];
      const rx = c[0] + (Math.random() - 0.5) * 26;
      const rz = c[1] + (Math.random() - 0.5) * 26;
      a.home.set(rx, Math.max(0.2, getTerrainHeight(rx, rz)), rz);
      a.mesh.position.copy(a.home);
      a.target.copy(a.home);
      a.isFlying = false;
      a.state = 'idle';
    } else if (sp === 'bear' || sp === 'lion' || sp === 'tiger') {
      const spots = [
        [-112, -62],
        [-58, -56],
        [-135, 32],
        [54, -48],
        [-66, 78]
      ];
      const c = spots[idx % spots.length];
      const rx = c[0] + (Math.random() - 0.5) * 32;
      const rz = c[1] + (Math.random() - 0.5) * 32;
      a.home.set(rx, Math.max(0.4, getTerrainHeight(rx, rz)), rz);
      a.mesh.position.copy(a.home);
      a.target.copy(a.home);
      a.isFlying = false;
      a.state = 'idle';
    } else if (sp === 'croc') {
      const spots = [
        [128, 30],
        [136, 44],
        [126, 62],
        [148, 28],
        [142, 74],
        [152, 52],
        [132, 82]
      ];
      const spPos = spots[idx % spots.length];
      const rx = spPos[0] + (Math.random() - 0.5) * 10;
      const rz = spPos[1] + (Math.random() - 0.5) * 10;
      const gy = Math.max(WATER_Y - 0.1, getTerrainHeight(rx, rz));
      a.home.set(rx, gy, rz);
      a.mesh.position.copy(a.home);
      a.target.copy(a.home);
      a.isFlying = false;
      a.state = 'idle';
    } else if (sp === 'duck') {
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
    } else if (sp === 'goose') {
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

  const spawnPlan = MAP_SPAWNS[mapId] || MAP_SPAWNS.valley;
  for (const [species, count] of spawnPlan) {
    for (let i = 0; i < count; i++) spawnAnimal(species, i);
  }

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
    worldRoot.add(cone);
    a.beacon = cone;
  }

  function removeBeacon(a) {
    if (a.beacon) {
      worldRoot.remove(a.beacon);
      a.beacon = null;
    }
  }

  function dropTrack(pos) {
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 6), trackMat);
    dot.position.set(pos.x, getTerrainHeight(pos.x, pos.z) + 0.05, pos.z);
    worldRoot.add(dot);
    tracks.push({ mesh: dot, life: 22 });
  }

  function triggerNoise(origin, radius, stealthMult = 1) {
    const effRadius = radius * stealthMult;
    for (const a of animals) {
      if (a.state === 'downed' || a.state === 'falling' || a.state === 'retrieved' || !a.mesh.visible) continue;
      const d = a.mesh.position.distanceTo(origin);
      if (d < effRadius) {
        if (a.species === 'duck' && !a.isFlying) {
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
      if (d > 110) continue;
      if (weaponKey === 'shotgun' && (a.species === 'duck' || a.species === 'goose')) {
        a.flightOrbitCenter.lerp(new THREE.Vector3(playerPos.x, 0, playerPos.z + 22), 0.5);
        a.flightRadius = Math.max(16, Math.min(28, a.flightRadius * 0.85));
        lured++;
      } else if (weaponKey === 'rifle' && a.species !== 'duck' && a.species !== 'goose') {
        if (a.state === 'idle' || a.state === 'walk') {
          a.state = 'alert';
          a.stateTimer = 3.5;
          const toP = playerPos.clone().sub(a.mesh.position);
          a.yaw = Math.atan2(toP.x, toP.z);
          lured++;
        }
      }
    }
    return lured;
  }

  function markDowned(a) {
    a.state = 'downed';
    a.isFlying = false;
    const gy = getTerrainHeight(a.mesh.position.x, a.mesh.position.z);
    if (a.species === 'duck' || a.species === 'goose') {
      a.mesh.position.y = Math.max(WATER_Y + 0.06, gy + 0.08);
      a.mesh.rotation.z = Math.PI * 0.45;
    } else if (a.species === 'croc') {
      a.mesh.position.y = Math.max(WATER_Y - 0.04, gy);
      a.mesh.rotation.z = Math.PI * 0.46;
    } else {
      a.mesh.position.y = Math.max(WATER_Y - 0.05, gy);
      a.mesh.rotation.z = Math.PI * 0.46;
    }
    addBeacon(a);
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

  function harvestAnimal(a) {
    a.harvested = true;
    a.state = 'retrieved';
    a.mesh.visible = false;
    removeBeacon(a);
    a.respawnTimer = 26 + Math.random() * 14;
  }

  function raycastAnimals(origin, dir, maxDist = 260) {
    let best = null;
    let bestDist = maxDist;
    const tmpV = new THREE.Vector3();

    for (const a of animals) {
      if (!a.mesh.visible || a.state === 'downed' || a.state === 'falling' || a.state === 'retrieved') continue;
      const info = SPECIES_INFO[a.species];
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
    for (let i = tracks.length - 1; i >= 0; i--) {
      tracks[i].life -= dt;
      if (tracks[i].life <= 0) {
        worldRoot.remove(tracks[i].mesh);
        tracks.splice(i, 1);
      }
    }

    for (const a of animals) {
      if (a.state === 'retrieved') {
        a.respawnTimer -= dt;
        if (a.respawnTimer <= 0) placeAnimalHome(a, Math.floor(Math.random() * 10));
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

      const distPlayer = a.mesh.position.distanceTo(playerPos);
      const spookDist = (a.species === 'croc' ? 18 : 25) * playerStealthFactor;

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
        if ((a.species === 'bison' || a.species === 'moose' || a.species === 'wildebeest' || a.species === 'buffalo') && a.parts.headPivot) {
          a.parts.headPivot.rotation.x = 0.24 + Math.sin(time * 1.5 + a.animPhase * 0.1) * 0.12;
        }
        if (a.species === 'croc' && a.parts.tail) {
          a.parts.tail.rotation.y = Math.sin(time * 2.1 + a.animPhase * 0.1) * 0.16;
        }
        if (a.stateTimer <= 0) {
          a.state = 'walk';
          a.stateTimer = 3.5 + Math.random() * 4;
          const rAngle = Math.random() * Math.PI * 2;
          const rDist = 6 + Math.random() * 14;
          a.target.set(a.home.x + Math.cos(rAngle) * rDist, 0, a.home.z + Math.sin(rAngle) * rDist);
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
          let speed =
            a.species === 'lion' || a.species === 'tiger'
              ? 3.4
              : a.species === 'croc'
              ? 1.8
              : a.species === 'duck'
              ? 1.4
              : 2.6;
          if (a.state === 'flee') speed *= a.species === 'lion' || a.species === 'tiger' ? 3.3 : 3.0;
          a.mesh.position.x += toT.x * speed * dt;
          a.mesh.position.z += toT.z * speed * dt;

          const gy = getTerrainHeight(a.mesh.position.x, a.mesh.position.z);
          if (a.species === 'duck') {
            a.mesh.position.y = WATER_Y + 0.04;
          } else if (a.species === 'croc') {
            a.mesh.position.y = Math.max(WATER_Y - 0.1, gy);
          } else {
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

  function getNearestHarvestable(playerPos, maxDist = 4.6, waterOnly = false) {
    let best = null;
    let bestD = maxDist;
    for (const a of animals) {
      if (a.state !== 'downed' || a.harvested || !a.mesh.visible) continue;
      if (waterOnly) {
        const gy = getTerrainHeight(a.mesh.position.x, a.mesh.position.z);
        if (gy > 1.2 && a.species !== 'croc' && a.species !== 'duck' && a.species !== 'goose') continue;
      }
      const d = Math.hypot(a.mesh.position.x - playerPos.x, a.mesh.position.z - playerPos.z);
      if (d < bestD) {
        best = a;
        bestD = d;
      }
    }
    return best;
  }

  function getNextBirdToFetch() {
    return (
      animals.find(
        (a) =>
          a.state === 'downed' &&
          !a.harvested &&
          !a.claimedByDog &&
          (a.species === 'duck' || a.species === 'goose')
      ) || null
    );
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
