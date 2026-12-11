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

function makeLatheTorso(zProfile, mat, widthScale = 1, heightScale = 1, radialSegs = 16) {
  const pts = zProfile.map(([z, r]) => new THREE.Vector2(Math.max(0.001, r), z));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = Math.PI / 2;
  m.scale.set(widthScale, 1, heightScale);
  m.castShadow = true;
  return m;
}

function makeCurvedHorn(points, rStart, rEnd, mat, tubularSegs = 14, radialSegs = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, tubularSegs, rStart, radialSegs, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / (radialSegs + 1));
    const t = ringIdx / tubularSegs;
    curve.getPointAt(Math.min(1, Math.max(0, t)), c);
    v.fromBufferAttribute(pos, i).sub(c);
    const scale = rStart > 0 ? THREE.MathUtils.lerp(1, rEnd / rStart, t) : 1;
    v.multiplyScalar(scale).add(c);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

function addAnimalEyes(parent, x, y, z, r = 0.032, irisColor = 0x2b190c) {
  const eyeMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.18, metalness: 0.1 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.7 });
  [-1, 1].forEach((s) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), eyeMat);
    eye.position.set(s * x, y, z);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(r * 0.34, 6, 5), shineMat);
    shine.position.set(s * (x + r * 0.28), y + r * 0.32, z + r * 0.72);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.35, r * 1.1, 4, 6), lidMat);
    brow.rotation.z = Math.PI / 2 - s * 0.18;
    brow.position.set(s * x, y + r * 0.88, z - r * 0.08);
    parent.add(eye, shine, brow);
  });
}

function addJointedLeg(root, x, hipY, z, len, rTop, rBot, upperMat, footMat, lowerMat = null, isHind = false, isPaw = false) {
  const lp = new THREE.Group();
  lp.position.set(x, hipY, z);
  const shinMat = lowerMat || upperMat;

  const upperLen = len * 0.52;
  const lowerLen = len * 0.44;
  const kneeAngle = isHind ? -0.22 : 0.14;
  const shinAngle = isHind ? 0.18 : -0.06;

  // Muscular upper thigh / shoulder (thick at hip, tapering to knee) with rounded hip cap
  const hipCap = new THREE.Mesh(new THREE.SphereGeometry(rTop * 1.08, 10, 8), upperMat);
  hipCap.position.set(0, -rTop * 0.15, 0);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 1.08, rTop * 0.76, upperLen, 10), upperMat);
  upper.position.set(0, -upperLen * 0.46, Math.sin(kneeAngle) * upperLen * 0.35);
  upper.rotation.x = kneeAngle;
  upper.castShadow = true;
  lp.add(hipCap);

  // Knee / hock joint
  const kneeZ = Math.sin(kneeAngle) * upperLen * 0.82;
  const kneeY = -Math.cos(kneeAngle) * upperLen * 0.88;
  const joint = new THREE.Mesh(new THREE.SphereGeometry(rTop * 0.78, 8, 6), shinMat);
  joint.position.set(0, kneeY, kneeZ);

  // Tapered lower cannon / shin (wider at knee, slender at ankle)
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 0.74, rBot * 0.92, lowerLen, 10), shinMat);
  lower.position.set(0, kneeY - lowerLen * 0.48, kneeZ + Math.sin(shinAngle) * lowerLen * 0.42);
  lower.rotation.x = shinAngle;
  lower.castShadow = true;

  // Hoof or Paw at ground level (y = -len)
  const footZ = kneeZ + Math.sin(shinAngle) * lowerLen * 0.85 + 0.025;
  if (isPaw) {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(rBot * 1.25, 10, 8), footMat);
    paw.scale.set(1.05, 0.55, 1.38);
    paw.position.set(0, -len + rBot * 0.45, footZ + 0.02);
    paw.castShadow = true;
    lp.add(paw);
  } else {
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(rBot * 0.9, rBot * 1.18, len * 0.14, 10), footMat);
    hoof.position.set(0, -len + len * 0.07, footZ);
    hoof.castShadow = true;
    lp.add(hoof);
  }

  lp.add(upper, joint, lower);
  root.add(lp);
  return lp;
}

function buildBisonMesh() {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ map: getTexture('bisonFur'), roughness: 0.88 });
  const capeMat = new THREE.MeshStandardMaterial({ color: 0x2c190c, roughness: 0.92 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xdfd3b6, roughness: 0.42 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.55 });

  // Sculpted torso: narrow hindquarters -> deep shaggy chest
  const torso = makeLatheTorso(
    [[-1.02, 0.02], [-0.88, 0.36], [-0.55, 0.48], [-0.15, 0.52], [0.35, 0.62], [0.75, 0.58], [0.96, 0.34], [1.02, 0.02]],
    furMat, 0.86, 1.08, 16
  );
  torso.position.set(0, 1.18, -0.05);

  // Shaggy shoulder cape & iconic high hump
  const hump = makeLatheTorso(
    [[-0.48, 0.02], [-0.25, 0.56], [0.08, 0.68], [0.38, 0.58], [0.55, 0.25], [0.6, 0.02]],
    capeMat, 0.84, 1.06, 14
  );
  hump.position.set(0, 1.44, 0.38);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.22, 0.94);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), capeMat);
  skull.scale.set(0.92, 1.02, 1.12);
  skull.position.set(0, -0.02, 0.24);
  skull.castShadow = true;

  // Woolly forehead cap
  const woolCap = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 10), capeMat);
  woolCap.scale.set(0.98, 0.78, 0.92);
  woolCap.position.set(0, 0.16, 0.25);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 0.24, 10), hoofMat);
  snout.rotation.x = Math.PI / 2 + 0.22;
  snout.scale.set(1.12, 1, 0.82);
  snout.position.set(0, -0.18, 0.52);

  // Layered shaggy chin beard
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 8), capeMat);
  beard.rotation.x = Math.PI - 0.12;
  beard.position.set(0, -0.44, 0.36);

  addAnimalEyes(headPivot, 0.22, 0.04, 0.4, 0.036, 0x24150a);

  [-1, 1].forEach((s) => {
    const horn = makeCurvedHorn(
      [[s * 0.26, 0.1, 0.22], [s * 0.42, 0.14, 0.26], [s * 0.44, 0.28, 0.3], [s * 0.32, 0.38, 0.32]],
      0.055, 0.012, hornMat
    );
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 7), capeMat);
    ear.rotation.z = -s * 1.1;
    ear.position.set(s * 0.3, 0.02, 0.12);
    headPivot.add(horn, ear);
  });
  headPivot.add(skull, woolCap, snout, beard);

  const legs = [
    addJointedLeg(g, -0.34, 0.94, 0.52, 0.94, 0.16, 0.095, capeMat, hoofMat, furMat, false),
    addJointedLeg(g, 0.34, 0.94, 0.52, 0.94, 0.16, 0.095, capeMat, hoofMat, furMat, false),
    addJointedLeg(g, -0.31, 0.94, -0.72, 0.94, 0.15, 0.09, furMat, hoofMat, furMat, true),
    addJointedLeg(g, 0.31, 0.94, -0.72, 0.94, 0.15, 0.09, furMat, hoofMat, furMat, true)
  ];

  const tail = new THREE.Group();
  tail.position.set(0, 1.26, -1.04);
  const tailStem = makeCurvedTube([[0, 0, 0], [0, -0.18, -0.1], [0, -0.45, -0.14]], 0.032, 0.018, furMat);
  const tailTuft = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 8), capeMat);
  tailTuft.rotation.x = Math.PI;
  tailTuft.position.set(0, -0.52, -0.15);
  tail.add(tailStem, tailTuft);

  g.add(torso, hump, headPivot, tail);
  return { root: g, legs, headPivot, wings: [], tail };
}

function makeCurvedTube(points, rStart, rEnd, mat) {
  return makeCurvedHorn(points, rStart, rEnd, mat, 10, 7);
}

function buildMooseMesh() {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ map: getTexture('mooseFur'), roughness: 0.86 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x7a654f, roughness: 0.88 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.55 });
  const antlerMat = new THREE.MeshStandardMaterial({ map: getTexture('antlerBone'), roughness: 0.56 });

  // Tall, deep-chested moose body
  const torso = makeLatheTorso(
    [[-1.02, 0.02], [-0.85, 0.38], [-0.4, 0.48], [0.15, 0.54], [0.65, 0.56], [0.94, 0.36], [1.0, 0.02]],
    furMat, 0.82, 1.1, 16
  );
  torso.position.set(0, 1.5, -0.05);

  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), furMat);
  shoulder.scale.set(0.84, 1.15, 0.96);
  shoulder.position.set(0, 1.72, 0.44);
  shoulder.castShadow = true;

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.72, 0.92);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.58, 12), furMat);
  neck.rotation.x = 0.78;
  neck.position.set(0, 0.0, 0.18);
  neck.castShadow = true;

  // Long moose skull + bulbous overhanging muzzle
  const skull = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.34, 8, 10), furMat);
  skull.rotation.x = Math.PI / 2 + 0.34;
  skull.scale.set(0.92, 1, 1.05);
  skull.position.set(0, 0.08, 0.52);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), furMat);
  muzzle.scale.set(0.92, 0.88, 1.32);
  muzzle.position.set(0, -0.04, 0.78);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), hoofMat);
  noseTip.scale.set(1.1, 0.8, 0.9);
  noseTip.position.set(0, -0.05, 0.93);

  // Iconic moose bell (dewlap)
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 8), furMat);
  bell.rotation.x = Math.PI;
  bell.position.set(0, -0.24, 0.32);

  addAnimalEyes(headPivot, 0.135, 0.14, 0.56, 0.03, 0x26170b);

  // 3D Cupped Palmate Moose Antlers with Curved Brow & Main Tines
  function buildCuppedPalmGeo(lenX, widthZ, thickY, cupLift, sweepBack) {
    const geo = new THREE.BoxGeometry(lenX, thickY, widthZ, 12, 2, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i) + lenX * 0.5; // 0 .. lenX
      const ly = pos.getY(i);
      const lz = pos.getZ(i);
      const u = THREE.MathUtils.clamp(lx / lenX, 0, 1);
      const v = lz / (widthZ * 0.5); // -1 .. 1
      const zTaper = 0.28 + 0.72 * Math.pow(u, 0.65);
      const newZ = lz * zTaper - sweepBack * u * u;
      const newY = ly * (1 - 0.35 * u) + cupLift * u * u + 0.055 * v * v;
      pos.setXYZ(i, lx, newY, newZ);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const mainPalmGeo = buildCuppedPalmGeo(0.56, 0.46, 0.036, 0.34, 0.11);
  const browPalmGeo = buildCuppedPalmGeo(0.22, 0.17, 0.028, 0.08, -0.04);

  [-1, 1].forEach((s) => {
    const antlerSide = new THREE.Group();
    antlerSide.position.set(s * 0.11, 0.22, 0.42);
    if (s === -1) antlerSide.rotation.y = Math.PI; // Cleanly mirror without negative scale normals

    // Thick pedicle / beam curving out & slightly down before cupping up
    const beam = makeCurvedHorn(
      [[0, 0, 0], [0.14, 0.04, -0.02], [0.25, 0.11, -0.04]],
      0.048, 0.036, antlerMat, 10, 8
    );
    antlerSide.add(beam);

    // Main 3D cupped palm
    const palmGroup = new THREE.Group();
    palmGroup.position.set(0.23, 0.1, -0.04);
    palmGroup.rotation.x = 0.24;
    palmGroup.rotation.y = s === 1 ? -0.18 : 0.18;
    const palm = new THREE.Mesh(mainPalmGeo, antlerMat);
    palm.castShadow = true;
    palmGroup.add(palm);

    // 7 Curved 3D Tines growing seamlessly from the cupped outer rim
    const tineConfigs = [
      [0.47, 0.24, 0.17, 0.16, 0.14],
      [0.53, 0.29, 0.1, 0.17, 0.1],
      [0.55, 0.33, 0.02, 0.18, 0.06],
      [0.56, 0.34, -0.06, 0.17, 0.02],
      [0.54, 0.31, -0.14, 0.15, -0.02],
      [0.5, 0.27, -0.21, 0.13, -0.05],
      [0.43, 0.21, -0.26, 0.1, -0.08]
    ];
    tineConfigs.forEach(([rx, ry, rz, upH, fwdZ]) => {
      const tine = makeCurvedHorn(
        [
          [rx - 0.02, ry - 0.01, rz],
          [rx + 0.06, ry + upH * 0.55, rz + fwdZ * 0.4],
          [rx + 0.04, ry + upH, rz + fwdZ]
        ],
        0.022, 0.005, antlerMat, 8, 6
      );
      palmGroup.add(tine);
    });
    antlerSide.add(palmGroup);

    // Forward brow palm + 2 forward-curving brow tines
    const browGroup = new THREE.Group();
    browGroup.position.set(0.16, 0.07, 0.03);
    browGroup.rotation.y = s === 1 ? 1.32 : -1.32;
    browGroup.rotation.z = -0.06;
    const browPalm = new THREE.Mesh(browPalmGeo, antlerMat);
    browPalm.castShadow = true;
    const bt1 = makeCurvedHorn([[0.19, 0.07, 0.05], [0.28, 0.13, 0.08], [0.31, 0.21, 0.1]], 0.019, 0.004, antlerMat, 7, 6);
    const bt2 = makeCurvedHorn([[0.19, 0.07, -0.04], [0.27, 0.12, -0.05], [0.3, 0.19, -0.04]], 0.018, 0.004, antlerMat, 7, 6);
    browGroup.add(browPalm, bt1, bt2);
    antlerSide.add(browGroup);

    headPivot.add(antlerSide);

    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 4, 6), furMat);
    ear.rotation.z = -s * 0.85;
    ear.position.set(s * 0.18, 0.22, 0.34);
    headPivot.add(ear);
  });

  headPivot.add(neck, skull, muzzle, noseTip, bell);

  const legs = [
    addJointedLeg(g, -0.3, 1.28, 0.5, 1.28, 0.12, 0.07, furMat, hoofMat, legMat, false),
    addJointedLeg(g, 0.3, 1.28, 0.5, 1.28, 0.12, 0.07, furMat, hoofMat, legMat, false),
    addJointedLeg(g, -0.28, 1.28, -0.66, 1.28, 0.12, 0.07, furMat, hoofMat, legMat, true),
    addJointedLeg(g, 0.28, 1.28, -0.66, 1.28, 0.12, 0.07, furMat, hoofMat, legMat, true)
  ];

  g.add(torso, shoulder, headPivot);
  return { root: g, legs, headPivot, wings: [], tail: null };
}

function buildBearMesh() {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ map: getTexture('bearFur'), roughness: 0.88 });
  const muzzleMat = new THREE.MeshStandardMaterial({ color: 0x8f6f4d, roughness: 0.8 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0x4d3a2c, roughness: 0.85 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.45 });

  // Heavy muscular bear torso with slight shoulder hump
  const torso = makeLatheTorso(
    [[-0.88, 0.02], [-0.72, 0.46], [-0.35, 0.56], [0.1, 0.52], [0.48, 0.55], [0.78, 0.42], [0.88, 0.02]],
    furMat, 0.94, 1.0, 16
  );
  torso.position.set(0, 0.9, -0.05);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 10), furMat);
  hump.scale.set(0.9, 0.9, 0.95);
  hump.position.set(0, 1.08, 0.36);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.98, 0.72);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), furMat);
  head.scale.set(1.04, 0.96, 1.02);
  head.position.set(0, 0.02, 0.18);
  head.castShadow = true;

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.165, 0.28, 10), muzzleMat);
  snout.rotation.x = Math.PI / 2 + 0.08;
  snout.scale.set(1.05, 1, 0.86);
  snout.position.set(0, -0.06, 0.44);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), clawMat);
  nose.scale.set(1.15, 0.85, 0.9);
  nose.position.set(0, -0.02, 0.58);

  addAnimalEyes(headPivot, 0.145, 0.075, 0.4, 0.028, 0x1a1008);

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), furMat);
    ear.scale.set(0.85, 1, 0.55);
    ear.position.set(s * 0.21, 0.25, 0.14);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), innerEarMat);
    inner.scale.set(0.8, 0.9, 0.4);
    inner.position.set(s * 0.21, 0.25, 0.175);
    headPivot.add(ear, inner);
  });
  headPivot.add(head, snout, nose);

  const legs = [
    addJointedLeg(g, -0.34, 0.74, 0.44, 0.74, 0.17, 0.11, furMat, clawMat, furMat, false, true),
    addJointedLeg(g, 0.34, 0.74, 0.44, 0.74, 0.17, 0.11, furMat, clawMat, furMat, false, true),
    addJointedLeg(g, -0.34, 0.74, -0.5, 0.74, 0.17, 0.11, furMat, clawMat, furMat, true, true),
    addJointedLeg(g, 0.34, 0.74, -0.5, 0.74, 0.17, 0.11, furMat, clawMat, furMat, true, true)
  ];

  // Add subtle claws on each bear paw
  legs.forEach((lp) => {
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 5), hornMatOrIvory);
      claw.rotation.x = Math.PI / 2 + 0.3;
      claw.position.set(c * 0.042, -0.71, 0.16);
      lp.add(claw);
    }
  });

  g.add(torso, hump, headPivot);
  return { root: g, legs, headPivot, wings: [], tail: null };
}
const hornMatOrIvory = new THREE.MeshStandardMaterial({ color: 0xc9bfa8, roughness: 0.5 });

function buildWildebeestMesh() {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ map: getTexture('wildebeestFur'), roughness: 0.86 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x211d1a, roughness: 0.9 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x3b342d, roughness: 0.46 });

  // Sloped wildebeest torso (taller at shoulders, leaner hips)
  const torso = makeLatheTorso(
    [[-0.86, 0.02], [-0.72, 0.32], [-0.3, 0.39], [0.2, 0.44], [0.65, 0.46], [0.85, 0.28], [0.9, 0.02]],
    furMat, 0.82, 1.06, 16
  );
  torso.rotation.x = Math.PI / 2 - 0.12;
  torso.position.set(0, 1.08, -0.05);

  // Flowing layered dorsal mane tufts (instead of a box)
  for (let i = 0; i < 6; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 7), darkMat);
    tuft.position.set(0, 1.46 - i * 0.03, 0.65 - i * 0.12);
    tuft.rotation.x = -0.35;
    g.add(tuft);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.2, 0.78);
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.34, 8, 10), darkMat);
  head.rotation.x = Math.PI / 2 + 0.52;
  head.scale.set(0.9, 1, 1.05);
  head.position.set(0, -0.06, 0.24);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), darkMat);
  muzzle.scale.set(1.12, 0.85, 1.15);
  muzzle.position.set(0, -0.22, 0.42);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.32, 7), darkMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.28, 0.18);

  addAnimalEyes(headPivot, 0.13, 0.04, 0.28, 0.026, 0x2a1b0e);

  [-1, 1].forEach((s) => {
    const horn = makeCurvedHorn(
      [[s * 0.1, 0.12, 0.16], [s * 0.28, 0.1, 0.18], [s * 0.36, 0.2, 0.2], [s * 0.24, 0.34, 0.22]],
      0.044, 0.01, hornMat
    );
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.14, 4, 6), furMat);
    ear.rotation.z = -s * 0.95;
    ear.position.set(s * 0.18, 0.06, 0.12);
    headPivot.add(horn, ear);
  });
  headPivot.add(head, muzzle, beard);

  const legs = [
    addJointedLeg(g, -0.25, 0.96, 0.44, 0.96, 0.095, 0.06, furMat, darkMat, furMat, false),
    addJointedLeg(g, 0.25, 0.96, 0.44, 0.96, 0.095, 0.06, furMat, darkMat, furMat, false),
    addJointedLeg(g, -0.23, 0.88, -0.56, 0.88, 0.095, 0.06, furMat, darkMat, furMat, true),
    addJointedLeg(g, 0.23, 0.88, -0.56, 0.88, 0.095, 0.06, furMat, darkMat, furMat, true)
  ];

  const tail = makeCurvedTube([[0, 1.0, -0.82], [0, 0.78, -0.94], [0, 0.52, -0.98]], 0.028, 0.015, darkMat);

  g.add(torso, headPivot, tail);
  return { root: g, legs, headPivot, wings: [], tail };
}

function buildBuffaloMesh() {
  const g = new THREE.Group();
  const hideMat = new THREE.MeshStandardMaterial({ map: getTexture('buffaloHide'), roughness: 0.8 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.42 });

  const torso = makeLatheTorso(
    [[-0.98, 0.02], [-0.82, 0.42], [-0.35, 0.52], [0.25, 0.56], [0.72, 0.54], [0.95, 0.34], [1.0, 0.02]],
    hideMat, 0.92, 1.05, 16
  );
  torso.position.set(0, 1.16, -0.05);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.18, 0.88);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), hideMat);
  head.scale.set(0.95, 0.92, 1.24);
  head.position.set(0, -0.04, 0.24);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), hornMat);
  snout.scale.set(1.1, 0.82, 1.05);
  snout.position.set(0, -0.1, 0.52);

  // Sculpted rounded horn boss (no box!)
  [-1, 1].forEach((s) => {
    const bossLobe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), hornMat);
    bossLobe.scale.set(1.35, 0.72, 0.92);
    bossLobe.position.set(s * 0.13, 0.2, 0.22);

    const horn = makeCurvedHorn(
      [[s * 0.18, 0.2, 0.22], [s * 0.44, 0.12, 0.22], [s * 0.56, 0.24, 0.26], [s * 0.46, 0.44, 0.3]],
      0.085, 0.015, hornMat
    );
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 5, 8), hideMat);
    ear.scale.set(0.5, 1, 1.1);
    ear.rotation.z = s * 1.15;
    ear.position.set(s * 0.3, 0.02, 0.14);
    headPivot.add(bossLobe, horn, ear);
  });

  addAnimalEyes(headPivot, 0.2, 0.02, 0.38, 0.032, 0x24160c);
  headPivot.add(head, snout);

  const legs = [
    addJointedLeg(g, -0.34, 0.9, 0.5, 0.9, 0.15, 0.095, hideMat, hornMat, hideMat, false),
    addJointedLeg(g, 0.34, 0.9, 0.5, 0.9, 0.15, 0.095, hideMat, hornMat, hideMat, false),
    addJointedLeg(g, -0.34, 0.9, -0.62, 0.9, 0.15, 0.095, hideMat, hornMat, hideMat, true),
    addJointedLeg(g, 0.34, 0.9, -0.62, 0.9, 0.15, 0.095, hideMat, hornMat, hideMat, true)
  ];

  const tail = makeCurvedTube([[0, 1.18, -0.96], [0, 0.9, -1.08], [0, 0.62, -1.1]], 0.032, 0.018, hideMat);

  g.add(torso, headPivot, tail);
  return { root: g, legs, headPivot, wings: [], tail };
}

function buildBigCatMesh(isTiger) {
  const g = new THREE.Group();
  const bodyCoatMat = new THREE.MeshStandardMaterial({
    map: getTexture(isTiger ? 'tigerStripes' : 'lionFur'),
    roughness: 0.78
  });
  const solidCoatMat = new THREE.MeshStandardMaterial({
    map: getTexture(isTiger ? 'tigerFur' : 'lionFur'),
    roughness: 0.78
  });
  const bellyMat = new THREE.MeshStandardMaterial({ color: isTiger ? 0xf7f2eb : 0xebd6af, roughness: 0.82 });
  const maneBaseMat = new THREE.MeshStandardMaterial({ color: 0x3f220b, roughness: 0.94 });
  const maneRuffMat = new THREE.MeshStandardMaterial({ color: 0x6b3d17, roughness: 0.92 });
  const maneDarkMat = new THREE.MeshStandardMaterial({ color: 0x261306, roughness: 0.95 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x181310, roughness: 0.88 });
  const noseMat = new THREE.MeshStandardMaterial({ color: isTiger ? 0xc46b64 : 0x2a1d19, roughness: 0.45 });

  // Sleek muscular feline torso (deep ribcage, tucked waist, muscular hips)
  const torso = makeLatheTorso(
    [[-0.86, 0.02], [-0.76, 0.24], [-0.58, 0.31], [-0.25, 0.3], [0.2, 0.34], [0.58, 0.37], [0.76, 0.26], [0.85, 0.02]],
    bodyCoatMat, 0.86, 1.04, 16
  );
  torso.position.set(0, 0.84, -0.05);

  // Muscular neck connecting chest to head seamlessly
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.34, 12), solidCoatMat);
  neck.rotation.x = Math.PI / 2 - 0.35;
  neck.position.set(0, 0.89, 0.62);
  neck.castShadow = true;
  g.add(neck);

  // Muscular shoulder & haunch masses
  [-1, 1].forEach((s) => {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), solidCoatMat);
    shoulder.scale.set(0.7, 1.12, 1.1);
    shoulder.position.set(s * 0.14, 0.84, 0.42);
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), solidCoatMat);
    haunch.scale.set(0.7, 1.08, 1.15);
    haunch.position.set(s * 0.14, 0.83, -0.46);
    g.add(shoulder, haunch);
  });

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), isTiger ? bellyMat : maneBaseMat);
  chest.scale.set(0.88, 1.02, 1.0);
  chest.position.set(0, 0.74, 0.41);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.94, 0.72);

  if (!isTiger) {
    // Swept-back, layered realistic Lion mane (collar + chest bib + face ruff + dorsal crest)
    const neckManePts = [
      [-0.28, 0.05], [-0.15, 0.38], [0.02, 0.4], [0.16, 0.34], [0.24, 0.22]
    ].map(([z, r]) => new THREE.Vector2(r, z));
    const neckMane = new THREE.Mesh(new THREE.LatheGeometry(neckManePts, 14), maneBaseMat);
    neckMane.rotation.x = Math.PI / 2 - 0.18;
    neckMane.scale.set(0.88, 1, 1.06);
    neckMane.position.set(0, 0.0, -0.02);
    neckMane.castShadow = true;
    headPivot.add(neckMane);

    // Swept-back shaggy locks around face & shoulders (angled backward along -Z, not radial spikes)
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const isTopOrBottom = Math.abs(Math.sin(ang)) > 0.65;
      const lock = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.085, 0.22, 5, 8),
        i % 3 === 0 ? maneDarkMat : isTopOrBottom ? maneBaseMat : maneRuffMat
      );
      lock.position.set(Math.cos(ang) * 0.24, Math.sin(ang) * 0.27 + 0.01, 0.02);
      lock.rotation.x = Math.PI / 2 - Math.sin(ang) * 0.28;
      lock.rotation.y = Math.cos(ang) * 0.32;
      lock.castShadow = true;
      headPivot.add(lock);
    }

    // Dark dorsal mane crest sweeping over the shoulders
    const crest = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 6, 8), maneDarkMat);
    crest.rotation.x = Math.PI / 2 + 0.28;
    crest.position.set(0, 0.22, -0.18);
    headPivot.add(crest);
  } else {
    // White tiger cheek ruffs
    [-1, 1].forEach((s) => {
      const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bellyMat);
      ruff.scale.set(0.95, 0.72, 1.05);
      ruff.position.set(s * 0.18, -0.045, 0.23);
      headPivot.add(ruff);
    });
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), solidCoatMat);
  head.scale.set(1.06, 0.94, 1.04);
  head.position.set(0, 0.02, 0.22);
  head.castShadow = true;

  // Sculpted feline muzzle & chin
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bellyMat);
  snout.scale.set(1.1, 0.78, 1.25);
  snout.position.set(0, -0.055, 0.41);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), bellyMat);
  chin.scale.set(1.0, 0.65, 1.0);
  chin.position.set(0, -0.125, 0.39);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 6), noseMat);
  nose.scale.set(1.18, 0.78, 0.8);
  nose.position.set(0, -0.015, 0.545);

  addAnimalEyes(headPivot, 0.115, 0.075, 0.43, 0.031, 0x2b1808);

  if (isTiger) {
    // Sculpted tiger forehead & cheek stripes sitting cleanly on head surface
    for (let f = 0; f < 3; f++) {
      const fStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.11, 4, 6), stripeMat);
      fStripe.rotation.z = Math.PI / 2;
      fStripe.position.set(0, 0.165 + f * 0.034, 0.405 - f * 0.042);
      headPivot.add(fStripe);
    }
    [-1, 1].forEach((s) => {
      for (let c = 0; c < 2; c++) {
        const cStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.09, 4, 6), stripeMat);
        cStripe.rotation.z = s * 0.52;
        cStripe.rotation.y = s * 0.35;
        cStripe.position.set(s * 0.215, 0.025 - c * 0.045, 0.34 - c * 0.03);
        headPivot.add(cStripe);
      }
    });
  }

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), isTiger ? stripeMat : solidCoatMat);
    ear.scale.set(0.9, 1, 0.52);
    ear.position.set(s * 0.175, 0.205, 0.16);
    if (isTiger) {
      // Iconic white spot on back of tiger ear
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), bellyMat);
      spot.scale.set(0.9, 0.9, 0.4);
      spot.position.set(s * 0.175, 0.21, 0.13);
      headPivot.add(spot);
    }
    headPivot.add(ear);
  });
  headPivot.add(head, snout, chin, nose);

  const legs = [
    addJointedLeg(g, -0.24, 0.74, 0.42, 0.74, 0.135, 0.078, solidCoatMat, bellyMat, solidCoatMat, false, true),
    addJointedLeg(g, 0.24, 0.74, 0.42, 0.74, 0.135, 0.078, solidCoatMat, bellyMat, solidCoatMat, false, true),
    addJointedLeg(g, -0.24, 0.74, -0.5, 0.74, 0.135, 0.078, solidCoatMat, bellyMat, solidCoatMat, true, true),
    addJointedLeg(g, 0.24, 0.74, -0.5, 0.74, 0.135, 0.078, solidCoatMat, bellyMat, solidCoatMat, true, true)
  ];

  if (isTiger) {
    // Subtle dark outer bands on upper tiger legs
    legs.forEach((lp, idx) => {
      const s = idx % 2 === 0 ? -1 : 1;
      for (let b = 0; b < 3; b++) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.092 - b * 0.01, 0.01, 5, 10, Math.PI * 0.8), stripeMat);
        band.rotation.x = Math.PI / 2;
        band.rotation.z = s === 1 ? -Math.PI * 0.4 : Math.PI * 0.6;
        band.position.set(0, -0.1 - b * 0.09, 0);
        lp.add(band);
      }
    });
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.85, -0.74);
  const tailCurve = makeCurvedTube([[0, 0, 0], [0, -0.22, -0.32], [0, -0.3, -0.68], [0, -0.18, -0.86]], 0.036, 0.024, solidCoatMat);
  tailPivot.add(tailCurve);
  if (isTiger) {
    // Dark tail rings + black tip
    [
      [0, -0.14, -0.2], [0, -0.24, -0.36], [0, -0.29, -0.52], [0, -0.27, -0.68], [0, -0.21, -0.8]
    ].forEach(([tx, ty, tz]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.01, 6, 10), stripeMat);
      ring.position.set(tx, ty, tz);
      tailPivot.add(ring);
    });
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), stripeMat);
    tip.position.set(0, -0.18, -0.86);
    tailPivot.add(tip);
  } else {
    const tipTuft = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), maneDarkMat);
    tipTuft.scale.set(0.85, 0.85, 1.4);
    tipTuft.position.set(0, -0.18, -0.88);
    tailPivot.add(tipTuft);
  }

  g.add(torso, chest, headPivot, tailPivot);
  return { root: g, legs, headPivot, wings: [], tail: tailPivot };
}

function buildCrocMesh() {
  const g = new THREE.Group();
  const scaleMat = new THREE.MeshStandardMaterial({ map: getTexture('crocScales'), roughness: 0.62 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0x9aa672, roughness: 0.72 });
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x233018, roughness: 0.75 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xf7f5eb, roughness: 0.32 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xe8c72a, roughness: 0.2 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });

  // Sculpted low-slung tapered crocodilian body
  const body = makeLatheTorso(
    [[-0.95, 0.02], [-0.75, 0.28], [-0.25, 0.36], [0.25, 0.38], [0.68, 0.32], [0.9, 0.2], [0.95, 0.02]],
    scaleMat, 1.24, 0.56, 16
  );
  body.position.set(0, 0.24, 0);

  const belly = makeLatheTorso(
    [[-0.85, 0.02], [-0.6, 0.24], [0, 0.32], [0.6, 0.26], [0.82, 0.02]],
    bellyMat, 1.12, 0.38, 12
  );
  belly.position.set(0, 0.14, 0);

  // Twin armored dorsal osteoderm scute rows
  for (let i = 0; i < 8; i++) {
    [-0.12, 0.12].forEach((rx) => {
      const scute = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.1, 5), ridgeMat);
      scute.scale.set(0.8, 1, 1.35);
      scute.position.set(rx, 0.4, 0.68 - i * 0.21);
      g.add(scute);
    });
  }

  // Sculpted Skull + Tapered Toothed Jaws
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.24, 0.88);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), scaleMat);
  skull.scale.set(1.1, 0.52, 1.15);
  skull.position.set(0, 0.03, 0.18);

  const upperJaw = makeLatheTorso(
    [[0.0, 0.21], [0.35, 0.15], [0.68, 0.11], [0.85, 0.075], [0.92, 0.02]],
    scaleMat, 1.1, 0.42, 12
  );
  upperJaw.position.set(0, 0.02, 0.24);

  const lowerJaw = makeLatheTorso(
    [[0.0, 0.19], [0.35, 0.14], [0.68, 0.1], [0.84, 0.065], [0.9, 0.02]],
    bellyMat, 1.05, 0.32, 12
  );
  lowerJaw.position.set(0, -0.055, 0.24);

  for (let i = 0; i < 6; i++) {
    [-1, 1].forEach((s) => {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.055, 5), toothMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(s * (0.14 - i * 0.013), -0.03, 0.42 + i * 0.12);
      headPivot.add(tooth);
    });
  }
  [-1, 1].forEach((s) => {
    const ridge = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), scaleMat);
    ridge.position.set(s * 0.14, 0.12, 0.24);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), eyeMat);
    eye.position.set(s * 0.15, 0.13, 0.26);
    const slit = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), pupilMat);
    slit.scale.set(0.35, 1.0, 0.6);
    slit.position.set(s * 0.16, 0.13, 0.295);
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), ridgeMat);
    nostril.position.set(s * 0.045, 0.07, 1.04);
    headPivot.add(ridge, eye, slit, nostril);
  });
  headPivot.add(skull, upperJaw, lowerJaw);

  // Tapered Segmented Tail with Dorsal Crest
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.22, -0.84);
  const tailBody = makeLatheTorso(
    [[-1.8, 0.01], [-1.3, 0.08], [-0.7, 0.16], [0.0, 0.26]],
    scaleMat, 1.0, 0.68, 12
  );
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 5), ridgeMat);
    fin.scale.set(0.45, 1, 1.5);
    fin.position.set(0, 0.15 - i * 0.015, -0.2 - i * 0.24);
    tailPivot.add(fin);
  }
  tailPivot.add(tailBody);

  // Splayed 2-Segment Crocodile Limbs
  const legs = [];
  [
    [-0.36, 0.2, 0.54],
    [0.36, 0.2, 0.54],
    [-0.36, 0.2, -0.52],
    [0.36, 0.2, -0.52]
  ].forEach(([lx, ly, lz]) => {
    const s = Math.sign(lx);
    const lp = new THREE.Group();
    lp.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.16, 6, 8), scaleMat);
    upper.rotation.z = s * 1.15;
    upper.position.set(s * 0.12, -0.02, 0);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.16, 8), scaleMat);
    fore.position.set(s * 0.23, -0.1, 0.03);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), ridgeMat);
    foot.scale.set(1.25, 0.35, 1.45);
    foot.position.set(s * 0.24, -0.17, 0.06);
    lp.add(upper, fore, foot);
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
    roughness: 0.76
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: isGoose ? 0x4f3e2e : 0x47382b,
    roughness: 0.8
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: isGoose ? 0x1b1b1d : 0x15683b,
    roughness: 0.52
  });
  const billMat = new THREE.MeshStandardMaterial({
    color: isGoose ? 0x1e1e1e : 0xf0aa24,
    roughness: 0.42
  });

  // Teardrop feathered bird body
  const body = makeLatheTorso(
    [[-0.36 * s, 0.01], [-0.26 * s, 0.11 * s], [-0.08 * s, 0.2 * s], [0.12 * s, 0.22 * s], [0.28 * s, 0.14 * s], [0.34 * s, 0.01]],
    bodyMat, 0.86, 0.78, 14
  );

  // Fanned tail feathers
  const tailFeather = new THREE.Mesh(new THREE.ConeGeometry(0.11 * s, 0.26 * s, 7), wingMat);
  tailFeather.scale.set(1.25, 1, 0.35);
  tailFeather.rotation.x = -Math.PI / 2 - 0.16;
  tailFeather.position.set(0, 0.04 * s, -0.34 * s);

  // Curved S-neck
  const neck = makeCurvedTube(
    [[0, 0.05 * s, 0.22 * s], [0, (isGoose ? 0.22 : 0.14) * s, 0.3 * s], [0, (isGoose ? 0.38 : 0.22) * s, 0.38 * s]],
    0.072 * s, 0.048 * s, headMat
  );

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.098 * s, 12, 10), headMat);
  head.scale.set(0.92, 0.92, 1.18);
  head.position.set(0, (isGoose ? 0.41 : 0.24) * s, 0.41 * s);

  addAnimalEyes(g, 0.072 * s, (isGoose ? 0.43 : 0.26) * s, 0.44 * s, 0.018 * s, 0x14100c);

  if (isGoose) {
    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.088 * s, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.8 })
    );
    cheek.scale.set(1.12, 0.62, 0.72);
    cheek.position.set(0, 0.37 * s, 0.39 * s);
    g.add(cheek);
  } else {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.062 * s, 0.014 * s, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.8 })
    );
    ring.rotation.x = Math.PI / 2 + 0.35;
    ring.position.set(0, 0.14 * s, 0.29 * s);
    g.add(ring);
  }

  const bill = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * s, 0.046 * s, 0.15 * s, 10), billMat);
  bill.rotation.x = Math.PI / 2;
  bill.scale.set(1.15, 1, 0.48);
  bill.position.set(0, (isGoose ? 0.39 : 0.22) * s, 0.54 * s);

  // Swept-back ExtrudeGeometry Feathered Wings (no flat boxes!)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.1 * s);
  wingShape.bezierCurveTo(0.22 * s, 0.13 * s, 0.42 * s, 0.06 * s, 0.62 * s, -0.14 * s);
  wingShape.bezierCurveTo(0.42 * s, -0.16 * s, 0.2 * s, -0.14 * s, 0, -0.12 * s);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.022 * s,
    bevelEnabled: true,
    bevelThickness: 0.008 * s,
    bevelSize: 0.008 * s,
    bevelSegments: 2
  });

  const wings = [];
  [-1, 1].forEach((side) => {
    const wp = new THREE.Group();
    wp.position.set(side * 0.12 * s, 0.07 * s, 0.03 * s);
    const wingMesh = new THREE.Mesh(wingGeo, side === 1 ? bodyMat : wingMat);
    wingMesh.rotation.x = -Math.PI / 2;
    wingMesh.scale.set(side, 1, 1);
    wingMesh.castShadow = true;
    wp.add(wingMesh);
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

export function buildAnimalMesh(species) {
  if (species === 'bison') return buildBisonMesh();
  if (species === 'moose') return buildMooseMesh();
  if (species === 'bear') return buildBearMesh();
  if (species === 'wildebeest') return buildWildebeestMesh();
  if (species === 'buffalo') return buildBuffaloMesh();
  if (species === 'lion') return buildBigCatMesh(false);
  if (species === 'tiger') return buildBigCatMesh(true);
  if (species === 'croc') return buildCrocMesh();
  return buildBirdMesh(species === 'goose');
}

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
    const built = buildAnimalMesh(species);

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
