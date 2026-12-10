export const WEAPON_BASE = {
  rifle: {
    key: 'rifle',
    name: 'Trailblazer Bolt Rifle',
    shortName: 'Rifle',
    desc: 'Accurate .308 hunting rifle made for Plains Bison and Swamp Crocodiles.',
    damage: 58,
    accuracy: 92,
    zoom: 1.55,
    noise: 82,
    fireRate: 1.0,
    reloadTime: 1.85,
    magSize: 4,
    pellets: 1,
    spread: 0.0035,
    velocity: 185,
    gravity: 6.5,
    recoil: 1.0,
    dogBoost: 1.0,
    cashBonus: 0
  },
  shotgun: {
    key: 'shotgun',
    name: 'Marshland Pump Shotgun',
    shortName: 'Shotgun',
    desc: '12-gauge wing-shooting shotgun ideal for flying Ducks and Geese.',
    damage: 24, // per pellet (x10 pellets!)
    accuracy: 68,
    zoom: 1.3,
    noise: 92,
    fireRate: 1.25,
    reloadTime: 2.0,
    magSize: 5,
    pellets: 10,
    spread: 0.048,
    velocity: 135,
    gravity: 3.5,
    recoil: 1.15,
    dogBoost: 1.0,
    cashBonus: 0
  }
};

export const MOD_SLOTS = [
  { id: 'optic', label: 'Optics' },
  { id: 'muzzle', label: 'Muzzle' },
  { id: 'underbarrel', label: 'Underbarrel' },
  { id: 'magazine', label: 'Magazine' },
  { id: 'ammo', label: 'Ammo' },
  { id: 'frame', label: 'Barrel & Stock' },
  { id: 'finish', label: 'Paint & Camo' },
  { id: 'charm', label: 'Charms' }
];

export const MODS = [
  // === OPTICS ===
  {
    id: 'optic_iron',
    name: 'Iron Sights',
    slot: 'optic',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 0,
    desc: 'Classic open notch and front bead sight. Fast and reliable.',
    stats: {},
    fx: { overlay: 'none' }
  },
  {
    id: 'optic_reddot',
    name: 'Red Dot Reflex',
    slot: 'optic',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 75,
    desc: 'Wide glowing red dot sight — super fast for tracking flying birds.',
    stats: { zoom: 1.45, accuracy: 6 },
    fx: { overlay: 'reddot' }
  },
  {
    id: 'optic_4x',
    name: '4x Hunter Scope',
    slot: 'optic',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 120,
    desc: 'Crisp duplex crosshairs with clear 4x magnification for medium-long shots.',
    stats: { zoom: 3.6, accuracy: 14 },
    fx: { overlay: 'duplex4x' }
  },
  {
    id: 'optic_8x',
    name: '8x Marksman Scope',
    slot: 'optic',
    weapons: ['rifle'],
    category: 'realistic',
    price: 210,
    desc: 'High-power mil-dot sniper scope with built-in distance rangefinder.',
    stats: { zoom: 6.4, accuracy: 22, swayMult: 0.8 },
    fx: { overlay: 'mildot8x', rangefinder: true }
  },
  {
    id: 'optic_thermal',
    name: 'Thermal Heat-Vision',
    slot: 'optic',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 340,
    desc: 'Spots warm bison, crocs, and birds glowing bright orange through trees!',
    stats: { zoom: 4.0, accuracy: 18 },
    fx: { overlay: 'thermal', thermal: true, rangefinder: true }
  },
  {
    id: 'optic_spyglass',
    name: 'Pirate Brass Spyglass',
    slot: 'optic',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 90,
    desc: 'Ahoy! A gleaming telescoping brass spyglass with a sea-compass ring.',
    stats: { zoom: 4.5, accuracy: 10 },
    fx: { overlay: 'spyglass', rangefinder: true }
  },
  {
    id: 'optic_googly',
    name: 'Googly-Eyes Sight',
    slot: 'optic',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 65,
    desc: 'Two giant wiggly googly eyes glued on top that rattle around as you move!',
    stats: { zoom: 1.5, accuracy: 4 },
    fx: { overlay: 'googly', googlyEyes: true }
  },

  // === MUZZLE ===
  {
    id: 'muzzle_none',
    name: 'Standard Crown',
    slot: 'muzzle',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 0,
    desc: 'Clean factory barrel muzzle.',
    stats: {},
    fx: {}
  },
  {
    id: 'muzzle_suppressor',
    name: 'Field Suppressor',
    slot: 'muzzle',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 110,
    desc: 'Muffles gunfire by 65% so herds and crocs stay calm for follow-up shots.',
    stats: { noise: -52, recoil: -0.15, velocity: 10 },
    fx: { suppressed: true }
  },
  {
    id: 'muzzle_brake',
    name: 'Tactical Muzzle Brake',
    slot: 'muzzle',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 95,
    desc: 'Vents gas sideways to cut recoil kick in half.',
    stats: { recoil: -0.45, accuracy: 6, fireRate: 0.12 },
    fx: {}
  },
  {
    id: 'muzzle_full_choke',
    name: 'Full Duck Choke',
    slot: 'muzzle',
    weapons: ['shotgun'],
    category: 'realistic',
    price: 85,
    desc: 'Narrows shotgun pellet spread for high-flying Canada Geese.',
    stats: { spreadMult: 0.58, accuracy: 12, velocity: 18 },
    fx: {}
  },
  {
    id: 'muzzle_wide_choke',
    name: 'Wide Spreader Choke',
    slot: 'muzzle',
    weapons: ['shotgun'],
    category: 'realistic',
    price: 85,
    desc: 'Opens a wide cloud of pellets (+2 pellets) for fast ducks!',
    stats: { spreadMult: 1.38, pellets: 2 },
    fx: {}
  },
  {
    id: 'muzzle_duck_quack',
    name: 'Rubber Duck Suppressor',
    slot: 'muzzle',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 95,
    desc: 'Squeaks & QUACKS loudly instead of booming—animals think it is just a duck!',
    stats: { noise: -60, recoil: -0.15 },
    fx: { duckQuack: true }
  },
  {
    id: 'muzzle_trumpet',
    name: 'Blunderbuss Trumpet Horn',
    slot: 'muzzle',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 130,
    desc: 'Giant flared brass horn! Blasts a mighty BWAAAMP and boosts stopping power!',
    stats: { damage: 14, noise: 15, recoil: 0.2, pellets: 2 },
    fx: { trumpet: true }
  },
  {
    id: 'muzzle_party_popper',
    name: 'Party Popper Cannon',
    slot: 'muzzle',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 115,
    desc: 'Fires with a cheerful POP-FIZZ and blasts colorful paper confetti everywhere!',
    stats: { fireRate: 0.15, recoil: -0.2 },
    fx: { confettiMuzzle: true }
  },

  // === UNDERBARREL ===
  {
    id: 'under_none',
    name: 'Smooth Forend',
    slot: 'underbarrel',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 0,
    desc: 'Clean lightweight underbarrel.',
    stats: {},
    fx: {}
  },
  {
    id: 'under_bipod',
    name: 'Folding Field Bipod',
    slot: 'underbarrel',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 90,
    desc: 'Steadies aim by 75% when crouched or lying prone—like a real bison stalker.',
    stats: { accuracy: 10, swayMult: 0.35, recoil: -0.2 },
    fx: { bipod: true }
  },
  {
    id: 'under_foregrip',
    name: 'Angled Foregrip',
    slot: 'underbarrel',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 80,
    desc: 'Better grip for quicker shots and smooth recoil control.',
    stats: { recoil: -0.28, fireRate: 0.14, accuracy: 5 },
    fx: {}
  },
  {
    id: 'under_laser',
    name: 'Green Laser Pointer',
    slot: 'underbarrel',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 125,
    desc: 'Projects a glowing green laser dot right onto where your barrel points!',
    stats: { accuracy: 12, spreadMult: 0.85 },
    fx: { laser: true }
  },
  {
    id: 'under_treat',
    name: 'Dog Treat Launcher',
    slot: 'underbarrel',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 110,
    desc: 'Tosses peanut-butter biscuits! Buster fetches birds 2x faster and does happy hops!',
    stats: { dogBoost: 1.0 },
    fx: { treatLauncher: true }
  },
  {
    id: 'under_disco',
    name: 'Mini Disco Ball',
    slot: 'underbarrel',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 140,
    desc: 'Spins & sparkles under your barrel! Animals get mesmerized and spook less!',
    stats: { stealthBonus: 0.25 },
    fx: { disco: true }
  },

  // === MAGAZINE ===
  {
    id: 'mag_std',
    name: 'Standard Mag / Tube',
    slot: 'magazine',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 0,
    desc: 'Reliable factory magazine capacity.',
    stats: {},
    fx: {}
  },
  {
    id: 'mag_ext',
    name: 'Extended 8-Round Mag',
    slot: 'magazine',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 105,
    desc: 'Doubles capacity to 8 rounds before needing to reload.',
    stats: { magSize: 4 },
    fx: {}
  },
  {
    id: 'mag_speed',
    name: 'Quick-Speed Loader',
    slot: 'magazine',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 95,
    desc: 'Reloads 45% faster so you never miss a passing V-flock.',
    stats: { reloadMult: 0.55, magSize: 1 },
    fx: {}
  },
  {
    id: 'mag_drum',
    name: '16-Round Heavy Drum',
    slot: 'magazine',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 220,
    desc: 'Big cylindrical drum holding 16 rounds—keep firing non-stop!',
    stats: { magSize: 12, fireRate: 0.1 },
    fx: {}
  },
  {
    id: 'mag_banana',
    name: 'Literal Banana Mag',
    slot: 'magazine',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 85,
    desc: 'A real bright yellow banana taped into your mag well! Potassium-powered speed reload!',
    stats: { magSize: 5, reloadMult: 0.65 },
    fx: { bananaMag: true }
  },

  // === AMMO ===
  {
    id: 'ammo_std',
    name: 'Standard Field Load',
    slot: 'ammo',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 0,
    desc: 'Balanced hunting ammunition.',
    stats: {},
    fx: {}
  },
  {
    id: 'ammo_magnum',
    name: 'Magnum Trophy Load',
    slot: 'ammo',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 120,
    desc: '+35% stopping power and +2 shotgun pellets for huge Bison and high Geese.',
    stats: { damageMult: 1.35, velocity: 35, pellets: 2, recoil: 0.2 },
    fx: {}
  },
  {
    id: 'ammo_tracer',
    name: 'Golden Tracer Rounds',
    slot: 'ammo',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 90,
    desc: 'Leaves glowing golden streaks through the morning air to help lead targets.',
    stats: { velocity: 25, accuracy: 6 },
    fx: { tracer: true }
  },
  {
    id: 'ammo_confetti',
    name: 'Confetti & Sparkle Shells',
    slot: 'ammo',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 100,
    desc: 'Explodes into festive 3D confetti when hitting targets (+15% style bonus cash)!',
    stats: { cashBonus: 0.15, damageMult: 1.1 },
    fx: { confettiHit: true }
  },
  {
    id: 'ammo_plunger',
    name: 'Plunger-Pop Rounds',
    slot: 'ammo',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 115,
    desc: 'Shoots flying red rubber plungers that go THWOMP-POP on impact!',
    stats: { damageMult: 1.15, cashBonus: 0.1 },
    fx: { plunger: true }
  },
  {
    id: 'ammo_rainbow',
    name: 'Rainbow Laser Bolts',
    slot: 'ammo',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 195,
    desc: 'Zero bullet drop! Fires dazzling rainbow sci-fi bolts with a crisp PEW!',
    stats: { velocity: 160, gravityMult: 0, damageMult: 1.25, accuracy: 15 },
    fx: { rainbowLaser: true }
  },

  // === FRAME / BARREL & STOCK ===
  {
    id: 'frame_walnut',
    name: 'Classic Walnut Frame',
    slot: 'frame',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 0,
    desc: 'Balanced wooden hunting stock and standard barrel.',
    stats: {},
    fx: {}
  },
  {
    id: 'frame_heavy',
    name: 'Heavy Fluted Barrel',
    slot: 'frame',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 110,
    desc: 'Thick match-grade barrel that cuts recoil and boosts precision.',
    stats: { accuracy: 10, recoil: -0.25, velocity: 20 },
    fx: { heavyBarrel: true }
  },
  {
    id: 'frame_carbon',
    name: 'Carbon Ultralight',
    slot: 'frame',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 130,
    desc: 'Featherweight tactical stock—run faster (+12% speed) and shoot quicker!',
    stats: { fireRate: 0.2, moveSpeedBoost: 0.12, reloadMult: 0.85 },
    fx: { carbon: true }
  },
  {
    id: 'frame_long',
    name: 'Long Safari / Goose Barrel',
    slot: 'frame',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 155,
    desc: 'Extra-long barrel for maximum velocity, tight spread, and long reach.',
    stats: { velocity: 55, spreadMult: 0.8, damageMult: 1.12 },
    fx: { longBarrel: true }
  },
  {
    id: 'frame_spring',
    name: 'Boing Spring Stock',
    slot: 'frame',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 95,
    desc: 'A giant cartoon coil spring buttstock! Goes BOIOIOING every time you fire!',
    stats: { fireRate: 0.25, recoil: -0.1 },
    fx: { springStock: true }
  },

  // === FINISH / CAMO ===
  {
    id: 'finish_classic',
    name: 'Blued Steel & Walnut',
    slot: 'finish',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 0,
    desc: 'Timeless polished wood grain and blued gunmetal.',
    stats: {},
    fx: { finishStyle: 'classic' }
  },
  {
    id: 'finish_woodland',
    name: 'Woodland Leaf Camo',
    slot: 'finish',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 60,
    desc: 'Forest green & bark camouflage (+15% stealth in trees and plains).',
    stats: { stealthBonus: 0.15 },
    fx: { finishStyle: 'woodland' }
  },
  {
    id: 'finish_swamp',
    name: 'Swamp Moss Camo',
    slot: 'finish',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 65,
    desc: 'Olive reed camo that blends right into the crocodile marsh (+18% stealth).',
    stats: { stealthBonus: 0.18 },
    fx: { finishStyle: 'swamp' }
  },
  {
    id: 'finish_arctic',
    name: 'Timber Wolf Frost',
    slot: 'finish',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 75,
    desc: 'Crisp snow-white and slate-grey tactical finish.',
    stats: { accuracy: 4 },
    fx: { finishStyle: 'arctic' }
  },
  {
    id: 'finish_gold',
    name: '24K Solid Gold',
    slot: 'finish',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 280,
    desc: 'Gleaming solid gold finish for true Lodge legends (+15% harvest payouts!).',
    stats: { cashBonus: 0.15 },
    fx: { finishStyle: 'gold' }
  },
  {
    id: 'finish_rainbow',
    name: 'Rainbow Galaxy',
    slot: 'finish',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 135,
    desc: 'Swirling cosmic rainbow shimmer that makes every shot fabulous!',
    stats: { cashBonus: 0.1 },
    fx: { finishStyle: 'rainbow' }
  },
  {
    id: 'finish_ducky',
    name: 'Rubber Ducky Polka',
    slot: 'finish',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 90,
    desc: 'Cheerful sky blue covered in cute yellow rubber ducks!',
    stats: { dogBoost: 0.25 },
    fx: { finishStyle: 'ducky' }
  },
  {
    id: 'finish_pixel',
    name: 'Pixel Block Camo',
    slot: 'finish',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 95,
    desc: 'Retro 8-bit blocky green & tan digital voxel pattern!',
    stats: { stealthBonus: 0.15 },
    fx: { finishStyle: 'pixel' }
  },

  // === CHARMS ===
  {
    id: 'charm_none',
    name: 'No Charm',
    slot: 'charm',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 0,
    desc: 'Clean receiver without a dangling charm.',
    stats: {},
    fx: { charmType: 'none' }
  },
  {
    id: 'charm_bison',
    name: 'Mini Golden Bison',
    slot: 'charm',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 60,
    desc: 'Tiny lucky bison charm (+15% cash on Bison harvests!).',
    stats: { bisonBonus: 0.15 },
    fx: { charmType: 'bison' }
  },
  {
    id: 'charm_gator',
    name: 'Swamp Gator Tooth',
    slot: 'charm',
    weapons: ['rifle', 'shotgun'],
    category: 'realistic',
    price: 60,
    desc: 'Real crocodile tooth on a cord (+15% cash on Crocodile harvests!).',
    stats: { crocBonus: 0.15 },
    fx: { charmType: 'gator' }
  },
  {
    id: 'charm_duck',
    name: 'Mini Rubber Duck',
    slot: 'charm',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 55,
    desc: 'A tiny yellow rubber ducky friend swaying beside you (+15% Duck & Goose cash!).',
    stats: { birdBonus: 0.15 },
    fx: { charmType: 'duck' }
  },
  {
    id: 'charm_pizza',
    name: 'Mini Pepperoni Pizza',
    slot: 'charm',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 65,
    desc: 'Melty cheesy pepperoni slice for trail snacks (+10% reload & move cheer!).',
    stats: { reloadMult: 0.9, moveSpeedBoost: 0.05 },
    fx: { charmType: 'pizza' }
  },
  {
    id: 'charm_star',
    name: 'Glowing Lucky Star',
    slot: 'charm',
    weapons: ['rifle', 'shotgun'],
    category: 'silly',
    price: 75,
    desc: 'Bright golden lucky star (+12% cash on EVERY harvest!).',
    stats: { cashBonus: 0.12 },
    fx: { charmType: 'star' }
  }
];

export const MOD_MAP = Object.fromEntries(MODS.map((m) => [m.id, m]));

export function getModsForSlot(weaponKey, slotId) {
  return MODS.filter((m) => m.slot === slotId && m.weapons.includes(weaponKey));
}

export function countSillyUnlocked(unlockedMods) {
  return unlockedMods.filter((id) => MOD_MAP[id]?.category === 'silly').length;
}

export function computeWeaponStats(weaponKey, loadoutForWeapon) {
  const base = WEAPON_BASE[weaponKey] || WEAPON_BASE.rifle;
  const stats = {
    ...base,
    swayMult: 1.0,
    spreadMult: 1.0,
    reloadMult: 1.0,
    damageMult: 1.0,
    gravityMult: 1.0,
    stealthBonus: 0,
    moveSpeedBoost: 0,
    bisonBonus: 0,
    crocBonus: 0,
    birdBonus: 0
  };
  const fx = {
    overlay: 'none',
    rangefinder: false,
    thermal: false,
    googlyEyes: false,
    suppressed: false,
    duckQuack: false,
    trumpet: false,
    confettiMuzzle: false,
    bipod: false,
    laser: false,
    treatLauncher: false,
    disco: false,
    bananaMag: false,
    tracer: false,
    confettiHit: false,
    plunger: false,
    rainbowLaser: false,
    heavyBarrel: false,
    carbon: false,
    longBarrel: false,
    springStock: false,
    finishStyle: 'classic',
    charmType: 'none',
    activeModIds: []
  };

  for (const slot of MOD_SLOTS) {
    const modId = loadoutForWeapon?.[slot.id];
    const mod = MOD_MAP[modId];
    if (!mod || !mod.weapons.includes(weaponKey)) continue;
    fx.activeModIds.push(mod.id);
    const s = mod.stats || {};
    if (s.damage) stats.damage += s.damage;
    if (s.damageMult) stats.damageMult *= s.damageMult;
    if (s.accuracy) stats.accuracy = Math.min(100, stats.accuracy + s.accuracy);
    if (s.zoom) stats.zoom = Math.max(stats.zoom, s.zoom);
    if (s.noise) stats.noise = Math.max(12, Math.min(100, stats.noise + s.noise));
    if (s.fireRate) stats.fireRate += s.fireRate;
    if (s.reloadMult) stats.reloadMult *= s.reloadMult;
    if (s.magSize) stats.magSize += s.magSize;
    if (s.pellets) stats.pellets += s.pellets;
    if (s.spreadMult) stats.spreadMult *= s.spreadMult;
    if (s.velocity) stats.velocity += s.velocity;
    if (s.gravityMult !== undefined) stats.gravityMult *= s.gravityMult;
    if (s.recoil) stats.recoil = Math.max(0.2, stats.recoil + s.recoil);
    if (s.swayMult) stats.swayMult *= s.swayMult;
    if (s.dogBoost) stats.dogBoost += s.dogBoost;
    if (s.stealthBonus) stats.stealthBonus += s.stealthBonus;
    if (s.moveSpeedBoost) stats.moveSpeedBoost += s.moveSpeedBoost;
    if (s.cashBonus) stats.cashBonus += s.cashBonus;
    if (s.bisonBonus) stats.bisonBonus += s.bisonBonus;
    if (s.crocBonus) stats.crocBonus += s.crocBonus;
    if (s.birdBonus) stats.birdBonus += s.birdBonus;

    Object.assign(fx, mod.fx || {});
  }

  stats.damage = Math.round(stats.damage * stats.damageMult);
  stats.spread = stats.spread * stats.spreadMult;
  stats.reloadTime = Math.max(0.55, +(stats.reloadTime * stats.reloadMult).toFixed(2));
  stats.gravity = stats.gravity * stats.gravityMult;
  stats.fx = fx;
  return stats;
}
