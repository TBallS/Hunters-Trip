import * as THREE from 'three';
import { computeWeaponStats } from './mods.js';
import { getTexture } from './textures.js';
import { sound } from './audio.js';

const finishTexCache = {};

function getFinishTexture(style) {
  if (finishTexCache[style]) return finishTexCache[style];
  if (style === 'classic' || style === 'gold') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (style === 'woodland') {
    ctx.fillStyle = '#3f5f2f';
    ctx.fillRect(0, 0, 256, 256);
    const cols = ['#253b1b', '#6b4c2d', '#7b8a42'];
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.ellipse((i * 59) % 256, (i * 83) % 256, 28 + (i % 18), 14 + (i % 12), i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'swamp') {
    ctx.fillStyle = '#3b4d2b';
    ctx.fillRect(0, 0, 256, 256);
    const cols = ['#222e19', '#616e3a', '#4f442a'];
    for (let i = 0; i < 56; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect((i * 41) % 240, (i * 67) % 240, 8 + (i % 6), 44 + (i % 24));
    }
  } else if (style === 'arctic') {
    ctx.fillStyle = '#e7edf2';
    ctx.fillRect(0, 0, 256, 256);
    const cols = ['#b8c6d1', '#7f8c96', '#ffffff'];
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.moveTo((i * 53) % 256, (i * 71) % 256);
      ctx.lineTo(((i * 53) + 46) % 256, ((i * 71) + 18) % 256);
      ctx.lineTo(((i * 53) + 12) % 256, ((i * 71) + 45) % 256);
      ctx.fill();
    }
  } else if (style === 'rainbow') {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#ff3b5c');
    grad.addColorStop(0.2, '#ffa62b');
    grad.addColorStop(0.4, '#ffe64d');
    grad.addColorStop(0.6, '#38d977');
    grad.addColorStop(0.8, '#389cff');
    grad.addColorStop(1, '#c44dff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (let i = 0; i < 36; i++) {
      ctx.fillRect((i * 61) % 250, (i * 97) % 250, 4, 4);
    }
  } else if (style === 'ducky') {
    ctx.fillStyle = '#48a9e6';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 24; y < 256; y += 52) {
      for (let x = 24; x < 256; x += 52) {
        ctx.fillStyle = '#ffe033';
        ctx.beginPath();
        ctx.arc(x, y + 6, 11, 0, Math.PI * 2);
        ctx.arc(x + 7, y - 5, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff7b00';
        ctx.fillRect(x + 12, y - 6, 6, 4);
      }
    }
  } else if (style === 'pixel') {
    const cols = ['#4f8c35', '#3b6b27', '#82b548', '#6b5134', '#9e825a'];
    const size = 16;
    for (let y = 0; y < 256; y += size) {
      for (let x = 0; x < 256; x += size) {
        const idx = ((x * 7 + y * 13) >> 4) % cols.length;
        ctx.fillStyle = cols[Math.abs(idx)];
        ctx.fillRect(x, y, size, size);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  finishTexCache[style] = tex;
  return tex;
}

function getFinishMaterials(style) {
  if (style === 'gold') {
    return {
      stockMat: new THREE.MeshStandardMaterial({ color: 0xf4c430, metalness: 0.9, roughness: 0.18 }),
      metalMat: new THREE.MeshStandardMaterial({ color: 0xd9a11e, metalness: 0.92, roughness: 0.2 })
    };
  }
  const tex = getFinishTexture(style);
  if (tex) {
    return {
      stockMat: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 }),
      metalMat: new THREE.MeshStandardMaterial({
        color: style === 'rainbow' || style === 'ducky' ? 0xffffff : 0x3a4046,
        map: style === 'rainbow' || style === 'ducky' ? tex : getTexture('gunmetal'),
        metalness: 0.55,
        roughness: 0.35
      })
    };
  }
  return {
    stockMat: new THREE.MeshStandardMaterial({ map: getTexture('walnutWood'), roughness: 0.55 }),
    metalMat: new THREE.MeshStandardMaterial({ map: getTexture('gunmetal'), metalness: 0.72, roughness: 0.32 })
  };
}

export function buildWeaponMesh(weaponKey, loadoutForWeapon) {
  const stats = computeWeaponStats(weaponKey, loadoutForWeapon);
  const fx = stats.fx;
  const { stockMat, metalMat } = getFinishMaterials(fx.finishStyle);
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b1e22, metalness: 0.45, roughness: 0.45 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc8d0d6, metalness: 0.88, roughness: 0.22 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdba93b, metalness: 0.82, roughness: 0.25 });

  const root = new THREE.Group();
  const refs = {
    googlyPupils: [],
    discoBall: null,
    springGroup: null,
    charmPivot: null,
    laserLens: null,
    muzzleLocalPos: new THREE.Vector3(0, 0.04, -0.78)
  };

  const isShotgun = weaponKey === 'shotgun';
  const barrelLen = (isShotgun ? 0.58 : 0.64) + (fx.longBarrel ? 0.24 : 0);
  const barrelRadius = fx.heavyBarrel ? 0.023 : isShotgun ? 0.02 : 0.0155;

  // 1. Realistic Contoured ExtrudeGeometry Stock (or Boing Spring Stock!)
  if (fx.springStock) {
    const springGroup = new THREE.Group();
    springGroup.position.set(0, -0.02, 0.14);
    for (let i = 0; i < 6; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 16), brassMat);
      coil.position.set(0, -0.02 * (i * 0.2), i * 0.042);
      springGroup.add(coil);
    }
    const buttPad = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.025), darkMat);
    buttPad.position.set(0, -0.02, 0.27);
    springGroup.add(buttPad);
    root.add(springGroup);
    refs.springGroup = springGroup;
  } else {
    const useStockMat = fx.carbon ? darkMat : stockMat;
    const stockShape = new THREE.Shape();
    // Side profile (x = Z backward from receiver, y = height)
    stockShape.moveTo(-0.04, 0.018);
    stockShape.lineTo(0.06, 0.015);
    stockShape.quadraticCurveTo(0.11, 0.028, 0.16, 0.032); // Monte Carlo comb rise
    stockShape.lineTo(0.39, 0.014); // Top of buttstock
    stockShape.quadraticCurveTo(0.415, -0.04, 0.395, -0.105); // Curved buttplate
    stockShape.lineTo(0.175, -0.052); // Lower toe to wrist
    stockShape.quadraticCurveTo(0.145, -0.045, 0.125, -0.095); // Pistol grip back
    stockShape.lineTo(0.085, -0.098); // Pistol grip bottom
    stockShape.quadraticCurveTo(0.075, -0.045, 0.045, -0.025); // Grip front to receiver
    stockShape.lineTo(-0.04, -0.02);
    stockShape.closePath();

    const stockGeo = new THREE.ExtrudeGeometry(stockShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.008,
      bevelSegments: 3
    });
    stockGeo.translate(0, 0, -0.014);
    const stockMesh = new THREE.Mesh(stockGeo, useStockMat);
    stockMesh.rotation.y = -Math.PI / 2;
    root.add(stockMesh);

    const buttPad = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.115, 0.018), darkMat);
    buttPad.position.set(0, -0.046, 0.405);
    buttPad.rotation.x = 0.08;
    root.add(buttPad);
  }

  // 2. Sculpted Receiver, Picatinny Rail, Ejection Port & Curved Trigger
  const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.25, 12), metalMat);
  receiver.rotation.x = Math.PI / 2;
  receiver.scale.set(0.92, 1, 1.15);
  receiver.position.set(0, 0.018, -0.02);
  const lowerReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.036, 0.23), metalMat);
  lowerReceiver.position.set(0, 0.004, -0.02);

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.01, 0.21), darkMat);
  topRail.position.set(0, 0.052, -0.02);
  for (let i = 0; i < 8; i++) {
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.005, 0.01), darkMat);
    notch.position.set(0, 0.058, 0.06 - i * 0.022);
    root.add(notch);
  }

  const ejectPort = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.02, 0.085), chromeMat);
  ejectPort.position.set(0.022, 0.024, -0.02);
  const trigGuard = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.004, 7, 14), darkMat);
  trigGuard.rotation.y = Math.PI / 2;
  trigGuard.position.set(0, -0.028, 0.03);
  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.022, 0.007), chromeMat);
  trigger.position.set(0, -0.024, 0.032);
  trigger.rotation.x = 0.28;
  root.add(receiver, lowerReceiver, topRail, ejectPort, trigGuard, trigger);

  if (!isShotgun) {
    const boltBody = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.095, 12), chromeMat);
    boltBody.rotation.x = Math.PI / 2;
    boltBody.position.set(0.017, 0.028, 0.0);
    const boltStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.048, 8), chromeMat);
    boltStem.rotation.z = Math.PI / 2;
    boltStem.position.set(0.038, 0.026, 0.032);
    const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 12, 10), darkMat);
    boltKnob.position.set(0.064, 0.019, 0.032);
    root.add(boltBody, boltStem, boltKnob);
  }

  // 3. Realistic Contoured Forend / Ribbed Shotgun Pump
  const forendMat = fx.carbon ? darkMat : stockMat;
  if (isShotgun) {
    const pump = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.19, 8, 12), forendMat);
    pump.rotation.x = Math.PI / 2;
    pump.position.set(0, -0.006, -0.29);
    root.add(pump);
    for (let r = 0; r < 6; r++) {
      const groove = new THREE.Mesh(new THREE.TorusGeometry(0.0258, 0.003, 6, 14), darkMat);
      groove.position.set(0, -0.006, -0.22 - r * 0.027);
      root.add(groove);
    }
    [-0.018, 0.018].forEach((bx) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.14, 6), chromeMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(bx, 0.002, -0.17);
      root.add(bar);
    });
  } else {
    const forend = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.3, 8, 12), forendMat);
    forend.rotation.x = Math.PI / 2;
    forend.scale.set(0.92, 1, 0.78);
    forend.position.set(0, -0.003, -0.27);
    const forendTip = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 8), darkMat);
    forendTip.scale.set(0.92, 0.78, 1.2);
    forendTip.position.set(0, -0.003, -0.43);
    root.add(forend, forendTip);
  }

  // 4. Stepped Tapered Barrel (+ Ventilated Rib on Shotgun)
  const barrelZ = -0.14 - barrelLen / 2;
  const barrelChamber = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius * 1.28, barrelRadius * 1.35, 0.12, 16),
    metalMat
  );
  barrelChamber.rotation.x = Math.PI / 2;
  barrelChamber.position.set(0, 0.036, -0.2);
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius, barrelRadius * 1.18, barrelLen, 16),
    metalMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.036, barrelZ);
  root.add(barrelChamber, barrel);

  const muzzleZ = -0.14 - barrelLen;
  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius * 0.65, barrelRadius * 0.65, 0.012, 12),
    darkMat
  );
  crown.rotation.x = Math.PI / 2;
  crown.position.set(0, 0.036, muzzleZ);
  root.add(crown);

  if (isShotgun) {
    const ventRib = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.007, barrelLen - 0.04), darkMat);
    ventRib.position.set(0, 0.055, barrelZ);
    root.add(ventRib);

    const magTubeLen =
      loadoutForWeapon.magazine === 'mag_ext' || loadoutForWeapon.magazine === 'mag_drum'
        ? barrelLen * 0.94
        : barrelLen * 0.72;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, magTubeLen, 12), darkMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.004, -0.14 - magTubeLen / 2);
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.046, 0.016), metalMat);
    clamp.position.set(0, 0.02, -0.14 - magTubeLen + 0.03);
    root.add(tube, clamp);
  }

  refs.muzzleLocalPos.set(0, 0.036, muzzleZ - 0.06);

  // 5. OPTIC MODS
  const opticId = loadoutForWeapon.optic;
  if (opticId === 'optic_iron') {
    const rear = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.014), darkMat);
    rear.position.set(0, 0.062, 0.06);
    const front = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.022, 0.012),
      new THREE.MeshBasicMaterial({ color: 0xff6229 })
    );
    front.position.set(0, 0.062, muzzleZ + 0.04);
    root.add(rear, front);
  } else if (opticId === 'optic_reddot') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.042, 0.07), darkMat);
    frame.position.set(0, 0.072, -0.02);
    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.03, 0.01),
      new THREE.MeshBasicMaterial({ color: 0x80d4ff, transparent: true, opacity: 0.35 })
    );
    lens.position.set(0, 0.076, -0.05);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.005, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xff2626 })
    );
    dot.position.set(0, 0.076, -0.03);
    root.add(frame, lens, dot);
  } else if (opticId === 'optic_4x' || opticId === 'optic_8x') {
    const isLong = opticId === 'optic_8x';
    const scopeTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, isLong ? 0.32 : 0.22, 8),
      darkMat
    );
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.086, -0.03);
    const frontBell = new THREE.Mesh(
      new THREE.CylinderGeometry(isLong ? 0.034 : 0.026, 0.02, 0.07, 8),
      darkMat
    );
    frontBell.rotation.x = Math.PI / 2;
    frontBell.position.set(0, 0.086, isLong ? -0.19 : -0.14);
    const ring1 = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.04, 0.018), metalMat);
    ring1.position.set(0, 0.066, 0.03);
    const ring2 = ring1.clone();
    ring2.position.z = -0.08;
    root.add(scopeTube, frontBell, ring1, ring2);
  } else if (opticId === 'optic_thermal') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.064, 0.2), darkMat);
    box.position.set(0, 0.088, -0.04);
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.02, 8),
      new THREE.MeshBasicMaterial({ color: 0x33f0ff })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.088, -0.145);
    root.add(box, lens);
  } else if (opticId === 'optic_spyglass') {
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.14, 8), brassMat);
    seg1.rotation.x = Math.PI / 2;
    seg1.position.set(0, 0.086, 0.02);
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.14, 8), brassMat);
    seg2.rotation.x = Math.PI / 2;
    seg2.position.set(0, 0.086, -0.11);
    const leather = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 8), stockMat);
    leather.rotation.x = Math.PI / 2;
    leather.position.set(0, 0.086, -0.03);
    root.add(seg1, seg2, leather);
  } else if (opticId === 'optic_googly') {
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    [-0.028, 0.028].forEach((ex) => {
      const eyeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.018, 10), whiteMat);
      eyeBase.rotation.x = Math.PI / 2;
      eyeBase.position.set(ex, 0.086, 0.02);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), pupilMat);
      pupil.position.set(ex, 0.086, 0.03);
      root.add(eyeBase, pupil);
      refs.googlyPupils.push({ mesh: pupil, baseX: ex, baseY: 0.086 });
    });
  }

  // 6. MUZZLE MODS
  const muzzleId = loadoutForWeapon.muzzle;
  if (muzzleId === 'muzzle_suppressor') {
    const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.19, 8), darkMat);
    sup.rotation.x = Math.PI / 2;
    sup.position.set(0, 0.036, muzzleZ - 0.08);
    root.add(sup);
    refs.muzzleLocalPos.z = muzzleZ - 0.18;
  } else if (muzzleId === 'muzzle_brake') {
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.038, 0.075), metalMat);
    brk.position.set(0, 0.036, muzzleZ - 0.03);
    root.add(brk);
    refs.muzzleLocalPos.z = muzzleZ - 0.08;
  } else if (muzzleId === 'muzzle_full_choke' || muzzleId === 'muzzle_wide_choke') {
    const chk = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.024, 0.075, 8), brassMat);
    chk.rotation.x = Math.PI / 2;
    chk.position.set(0, 0.036, muzzleZ - 0.03);
    root.add(chk);
  } else if (muzzleId === 'muzzle_duck_quack') {
    const yellowMat = new THREE.MeshLambertMaterial({ color: 0xffe033, flatShading: true });
    const orangeMat = new THREE.MeshLambertMaterial({ color: 0xff7b1c, flatShading: true });
    const duckBody = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), yellowMat);
    duckBody.scale.set(0.95, 0.9, 1.35);
    duckBody.position.set(0, 0.045, muzzleZ - 0.05);
    const duckHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.038, 0), yellowMat);
    duckHead.position.set(0, 0.1, muzzleZ - 0.07);
    const duckBill = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.035), orangeMat);
    duckBill.position.set(0, 0.095, muzzleZ - 0.115);
    root.add(duckBody, duckHead, duckBill);
    refs.muzzleLocalPos.z = muzzleZ - 0.13;
  } else if (muzzleId === 'muzzle_trumpet') {
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.022, 0.18, 10, 1, true), brassMat);
    horn.material.side = THREE.DoubleSide;
    horn.rotation.x = Math.PI / 2;
    horn.position.set(0, 0.036, muzzleZ - 0.08);
    root.add(horn);
    refs.muzzleLocalPos.z = muzzleZ - 0.18;
  } else if (muzzleId === 'muzzle_party_popper') {
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.022, 0.15, 9),
      new THREE.MeshLambertMaterial({ color: 0xff428a, flatShading: true })
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, 0.036, muzzleZ - 0.07);
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.052, 0.03, 9),
      new THREE.MeshLambertMaterial({ color: 0xffe640, flatShading: true })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.036, muzzleZ - 0.11);
    root.add(cone, ring);
    refs.muzzleLocalPos.z = muzzleZ - 0.16;
  }

  // 7. UNDERBARREL MODS
  const underId = loadoutForWeapon.underbarrel;
  if (underId === 'under_bipod') {
    [-1, 1].forEach((s) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.18, 5), darkMat);
      leg.position.set(s * 0.045, -0.095, -0.34);
      leg.rotation.z = s * 0.42;
      leg.rotation.x = -0.25;
      root.add(leg);
    });
  } else if (underId === 'under_foregrip') {
    const fg = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.09, 0.04), darkMat);
    fg.position.set(0, -0.07, -0.26);
    fg.rotation.x = 0.25;
    root.add(fg);
  } else if (underId === 'under_laser') {
    const lBox = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.03, 0.08), darkMat);
    lBox.position.set(0, -0.045, -0.32);
    const lLens = new THREE.Mesh(
      new THREE.SphereGeometry(0.009, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0x39ff14 })
    );
    lLens.position.set(0, -0.045, -0.365);
    root.add(lBox, lLens);
    refs.laserLens = lLens;
  } else if (underId === 'under_treat') {
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.15, 8),
      new THREE.MeshLambertMaterial({ color: 0xff7b1c, flatShading: true })
    );
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, -0.06, -0.3);
    const bone = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.02, 0.07),
      new THREE.MeshLambertMaterial({ color: 0xf5ecd5, flatShading: true })
    );
    bone.position.set(0, -0.06, -0.37);
    root.add(tube, bone);
  } else if (underId === 'under_disco') {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.04, 4), darkMat);
    cord.position.set(0, -0.055, -0.28);
    const ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.046, 0),
      new THREE.MeshPhongMaterial({ color: 0xd9f2ff, specular: 0xffffff, shininess: 100, flatShading: true })
    );
    ball.position.set(0, -0.1, -0.28);
    root.add(cord, ball);
    refs.discoBall = ball;
  }

  // 8. MAGAZINE MODS
  const magId = loadoutForWeapon.magazine;
  if (magId === 'mag_ext') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.12, 0.068), darkMat);
    m.position.set(0, -0.075, -0.05);
    m.rotation.x = -0.15;
    root.add(m);
  } else if (magId === 'mag_speed') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.085, 0.065), darkMat);
    m.position.set(0, -0.06, -0.05);
    const tab = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.022, 0.045),
      new THREE.MeshLambertMaterial({ color: 0x2c8cff, flatShading: true })
    );
    tab.position.set(0, -0.095, -0.05);
    root.add(m, tab);
  } else if (magId === 'mag_drum') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.055, 10), darkMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(0, -0.085, -0.05);
    root.add(drum);
  } else if (magId === 'mag_banana') {
    const bananaMat = new THREE.MeshLambertMaterial({ color: 0xffe42e, flatShading: true });
    const tipMat = new THREE.MeshLambertMaterial({ color: 0x4d3319, flatShading: true });
    const tapeMat = new THREE.MeshLambertMaterial({ color: 0x9aa2a8, flatShading: true });
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.09, 6), bananaMat);
    b1.position.set(0, -0.065, -0.05);
    b1.rotation.x = -0.25;
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.085, 6), bananaMat);
    b2.position.set(0, -0.13, -0.08);
    b2.rotation.x = -0.68;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.025, 5), tipMat);
    tip.position.set(0, -0.165, -0.11);
    tip.rotation.x = -2.25;
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.03, 0.048), tapeMat);
    tape.position.set(0, -0.04, -0.045);
    root.add(b1, b2, tip, tape);
  }

  // 9. GUN CHARMS (hanging on left side of receiver)
  if (fx.charmType && fx.charmType !== 'none') {
    const pivot = new THREE.Group();
    pivot.position.set(-0.036, 0.01, 0.04);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.035, 4), darkMat);
    cord.position.set(0, -0.017, 0);
    pivot.add(cord);

    if (fx.charmType === 'bison') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.034), brassMat);
      b.position.set(0, -0.042, 0);
      pivot.add(b);
    } else if (fx.charmType === 'gator') {
      const tooth = new THREE.Mesh(
        new THREE.ConeGeometry(0.01, 0.038, 5),
        new THREE.MeshLambertMaterial({ color: 0xfaf7eb, flatShading: true })
      );
      tooth.rotation.x = Math.PI;
      tooth.position.set(0, -0.048, 0);
      pivot.add(tooth);
    } else if (fx.charmType === 'duck') {
      const d = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.018, 0),
        new THREE.MeshLambertMaterial({ color: 0xffe033, flatShading: true })
      );
      d.position.set(0, -0.042, 0);
      pivot.add(d);
    } else if (fx.charmType === 'pizza') {
      const slice = new THREE.Mesh(
        new THREE.ConeGeometry(0.022, 0.034, 3),
        new THREE.MeshLambertMaterial({ color: 0xffc633, flatShading: true })
      );
      slice.position.set(0, -0.045, 0);
      const pep = new THREE.Mesh(
        new THREE.SphereGeometry(0.006, 5, 4),
        new THREE.MeshLambertMaterial({ color: 0xd62828, flatShading: true })
      );
      pep.position.set(-0.01, -0.046, 0);
      pivot.add(slice, pep);
    } else if (fx.charmType === 'star') {
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.022, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe548 })
      );
      star.position.set(0, -0.045, 0);
      pivot.add(star);
    }

    root.add(pivot);
    refs.charmPivot = pivot;
  }

  return { group: root, stats, refs };
}

export function createWeaponSystem(mainScene) {
  // 1) First-person overlay scene (prevents gun ever clipping into Lodge walls!)
  const fpScene = new THREE.Scene();
  const fpCamera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.02, 20);
  const fpHemi = new THREE.HemisphereLight(0xfff1d6, 0x4f5e39, 1.15);
  const fpDir = new THREE.DirectionalLight(0xffe8c2, 1.5);
  fpDir.position.set(2, 4, 2);
  fpScene.add(fpHemi, fpDir);

  const fpWeaponHolder = new THREE.Group();
  fpScene.add(fpWeaponHolder);

  // 2) Gunsmith 3D Turntable Scene
  const gunsmithScene = new THREE.Scene();
  gunsmithScene.background = new THREE.Color(0x3b2d22);
  const gunsmithCamera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.05, 50);
  gunsmithCamera.position.set(0.06, 0.25, 1.56);

  const gsHemi = new THREE.HemisphereLight(0xfff0d4, 0x5c4430, 1.85);
  const gsSpot = new THREE.SpotLight(0xfff0c8, 5.2, 12, Math.PI / 3, 0.45);
  gsSpot.position.set(1.4, 2.4, 2.2);
  const gsFill = new THREE.PointLight(0xffcb82, 2.6, 10);
  gsFill.position.set(-1.6, 0.9, 1.4);
  const gsRim = new THREE.DirectionalLight(0xffe8c4, 1.6);
  gsRim.position.set(-1.2, 1.8, -1.8);
  gunsmithScene.add(gsHemi, gsSpot, gsFill, gsRim);

  // Wooden Workbench backdrop for Gunsmith
  const gsBench = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.0, 0.14, 20),
    new THREE.MeshStandardMaterial({ map: getTexture('logWood'), roughness: 0.78 })
  );
  gsBench.position.set(-0.22, -0.34, 0);
  const gsStandPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: 0x3a2b1c, roughness: 0.8 })
  );
  gsStandPost.position.set(-0.22, -0.18, 0);
  gunsmithScene.add(gsBench, gsStandPost);

  const gsTurntable = new THREE.Group();
  gsTurntable.position.set(-0.22, 0.04, 0);
  gunsmithScene.add(gsTurntable);

  // Green laser beam & dot in world space
  const laserLineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const laserLineMat = new THREE.LineBasicMaterial({ color: 0x39ff14, transparent: true, opacity: 0.72 });
  const laserLine = new THREE.Line(laserLineGeo, laserLineMat);
  laserLine.visible = false;
  const laserDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0x5eff3b })
  );
  laserDot.visible = false;
  mainScene.add(laserLine, laserDot);

  // Projectiles & FX Particles in mainScene (and Gunsmith test-fire particles)
  const projectiles = [];
  const particles = [];

  const state = {
    activeKey: 'rifle', // 'rifle' | 'shotgun' | 'binoculars'
    ammo: { rifle: 4, shotgun: 5 },
    stats: null,
    fpBuilt: null,
    gsBuilt: null,
    fireCooldown: 0,
    reloadTimer: 0,
    recoilPos: 0,
    recoilPitch: 0,
    springPhase: 0,
    springAmp: 0,
    adsBlend: 0,
    walkPhase: 0,
    breathTime: 0,
    holdBreath: false,
    gsYaw: 0.55,
    gsPitch: 0.12,
    gsRecoil: 0,
    gsSpringAmp: 0,
    gsAutoSpin: true
  };

  function spawnParticles(targetScene, origin, dir, count, mode = 'smoke') {
    const confettiCols = [0xff3b5c, 0xffe640, 0x38d977, 0x389cff, 0xd44dff, 0xff8c2b];
    for (let i = 0; i < count; i++) {
      const col =
        mode === 'confetti'
          ? confettiCols[i % confettiCols.length]
          : mode === 'rainbow'
          ? confettiCols[i % confettiCols.length]
          : mode === 'splash'
          ? 0xc4ecff
          : mode === 'vital'
          ? 0xffd54f
          : 0xeeeeee;
      const size = mode === 'confetti' ? 0.045 : mode === 'vital' ? 0.09 : 0.06;
      const mesh = new THREE.Mesh(
        mode === 'confetti' ? new THREE.BoxGeometry(size, size * 0.4, size) : new THREE.DodecahedronGeometry(size, 0),
        new THREE.MeshBasicMaterial({ color: col })
      );
      mesh.position.copy(origin);
      const spread = mode === 'confetti' ? 2.6 : 1.4;
      const vel = dir
        .clone()
        .multiplyScalar(mode === 'confetti' ? 4.5 : 2.5)
        .add(new THREE.Vector3((Math.random() - 0.5) * spread, Math.random() * spread * 0.9, (Math.random() - 0.5) * spread));
      targetScene.add(mesh);
      particles.push({
        scene: targetScene,
        mesh,
        vel,
        life: mode === 'confetti' ? 1.15 : 0.55,
        gravity: mode === 'confetti' ? 3.8 : 2.0,
        spin: mode === 'confetti'
      });
    }
  }

  function rebuildActiveWeapons(saveState) {
    const wKey = state.activeKey === 'binoculars' ? 'rifle' : state.activeKey;
    const loadout = saveState.loadout[wKey];
    state.stats = computeWeaponStats(wKey, loadout);

    // Clamp current ammo cleanly to new magSize
    if (state.ammo[wKey] > state.stats.magSize) {
      state.ammo[wKey] = state.stats.magSize;
    }

    while (fpWeaponHolder.children.length > 0) fpWeaponHolder.remove(fpWeaponHolder.children[0]);
    state.fpBuilt = buildWeaponMesh(wKey, loadout);
    fpWeaponHolder.add(state.fpBuilt.group);

    while (gsTurntable.children.length > 0) gsTurntable.remove(gsTurntable.children[0]);
    state.gsBuilt = buildWeaponMesh(wKey, loadout);
    state.gsBuilt.group.scale.setScalar(1.15);
    // Center rotated rifle nicely in Gunsmith
    state.gsBuilt.group.rotation.y = Math.PI / 2;
    gsTurntable.add(state.gsBuilt.group);
  }

  function switchSlot(slotKey, saveState) {
    if (state.activeKey === slotKey) return;
    state.activeKey = slotKey;
    state.reloadTimer = 0;
    state.adsBlend = 0;
    rebuildActiveWeapons(saveState);
  }

  function startReload(saveState) {
    if (state.activeKey === 'binoculars') return false;
    const wKey = state.activeKey;
    if (state.reloadTimer > 0) return false;
    if (state.ammo[wKey] >= state.stats.magSize) return false;
    state.reloadTimer = state.stats.reloadTime;
    sound.playReload(state.stats.fx);
    return true;
  }

  function triggerGunsmithTestFire(saveState) {
    const wKey = state.activeKey === 'binoculars' ? 'rifle' : state.activeKey;
    const st = computeWeaponStats(wKey, saveState.loadout[wKey]);
    sound.playShot(wKey, st.fx);
    state.gsRecoil = 0.08 * st.recoil;
    if (st.fx.springStock) state.gsSpringAmp = 0.45;
    if (state.gsBuilt) {
      const mWorld = state.gsBuilt.refs.muzzleLocalPos.clone().applyMatrix4(state.gsBuilt.group.matrixWorld);
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(state.gsBuilt.group.getWorldQuaternion(new THREE.Quaternion()));
      spawnParticles(
        gunsmithScene,
        mWorld,
        fwd,
        st.fx.confettiMuzzle || st.fx.confettiHit ? 22 : st.fx.rainbowLaser ? 14 : 7,
        st.fx.confettiMuzzle || st.fx.confettiHit ? 'confetti' : st.fx.rainbowLaser ? 'rainbow' : 'smoke'
      );
    }
  }

  function fire(camera, saveState, animalManager, onHitFeedback, onShotFired) {
    if (state.activeKey === 'binoculars') return false;
    const wKey = state.activeKey;
    if (state.reloadTimer > 0 || state.fireCooldown > 0) return false;

    if (state.ammo[wKey] <= 0) {
      sound.playEmptyClick();
      startReload(saveState);
      return false;
    }

    state.ammo[wKey]--;
    state.fireCooldown = 1 / state.stats.fireRate;
    state.onHitFeedback = onHitFeedback;
    const fx = state.stats.fx;

    sound.playShot(wKey, fx);
    state.recoilPos = 0.085 * state.stats.recoil;
    state.recoilPitch = 0.032 * state.stats.recoil;
    if (fx.springStock) state.springAmp = 0.48;

    if (onShotFired) onShotFired();

    // Noise spook check
    const noiseRadius = fx.duckQuack || fx.suppressed ? 24 : state.stats.noise;
    animalManager.triggerNoise(camera.position, noiseRadius);

    // Muzzle flash / confetti particles in world
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    const muzzleWorld = camera.position.clone().addScaledVector(camDir, 0.9);
    if (fx.confettiMuzzle) {
      spawnParticles(mainScene, muzzleWorld, camDir, 18, 'confetti');
    } else if (fx.rainbowLaser) {
      spawnParticles(mainScene, muzzleWorld, camDir, 10, 'rainbow');
    } else {
      spawnParticles(mainScene, muzzleWorld, camDir, 4, 'smoke');
    }

    // Spawn Ballistic Projectiles (1 for rifle, N pellets for shotgun)
    const count = state.stats.pellets;
    const rainbowCols = [0xff3b5c, 0xffa62b, 0xffe64d, 0x38d977, 0x389cff, 0xc44dff];

    for (let i = 0; i < count; i++) {
      const dir = camDir.clone();
      const spreadScale = state.adsBlend > 0.5 ? state.stats.spread * 0.72 : state.stats.spread;
      dir.x += (Math.random() - 0.5) * spreadScale * 2;
      dir.y += (Math.random() - 0.5) * spreadScale * 2;
      dir.z += (Math.random() - 0.5) * spreadScale * 2;
      dir.normalize();

      let projMesh;
      if (fx.plunger) {
        projMesh = new THREE.Group();
        const cup = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.14, 7),
          new THREE.MeshLambertMaterial({ color: 0xe02828, flatShading: true })
        );
        cup.rotation.x = Math.PI / 2;
        const stick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.34, 5),
          new THREE.MeshLambertMaterial({ color: 0xb87d43, flatShading: true })
        );
        stick.rotation.x = Math.PI / 2;
        stick.position.z = -0.18;
        projMesh.add(cup, stick);
      } else {
        const col = fx.rainbowLaser
          ? rainbowCols[i % rainbowCols.length]
          : fx.tracer
          ? 0xffe048
          : 0xffe5a3;
        projMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.018, fx.rainbowLaser ? 1.4 : 0.65, 5),
          new THREE.MeshBasicMaterial({ color: col })
        );
        projMesh.rotation.x = Math.PI / 2;
      }

      const startPos = camera.position.clone().addScaledVector(dir, 0.75);
      projMesh.position.copy(startPos);
      projMesh.lookAt(startPos.clone().add(dir));
      mainScene.add(projMesh);

      projectiles.push({
        mesh: projMesh,
        pos: startPos.clone(),
        vel: dir.clone().multiplyScalar(state.stats.velocity),
        gravity: state.stats.gravity,
        damage: state.stats.damage,
        life: 2.2,
        distanceTraveled: 0,
        fx
      });
    }

    if (state.ammo[wKey] === 0) {
      setTimeout(() => startReload(saveState), 280);
    }

    return true;
  }

  function updateWeapons(dt, time, saveState, playerState, camera, animalManager, onHitFeedback, worldGetHeight) {
    state.fireCooldown = Math.max(0, state.fireCooldown - dt);

    if (state.reloadTimer > 0) {
      state.reloadTimer -= dt;
      if (state.reloadTimer <= 0) {
        state.reloadTimer = 0;
        const wKey = state.activeKey === 'binoculars' ? 'rifle' : state.activeKey;
        state.ammo[wKey] = state.stats.magSize;
      }
    }

    // Recoil & Spring Stock recovery
    state.recoilPos *= Math.max(0, 1 - dt * 13);
    state.recoilPitch *= Math.max(0, 1 - dt * 11);
    state.springPhase += dt * 32;
    state.springAmp *= Math.max(0, 1 - dt * 4.5);

    const targetAds = playerState.aiming && !playerState.onAtv && !playerState.onHeli ? 1 : 0;
    state.adsBlend += (targetAds - state.adsBlend) * Math.min(1, dt * 12);

    // Update Gunsmith Turntable & animations
    if (playerState.inGunsmith) {
      if (state.gsAutoSpin) state.gsYaw += dt * 0.45;
      state.gsRecoil *= Math.max(0, 1 - dt * 12);
      state.gsSpringAmp *= Math.max(0, 1 - dt * 4);
      gsTurntable.rotation.y = state.gsYaw;
      gsTurntable.rotation.x = state.gsPitch;
      gsTurntable.position.z = state.gsRecoil;
      if (state.gsBuilt?.refs.discoBall) {
        state.gsBuilt.refs.discoBall.rotation.y += dt * 3.5;
      }
      if (state.gsBuilt?.refs.springGroup) {
        state.gsBuilt.refs.springGroup.scale.z = 1 + Math.sin(state.springPhase) * state.gsSpringAmp;
      }
      if (state.gsBuilt?.refs.charmPivot) {
        state.gsBuilt.refs.charmPivot.rotation.z = Math.sin(time * 2.4) * 0.14;
      }
    }

    // First-person weapon pose, sway, bob & silly mod motion
    const showFp = !playerState.onAtv && !playerState.onHeli && !playerState.inGunsmith && state.activeKey !== 'binoculars' && !(state.adsBlend > 0.72 && state.stats.fx.overlay !== 'none' && state.stats.fx.overlay !== 'googly');
    fpWeaponHolder.visible = showFp;

    if (showFp && state.fpBuilt) {
      if (playerState.moving) {
        state.walkPhase += dt * (playerState.sprinting ? 12 : 7.5);
      }
      const stanceSway =
        playerState.stance === 'prone' ? 0.25 : playerState.stance === 'crouch' ? 0.55 : 1.0;
      const bipodSway =
        state.stats.fx.bipod && (playerState.stance === 'prone' || playerState.stance === 'crouch') ? 0.28 : 1.0;
      const holdSway = state.holdBreath ? 0.18 : 1.0;
      const swayAmt = 0.008 * stanceSway * bipodSway * holdSway * state.stats.swayMult;

      state.breathTime += dt * 2.2;
      const swayX = Math.sin(state.breathTime) * swayAmt;
      const swayY = Math.cos(state.breathTime * 1.4) * swayAmt * 0.8;
      const bobX = playerState.moving ? Math.sin(state.walkPhase) * 0.014 * (1 - state.adsBlend * 0.7) : 0;
      const bobY = playerState.moving ? Math.abs(Math.cos(state.walkPhase)) * 0.014 * (1 - state.adsBlend * 0.7) : 0;

      const hipX = 0.165;
      const hipY = -0.145;
      const hipZ = -0.39;
      const adsX = 0.0;
      const adsY = -0.072;
      const adsZ = -0.26;

      const reloadDip = state.reloadTimer > 0 ? Math.sin((state.reloadTimer / state.stats.reloadTime) * Math.PI) * 0.16 : 0;

      fpWeaponHolder.position.set(
        THREE.MathUtils.lerp(hipX, adsX, state.adsBlend) + bobX + swayX,
        THREE.MathUtils.lerp(hipY, adsY, state.adsBlend) - bobY + swayY - reloadDip,
        THREE.MathUtils.lerp(hipZ, adsZ, state.adsBlend) + state.recoilPos
      );
      fpWeaponHolder.rotation.set(
        state.recoilPitch - reloadDip * 1.5,
        0,
        reloadDip * 0.8
      );

      // Animate silly weapon parts in 1st-person
      const refs = state.fpBuilt.refs;
      if (refs.discoBall) refs.discoBall.rotation.y += dt * 4.0;
      if (refs.springGroup) {
        refs.springGroup.scale.z = 1 + Math.sin(state.springPhase) * state.springAmp;
      }
      if (refs.charmPivot) {
        refs.charmPivot.rotation.z = Math.sin(time * 3.5) * (playerState.moving ? 0.35 : 0.08);
      }
      if (refs.googlyPupils.length > 0) {
        const jx = Math.sin(time * 16 + state.walkPhase) * (playerState.moving ? 0.008 : 0.002);
        const jy = Math.cos(time * 21) * (playerState.moving ? 0.008 : 0.002) - state.recoilPos * 0.08;
        refs.googlyPupils.forEach((p) => {
          p.mesh.position.x = p.baseX + jx;
          p.mesh.position.y = p.baseY + jy;
        });
      }
    }

    // Green Laser Pointer Raycast in World
    if (state.stats?.fx.laser && state.activeKey !== 'binoculars' && !playerState.onAtv && !playerState.onHeli && !playerState.inGunsmith) {
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const start = camera.position.clone().add(new THREE.Vector3(0, -0.08, 0)).addScaledVector(dir, 0.65);
      const hit = animalManager.raycastAnimals(camera.position, dir, 140);
      let endDist = hit ? hit.distance : 90;
      if (!hit) {
        for (let step = 4; step <= 90; step += 2) {
          const p = camera.position.clone().addScaledVector(dir, step);
          if (p.y <= worldGetHeight(p.x, p.z)) {
            endDist = step;
            break;
          }
        }
      }
      const endPos = camera.position.clone().addScaledVector(dir, endDist);
      laserLineGeo.setFromPoints([start, endPos]);
      laserLine.visible = true;
      laserDot.position.copy(endPos);
      laserDot.visible = true;
    } else {
      laserLine.visible = false;
      laserDot.visible = false;
    }

    // Step Projectiles & Check Animal/Terrain Hits
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        mainScene.remove(p.mesh);
        projectiles.splice(i, 1);
        continue;
      }

      const prevPos = p.pos.clone();
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      const stepVec = p.pos.clone().sub(prevPos);
      const stepLen = stepVec.length();
      p.distanceTraveled += stepLen;
      p.mesh.position.copy(p.pos);
      if (stepLen > 0.001) {
        p.mesh.lookAt(p.pos.clone().add(p.vel));
      }

      // Check animal hit along segment
      let hitDone = false;
      if (stepLen > 0.001) {
        const hit = animalManager.raycastAnimals(prevPos, stepVec.clone().normalize(), stepLen + 0.35);
        if (hit) {
          const downed = animalManager.applyDamage(hit.animal, p.damage, hit.vital, p.distanceTraveled);
          sound.playHit(hit.vital, p.fx);
          if (p.fx.confettiHit) {
            spawnParticles(mainScene, hit.hitPoint, stepVec.normalize().negate(), 20, 'confetti');
          } else if (hit.vital) {
            spawnParticles(mainScene, hit.hitPoint, new THREE.Vector3(0, 1, 0), 10, 'vital');
          }
          const hitCb = onHitFeedback || state.onHitFeedback;
          if (hitCb) hitCb(hit.animal, hit.vital, downed, Math.round(p.distanceTraveled));
          hitDone = true;
        }
      }

      // Check ground / water hit
      if (!hitDone) {
        const gy = worldGetHeight(p.pos.x, p.pos.z);
        if (p.pos.y <= Math.max(0, gy)) {
          const mode = p.fx.confettiHit ? 'confetti' : p.pos.y <= 0.08 ? 'splash' : 'smoke';
          spawnParticles(mainScene, p.pos, new THREE.Vector3(0, 1, 0), p.fx.confettiHit ? 14 : 4, mode);
          hitDone = true;
        }
      }

      if (hitDone) {
        mainScene.remove(p.mesh);
        projectiles.splice(i, 1);
      }
    }

    // Update FX Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.scene.remove(pt.mesh);
        particles.splice(i, 1);
        continue;
      }
      pt.vel.y -= pt.gravity * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      if (pt.spin) {
        pt.mesh.rotation.x += dt * 8;
        pt.mesh.rotation.y += dt * 11;
      }
    }
  }

  function resize(w, h) {
    fpCamera.aspect = w / h;
    fpCamera.updateProjectionMatrix();
    gunsmithCamera.aspect = w / h;
    gunsmithCamera.updateProjectionMatrix();
  }

  return {
    state,
    fpScene,
    fpCamera,
    gunsmithScene,
    gunsmithCamera,
    rebuildActiveWeapons,
    switchSlot,
    startReload,
    fire,
    triggerGunsmithTestFire,
    updateWeapons,
    resize
  };
}
