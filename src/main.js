import * as THREE from 'three';
import './style.css';
import { loadSave, writeSave, resetSave, evaluateChallenges, CHALLENGES } from './save.js';
import { MOD_MAP, MOD_SLOTS, computeWeaponStats, getModsForSlot, countSillyUnlocked } from './mods.js';
import { sound } from './audio.js';
import { createWorld, MAP_CONFIGS, LANDMARKS, getTerrainHeight, getBiomeAt, getActiveMapConfig, HALF_WORLD } from './world.js';
import { createStructures } from './structures.js';
import { createAnimalManager, SPECIES_INFO } from './animals.js';
import { createDog } from './dog.js';
import { createAtv } from './atv.js';
import { createBoatManager } from './boat.js';
import { createHelicopter } from './helicopter.js';
import { createWeaponSystem } from './weapons.js';
import { createFieldMap } from './map.js';

// === STATE & SAVE ===
let saveState = loadSave();
sound.setMuted(saveState.muted);

// === DOM REFS ===
const canvas = document.getElementById('game-canvas');
const titleScreen = document.getElementById('title-screen');
const saveSummaryEl = document.getElementById('save-summary');
const resetConfirmEl = document.getElementById('reset-confirm');
const hudEl = document.getElementById('hud');
const scopeOverlayEl = document.getElementById('scope-overlay');
const scopeTintEl = document.getElementById('scope-tint');
const scopeReticleEl = document.getElementById('scope-reticle');
const scopeReadoutEl = document.getElementById('scope-readout');
const crosshairEl = document.getElementById('crosshair');
const hitMarkerEl = document.getElementById('hit-marker');
const compassTrackEl = document.getElementById('compass-track');
const hudCashEl = document.getElementById('hud-cash');
const hudBiomeEl = document.getElementById('hud-biome');
const hudStanceEl = document.getElementById('hud-stance');
const hudBreathEl = document.getElementById('hud-breath');
const stealthFillEl = document.getElementById('stealth-fill');
const hudDogEl = document.getElementById('hud-dog');
const weaponPanelEl = document.getElementById('weapon-panel');
const atvPanelEl = document.getElementById('atv-panel');
const atvSpeedEl = document.getElementById('atv-speed');
const heliPanelEl = document.getElementById('heli-panel');
const heliReadoutEl = document.getElementById('heli-readout');
const boatBannerEl = document.getElementById('boat-banner');
const boatSpeedEl = document.getElementById('boat-speed');
const weaponNameEl = document.getElementById('weapon-name');
const ammoReadoutEl = document.getElementById('ammo-readout');
const activeModsChipsEl = document.getElementById('active-mods-chips');
const interactPromptEl = document.getElementById('interact-prompt');
const lockHintEl = document.getElementById('lock-hint');
const toastStackEl = document.getElementById('toast-stack');

const gunsmithModalEl = document.getElementById('gunsmith-modal');
const gsOrbitZoneEl = document.getElementById('gunsmith-orbit-zone');
const gsCashEl = document.getElementById('gs-cash');
const gsSlotTabsEl = document.getElementById('gs-slot-tabs');
const gsStatsEl = document.getElementById('gs-stats');
const gsModListEl = document.getElementById('gs-mod-list');

const harvestModalEl = document.getElementById('harvest-modal');
const harvestMedalEl = document.getElementById('harvest-medal-badge');
const harvestSpeciesEl = document.getElementById('harvest-species');
const harvestDetailsEl = document.getElementById('harvest-details');
const harvestBonusesEl = document.getElementById('harvest-bonuses');
const btnHarvestSell = document.getElementById('btn-harvest-sell');
const btnHarvestMount = document.getElementById('btn-harvest-mount');
const harvestLodgeNoteEl = document.getElementById('harvest-lodge-note');

const mapModalEl = document.getElementById('map-modal');
const mapModalTitleEl = document.getElementById('map-modal-title');
const mapCanvas = document.getElementById('field-map-canvas');
const journalModalEl = document.getElementById('journal-modal');
const helpModalEl = document.getElementById('help-modal');
const trophyInspectModalEl = document.getElementById('trophy-inspect-modal');

// === THREE.JS RENDERER & MAIN SCENE ===
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
canvas.tabIndex = 0;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.autoClear = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 650);
camera.rotation.order = 'YXZ';

const worldRoot = new THREE.Group();
scene.add(worldRoot);

const weapons = createWeaponSystem(scene);
weapons.rebuildActiveWeapons(saveState);
const fieldMap = createFieldMap(mapCanvas);

let world = null;
let structures = null;
let animalManager = null;
let dog = null;
let atv = null;
let boatManager = null;
let heli = null;

// === PLAYER & GAME STATE ===
let mode = 'title'; // 'title' | 'play' | 'gunsmith' | 'harvest' | 'map' | 'journal' | 'help' | 'inspect'
const player = {
  pos: new THREE.Vector3(2.0, 6.0, -92),
  yaw: -0.22,
  pitch: 0.0,
  stance: 'stand',
  eyeHeight: 1.7,
  moving: false,
  sprinting: false,
  aiming: false,
  onAtv: false,
  onBoat: false,
  onHeli: false,
  inSwampStand: false,
  inGunsmith: false,
  footstepDist: 0,
  hitMarkerTimer: 0,
  hitMarkerVital: false,
  canvasInteracted: false
};

let gsWeapon = 'rifle';
let gsSlot = 'optic';
let gsFilter = 'all';
let pendingHarvest = null;
let currentInteractable = null;

// === INPUT HANDLING ===
const keys = {};
let isDraggingLook = false;
let dragMoved = 0;
let lastMouseX = 0;
let lastMouseY = 0;
let isOrbitDragging = false;
let lastOrbitX = 0;
let lastOrbitY = 0;

function clearWorldRoot() {
  while (worldRoot.children.length > 0) {
    const child = worldRoot.children[0];
    worldRoot.remove(child);
    child.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && typeof m.dispose === 'function') m.dispose();
        });
      }
    });
  }
}

function syncMapChoiceButtons(mapId) {
  document.querySelectorAll('.map-choice-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.map === mapId);
  });
  const cfg = getActiveMapConfig();
  mapModalTitleEl.textContent = `${cfg.name} — Field Map`;
  document.getElementById('ft-lodge').textContent = `🏠 ${cfg.landmarks.lodge.name}`;
  document.getElementById('ft-helipad').textContent = `🚁 ${cfg.landmarks.helipad.name}`;
  document.getElementById('ft-plains').textContent = `${mapId === 'safari' ? '🦁' : '🦬'} ${cfg.landmarks.plains.name}`;
  document.getElementById('ft-duckBlind').textContent = `🦆 ${cfg.landmarks.duckBlind.name}`;
  document.getElementById('ft-lakeDock').textContent = `🚤 ${cfg.landmarks.lakeDock.name}`;
  document.getElementById('ft-swampStand').textContent = `${mapId === 'canada' ? '🦌' : '🐊'} ${cfg.landmarks.swampStand.name}`;
  document.getElementById('ft-swampDock').textContent = `🚤 ${cfg.landmarks.swampDock.name}`;
}

function loadMap(mapId, showNotice = true) {
  player.onAtv = false;
  player.onBoat = false;
  player.onHeli = false;
  player.inSwampStand = false;
  player.stance = 'stand';
  player.aiming = false;
  sound.updateAtvEngine(false, 0);
  sound.updateBoatEngine(false, 0);
  sound.updateHeliEngine(false, 0);

  clearWorldRoot();
  world = createWorld(worldRoot, scene, mapId);
  structures = createStructures(worldRoot, mapId);
  structures.rebuildTrophies(saveState.trophies);
  animalManager = createAnimalManager(worldRoot, mapId);
  dog = createDog(worldRoot, new THREE.Vector3(4.5, getTerrainHeight(4.5, -99), -99));
  atv = createAtv(worldRoot);
  boatManager = createBoatManager(worldRoot);
  heli = createHelicopter(worldRoot);

  player.pos.set(2.0, getTerrainHeight(2.0, -92), -92);
  player.yaw = -0.22;
  player.pitch = 0.0;

  saveState.currentMap = mapId;
  writeSave(saveState);
  fieldMap.rebuildTerrain();
  syncMapChoiceButtons(mapId);

  if (showNotice) {
    showToast(`Traveled to ${MAP_CONFIGS[mapId].name}!`);
  }
}

loadMap(saveState.currentMap || 'valley', false);

function showToast(msg, duration = 3400) {
  const div = document.createElement('div');
  div.className = 'toast';
  div.textContent = msg;
  toastStackEl.appendChild(div);
  while (toastStackEl.children.length > 3) {
    toastStackEl.removeChild(toastStackEl.firstChild);
  }
  setTimeout(() => div.remove(), duration);
}

function exitPointerLockSafely() {
  try {
    if (document.pointerLockElement) document.exitPointerLock();
  } catch {}
}

function requestPointerLockSafely() {
  try {
    if (canvas.requestPointerLock) {
      const p = canvas.requestPointerLock();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  } catch {}
}

function setMode(nextMode) {
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  mode = nextMode;
  player.inGunsmith = nextMode === 'gunsmith';

  titleScreen.classList.toggle('hidden', nextMode !== 'title');
  hudEl.classList.toggle('hidden', nextMode !== 'play');
  gunsmithModalEl.classList.toggle('hidden', nextMode !== 'gunsmith');
  harvestModalEl.classList.toggle('hidden', nextMode !== 'harvest');
  mapModalEl.classList.toggle('hidden', nextMode !== 'map');
  journalModalEl.classList.toggle('hidden', nextMode !== 'journal');
  helpModalEl.classList.toggle('hidden', nextMode !== 'help');
  trophyInspectModalEl.classList.toggle('hidden', nextMode !== 'inspect');

  if (nextMode === 'play') {
    canvas.focus({ preventScroll: true });
  } else {
    player.aiming = false;
    world.setThermalMode(false);
    animalManager.setThermalHighlight(false);
    exitPointerLockSafely();
  }

  if (nextMode === 'gunsmith') {
    gsWeapon = weapons.state.activeKey === 'shotgun' ? 'shotgun' : 'rifle';
    weapons.switchSlot(gsWeapon, saveState);
    renderGunsmith();
  } else if (nextMode === 'map') {
    fieldMap.render(player.pos, player.yaw, atv.state.pos, dog.mesh.position, animalManager.animals, boatManager.boats, heli.state.pos);
  } else if (nextMode === 'journal') {
    renderJournal();
  }
}

function refreshTitleSummary() {
  const hasProgress =
    saveState.stats.harvested > 0 || saveState.trophies.length > 0 || saveState.cash !== 150 || saveState.unlockedMods.length > 8;
  if (hasProgress) {
    saveSummaryEl.classList.remove('hidden');
    saveSummaryEl.textContent = `Saved Trip: $${saveState.cash} Cash • ${saveState.trophies.length}/12 Lodge Trophies • ${saveState.stats.harvested} Harvests`;
    document.getElementById('btn-start').textContent = 'Continue Hunt';
  } else {
    saveSummaryEl.classList.add('hidden');
    document.getElementById('btn-start').textContent = 'Start Hunt';
  }
}
refreshTitleSummary();

function checkChallengesAndSave() {
  const sillyCount = countSillyUnlocked(saveState.unlockedMods);
  const completed = evaluateChallenges(saveState, sillyCount);
  for (const ch of completed) {
    sound.playTrophyFanfare();
    showToast(`🏆 Challenge Complete: ${ch.title} (+$${ch.reward})!`, 4500);
  }
  writeSave(saveState);
  updateCashDisplays();
}

function updateCashDisplays() {
  hudCashEl.textContent = `$${saveState.cash}`;
  gsCashEl.textContent = `$${saveState.cash}`;
}
updateCashDisplays();

// === INTERACTIONS & HARVEST ===
function openHarvestModal(animal) {
  const info = SPECIES_INFO[animal.species];
  const weightNorm = Math.max(0, Math.min(1, (animal.weightKg - info.minKg) / (info.maxKg - info.minKg)));
  const score = Math.round((weightNorm * 80 + (animal.hitVital ? 22 : 5)) * 10) / 10;

  let medal = 'BRONZE';
  let medalMult = 1.0;
  if (score >= 92) {
    medal = 'DIAMOND';
    medalMult = 1.65;
  } else if (score >= 70) {
    medal = 'GOLD';
    medalMult = 1.32;
  } else if (score >= 42) {
    medal = 'SILVER';
    medalMult = 1.14;
  }

  const wStats = computeWeaponStats(
    weapons.state.activeKey === 'shotgun' ? 'shotgun' : 'rifle',
    saveState.loadout[weapons.state.activeKey === 'shotgun' ? 'shotgun' : 'rifle']
  );
  let speciesBonus = 0;
  if (animal.species === 'bison') speciesBonus = wStats.bisonBonus;
  if (animal.species === 'croc') speciesBonus = wStats.crocBonus;
  if (animal.species === 'duck' || animal.species === 'goose') speciesBonus = wStats.birdBonus;

  const vitalMult = animal.hitVital ? 1.2 : 1.0;
  const totalMult = medalMult * vitalMult * (1 + wStats.cashBonus + speciesBonus);
  const cashPayout = Math.round(info.baseCash * totalMult);

  pendingHarvest = {
    animal,
    species: animal.species,
    label: info.label,
    weightKg: animal.weightKg,
    weightText: `${animal.weightKg} kg`,
    distanceM: animal.hitDistance || Math.round(player.pos.distanceTo(animal.mesh.position)),
    vital: animal.hitVital,
    medal,
    score,
    cashPayout
  };

  harvestMedalEl.textContent = `${medal} TROPHY`;
  harvestSpeciesEl.textContent = info.label;
  harvestDetailsEl.innerHTML = `
    <div class="harvest-cell">Weight<strong>${pendingHarvest.weightText}</strong></div>
    <div class="harvest-cell">Shot Distance<strong>${pendingHarvest.distanceM} m</strong></div>
    <div class="harvest-cell">Shot Placement<strong>${pendingHarvest.vital ? '💚 Vital Heart/Chest' : 'Body Hit'}</strong></div>
    <div class="harvest-cell">Trophy Score<strong>${score} pts</strong></div>
  `;

  const bonusParts = [];
  if (pendingHarvest.vital) bonusParts.push('+20% Vital Bonus');
  if (wStats.cashBonus > 0) bonusParts.push(`+${Math.round(wStats.cashBonus * 100)}% Mod Style Bonus`);
  if (speciesBonus > 0) bonusParts.push(`+${Math.round(speciesBonus * 100)}% Lucky Charm`);
  harvestBonusesEl.textContent = bonusParts.length ? bonusParts.join(' • ') : 'Clean Ethical Harvest';

  btnHarvestSell.textContent = `💰 Skin & Sell (+$${cashPayout})`;
  const full = saveState.trophies.length >= 12;
  btnHarvestMount.textContent = full ? '🏆 Replace Lowest Lodge Trophy' : '🏆 Mount Trophy in Lodge';
  harvestLodgeNoteEl.textContent = `Lodge Trophy Wall: ${saveState.trophies.length} / 12 plaques mounted`;

  setMode('harvest');
}

function finalizeHarvest(choice) {
  if (!pendingHarvest) return;
  const p = pendingHarvest;
  saveState.stats.harvested++;
  saveState.stats[p.species] = (saveState.stats[p.species] || 0) + 1;
  if (p.vital) saveState.stats.vitalShots++;

  if (choice === 'sell') {
    saveState.cash += p.cashPayout;
    saveState.stats.sold++;
    saveState.stats.moneyEarned += p.cashPayout;
    sound.playCash();
    showToast(`Sold ${p.label} for +$${p.cashPayout}!`);
  } else {
    const entry = {
      id: `${p.species}_${Date.now()}`,
      species: p.species,
      label: p.label,
      weightText: p.weightText,
      medal: p.medal,
      score: p.score,
      distanceM: p.distanceM,
      vital: p.vital
    };
    if (saveState.trophies.length >= 12) {
      let minIdx = 0;
      for (let i = 1; i < saveState.trophies.length; i++) {
        if (saveState.trophies[i].score < saveState.trophies[minIdx].score) minIdx = i;
      }
      saveState.trophies[minIdx] = entry;
    } else {
      saveState.trophies.push(entry);
    }
    saveState.stats.mounted++;
    structures.rebuildTrophies(saveState.trophies);
    sound.playTrophyFanfare();
    showToast(`Mounted ${p.medal} ${p.label} in your Lodge!`);
  }

  animalManager.harvestAnimal(p.animal);
  pendingHarvest = null;
  checkChallengesAndSave();
  setMode('play');
}

function disembarkBoat() {
  const activeBoat = boatManager.getActiveBoat();
  if (!activeBoat) return;
  const dry = boatManager.findNearestDryLand(activeBoat);
  if (!dry) {
    showToast('Steer closer to shore or a wooden dock to step ashore!');
    return;
  }
  activeBoat.occupied = false;
  player.onBoat = false;
  player.pos.copy(dry);
  sound.playFootstep('wood');
  showToast('Stepped ashore from Camo Boat.');
}

function triggerInteract() {
  if (mode !== 'play') return;

  if (player.onAtv) {
    player.onAtv = false;
    atv.state.occupied = false;
    player.pos.copy(atv.getDismountPos());
    showToast('Dismounted ATV');
    return;
  }

  if (player.onHeli) {
    if (!heli.canLandAndExit()) {
      showToast('Descend low (< 4.5m) over dry land before landing!');
      return;
    }
    player.onHeli = false;
    heli.state.occupied = false;
    player.pos.copy(heli.getDismountPos());
    showToast('Landed Hunting Helicopter!');
    return;
  }

  if (player.onBoat) {
    if (currentInteractable && currentInteractable.type === 'harvest') {
      openHarvestModal(currentInteractable.animal);
      return;
    }
    disembarkBoat();
    return;
  }

  if (!currentInteractable) return;
  const item = currentInteractable;

  if (item.type === 'harvest') {
    openHarvestModal(item.animal);
  } else if (item.type === 'atv') {
    player.onAtv = true;
    player.inSwampStand = false;
    player.aiming = false;
    atv.state.occupied = true;
    sound.playUiClick();
    showToast('Driving ATV! [W/S] Drive • [A/D] Steer • [F] Horn • [E] Dismount');
  } else if (item.type === 'boat') {
    player.onBoat = true;
    player.inSwampStand = false;
    item.boat.occupied = true;
    item.boat.firstPerson = true;
    player.yaw = item.boat.yaw + Math.PI;
    player.pitch = -0.03;
    sound.playUiClick();
    showToast('Camo Boat! [W/S/A/D] Steer • Aim & Shoot freely • [E] Harvest in water!');
  } else if (item.type === 'heli') {
    player.onHeli = true;
    player.inSwampStand = false;
    player.aiming = false;
    heli.state.occupied = true;
    sound.playUiClick();
    showToast('Helicopter Ready! Hold [Space] to Lift Off • [Shift] Descend • [W/S/A/D] Fly');
  } else if (item.type === 'workbench') {
    sound.playUiClick();
    setMode('gunsmith');
  } else if (item.type === 'journal') {
    sound.playUiClick();
    setMode('journal');
  } else if (item.type === 'climb_up') {
    player.inSwampStand = true;
    player.stance = 'stand';
    player.pos.copy(structures.swampStandData.climbUpPos);
    sound.playFootstep('wood');
    showToast('Climbed Hunting Stand! Spot targets below!');
  } else if (item.type === 'climb_down') {
    player.inSwampStand = false;
    player.pos.copy(structures.swampStandData.climbDownPos);
    sound.playFootstep('wood');
  } else if (item.type === 'duck_blind') {
    const dbb = structures.duckBlindData.bounds;
    const inside =
      player.pos.x > dbb.minX && player.pos.x < dbb.maxX && player.pos.z > dbb.minZ && player.pos.z < dbb.maxZ;
    if (inside) {
      player.pos.copy(structures.duckBlindData.exitPos);
      sound.playFootstep('grass');
      showToast('Stepped out of Duck Blind.');
    } else {
      player.pos.copy(structures.duckBlindData.insidePos);
      player.yaw = Math.PI;
      player.pitch = 0.04;
      weapons.switchSlot('shotgun', saveState);
      sound.playFootstep('wood');
      showToast('Inside Blind! Press [Q] to call birds closer!');
    }
  } else if (item.type === 'trophy') {
    const t = item.trophy;
    document.getElementById('inspect-medal').textContent = `${t.medal} LODGE MOUNT`;
    document.getElementById('inspect-title').textContent = t.label;
    document.getElementById('inspect-meta').textContent = `Weight: ${t.weightText} • Shot at ${t.distanceM}m • Score: ${t.score} pts ${t.vital ? '• Vital Shot!' : ''}`;
    setMode('inspect');
  }
}

function fastTravelTo(key) {
  player.onAtv = false;
  atv.state.occupied = false;
  player.onBoat = false;
  boatManager.boats.forEach((b) => (b.occupied = false));
  player.onHeli = false;
  heli.state.occupied = false;
  player.inSwampStand = false;
  player.stance = 'stand';

  if (key === 'lodge') {
    player.pos.set(2.0, getTerrainHeight(2.0, -92), -92);
    player.yaw = -0.22;
    player.pitch = 0.0;
  } else if (key === 'helipad') {
    const hx = LANDMARKS.helipad.x + 3.2;
    const hz = LANDMARKS.helipad.z + 2.4;
    player.pos.set(hx, getTerrainHeight(hx, hz), hz);
    player.yaw = 0.92;
    player.pitch = -0.04;
  } else if (key === 'plains') {
    player.pos.set(-76, getTerrainHeight(-76, -8), -8);
    player.yaw = 0.7;
    player.pitch = -0.02;
  } else if (key === 'duckBlind') {
    player.pos.copy(structures.duckBlindData.insidePos);
    player.yaw = Math.PI;
    player.pitch = 0.02;
    weapons.switchSlot('shotgun', saveState);
  } else if (key === 'lakeDock') {
    const lx = LANDMARKS.lakeDock.x;
    const lz = LANDMARKS.lakeDock.z;
    player.pos.set(lx, 0.45, lz);
    player.yaw = Math.PI * 0.92;
    player.pitch = -0.08;
  } else if (key === 'swampStand') {
    player.inSwampStand = true;
    player.pos.copy(structures.swampStandData.climbUpPos);
    player.yaw = -Math.PI * 0.68;
    player.pitch = -0.14;
    weapons.switchSlot('rifle', saveState);
  } else if (key === 'swampDock') {
    const sx = LANDMARKS.swampDock.x;
    const sz = LANDMARKS.swampDock.z;
    player.pos.set(sx, 0.45, sz);
    player.yaw = -Math.PI * 0.55;
    player.pitch = -0.08;
  }
  setMode('play');
  showToast(`Fast traveled to ${LANDMARKS[key]?.name || key}!`);
}

// === GUNSMITH UI ===
function renderGunsmith() {
  document.getElementById('gs-tab-rifle').classList.toggle('active', gsWeapon === 'rifle');
  document.getElementById('gs-tab-shotgun').classList.toggle('active', gsWeapon === 'shotgun');
  document.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === gsFilter);
  });

  gsSlotTabsEl.innerHTML = '';
  MOD_SLOTS.forEach((sl) => {
    const b = document.createElement('button');
    b.className = `slot-tab-btn${gsSlot === sl.id ? ' active' : ''}`;
    b.textContent = sl.label;
    b.onclick = () => {
      sound.playUiClick();
      gsSlot = sl.id;
      renderGunsmith();
    };
    gsSlotTabsEl.appendChild(b);
  });

  const st = computeWeaponStats(gsWeapon, saveState.loadout[gsWeapon]);
  const statBars = [
    { label: `Damage (${st.damage}${st.pellets > 1 ? `×${st.pellets}` : ''})`, pct: Math.min(100, (st.damage * Math.max(1, st.pellets * 0.4)) / 1.3) },
    { label: `Accuracy (${st.accuracy}%)`, pct: st.accuracy },
    { label: `Stealth (${100 - st.noise}%)`, pct: Math.max(8, 100 - st.noise + st.stealthBonus * 40) },
    { label: `Mag Capacity (${st.magSize})`, pct: Math.min(100, (st.magSize / 16) * 100) }
  ];
  gsStatsEl.innerHTML = statBars
    .map(
      (sb) => `
    <div class="stat-row">
      <span>${sb.label}</span>
      <div class="stat-bar"><div class="stat-bar-fill" style="width:${Math.round(sb.pct)}%"></div></div>
    </div>`
    )
    .join('');

  const items = getModsForSlot(gsWeapon, gsSlot).filter((m) => gsFilter === 'all' || m.category === gsFilter);
  const equippedId = saveState.loadout[gsWeapon][gsSlot];
  gsModListEl.innerHTML = '';

  items.forEach((mod) => {
    const owned = saveState.unlockedMods.includes(mod.id);
    const equipped = equippedId === mod.id;
    const canAfford = saveState.cash >= mod.price;

    const card = document.createElement('div');
    card.className = `mod-card${equipped ? ' equipped' : ''}`;
    card.innerHTML = `
      <div>
        <div class="mod-card-title">
          <span>${mod.name}</span>
          <span class="${mod.category === 'silly' ? 'tag-silly' : 'tag-realistic'}">${mod.category === 'silly' ? 'SILLY' : 'REALISTIC'}</span>
        </div>
        <div class="mod-card-desc">${mod.desc}</div>
      </div>
    `;

    const actionBtn = document.createElement('button');
    if (equipped) {
      actionBtn.className = 'btn btn-sm btn-secondary';
      actionBtn.textContent = 'Equipped';
      actionBtn.disabled = true;
    } else if (owned) {
      actionBtn.className = 'btn btn-sm btn-primary';
      actionBtn.textContent = 'Equip';
      actionBtn.onclick = () => {
        saveState.loadout[gsWeapon][gsSlot] = mod.id;
        weapons.rebuildActiveWeapons(saveState);
        sound.playUiClick();
        checkChallengesAndSave();
        renderGunsmith();
      };
    } else {
      actionBtn.className = `btn btn-sm ${canAfford ? 'btn-amber' : 'btn-secondary'}`;
      actionBtn.textContent = `Unlock ($${mod.price})`;
      actionBtn.onclick = () => {
        if (saveState.cash < mod.price) {
          sound.playEmptyClick();
          showToast(`Need $${mod.price - saveState.cash} more! Hunt animals & sell skins to earn cash!`);
          return;
        }
        saveState.cash -= mod.price;
        saveState.unlockedMods.push(mod.id);
        saveState.loadout[gsWeapon][gsSlot] = mod.id;
        weapons.rebuildActiveWeapons(saveState);
        sound.playCash();
        showToast(`Unlocked & equipped ${mod.name}!`);
        checkChallengesAndSave();
        renderGunsmith();
      };
    }
    card.appendChild(actionBtn);
    gsModListEl.appendChild(card);
  });
}

// === JOURNAL UI ===
function renderJournal() {
  const s = saveState.stats;
  const safariCount = (s.wildebeest || 0) + (s.buffalo || 0) + (s.lion || 0) + (s.tiger || 0);
  document.getElementById('journal-stats').innerHTML = `
    <div class="j-stat">Harvested<strong>${s.harvested}</strong></div>
    <div class="j-stat">Bison &amp; Moose<strong>${s.bison + (s.moose || 0)}</strong></div>
    <div class="j-stat">Crocs &amp; Bears<strong>${s.croc + (s.bear || 0)}</strong></div>
    <div class="j-stat">Safari Big 4<strong>${safariCount}</strong></div>
    <div class="j-stat">Ducks &amp; Geese<strong>${s.duck + s.goose}</strong></div>
    <div class="j-stat">Total Earned<strong>$${s.moneyEarned}</strong></div>
  `;

  document.getElementById('journal-challenges').innerHTML = CHALLENGES.map((ch) => {
    const done = saveState.completedChallenges.includes(ch.id);
    return `
      <div class="challenge-item${done ? ' done' : ''}">
        <strong>${done ? '✅' : '⬜'} ${ch.title} (+$${ch.reward})</strong>
        <div class="mod-card-desc">${ch.desc}</div>
      </div>
    `;
  }).join('');

  document.getElementById('trophy-count').textContent = saveState.trophies.length;
  const tGrid = document.getElementById('journal-trophies');
  if (saveState.trophies.length === 0) {
    tGrid.innerHTML = `<div class="panel-sub">No trophies mounted yet! Harvest an animal and choose "Mount Trophy in Lodge".</div>`;
  } else {
    tGrid.innerHTML = saveState.trophies
      .map(
        (t) => `
      <div class="trophy-card">
        <strong>${t.medal}</strong> • ${t.label}
        <div class="mod-card-desc">${t.weightText} • ${t.distanceM}m • ${t.score} pts</div>
      </div>`
      )
      .join('');
  }
}

// === UI EVENT LISTENERS ===
document.querySelectorAll('.map-choice-btn').forEach((btn) => {
  btn.onclick = () => {
    sound.ensureReady();
    sound.playUiClick();
    const mapId = btn.dataset.map;
    if (mapId !== saveState.currentMap) {
      loadMap(mapId, mode === 'play' || mode === 'map');
    }
    if (mode === 'map') {
      fieldMap.render(player.pos, player.yaw, atv.state.pos, dog.mesh.position, animalManager.animals, boatManager.boats, heli.state.pos);
    }
  };
});

document.getElementById('btn-start').onclick = () => {
  sound.ensureReady();
  sound.playUiClick();
  setMode('play');
  const cfg = getActiveMapConfig();
  showToast(`Welcome to ${cfg.name}! Ride the ATV [E], fly the Helicopter [E] at the Helipad, or take a Camo Boat!`);
};

document.getElementById('btn-title-controls').onclick = () => {
  sound.ensureReady();
  sound.playUiClick();
  setMode('help');
};

document.getElementById('btn-reset-save').onclick = () => resetConfirmEl.classList.remove('hidden');
document.getElementById('btn-reset-no').onclick = () => resetConfirmEl.classList.add('hidden');
document.getElementById('btn-reset-yes').onclick = () => {
  saveState = resetSave();
  loadMap('valley', false);
  weapons.rebuildActiveWeapons(saveState);
  updateCashDisplays();
  refreshTitleSummary();
  resetConfirmEl.classList.add('hidden');
  showToast('Save reset! Fresh start with $150.');
};

document.getElementById('btn-hud-map').onclick = () => setMode('map');
document.getElementById('btn-hud-gunsmith').onclick = () => setMode('gunsmith');
document.getElementById('btn-hud-journal').onclick = () => setMode('journal');
document.getElementById('btn-hud-help').onclick = () => setMode('help');
document.getElementById('btn-hud-mute').onclick = (e) => {
  sound.ensureReady();
  saveState.muted = !saveState.muted;
  sound.setMuted(saveState.muted);
  e.target.textContent = saveState.muted ? '🔇' : '🔊';
  writeSave(saveState);
};
document.getElementById('btn-hud-mute').textContent = saveState.muted ? '🔇' : '🔊';

document.getElementById('slot-btn-rifle').onclick = () => weapons.switchSlot('rifle', saveState);
document.getElementById('slot-btn-shotgun').onclick = () => weapons.switchSlot('shotgun', saveState);
document.getElementById('slot-btn-binocs').onclick = () => weapons.switchSlot('binoculars', saveState);

document.getElementById('btn-close-gunsmith').onclick = () => setMode('play');
document.getElementById('gs-tab-rifle').onclick = () => {
  gsWeapon = 'rifle';
  weapons.switchSlot('rifle', saveState);
  renderGunsmith();
};
document.getElementById('gs-tab-shotgun').onclick = () => {
  gsWeapon = 'shotgun';
  weapons.switchSlot('shotgun', saveState);
  renderGunsmith();
};
document.querySelectorAll('.filter-pill').forEach((btn) => {
  btn.onclick = () => {
    gsFilter = btn.dataset.filter;
    renderGunsmith();
  };
});
document.getElementById('btn-test-fire').onclick = () => {
  sound.ensureReady();
  weapons.triggerGunsmithTestFire(saveState);
};
document.getElementById('btn-toggle-spin').onclick = (e) => {
  weapons.state.gsAutoSpin = !weapons.state.gsAutoSpin;
  e.target.textContent = `Auto-Spin: ${weapons.state.gsAutoSpin ? 'ON' : 'OFF'}`;
};

btnHarvestSell.onclick = () => finalizeHarvest('sell');
btnHarvestMount.onclick = () => finalizeHarvest('mount');

document.getElementById('btn-close-map').onclick = () => setMode('play');
document.querySelectorAll('.travel-btn').forEach((btn) => {
  btn.onclick = () => fastTravelTo(btn.dataset.travel);
});
document.getElementById('btn-close-journal').onclick = () => setMode('play');
document.getElementById('btn-close-help').onclick = () => setMode('play');
document.getElementById('btn-help-resume').onclick = () => setMode('play');
document.getElementById('btn-return-title').onclick = () => {
  refreshTitleSummary();
  setMode('title');
};
document.getElementById('btn-close-inspect').onclick = () => setMode('play');

// Gunsmith 3D Orbit drag
gsOrbitZoneEl.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  isOrbitDragging = true;
  lastOrbitX = e.clientX;
  lastOrbitY = e.clientY;
  weapons.state.gsAutoSpin = false;
  document.getElementById('btn-toggle-spin').textContent = 'Auto-Spin: OFF';
});
window.addEventListener('pointermove', (e) => {
  if (isOrbitDragging && mode === 'gunsmith') {
    const dx = e.clientX - lastOrbitX;
    const dy = e.clientY - lastOrbitY;
    lastOrbitX = e.clientX;
    lastOrbitY = e.clientY;
    weapons.state.gsYaw += dx * 0.012;
    weapons.state.gsPitch = Math.max(-0.5, Math.min(0.6, weapons.state.gsPitch + dy * 0.008));
  }
});
window.addEventListener('pointerup', () => {
  isOrbitDragging = false;
});

// Gameplay Keyboard & Mouse
document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  const k = (e.key || '').toLowerCase();
  if (e.code === 'Space' && mode === 'play' && !player.onAtv && !player.onHeli) {
    e.preventDefault();
    sound.ensureReady();
    fireActiveWeapon();
  }
  if (!e.repeat) {
    if (e.code === 'KeyG' || k === 'g' || e.keyCode === 71) {
      if (mode === 'play') setMode('gunsmith');
      else if (mode === 'gunsmith') setMode('play');
    } else if (e.code === 'KeyM' || k === 'm' || e.keyCode === 77) {
      if (mode === 'play') setMode('map');
      else if (mode === 'map') setMode('play');
    } else if (e.code === 'KeyH' || k === 'h' || e.keyCode === 72) {
      if (mode === 'play') setMode('help');
      else if (mode === 'help') setMode('play');
    } else if (e.code === 'Escape') {
      if (mode === 'gunsmith' || mode === 'map' || mode === 'journal' || mode === 'inspect') {
        setMode('play');
      } else if (mode === 'help') {
        setMode('play');
      } else if (mode === 'play' && !document.pointerLockElement) {
        setMode('help');
      }
    }
  }

  if (mode !== 'play' || e.repeat) return;

  if (e.code === 'Digit1' || k === '1') weapons.switchSlot('rifle', saveState);
  else if (e.code === 'Digit2' || k === '2') weapons.switchSlot('shotgun', saveState);
  else if (e.code === 'Digit3' || e.code === 'KeyB' || k === '3' || k === 'b') weapons.switchSlot('binoculars', saveState);
  else if ((e.code === 'KeyR' || k === 'r') && !player.onHeli) weapons.startReload(saveState);
  else if (e.code === 'KeyE' || k === 'e') triggerInteract();
  else if (e.code === 'KeyT' || k === 't') dog.cycleCommand(animalManager, showToast);
  else if (e.code === 'KeyQ' || k === 'q') {
    sound.ensureReady();
    const wKey = weapons.state.activeKey === 'shotgun' ? 'shotgun' : 'rifle';
    sound.playCall(wKey);
    const count = animalManager.lureAnimals(player.pos, wKey);
    showToast(count > 0 ? `Animal call echoed! (${count} nearby curious)` : 'Called out into the valley...');
  } else if ((e.code === 'KeyC' || k === 'c') && !player.onAtv && !player.onHeli && !player.onBoat) {
    player.stance = player.stance === 'crouch' ? 'stand' : 'crouch';
  } else if ((e.code === 'KeyZ' || e.code === 'KeyX' || k === 'z' || k === 'x') && !player.onAtv && !player.onHeli && !player.onBoat) {
    player.stance = player.stance === 'prone' ? 'stand' : 'prone';
  } else if (e.code === 'KeyF' || k === 'f') {
    if (player.onAtv) sound.playHorn();
    else if (player.onBoat) disembarkBoat();
  } else if (e.code === 'KeyV' || k === 'v') {
    if (player.onAtv) atv.state.firstPerson = !atv.state.firstPerson;
    else if (player.onHeli) heli.state.firstPerson = !heli.state.firstPerson;
    else if (player.onBoat) {
      const b = boatManager.getActiveBoat();
      if (b) b.firstPerson = !b.firstPerson;
    }
  }
});

document.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

function fireActiveWeapon() {
  weapons.fire(
    camera,
    saveState,
    animalManager,
    (animal, vital, downed, dist) => {
      player.hitMarkerTimer = 0.28;
      player.hitMarkerVital = vital;
      if (downed) {
        const boatHint =
          animal.species === 'croc'
            ? ' Hop in a Camo Boat or wade close and press [E]!'
            : animal.species === 'duck' || animal.species === 'goose'
            ? ' Buster is fetching it!'
            : ' Follow golden shimmer & press [E].';
        showToast(
          `Downed ${animal.label} (${dist}m)${vital ? ' — VITAL SHOT!' : ''}!${boatHint}`
        );
      } else if (vital) {
        showToast(`Vital Hit on ${animal.label}!`);
      }
    },
    () => {
      saveState.stats.shotsFired++;
    }
  );
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('mousedown', (e) => {
  if (mode !== 'play') return;
  sound.ensureReady();

  if (e.button === 2) {
    player.aiming = true;
    return;
  }

  if (e.button === 0) {
    if (document.pointerLockElement === canvas) {
      if (!player.onAtv && !player.onHeli) fireActiveWeapon();
    } else {
      isDraggingLook = true;
      dragMoved = 0;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  }
});

window.addEventListener('mousemove', (e) => {
  if (mode !== 'play') return;
  if (document.pointerLockElement === canvas) {
    const zoomSens = player.aiming ? 0.0011 : 0.0022;
    player.yaw -= e.movementX * zoomSens;
    player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - e.movementY * zoomSens));
  } else if (isDraggingLook) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    player.yaw -= dx * 0.0038;
    player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - dy * 0.0038));
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 2) player.aiming = false;
  if (e.button === 0 && isDraggingLook) {
    isDraggingLook = false;
    if (mode === 'play' && dragMoved < 6) {
      if (!player.canvasInteracted) {
        player.canvasInteracted = true;
        requestPointerLockSafely();
      } else {
        if (!player.onAtv && !player.onHeli) fireActiveWeapon();
        requestPointerLockSafely();
      }
    }
  }
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  weapons.resize(w, h);
});

// === HUD & COMPASS ===
function updateCompass() {
  const cardinals = [
    { label: 'N', deg: 0 },
    { label: 'NE', deg: 45 },
    { label: 'E', deg: 90 },
    { label: 'SE', deg: 135 },
    { label: 'S', deg: 180 },
    { label: 'SW', deg: 225 },
    { label: 'W', deg: 270 },
    { label: 'NW', deg: 315 }
  ];

  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  const trueHeading = ((Math.atan2(fx, -fz) * 180) / Math.PI + 360) % 360;

  let html = '';
  const spanDeg = 120;
  function relPercent(targetDeg) {
    const diff = ((targetDeg - trueHeading + 540) % 360) - 180;
    if (Math.abs(diff) > spanDeg / 2) return null;
    return 50 + (diff / (spanDeg / 2)) * 48;
  }

  for (const c of cardinals) {
    const pct = relPercent(c.deg);
    if (pct !== null) html += `<span class="compass-tick" style="left:${pct.toFixed(1)}%">${c.label}</span>`;
  }

  const cfg = getActiveMapConfig();
  const pins = [
    { icon: '🏠', pos: LANDMARKS.lodge },
    { icon: '🚁', pos: heli.state.pos },
    { icon: cfg.id === 'safari' ? '🦁' : '🦬', pos: LANDMARKS.plains },
    { icon: '🦆', pos: LANDMARKS.duckBlind },
    { icon: cfg.id === 'canada' ? '🦌' : '🐊', pos: LANDMARKS.swampStand },
    { icon: '🚤', pos: boatManager.boats[1].pos },
    { icon: '🏍️', pos: atv.state.pos }
  ];
  for (const p of pins) {
    const dx = p.pos.x - player.pos.x;
    const dz = p.pos.z - player.pos.z;
    const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    const pct = relPercent(deg);
    if (pct !== null) html += `<span class="compass-pin" style="left:${pct.toFixed(1)}%">${p.icon}</span>`;
  }

  compassTrackEl.innerHTML = html;
}

function updatePlayerAndCamera(dt, elapsedTime) {
  // Update ATV
  if (player.onAtv) {
    atv.updateAtv(
      dt,
      { forward: keys.KeyW, backward: keys.KeyS, left: keys.KeyA, right: keys.KeyD, brake: keys.Space },
      world.colliders,
      structures.wallColliders
    );
    boatManager.updateBoats(dt, elapsedTime, {});
    heli.updateHeli(dt, {});

    if (keys.ArrowLeft || keys.KeyJ) player.yaw += dt * 1.8;
    if (keys.ArrowRight || keys.KeyL) player.yaw -= dt * 1.8;

    player.pos.copy(atv.state.pos);
    if (atv.state.firstPerson) {
      camera.position.copy(atv.getSeatEyePos());
      camera.rotation.set(player.pitch, atv.state.yaw + Math.PI, 0, 'YXZ');
    } else {
      camera.position.lerp(atv.getChaseCameraPos(), Math.min(1, dt * 10));
      camera.lookAt(atv.state.pos.clone().add(new THREE.Vector3(0, 1.15, 0)));
      player.yaw = atv.state.yaw + Math.PI;
    }

    if (Math.abs(atv.state.speed) > 4) animalManager.triggerNoise(atv.state.pos, 32, 1.0);
    return;
  }

  // Update Helicopter
  if (player.onHeli) {
    atv.updateAtv(dt, {}, world.colliders, structures.wallColliders);
    boatManager.updateBoats(dt, elapsedTime, {});
    heli.updateHeli(dt, {
      forward: keys.KeyW,
      backward: keys.KeyS,
      left: keys.KeyA,
      right: keys.KeyD,
      up: keys.Space || keys.KeyR,
      down: keys.ShiftLeft || keys.ShiftRight || keys.KeyC
    });

    player.pos.copy(heli.state.pos);
    if (heli.state.firstPerson) {
      camera.position.copy(heli.getCockpitEyePos());
      camera.rotation.set(player.pitch, heli.state.yaw + Math.PI, 0, 'YXZ');
    } else {
      camera.position.lerp(heli.getChaseCameraPos(), Math.min(1, dt * 9));
      camera.lookAt(heli.state.pos.clone().add(new THREE.Vector3(0, 1.1, 0)));
      player.yaw = heli.state.yaw + Math.PI;
    }

    if (heli.state.rotorSpeed > 8) animalManager.triggerNoise(heli.state.pos, 38, 1.0);
    return;
  }

  // Update Camo Hunting Boat (can aim & shoot weapons right from the boat!)
  if (player.onBoat) {
    atv.updateAtv(dt, {}, world.colliders, structures.wallColliders);
    heli.updateHeli(dt, {});
    boatManager.updateBoats(dt, elapsedTime, {
      forward: keys.KeyW,
      backward: keys.KeyS,
      left: keys.KeyA,
      right: keys.KeyD
    });
    const activeBoat = boatManager.getActiveBoat();
    if (activeBoat) {
      const turnRate = player.aiming ? 1.0 : 1.9;
      if (keys.ArrowLeft || keys.KeyJ) player.yaw += turnRate * dt;
      if (keys.ArrowRight || keys.KeyL) player.yaw -= turnRate * dt;
      if (keys.ArrowUp || keys.KeyI) player.pitch = Math.min(1.35, player.pitch + turnRate * 0.75 * dt);
      if (keys.ArrowDown || keys.KeyK) player.pitch = Math.max(-1.35, player.pitch - turnRate * 0.75 * dt);

      player.pos.copy(activeBoat.pos);
      player.moving = Math.abs(activeBoat.speed) > 0.4;
      if (activeBoat.firstPerson || player.aiming) {
        camera.position.copy(boatManager.getPlayerEyePos(activeBoat));
        camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
      } else {
        camera.position.lerp(boatManager.getChaseCameraPos(activeBoat), Math.min(1, dt * 8));
        camera.lookAt(activeBoat.pos.clone().add(new THREE.Vector3(0, 0.9, 0)));
      }
      if (Math.abs(activeBoat.speed) > 3.5) animalManager.triggerNoise(activeBoat.pos, 20, 1.0);
    }
    return;
  }

  // Parked vehicles idle update
  atv.updateAtv(dt, {}, world.colliders, structures.wallColliders);
  boatManager.updateBoats(dt, elapsedTime, {});
  heli.updateHeli(dt, {});

  // On Foot movement & keyboard look fallback
  const turnRate = player.aiming ? 1.0 : 1.9;
  if (keys.ArrowLeft || keys.KeyJ) player.yaw += turnRate * dt;
  if (keys.ArrowRight || keys.KeyL) player.yaw -= turnRate * dt;
  if (keys.ArrowUp || keys.KeyI) player.pitch = Math.min(1.35, player.pitch + turnRate * 0.75 * dt);
  if (keys.ArrowDown || keys.KeyK) player.pitch = Math.max(-1.35, player.pitch - turnRate * 0.75 * dt);

  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const move = new THREE.Vector3();
  if (keys.KeyW) move.add(forward);
  if (keys.KeyS) move.sub(forward);
  if (keys.KeyD) move.add(right);
  if (keys.KeyA) move.sub(right);

  player.moving = move.lengthSq() > 0.001;
  player.sprinting = player.moving && Boolean(keys.ShiftLeft || keys.ShiftRight) && !player.aiming && player.stance === 'stand';
  weapons.state.holdBreath = player.aiming && Boolean(keys.ShiftLeft || keys.ShiftRight);

  if (player.moving) {
    move.normalize();
    const wStats = weapons.state.stats;
    let baseSpeed = player.stance === 'prone' ? 2.4 : player.stance === 'crouch' ? 4.2 : 6.7;
    if (player.sprinting) baseSpeed = 10.4;
    baseSpeed *= 1 + (wStats?.moveSpeedBoost || 0);

    const nx = player.pos.x + move.x * baseSpeed * dt;
    const nz = player.pos.z + move.z * baseSpeed * dt;

    if (player.inSwampStand) {
      const db = structures.swampStandData.deckBounds;
      player.pos.x = Math.max(db.minX, Math.min(db.maxX, nx));
      player.pos.z = Math.max(db.minZ, Math.min(db.maxZ, nz));
      player.pos.y = structures.swampStandData.floorY;
    } else {
      const margin = HALF_WORLD - 16;
      const inBounds = nx > -margin && nx < margin && nz > -margin && nz < margin;
      let blocked = !inBounds || getTerrainHeight(nx, nz) < -0.88;

      if (!blocked) {
        for (const w of structures.wallColliders) {
          if (nx > w.minX && nx < w.maxX && nz > w.minZ && nz < w.maxZ) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked) {
        for (const c of world.colliders) {
          if (Math.hypot(nx - c.x, nz - c.z) < c.r + 0.35) {
            blocked = true;
            break;
          }
        }
      }

      if (!blocked) {
        player.pos.x = nx;
        player.pos.z = nz;
      }

      let gy = getTerrainHeight(player.pos.x, player.pos.z);
      const lb = structures.lodgeBounds;
      if (player.pos.x > lb.minX && player.pos.x < lb.maxX && player.pos.z > lb.minZ && player.pos.z < lb.maxZ) {
        gy = Math.max(gy, 6.18);
      }
      const dbb = structures.duckBlindData.bounds;
      if (player.pos.x > dbb.minX && player.pos.x < dbb.maxX && player.pos.z > dbb.minZ && player.pos.z < dbb.maxZ) {
        gy = Math.max(gy, getTerrainHeight(LANDMARKS.duckBlind.x, LANDMARKS.duckBlind.z) + 0.16);
      }
      // Dock deck walkable height
      if (Math.abs(player.pos.x - LANDMARKS.lakeDock.x) < 1.5 && player.pos.z > LANDMARKS.lakeDock.z - 4 && player.pos.z < LANDMARKS.lakeDock.z + 5) {
        gy = Math.max(gy, 0.52);
      }
      if (Math.abs(player.pos.z - LANDMARKS.swampDock.z) < 1.5 && player.pos.x > LANDMARKS.swampDock.x - 4 && player.pos.x < LANDMARKS.swampDock.x + 5) {
        gy = Math.max(gy, 0.52);
      }
      player.pos.y = gy;
    }

    player.footstepDist += baseSpeed * dt;
    if (player.footstepDist > (player.sprinting ? 2.2 : 1.65)) {
      player.footstepDist = 0;
      const surf = player.pos.y < -0.05 ? 'water' : player.inSwampStand ? 'wood' : 'grass';
      sound.playFootstep(surf);
    }
  }

  const targetEye = player.stance === 'prone' ? 0.48 : player.stance === 'crouch' ? 1.05 : 1.7;
  player.eyeHeight += (targetEye - player.eyeHeight) * Math.min(1, dt * 10);

  camera.position.set(player.pos.x, player.pos.y + player.eyeHeight, player.pos.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
}

function updateHudAndScopes(dt) {
  const isBinocs = weapons.state.activeKey === 'binoculars';
  const fx = weapons.state.stats?.fx || {};
  const noWeapon = player.onAtv || player.onHeli;
  const targetZoom = noWeapon ? 1.0 : isBinocs ? 5.2 : player.aiming ? weapons.state.stats?.zoom || 1.45 : 1.0;
  const targetFov = 68 / targetZoom;
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
  camera.updateProjectionMatrix();

  const overlayType = isBinocs ? 'binoculars' : player.aiming ? fx.overlay : 'none';
  const showOverlay = overlayType && overlayType !== 'none' && overlayType !== 'googly' && !noWeapon;
  scopeOverlayEl.classList.toggle('hidden', !showOverlay);
  crosshairEl.classList.toggle('hidden', showOverlay || noWeapon);

  if (showOverlay) {
    scopeTintEl.className = `scope-tint ${overlayType}`;
    scopeReticleEl.className = `scope-reticle ${overlayType}`;
  }

  const thermalOn = !noWeapon && player.aiming && Boolean(fx.thermal) && !isBinocs;
  world.setThermalMode(thermalOn);
  animalManager.setThermalHighlight(thermalOn);

  if ((isBinocs || (player.aiming && fx.rangefinder)) && !noWeapon) {
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const hit = animalManager.raycastAnimals(camera.position, dir, 220);
    if (hit) {
      scopeReadoutEl.classList.remove('hidden');
      scopeReadoutEl.textContent = `${hit.animal.label} • ${Math.round(hit.distance)}m • ${hit.animal.weightKg}kg`;
    } else {
      scopeReadoutEl.classList.toggle('hidden', !isBinocs);
      if (isBinocs) scopeReadoutEl.textContent = 'Scanning Area...';
    }
  } else {
    scopeReadoutEl.classList.add('hidden');
  }

  if (player.hitMarkerTimer > 0) {
    player.hitMarkerTimer -= dt;
    hitMarkerEl.classList.remove('hidden');
    hitMarkerEl.classList.toggle('vital', player.hitMarkerVital);
  } else {
    hitMarkerEl.classList.add('hidden');
  }

  lockHintEl.classList.toggle('hidden', document.pointerLockElement === canvas || noWeapon);

  const biome = getBiomeAt(player.pos.x, player.pos.z);
  hudBiomeEl.textContent = biome;
  hudStanceEl.textContent = player.onHeli
    ? 'In Helicopter'
    : player.onAtv
    ? 'On ATV'
    : player.onBoat
    ? 'In Camo Boat'
    : player.inSwampStand
    ? 'Hunting Stand'
    : player.stance === 'prone'
    ? 'Prone'
    : player.stance === 'crouch'
    ? 'Crouched'
    : 'Standing';
  hudBreathEl.classList.toggle('hidden', !weapons.state.holdBreath);

  let stealth =
    player.onAtv || player.onHeli
      ? 12
      : player.onBoat
      ? 68
      : player.stance === 'prone'
      ? 92
      : player.stance === 'crouch'
      ? 74
      : player.sprinting
      ? 22
      : 52;
  const dbb = structures.duckBlindData.bounds;
  if (
    player.inSwampStand ||
    (player.pos.x > dbb.minX && player.pos.x < dbb.maxX && player.pos.z > dbb.minZ && player.pos.z < dbb.maxZ)
  ) {
    stealth = Math.min(98, stealth + 25);
  }
  stealthFillEl.style.width = `${stealth}%`;

  hudDogEl.textContent = `🐕 Buster: ${dog.getStatusText()} • [T] Command`;

  // Bottom-right vehicle / weapon panels
  atvPanelEl.classList.toggle('hidden', !player.onAtv);
  heliPanelEl.classList.toggle('hidden', !player.onHeli);
  weaponPanelEl.classList.toggle('hidden', player.onAtv || player.onHeli);
  boatBannerEl.classList.toggle('hidden', !player.onBoat);

  if (player.onAtv) {
    atvSpeedEl.textContent = `${Math.round(Math.abs(atv.state.speed) * 2.2)} mph`;
  } else if (player.onHeli) {
    const gy = getTerrainHeight(heli.state.pos.x, heli.state.pos.z);
    const alt = Math.max(0, Math.round(heli.state.pos.y - gy));
    const spd = Math.round(Math.hypot(heli.state.vel.x, heli.state.vel.z) * 1.9);
    heliReadoutEl.textContent = `Alt ${alt}m • ${spd} kt`;
  } else {
    if (player.onBoat) {
      const activeBoat = boatManager.getActiveBoat();
      boatSpeedEl.textContent = `${Math.round(Math.abs(activeBoat?.speed || 0) * 1.9)} kt`;
    }
    document.getElementById('slot-btn-rifle').classList.toggle('active', weapons.state.activeKey === 'rifle');
    document.getElementById('slot-btn-shotgun').classList.toggle('active', weapons.state.activeKey === 'shotgun');
    document.getElementById('slot-btn-binocs').classList.toggle('active', isBinocs);

    if (isBinocs) {
      weaponNameEl.textContent = 'Field Binoculars';
      ammoReadoutEl.textContent = '5.2x Zoom';
      activeModsChipsEl.innerHTML = '<span>Spot Animals &amp; Distances</span>';
    } else {
      const wKey = weapons.state.activeKey;
      const st = weapons.state.stats;
      weaponNameEl.textContent = st.name;
      ammoReadoutEl.textContent =
        weapons.state.reloadTimer > 0
          ? 'Reloading...'
          : `${weapons.state.ammo[wKey]} / ${st.magSize}`;

      const chips = [];
      for (const sl of MOD_SLOTS) {
        const mid = saveState.loadout[wKey][sl.id];
        const m = MOD_MAP[mid];
        if (m && m.price > 0) chips.push(`<span>${m.name}</span>`);
      }
      activeModsChipsEl.innerHTML = chips.slice(0, 4).join('') || '<span>Factory Stock • [G] Add Mods</span>';
    }
  }

  // Context Interactables
  currentInteractable = null;
  if (player.onHeli) {
    if (heli.canLandAndExit()) {
      currentInteractable = { type: 'heli_land', label: '[E] Land & Exit Helicopter' };
    }
  } else if (player.onBoat) {
    const activeBoat = boatManager.getActiveBoat();
    const downedInWater = activeBoat ? animalManager.getNearestHarvestable(activeBoat.pos, 8.8, false) : null;
    if (downedInWater) {
      currentInteractable = { type: 'harvest', animal: downedInWater, label: `[E] Retrieve & Harvest ${downedInWater.label}` };
    } else if (activeBoat && boatManager.findNearestDryLand(activeBoat)) {
      currentInteractable = { type: 'boat_exit', label: '[E / F] Step Ashore from Camo Boat' };
    }
  } else if (!player.onAtv) {
    const downed = animalManager.getNearestHarvestable(player.pos, 4.8, false);
    if (downed) {
      currentInteractable = { type: 'harvest', animal: downed, label: `[E] Harvest ${downed.label}` };
    } else {
      let bestD = 999;
      const nearBoat = boatManager.findNearestBoardable(player.pos, 5.4);
      if (nearBoat) {
        const bd = Math.hypot(nearBoat.pos.x - player.pos.x, nearBoat.pos.z - player.pos.z);
        currentInteractable = { type: 'boat', boat: nearBoat, label: `[E] Board ${nearBoat.name}` };
        bestD = bd;
      }
      const heliDist = Math.hypot(heli.state.pos.x - player.pos.x, heli.state.pos.z - player.pos.z);
      if (heliDist < 5.0 && heliDist < bestD) {
        currentInteractable = { type: 'heli', label: '[E] Fly Hunting Helicopter' };
        bestD = heliDist;
      }
      const atvDist = player.pos.distanceTo(atv.state.pos);
      if (atvDist < 3.6 && atvDist < bestD) {
        currentInteractable = { type: 'atv', label: '[E] Ride Trail ATV' };
        bestD = atvDist;
      }
      const inDuckBlind =
        player.pos.x > dbb.minX && player.pos.x < dbb.maxX && player.pos.z > dbb.minZ && player.pos.z < dbb.maxZ;
      const list = [...structures.interactables, ...structures.trophyInteractables];
      for (const it of list) {
        if (player.inSwampStand && it.type === 'climb_up') continue;
        if (!player.inSwampStand && it.type === 'climb_down') continue;
        if (inDuckBlind && it.type === 'duck_blind') continue;
        const d = player.pos.distanceTo(it.pos);
        if (d < it.radius && d < bestD) {
          currentInteractable = it;
          bestD = d;
        }
      }
    }
  }

  interactPromptEl.classList.toggle('hidden', !currentInteractable);
  if (currentInteractable) interactPromptEl.textContent = currentInteractable.label;

  updateCompass();
}

// === MAIN ANIMATION LOOP ===
let lastTime = performance.now();
let elapsed = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  if (mode === 'title') {
    const angle = elapsed * 0.11;
    camera.position.set(Math.sin(angle) * 28, 15.5, -82 + Math.cos(angle) * 24);
    camera.lookAt(-6, 6.8, -104);
    world.updateWorld(dt, elapsed, camera.position);
    structures.updateStructures(elapsed);
    boatManager.updateBoats(dt, elapsed, {});
    heli.updateHeli(dt, {});
    animalManager.updateAnimals(dt, elapsed, new THREE.Vector3(0, 0, -300), 1.0);
    renderer.clear();
    renderer.render(scene, camera);
    return;
  }

  if (mode === 'gunsmith') {
    weapons.updateWeapons(dt, elapsed, saveState, player, camera, animalManager, null, getTerrainHeight);
    renderer.clear();
    renderer.render(weapons.gunsmithScene, weapons.gunsmithCamera);
    return;
  }

  const focusPos = mode === 'play' ? player.pos : camera.position;
  world.updateWorld(dt, elapsed, focusPos);
  structures.updateStructures(elapsed);

  const wStats = weapons.state.stats;
  let stealthMult =
    player.onAtv || player.onHeli
      ? 1.5
      : player.onBoat
      ? 0.75
      : player.stance === 'prone'
      ? 0.45
      : player.stance === 'crouch'
      ? 0.7
      : player.sprinting
      ? 1.35
      : 1.0;
  stealthMult *= Math.max(0.55, 1 - (wStats?.stealthBonus || 0));
  const dbb = structures.duckBlindData.bounds;
  if (
    player.inSwampStand ||
    (player.pos.x > dbb.minX && player.pos.x < dbb.maxX && player.pos.z > dbb.minZ && player.pos.z < dbb.maxZ)
  ) {
    stealthMult *= 0.55;
  }

  animalManager.updateAnimals(dt, elapsed, player.pos, stealthMult);

  const pFwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const dogGroundTarget = player.inSwampStand ? structures.swampStandData.climbDownPos : player.pos;
  dog.updateDog(
    dt,
    elapsed,
    dogGroundTarget,
    pFwd,
    wStats?.dogBoost || 1.0,
    animalManager,
    (deliveredBird) => {
      showToast(`🐕 Buster delivered your ${deliveredBird.label}!`);
      openHarvestModal(deliveredBird);
    },
    (statusMsg) => showToast(`🐕 ${statusMsg}`),
    player.onBoat || player.onHeli
  );

  if (mode === 'play') {
    sound.updateAmbience(dt, getBiomeAt(player.pos.x, player.pos.z));
    updatePlayerAndCamera(dt, elapsed);
    weapons.updateWeapons(dt, elapsed, saveState, player, camera, animalManager, null, getTerrainHeight);
    updateHudAndScopes(dt);
  } else {
    weapons.updateWeapons(dt, elapsed, saveState, player, camera, animalManager, null, getTerrainHeight);
  }

  renderer.clear();
  renderer.render(scene, camera);
  if (mode === 'play' && weapons.fpScene) {
    renderer.clearDepth();
    renderer.render(weapons.fpScene, weapons.fpCamera);
  }
}

requestAnimationFrame(animate);
