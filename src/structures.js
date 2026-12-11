import * as THREE from 'three';
import { LANDMARKS, getTerrainHeight, getActiveMapConfig, WATER_Y } from './world.js';
import { getTexture } from './textures.js';

function makeSignTexture(lines, bg = '#6e4a2a', textCol = '#f7ebd2', borderCol = '#452b15') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 24; y < 240; y += 22) {
    ctx.fillRect(16, y, 480, 3);
  }

  ctx.fillStyle = textCol;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (lines.length === 1) {
    ctx.font = 'bold 42px Georgia, serif';
    ctx.fillText(lines[0], 256, 128);
  } else {
    ctx.font = 'bold 36px Georgia, serif';
    lines.forEach((line, idx) => {
      const y = 70 + idx * 58;
      ctx.fillText(line, 256, y);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBrassPlaqueTexture(trophy) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c89b3c';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#5c4110';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = '#231708';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(trophy.label.toUpperCase(), 128, 38);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${trophy.weightText} • ${trophy.medal}`, 128, 74);
  ctx.font = '16px sans-serif';
  ctx.fillText(`${trophy.distanceM}m ${trophy.vital ? '• VITAL' : ''}`, 128, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildMiniTrophyHead(species) {
  const g = new THREE.Group();

  if (species === 'bison' || species === 'buffalo' || species === 'wildebeest') {
    const isBuff = species === 'buffalo';
    const isWild = species === 'wildebeest';
    const furMat = new THREE.MeshStandardMaterial({
      map: getTexture(isBuff ? 'buffaloHide' : isWild ? 'wildebeestFur' : 'bisonFur'),
      roughness: 0.85
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: isWild ? 0x2f2822 : 0x1d1612, roughness: 0.85 });
    const hornMat = new THREE.MeshStandardMaterial({ color: isBuff ? 0x2c2824 : 0xd9cfb8, roughness: 0.5 });

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.36, 10), darkMat);
    neck.rotation.x = Math.PI / 2;
    neck.position.set(0, -0.02, 0.14);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), furMat);
    head.scale.set(0.9, 1.05, 1.25);
    head.position.set(0, 0.04, 0.3);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), darkMat);
    snout.position.set(0, -0.05, 0.48);

    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, isBuff || isWild ? 0.34 : 0.24, 7), hornMat);
      horn.position.set(side * 0.22, 0.18, 0.28);
      horn.rotation.z = -side * (isBuff ? 1.1 : 0.7);
      horn.rotation.x = 0.25;
      g.add(horn);
    });
    g.add(neck, head, snout);
  } else if (species === 'moose') {
    const furMat = new THREE.MeshStandardMaterial({ map: getTexture('mooseFur'), roughness: 0.85 });
    const antMat = new THREE.MeshStandardMaterial({ color: 0xded3bd, roughness: 0.6 });
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.38, 10), furMat);
    neck.rotation.x = Math.PI / 2;
    neck.position.set(0, -0.02, 0.14);
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.26, 6, 8), furMat);
    head.rotation.x = Math.PI / 2 + 0.25;
    head.position.set(0, 0.04, 0.36);
    [-1, 1].forEach((s) => {
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.22), antMat);
      palm.position.set(s * 0.28, 0.24, 0.26);
      palm.rotation.z = s * 0.35;
      g.add(palm);
    });
    g.add(neck, head);
  } else if (species === 'bear') {
    const furMat = new THREE.MeshStandardMaterial({ map: getTexture('bearFur'), roughness: 0.85 });
    const muzzleMat = new THREE.MeshStandardMaterial({ color: 0x8a6d4b, roughness: 0.8 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), furMat);
    head.position.set(0, 0.02, 0.22);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.2, 8), muzzleMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, 0.4);
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), furMat);
      ear.position.set(s * 0.16, 0.19, 0.18);
      g.add(ear);
    });
    g.add(head, snout);
  } else if (species === 'lion' || species === 'tiger') {
    const isTiger = species === 'tiger';
    const coatMat = new THREE.MeshStandardMaterial({
      map: getTexture(isTiger ? 'tigerStripes' : 'lionFur'),
      roughness: 0.8
    });
    const maneMat = new THREE.MeshStandardMaterial({ color: 0x6e4219, roughness: 0.9 });
    if (!isTiger) {
      const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), maneMat);
      mane.scale.set(1.0, 1.08, 0.75);
      mane.position.set(0, 0.02, 0.16);
      g.add(mane);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), coatMat);
    head.position.set(0, 0.02, 0.25);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.16), coatMat);
    snout.position.set(0, -0.04, 0.42);
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), coatMat);
      ear.position.set(s * 0.14, 0.17, 0.22);
      g.add(ear);
    });
    g.add(head, snout);
  } else if (species === 'croc') {
    const scaleMat = new THREE.MeshStandardMaterial({ map: getTexture('crocScales'), roughness: 0.7 });
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xf5f2e6, roughness: 0.4 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xebd134, roughness: 0.3 });

    const skull = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.16, 6, 8), scaleMat);
    skull.rotation.x = Math.PI / 2;
    skull.position.set(0, 0, 0.18);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.46, 8), scaleMat);
    snout.rotation.x = Math.PI / 2;
    snout.scale.set(1.1, 1, 0.65);
    snout.position.set(0, -0.02, 0.46);
    for (let i = 0; i < 4; i++) {
      [-1, 1].forEach((side) => {
        const t = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 5), toothMat);
        t.position.set(side * 0.075, -0.06, 0.32 + i * 0.1);
        t.rotation.x = Math.PI;
        g.add(t);
      });
    }
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), eyeMat);
      eye.position.set(side * 0.1, 0.09, 0.24);
      g.add(eye);
    });
    g.add(skull, snout);
  } else if (species === 'duck' || species === 'goose') {
    const isGoose = species === 'goose';
    const bodyMat = new THREE.MeshStandardMaterial({
      map: getTexture(isGoose ? 'gooseFeathers' : 'duckFeathers'),
      roughness: 0.8
    });
    const headCol = isGoose ? 0x202020 : 0x156338;
    const billCol = isGoose ? 0x222222 : 0xeba922;

    const body = new THREE.Mesh(new THREE.SphereGeometry(isGoose ? 0.21 : 0.16, 10, 8), bodyMat);
    body.scale.set(0.85, 0.8, 1.35);
    body.position.set(0, -0.02, 0.18);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.058, isGoose ? 0.28 : 0.18, 8),
      new THREE.MeshStandardMaterial({ color: headCol, roughness: 0.7 })
    );
    neck.position.set(0, 0.14, 0.3);
    neck.rotation.x = 0.45;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 10, 8),
      new THREE.MeshStandardMaterial({ color: headCol, roughness: 0.65 })
    );
    head.position.set(0, isGoose ? 0.27 : 0.22, 0.36);
    const bill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.04, 0.12, 8),
      new THREE.MeshStandardMaterial({ color: billCol, roughness: 0.5 })
    );
    bill.rotation.x = Math.PI / 2;
    bill.position.set(0, isGoose ? 0.26 : 0.21, 0.45);
    g.add(body, neck, head, bill);
  }
  return g;
}

export function createStructures(worldRoot, mapId = 'valley') {
  const cfg = getActiveMapConfig();
  const wallColliders = [];
  const interactables = [];

  const logTex = getTexture('logWood');
  const woodWallMat = new THREE.MeshStandardMaterial({ map: logTex, roughness: 0.85 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x4f3018, roughness: 0.88 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x91643c, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: mapId === 'safari' ? 0x8c6d3b : mapId === 'canada' ? 0x2e4535 : 0x3b4d38,
    roughness: 0.9
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7c8082, roughness: 0.92 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xaedbf2 });

  // ==========================================================
  // 1. MAIN HUNTING LODGE
  // ==========================================================
  const lx = LANDMARKS.lodge.x;
  const lz = LANDMARKS.lodge.z;
  const ly = getTerrainHeight(lx, lz);

  const lodgeGroup = new THREE.Group();
  lodgeGroup.position.set(lx, ly, lz);
  worldRoot.add(lodgeGroup);

  const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.18, 11), floorMat);
  mainFloor.position.set(0, 0.08, 0);
  mainFloor.receiveShadow = true;
  lodgeGroup.add(mainFloor);

  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.18, 3.2), woodDarkMat);
  porchFloor.position.set(0, 0.06, 7.1);
  porchFloor.receiveShadow = true;
  lodgeGroup.add(porchFloor);

  const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 1.3), woodDarkMat);
  stepMesh.position.set(0, 0.01, 9.2);
  stepMesh.receiveShadow = true;
  lodgeGroup.add(stepMesh);

  function addLodgeWall(wx, wz, w, d, h = 4.1, mat = woodWallMat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(wx, h / 2 + 0.14, wz);
    m.castShadow = true;
    m.receiveShadow = true;
    lodgeGroup.add(m);
    wallColliders.push({
      minX: lx + wx - w / 2 - 0.35,
      maxX: lx + wx + w / 2 + 0.35,
      minZ: lz + wz - d / 2 - 0.35,
      maxZ: lz + wz + d / 2 + 0.35
    });
  }

  addLodgeWall(0, -5.3, 14, 0.45);
  addLodgeWall(-6.8, 0, 0.45, 11);
  addLodgeWall(6.8, 0, 0.45, 11);
  addLodgeWall(-4.25, 5.3, 5.5, 0.45);
  addLodgeWall(4.25, 5.3, 5.5, 0.45);

  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 0.48), woodDarkMat);
  doorHeader.position.set(0, 3.74, 5.3);
  lodgeGroup.add(doorHeader);

  [-6.4, -2.1, 2.1, 6.4].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 3.8, 8), woodDarkMat);
    post.position.set(px, 2.0, 8.45);
    post.castShadow = true;
    lodgeGroup.add(post);
  });
  [-4.25, 4.25].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.16, 0.16), woodDarkMat);
    rail.position.set(rx, 1.05, 8.45);
    lodgeGroup.add(rail);
  });

  [-4.25, 4.25].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 0.52), woodDarkMat);
    frame.position.set(wx, 2.25, 5.3);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, 0.56), glassMat);
    pane.position.set(wx, 2.25, 5.3);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.58), woodDarkMat);
    crossH.position.set(wx, 2.25, 5.3);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.58), woodDarkMat);
    crossV.position.set(wx, 2.25, 5.3);
    lodgeGroup.add(frame, pane, crossH, crossV);
  });

  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.35, 15.8), roofMat);
  roofLeft.position.set(-3.7, 5.55, 1.5);
  roofLeft.rotation.z = 0.46;
  roofLeft.castShadow = true;
  roofLeft.receiveShadow = true;
  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.35, 15.8), roofMat);
  roofRight.position.set(3.7, 5.55, 1.5);
  roofRight.rotation.z = -0.46;
  roofRight.castShadow = true;
  roofRight.receiveShadow = true;
  lodgeGroup.add(roofLeft, roofRight);

  const gableGeo = new THREE.ConeGeometry(7.0, 2.7, 4);
  gableGeo.rotateY(Math.PI / 4);
  const gableMesh = new THREE.Mesh(gableGeo, woodDarkMat);
  gableMesh.scale.set(1.04, 1.0, 1.55);
  gableMesh.position.set(0, 5.4, 1.2);
  lodgeGroup.add(gableMesh);

  const lodgeSignTex = makeSignTexture([cfg.lodgeTitle], '#4f2f16', '#ffe49e', '#2d1a0b');
  const lodgeSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.9, 0.14),
    new THREE.MeshStandardMaterial({ map: lodgeSignTex, roughness: 0.7 })
  );
  lodgeSign.position.set(0, 3.85, 8.6);
  lodgeGroup.add(lodgeSign);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.2, 1.3), stoneMat);
  chimney.position.set(0, 4.2, -4.7);
  chimney.castShadow = true;
  lodgeGroup.add(chimney);

  const firebox = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.2, 0.65),
    new THREE.MeshBasicMaterial({ color: 0x1a130e })
  );
  firebox.position.set(0, 0.78, -4.15);
  lodgeGroup.add(firebox);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7b1c });
  const flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 7), flameMat);
  flameMesh.position.set(0, 0.65, -4.15);
  lodgeGroup.add(flameMesh);

  const lodgeLight = new THREE.PointLight(0xffb463, 4.6, 25);
  lodgeLight.position.set(0, 2.9, -1.0);
  lodgeGroup.add(lodgeLight);

  const rugMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 0.04, 3.8),
    new THREE.MeshStandardMaterial({ color: 0x8f2d28, roughness: 0.95 })
  );
  rugMesh.position.set(0, 0.19, -0.4);
  rugMesh.receiveShadow = true;
  lodgeGroup.add(rugMesh);

  // Gunsmith Workbench
  const benchGroup = new THREE.Group();
  benchGroup.position.set(4.5, 0.18, -1.6);
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.25), floorMat);
  benchTop.position.set(0, 0.95, 0);
  benchGroup.add(benchTop);
  [-1.0, 1.0].forEach((bx) =>
    [-0.45, 0.45].forEach((bz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), woodDarkMat);
      leg.position.set(bx, 0.47, bz);
      benchGroup.add(leg);
    })
  );
  const displayBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8),
    new THREE.MeshStandardMaterial({ color: 0x2b3036, metalness: 0.6, roughness: 0.35 })
  );
  displayBarrel.rotation.z = Math.PI / 2;
  displayBarrel.position.set(0, 1.12, 0.05);
  const benchSignTex = makeSignTexture(['GUNSMITH WORKBENCH', 'Press [E] or [G]'], '#382a1e', '#ffd478', '#b8862d');
  const benchSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.72, 0.1),
    new THREE.MeshStandardMaterial({ map: benchSignTex, roughness: 0.7 })
  );
  benchSign.position.set(0, 1.65, -0.5);
  benchGroup.add(displayBarrel, benchSign);
  lodgeGroup.add(benchGroup);

  interactables.push({
    id: 'workbench',
    type: 'workbench',
    label: '[E] Open Gunsmith Workbench',
    pos: new THREE.Vector3(lx + 4.5, ly + 1.0, lz - 1.6),
    radius: 3.1
  });

  // Lodge Outfitter Ledger / Challenges Table
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-4.5, 0.18, -1.6);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.2), floorMat);
  deskTop.position.set(0, 0.95, 0);
  deskGroup.add(deskTop);
  [-0.9, 0.9].forEach((bx) =>
    [-0.42, 0.42].forEach((bz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), woodDarkMat);
      leg.position.set(bx, 0.47, bz);
      deskGroup.add(leg);
    })
  );
  const deskSignTex = makeSignTexture(['HUNTING JOURNAL', 'Challenges & Stats [E]'], '#273827', '#e5f5cf', '#709658');
  const deskSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.72, 0.1),
    new THREE.MeshStandardMaterial({ map: deskSignTex, roughness: 0.7 })
  );
  deskSign.position.set(0, 1.62, -0.45);
  deskGroup.add(deskSign);
  lodgeGroup.add(deskGroup);

  interactables.push({
    id: 'journal',
    type: 'journal',
    label: '[E] View Hunting Journal & Challenges',
    pos: new THREE.Vector3(lx - 4.5, ly + 1.0, lz - 1.6),
    radius: 3.1
  });

  // 12 Wall Trophy Mount Slots
  const trophySlots = [
    { x: -4.8, y: 2.55, z: -5.0, ry: 0 },
    { x: -2.9, y: 2.55, z: -5.0, ry: 0 },
    { x: 2.9, y: 2.55, z: -5.0, ry: 0 },
    { x: 4.8, y: 2.55, z: -5.0, ry: 0 },
    { x: -6.5, y: 2.55, z: -3.2, ry: Math.PI / 2 },
    { x: -6.5, y: 2.55, z: -0.6, ry: Math.PI / 2 },
    { x: -6.5, y: 2.55, z: 2.0, ry: Math.PI / 2 },
    { x: -6.5, y: 2.55, z: 4.0, ry: Math.PI / 2 },
    { x: 6.5, y: 2.55, z: -3.2, ry: -Math.PI / 2 },
    { x: 6.5, y: 2.55, z: -0.6, ry: -Math.PI / 2 },
    { x: 6.5, y: 2.55, z: 2.0, ry: -Math.PI / 2 },
    { x: 6.5, y: 2.55, z: 4.0, ry: -Math.PI / 2 }
  ];

  const trophyGroup = new THREE.Group();
  lodgeGroup.add(trophyGroup);
  const trophyInteractables = [];

  function rebuildTrophies(trophies = []) {
    while (trophyGroup.children.length > 0) trophyGroup.remove(trophyGroup.children[0]);
    trophyInteractables.length = 0;

    const plaqueMat = new THREE.MeshStandardMaterial({ color: 0x4b2a14, roughness: 0.7 });
    const emptyMat = new THREE.MeshStandardMaterial({ color: 0x623b1e, roughness: 0.85 });

    trophySlots.forEach((slot, idx) => {
      const holder = new THREE.Group();
      holder.position.set(slot.x, slot.y, slot.z);
      holder.rotation.y = slot.ry;

      const t = trophies[idx];
      const shield = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.34, 0.08, 10),
        t ? plaqueMat : emptyMat
      );
      shield.rotation.x = Math.PI / 2;
      holder.add(shield);

      if (t) {
        holder.add(buildMiniTrophyHead(t.species));
        const tex = makeBrassPlaqueTexture(t);
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.24, 0.05),
          new THREE.MeshBasicMaterial({ map: tex })
        );
        plate.position.set(0, -0.46, 0.05);
        holder.add(plate);

        trophyInteractables.push({
          id: `trophy_${idx}`,
          type: 'trophy',
          trophy: t,
          label: `[E] Inspect ${t.medal} ${t.label}`,
          pos: new THREE.Vector3(lx + slot.x, ly + 1.4, lz + slot.z),
          radius: 2.6
        });
      }

      trophyGroup.add(holder);
    });
  }
  rebuildTrophies([]);

  // ==========================================================
  // 2. SUPPLY CABIN & HELIPAD
  // ==========================================================
  const sx = -15;
  const sz = -114;
  const sy = getTerrainHeight(sx, sz);
  const shedGroup = new THREE.Group();
  shedGroup.position.set(sx, sy, sz);
  const shedBody = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.1, 5.0), woodWallMat);
  shedBody.position.set(0, 1.55, 0);
  shedBody.castShadow = true;
  shedBody.receiveShadow = true;
  const shedDoor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.14), woodDarkMat);
  shedDoor.position.set(0, 1.15, 2.55);
  const shedRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.0, 4), roofMat);
  shedRoof.rotation.y = Math.PI / 4;
  shedRoof.position.set(0, 4.0, 0);
  shedRoof.castShadow = true;
  shedGroup.add(shedBody, shedDoor, shedRoof);
  worldRoot.add(shedGroup);
  wallColliders.push({ minX: sx - 3.0, maxX: sx + 3.0, minZ: sz - 2.8, maxZ: sz + 2.8 });

  // Helipad at LANDMARKS.helipad (-26, -102)
  const hx = LANDMARKS.helipad.x;
  const hz = LANDMARKS.helipad.z;
  const hy = getTerrainHeight(hx, hz);
  const padGroup = new THREE.Group();
  padGroup.position.set(hx, hy, hz);
  const padBase = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.24, 9.2),
    new THREE.MeshStandardMaterial({ map: getTexture('helipad'), roughness: 0.88 })
  );
  padBase.position.y = 0.08;
  padBase.receiveShadow = true;
  padGroup.add(padBase);

  const cornerLightMat = new THREE.MeshBasicMaterial({ color: 0xffb82e });
  [-4.2, 4.2].forEach((cx) =>
    [-4.2, 4.2].forEach((cz) => {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.3, 8), cornerLightMat);
      cone.position.set(cx, 0.26, cz);
      padGroup.add(cone);
    })
  );
  worldRoot.add(padGroup);

  // ==========================================================
  // 3. WOODEN TRAIL SIGNPOSTS
  // ==========================================================
  function addSignpost(px, pz, rotY, lines) {
    const py = getTerrainHeight(px, pz);
    const sg = new THREE.Group();
    sg.position.set(px, py, pz);
    sg.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 8), woodDarkMat);
    post.position.y = 1.25;
    post.castShadow = true;
    const tex = makeSignTexture(lines);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.25, 0.14),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })
    );
    board.position.y = 2.05;
    board.castShadow = true;
    sg.add(post, board);
    worldRoot.add(sg);
  }

  addSignpost(-3.6, -94, 0.25, [
    `← ${cfg.biomes.plains.toUpperCase()}`,
    `↓ ${cfg.biomes.lake.toUpperCase()}`,
    `→ ${cfg.biomes.swamp.toUpperCase()}`
  ]);
  addSignpost(-42, -38, 0.6, [`← ${cfg.biomes.plains.toUpperCase()}`, 'Stay Low or Prone!']);
  addSignpost(4.5, 20, 0.1, [`${cfg.landmarks.duckBlind.name.toUpperCase()} ↓`, 'Boat Dock Nearby!']);
  addSignpost(96, 13, -0.5, [`${cfg.landmarks.swampStand.name.toUpperCase()} →`, 'Camo Boat at Dock!']);

  // ==========================================================
  // 4. ELEVATED SWAMP STAND + LADDER
  // ==========================================================
  const stX = LANDMARKS.swampStand.x;
  const stZ = LANDMARKS.swampStand.z;
  const stY = getTerrainHeight(stX, stZ);
  const deckRelY = 4.25;

  const standGroup = new THREE.Group();
  standGroup.position.set(stX, stY, stZ);
  worldRoot.add(standGroup);

  [
    [-1.7, -1.7],
    [1.7, -1.7],
    [-1.7, 1.7],
    [1.7, 1.7]
  ].forEach(([px, pz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, deckRelY + 2.3, 8), woodDarkMat);
    leg.position.set(px, (deckRelY + 2.3) / 2, pz);
    leg.castShadow = true;
    standGroup.add(leg);
  });

  const standDeck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 3.8), floorMat);
  standDeck.position.set(0, deckRelY, 0);
  standDeck.castShadow = true;
  standDeck.receiveShadow = true;
  standGroup.add(standDeck);

  const wLow = 1.05;
  [
    [0, -1.78, 3.6, 0.16],
    [0, 1.78, 3.6, 0.16],
    [1.78, 0, 0.16, 3.6],
    [-1.78, 0, 0.16, 3.6]
  ].forEach(([wx, wz, ww, wd]) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(ww, wLow, wd), woodWallMat);
    w.position.set(wx, deckRelY + 0.11 + wLow / 2, wz);
    w.castShadow = true;
    standGroup.add(w);
  });

  const standRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.3, 4), roofMat);
  standRoof.rotation.y = Math.PI / 4;
  standRoof.position.set(0, deckRelY + 2.85, 0);
  standRoof.castShadow = true;
  standGroup.add(standRoof);

  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(-2.9, 0, 0);
  ladderGroup.rotation.z = -0.34;
  [-0.36, 0.36].forEach((lzSide) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 5.0, 0.11), woodDarkMat);
    rail.position.set(0, 2.35, lzSide);
    rail.castShadow = true;
    ladderGroup.add(rail);
  });
  for (let r = 0; r < 10; r++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.72), floorMat);
    rung.position.set(0, 0.45 + r * 0.44, 0);
    ladderGroup.add(rung);
  }
  standGroup.add(ladderGroup);

  const swampStandData = {
    climbUpPos: new THREE.Vector3(stX, stY + deckRelY + 0.15, stZ),
    climbDownPos: new THREE.Vector3(stX - 4.4, getTerrainHeight(stX - 4.4, stZ), stZ),
    floorY: stY + deckRelY + 0.15,
    deckBounds: { minX: stX - 1.5, maxX: stX + 1.5, minZ: stZ - 1.5, maxZ: stZ + 1.5 }
  };

  interactables.push({
    id: 'swamp_stand_up',
    type: 'climb_up',
    label: `[E] Climb Up ${cfg.landmarks.swampStand.name}`,
    pos: new THREE.Vector3(stX - 3.6, stY + 1.1, stZ),
    radius: 3.3
  });
  interactables.push({
    id: 'swamp_stand_down',
    type: 'climb_down',
    label: '[E] Climb Down Ladder',
    pos: swampStandData.climbUpPos.clone().add(new THREE.Vector3(0, 0.8, 0)),
    radius: 2.8
  });

  // ==========================================================
  // 5. SHORELINE DUCK BLIND
  // ==========================================================
  const dbX = LANDMARKS.duckBlind.x;
  const dbZ = LANDMARKS.duckBlind.z;
  const dbY = getTerrainHeight(dbX, dbZ);

  const blindGroup = new THREE.Group();
  blindGroup.position.set(dbX, dbY, dbZ);
  worldRoot.add(blindGroup);

  const camoBrushMat = new THREE.MeshStandardMaterial({
    color: mapId === 'safari' ? 0x8f7a38 : 0x4b6e2f,
    roughness: 0.9
  });
  const blindFloor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 3.4), floorMat);
  blindFloor.position.set(0, 0.08, 0);
  blindFloor.receiveShadow = true;
  blindGroup.add(blindFloor);

  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.35, 3.4), woodWallMat);
  sideL.position.set(-2.1, 1.22, 0);
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.35, 3.4), woodWallMat);
  sideR.position.set(2.1, 1.22, 0);
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.92, 0.24), woodWallMat);
  frontWall.position.set(0, 0.52, 1.6);
  const backL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.35, 0.22), woodWallMat);
  backL.position.set(-1.55, 1.22, -1.6);
  const backR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.35, 0.22), woodWallMat);
  backR.position.set(1.55, 1.22, -1.6);
  const blindRoof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 2.3), camoBrushMat);
  blindRoof.position.set(0, 2.52, -0.55);
  blindRoof.rotation.x = -0.14;

  for (let i = -3; i <= 3; i++) {
    const brush = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 6), camoBrushMat);
    brush.position.set(i * 0.58, 0.44, 1.82);
    blindGroup.add(brush);
  }
  blindGroup.add(sideL, sideR, frontWall, backL, backR, blindRoof);

  // Floating Decoy
  const decoyGroup = new THREE.Group();
  const decoyBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshStandardMaterial({ map: getTexture('duckFeathers'), roughness: 0.7 })
  );
  decoyBody.scale.set(0.85, 0.65, 1.35);
  const decoyHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x1a683b, roughness: 0.6 })
  );
  decoyHead.position.set(0, 0.18, 0.24);
  decoyGroup.add(decoyBody, decoyHead);
  decoyGroup.position.set(dbX + 3.5, WATER_Y + 0.04, dbZ + 14);
  worldRoot.add(decoyGroup);

  const duckBlindData = {
    insidePos: new THREE.Vector3(dbX, dbY + 0.18, dbZ + 0.35),
    exitPos: new THREE.Vector3(dbX, getTerrainHeight(dbX, dbZ - 3.6), dbZ - 3.6),
    bounds: { minX: dbX - 2.3, maxX: dbX + 2.3, minZ: dbZ - 1.8, maxZ: dbZ + 1.8 }
  };

  interactables.push({
    id: 'duck_blind',
    type: 'duck_blind',
    label: `[E] Step Into ${cfg.landmarks.duckBlind.name}`,
    pos: new THREE.Vector3(dbX, dbY + 1.0, dbZ - 2.3),
    radius: 3.0
  });

  // ==========================================================
  // 6. WOODEN BOAT DOCKS (Lake Dock & Swamp Dock)
  // ==========================================================
  function buildDock(dx, dz, dirX, dirZ) {
    const dockGroup = new THREE.Group();
    const len = 8.0;
    const width = 2.4;
    const deckY = WATER_Y + 0.45;
    dockGroup.position.set(dx, 0, dz);
    dockGroup.rotation.y = Math.atan2(dirX, dirZ);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, len), floorMat);
    deck.position.set(0, deckY, len / 2 - 1.0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    dockGroup.add(deck);

    [-0.95, 0.95].forEach((px) => {
      [0.2, 3.2, 6.2].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.8, 8), woodDarkMat);
        post.position.set(px, deckY - 0.6, pz);
        post.castShadow = true;
        dockGroup.add(post);
      });
    });
    worldRoot.add(dockGroup);
  }

  // Lake Dock extending South (+Z) into Crystal Lake / Watering Hole / Glacier Lake
  buildDock(LANDMARKS.lakeDock.x, LANDMARKS.lakeDock.z - 2.5, 0, 1);
  // Swamp Dock extending East (+X) into Croc Swamp / Croc River / Moose Bog
  buildDock(LANDMARKS.swampDock.x - 2.0, LANDMARKS.swampDock.z, 1, 0);

  function updateStructures(time) {
    const flicker = 0.85 + Math.sin(time * 14) * 0.15 + Math.cos(time * 23) * 0.08;
    flameMesh.scale.set(flicker, 0.85 + Math.sin(time * 19) * 0.22, flicker);
    lodgeLight.intensity = 4.2 + Math.sin(time * 11) * 0.35;

    decoyGroup.position.y = WATER_Y + 0.03 + Math.sin(time * 2.2) * 0.025;
    decoyGroup.rotation.z = Math.sin(time * 1.6) * 0.06;
  }

  return {
    wallColliders,
    interactables,
    trophyInteractables,
    rebuildTrophies,
    swampStandData,
    duckBlindData,
    updateStructures,
    lodgeBounds: {
      minX: lx - 7.1,
      maxX: lx + 7.1,
      minZ: lz - 5.6,
      maxZ: lz + 8.8
    }
  };
}
