import * as THREE from 'three';
import { LANDMARKS, getTerrainHeight, WATER_Y } from './world.js';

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

  // Subtle wood grain
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 24; y < 240; y += 22) {
    ctx.fillRect(16, y, 480, 3);
  }

  ctx.fillStyle = textCol;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (lines.length === 1) {
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(lines[0], 256, 128);
  } else {
    ctx.font = 'bold 38px Georgia, serif';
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
  ctx.font = 'bold 26px Georgia, serif';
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
  if (species === 'bison') {
    const furMat = new THREE.MeshLambertMaterial({ color: 0x4f301a, flatShading: true });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x2a180d, flatShading: true });
    const hornMat = new THREE.MeshLambertMaterial({ color: 0xd9cfb8, flatShading: true });

    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.36), darkMat);
    neck.position.set(0, -0.04, 0.12);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.36), furMat);
    head.position.set(0, 0.04, 0.32);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.2), darkMat);
    snout.position.set(0, -0.05, 0.48);

    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 5), hornMat);
      horn.position.set(side * 0.22, 0.2, 0.3);
      horn.rotation.z = -side * 0.6;
      horn.rotation.x = 0.25;
      g.add(horn);
    });
    g.add(neck, head, snout);
  } else if (species === 'croc') {
    const scaleMat = new THREE.MeshLambertMaterial({ color: 0x426630, flatShading: true });
    const toothMat = new THREE.MeshLambertMaterial({ color: 0xf5f2e6, flatShading: true });
    const eyeMat = new THREE.MeshLambertMaterial({ color: 0xebd134, flatShading: true });

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.32), scaleMat);
    skull.position.set(0, 0, 0.18);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.46), scaleMat);
    snout.position.set(0, -0.02, 0.48);
    for (let i = 0; i < 4; i++) {
      [-1, 1].forEach((side) => {
        const t = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 4), toothMat);
        t.position.set(side * 0.08, -0.07, 0.34 + i * 0.1);
        t.rotation.x = Math.PI;
        g.add(t);
      });
    }
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), eyeMat);
      eye.position.set(side * 0.11, 0.09, 0.26);
      g.add(eye);
    });
    g.add(skull, snout);
  } else if (species === 'duck' || species === 'goose') {
    const isGoose = species === 'goose';
    const bodyCol = isGoose ? 0x7b634b : 0x6b5642;
    const headCol = isGoose ? 0x242424 : 0x1a683b;
    const billCol = isGoose ? 0x262626 : 0xe8a825;

    const body = new THREE.Mesh(
      new THREE.DodecahedronGeometry(isGoose ? 0.22 : 0.17, 0),
      new THREE.MeshLambertMaterial({ color: bodyCol, flatShading: true })
    );
    body.scale.set(0.9, 0.85, 1.35);
    body.position.set(0, -0.02, 0.18);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.06, isGoose ? 0.28 : 0.18, 5),
      new THREE.MeshLambertMaterial({ color: headCol, flatShading: true })
    );
    neck.position.set(0, 0.14, 0.3);
    neck.rotation.x = 0.45;
    const head = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.085, 0),
      new THREE.MeshLambertMaterial({ color: headCol, flatShading: true })
    );
    head.position.set(0, isGoose ? 0.27 : 0.22, 0.36);
    const bill = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.12, 4),
      new THREE.MeshLambertMaterial({ color: billCol, flatShading: true })
    );
    bill.rotation.x = Math.PI / 2;
    bill.position.set(0, isGoose ? 0.26 : 0.21, 0.45);
    g.add(body, neck, head, bill);
  }
  return g;
}

export function createStructures(scene) {
  const wallColliders = []; // { minX, maxX, minZ, maxZ }
  const interactables = [];

  const woodWallMat = new THREE.MeshLambertMaterial({ color: 0x8c5933, flatShading: true });
  const woodDarkMat = new THREE.MeshLambertMaterial({ color: 0x56351c, flatShading: true });
  const floorMat = new THREE.MeshLambertMaterial({ color: 0x9b6d43, flatShading: true });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x3b4d38, flatShading: true });
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x7c7f82, flatShading: true });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xaedbf2 });

  // ==========================================================
  // 1. MAIN HUNTING LODGE (x: 0, z: -115, y: 6.0)
  // ==========================================================
  const lx = LANDMARKS.lodge.x;
  const lz = LANDMARKS.lodge.z;
  const ly = getTerrainHeight(lx, lz); // ~6.0

  const lodgeGroup = new THREE.Group();
  lodgeGroup.position.set(lx, ly, lz);
  scene.add(lodgeGroup);

  // Main timber floor + front porch (+0.08m above terrain to prevent z-fighting)
  const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.18, 11), floorMat);
  mainFloor.position.set(0, 0.08, 0);
  mainFloor.receiveShadow = true;
  lodgeGroup.add(mainFloor);

  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.18, 3.2), woodDarkMat);
  porchFloor.position.set(0, 0.06, 7.1);
  porchFloor.receiveShadow = true;
  lodgeGroup.add(porchFloor);

  // Wide front steps
  const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 1.3), woodDarkMat);
  stepMesh.position.set(0, 0.01, 9.2);
  stepMesh.receiveShadow = true;
  lodgeGroup.add(stepMesh);

  // Walls (height 4.1m)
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

  addLodgeWall(0, -5.3, 14, 0.45); // North back wall
  addLodgeWall(-6.8, 0, 0.45, 11); // West wall
  addLodgeWall(6.8, 0, 0.45, 11);  // East wall
  // South front wall split around wide 3.0m open doorway (x: -1.5 to +1.5)
  addLodgeWall(-4.25, 5.3, 5.5, 0.45);
  addLodgeWall(4.25, 5.3, 5.5, 0.45);

  // Header lintel above doorway
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 0.48), woodDarkMat);
  doorHeader.position.set(0, 3.74, 5.3);
  lodgeGroup.add(doorHeader);

  // Porch pillars & railing
  [-6.4, -2.1, 2.1, 6.4].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.28), woodDarkMat);
    post.position.set(px, 2.0, 8.45);
    post.castShadow = true;
    lodgeGroup.add(post);
  });
  [-4.25, 4.25].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.16, 0.16), woodDarkMat);
    rail.position.set(rx, 1.05, 8.45);
    lodgeGroup.add(rail);
  });

  // Cross-pane Windows on front wall (sketch 1!)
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

  // Pitched Roof (covers lodge + porch)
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

  // Gables (triangular fill front & back)
  const gableGeo = new THREE.ConeGeometry(7.0, 2.7, 4);
  gableGeo.rotateY(Math.PI / 4);
  const gableMesh = new THREE.Mesh(gableGeo, woodDarkMat);
  gableMesh.scale.set(1.04, 1.0, 1.55);
  gableMesh.position.set(0, 5.4, 1.2);
  lodgeGroup.add(gableMesh);

  // Lodge Sign over front porch
  const lodgeSignTex = makeSignTexture(['HUNTERS TRIP LODGE'], '#4f2f16', '#ffe49e', '#2d1a0b');
  const lodgeSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.9, 0.14),
    new THREE.MeshLambertMaterial({ map: lodgeSignTex })
  );
  lodgeSign.position.set(0, 3.85, 8.6);
  lodgeGroup.add(lodgeSign);

  // Stone Chimney & Cozy Fireplace (North interior wall)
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
  const flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 5), flameMat);
  flameMesh.position.set(0, 0.65, -4.15);
  lodgeGroup.add(flameMesh);

  const lodgeLight = new THREE.PointLight(0xffb463, 4.4, 24);
  lodgeLight.position.set(0, 2.9, -1.0);
  lodgeGroup.add(lodgeLight);

  // Cozy Red Hunting Rug
  const rugMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 0.04, 3.8),
    new THREE.MeshLambertMaterial({ color: 0x8f2d28, flatShading: true })
  );
  rugMesh.position.set(0, 0.19, -0.4);
  rugMesh.receiveShadow = true;
  lodgeGroup.add(rugMesh);

  // Gunsmith Workbench (East interior)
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
  // Display rifle on bench
  const displayBarrel = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.1, 0.1),
    new THREE.MeshLambertMaterial({ color: 0x2b3036, flatShading: true })
  );
  displayBarrel.position.set(0, 1.12, 0.05);
  const benchSignTex = makeSignTexture(['GUNSMITH WORKBENCH', 'Press [E] or [G]'], '#382a1e', '#ffd478', '#b8862d');
  const benchSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.72, 0.1),
    new THREE.MeshLambertMaterial({ map: benchSignTex })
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

  // Lodge Outfitter Ledger / Challenges Table (West interior)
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
    new THREE.MeshLambertMaterial({ map: deskSignTex })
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

  // 12 Wall Trophy Mount Slots inside the Lodge
  const trophySlots = [
    // North wall left & right of fireplace
    { x: -4.8, y: 2.55, z: -5.0, ry: 0 },
    { x: -2.9, y: 2.55, z: -5.0, ry: 0 },
    { x: 2.9, y: 2.55, z: -5.0, ry: 0 },
    { x: 4.8, y: 2.55, z: -5.0, ry: 0 },
    // West wall
    { x: -6.5, y: 2.55, z: -3.2, ry: Math.PI / 2 },
    { x: -6.5, y: 2.55, z: -0.6, ry: Math.PI / 2 },
    { x: -6.5, y: 2.55, z: 2.0, ry: Math.PI / 2 },
    { x: -6.5, y: 2.55, z: 4.0, ry: Math.PI / 2 },
    // East wall
    { x: 6.5, y: 2.55, z: -3.2, ry: -Math.PI / 2 },
    { x: 6.5, y: 2.55, z: -0.6, ry: -Math.PI / 2 },
    { x: 6.5, y: 2.55, z: 2.0, ry: -Math.PI / 2 },
    { x: 6.5, y: 2.55, z: 4.0, ry: -Math.PI / 2 }
  ];

  const trophyGroup = new THREE.Group();
  lodgeGroup.add(trophyGroup);
  const trophyInteractables = [];

  function rebuildTrophies(trophies = []) {
    while (trophyGroup.children.length > 0) {
      trophyGroup.remove(trophyGroup.children[0]);
    }
    trophyInteractables.length = 0;

    const plaqueMat = new THREE.MeshLambertMaterial({ color: 0x4b2a14, flatShading: true });
    const emptyMat = new THREE.MeshLambertMaterial({ color: 0x623b1e, flatShading: true });

    trophySlots.forEach((slot, idx) => {
      const holder = new THREE.Group();
      holder.position.set(slot.x, slot.y, slot.z);
      holder.rotation.y = slot.ry;

      const t = trophies[idx];
      const shield = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.34, 0.08, 6),
        t ? plaqueMat : emptyMat
      );
      shield.rotation.x = Math.PI / 2;
      holder.add(shield);

      if (t) {
        const head = buildMiniTrophyHead(t.species);
        holder.add(head);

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
  // 2. OUTBUILDING / SUPPLY CABIN (Sketch 1 top-left cabin!)
  // ==========================================================
  const sx = -18;
  const sz = -114;
  const sy = getTerrainHeight(sx, sz);
  const shedGroup = new THREE.Group();
  shedGroup.position.set(sx, sy, sz);
  const shedBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 5.2), woodWallMat);
  shedBody.position.set(0, 1.6, 0);
  shedBody.castShadow = true;
  shedBody.receiveShadow = true;
  const shedDoor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.14), woodDarkMat);
  shedDoor.position.set(0, 1.15, 2.62);
  const shedRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.0, 4), roofMat);
  shedRoof.rotation.y = Math.PI / 4;
  shedRoof.position.set(0, 4.1, 0);
  shedRoof.castShadow = true;
  shedGroup.add(shedBody, shedDoor, shedRoof);
  scene.add(shedGroup);
  wallColliders.push({
    minX: sx - 3.1,
    maxX: sx + 3.1,
    minZ: sz - 2.9,
    maxZ: sz + 2.9
  });

  // ==========================================================
  // 3. WOODEN TRAIL SIGNPOSTS
  // ==========================================================
  function addSignpost(px, pz, rotY, lines) {
    const py = getTerrainHeight(px, pz);
    const sg = new THREE.Group();
    sg.position.set(px, py, pz);
    sg.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 0.22), woodDarkMat);
    post.position.y = 1.25;
    post.castShadow = true;
    const tex = makeSignTexture(lines);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 1.2, 0.14),
      new THREE.MeshLambertMaterial({ map: tex })
    );
    board.position.y = 2.05;
    board.castShadow = true;
    sg.add(post, board);
    scene.add(sg);
  }

  addSignpost(-3.6, -94, 0.25, ['← BISON PLAINS', '↓ LAKE & DUCKS', '→ CROC SWAMP']);
  addSignpost(-42, -38, 0.6, ['← BISON PLAINS', 'Stay Low or Prone!']);
  addSignpost(5.2, 20, 0.1, ['LAKE DUCK BLIND ↓', 'Bring Your Shotgun!']);
  addSignpost(96, 13, -0.5, ['CROC SWAMP STAND →', 'Climb the Ladder!']);

  // ==========================================================
  // 4. ELEVATED SWAMP HUNTING STAND + LADDER (Sketch 1!)
  // ==========================================================
  const stX = LANDMARKS.swampStand.x;
  const stZ = LANDMARKS.swampStand.z;
  const stY = getTerrainHeight(stX, stZ);
  const deckRelY = 4.25;

  const standGroup = new THREE.Group();
  standGroup.position.set(stX, stY, stZ);
  scene.add(standGroup);

  // 4 Tall Stilts
  [
    [-1.7, -1.7],
    [1.7, -1.7],
    [-1.7, 1.7],
    [1.7, 1.7]
  ].forEach(([px, pz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, deckRelY + 2.3, 0.26), woodDarkMat);
    leg.position.set(px, (deckRelY + 2.3) / 2, pz);
    leg.castShadow = true;
    standGroup.add(leg);
  });

  // Platform Deck
  const standDeck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 3.8), floorMat);
  standDeck.position.set(0, deckRelY, 0);
  standDeck.castShadow = true;
  standDeck.receiveShadow = true;
  standGroup.add(standDeck);

  // Waist-high wooden railing walls on all 4 sides (leaving shooting windows open!)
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

  // Overhead Canopy Roof
  const standRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.3, 4), roofMat);
  standRoof.rotation.y = Math.PI / 4;
  standRoof.position.set(0, deckRelY + 2.85, 0);
  standRoof.castShadow = true;
  standGroup.add(standRoof);

  // Angled Wooden Ladder on West (-X) dry side (directly like sketch 1!)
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
    deckBounds: {
      minX: stX - 1.5,
      maxX: stX + 1.5,
      minZ: stZ - 1.5,
      maxZ: stZ + 1.5
    }
  };

  interactables.push({
    id: 'swamp_stand_up',
    type: 'climb_up',
    label: '[E] Climb Up Swamp Hunting Stand',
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
  // 5. SHORELINE DUCK BLIND (Sketch 2!)
  // ==========================================================
  const dbX = LANDMARKS.duckBlind.x;
  const dbZ = LANDMARKS.duckBlind.z;
  const dbY = getTerrainHeight(dbX, dbZ);

  const blindGroup = new THREE.Group();
  blindGroup.position.set(dbX, dbY, dbZ);
  scene.add(blindGroup);

  const camoBrushMat = new THREE.MeshLambertMaterial({ color: 0x4b6e2f, flatShading: true });
  const blindFloor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 3.4), floorMat);
  blindFloor.position.set(0, 0.08, 0);
  blindFloor.receiveShadow = true;
  blindGroup.add(blindFloor);

  // Side walls, front shooting bench wall (+Z facing Lake), open back (-Z entrance)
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

  // Camouflage reed tufts around the blind front
  for (let i = -3; i <= 3; i++) {
    const brush = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 5), camoBrushMat);
    brush.position.set(i * 0.58, 0.44, 1.82);
    blindGroup.add(brush);
  }
  blindGroup.add(sideL, sideR, frontWall, backL, backR, blindRoof);

  // Floating Wooden Duck Decoy out on the lake in front of the blind!
  const decoyGroup = new THREE.Group();
  const decoyBody = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.24, 0),
    new THREE.MeshLambertMaterial({ color: 0x6b533b, flatShading: true })
  );
  decoyBody.scale.set(0.85, 0.65, 1.35);
  const decoyHead = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.11, 0),
    new THREE.MeshLambertMaterial({ color: 0x1a683b, flatShading: true })
  );
  decoyHead.position.set(0, 0.18, 0.24);
  decoyGroup.add(decoyBody, decoyHead);
  decoyGroup.position.set(dbX + 3.5, WATER_Y + 0.04, dbZ + 14);
  scene.add(decoyGroup);

  const duckBlindData = {
    insidePos: new THREE.Vector3(dbX, dbY + 0.18, dbZ + 0.35),
    exitPos: new THREE.Vector3(dbX, getTerrainHeight(dbX, dbZ - 3.6), dbZ - 3.6),
    bounds: { minX: dbX - 2.3, maxX: dbX + 2.3, minZ: dbZ - 1.8, maxZ: dbZ + 1.8 }
  };

  interactables.push({
    id: 'duck_blind',
    type: 'duck_blind',
    label: '[E] Step Into Duck Blind (Best Bird View)',
    pos: new THREE.Vector3(dbX, dbY + 1.0, dbZ - 2.3),
    radius: 3.0
  });

  function updateStructures(time) {
    // Cozy fireplace flame flicker
    const flicker = 0.85 + Math.sin(time * 14) * 0.15 + Math.cos(time * 23) * 0.08;
    flameMesh.scale.set(flicker, 0.85 + Math.sin(time * 19) * 0.22, flicker);
    lodgeLight.intensity = 2.1 + Math.sin(time * 11) * 0.28;

    // Gentle bob on lake decoy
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
