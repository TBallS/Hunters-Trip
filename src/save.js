const SAVE_KEY = 'hunters_trip_save_v1';

export const DEFAULT_LOADOUT = {
  rifle: {
    optic: 'optic_iron',
    muzzle: 'muzzle_none',
    underbarrel: 'under_none',
    magazine: 'mag_std',
    ammo: 'ammo_std',
    frame: 'frame_walnut',
    finish: 'finish_classic',
    charm: 'charm_none'
  },
  shotgun: {
    optic: 'optic_iron',
    muzzle: 'muzzle_none',
    underbarrel: 'under_none',
    magazine: 'mag_std',
    ammo: 'ammo_std',
    frame: 'frame_walnut',
    finish: 'finish_classic',
    charm: 'charm_none'
  }
};

export const CHALLENGES = [
  {
    id: 'first_harvest',
    title: 'First Catch',
    desc: 'Harvest any animal in the wild.',
    reward: 75,
    check: (s) => s.stats.harvested >= 1
  },
  {
    id: 'plains_bison',
    title: 'King of the Plains',
    desc: 'Harvest a wild Bison.',
    reward: 120,
    check: (s) => s.stats.bison >= 1
  },
  {
    id: 'swamp_gator',
    title: 'Swamp Stalker',
    desc: 'Harvest a Swamp Crocodile.',
    reward: 125,
    check: (s) => s.stats.croc >= 1
  },
  {
    id: 'moose_bear',
    title: 'Northwoods Tracker',
    desc: 'Harvest a Moose and a Black Bear.',
    reward: 160,
    check: (s) => s.stats.moose >= 1 && s.stats.bear >= 1
  },
  {
    id: 'safari_big_four',
    title: 'Safari Explorer',
    desc: 'Harvest a Wildebeest, Cape Buffalo, Lion, or Tiger.',
    reward: 180,
    check: (s) => (s.stats.wildebeest + s.stats.buffalo + s.stats.lion + s.stats.tiger) >= 2
  },
  {
    id: 'good_boy',
    title: 'Good Boy, Buster!',
    desc: 'Have your dog retrieve 3 Ducks or Geese.',
    reward: 110,
    check: (s) => s.stats.duck + s.stats.goose >= 3
  },
  {
    id: 'vital_marksman',
    title: 'Clean Vital Shot',
    desc: 'Land 3 vital heart/chest shots.',
    reward: 130,
    check: (s) => s.stats.vitalShots >= 3
  },
  {
    id: 'trophy_lodge',
    title: 'Trophy Collector',
    desc: 'Mount 4 trophies on the Lodge walls.',
    reward: 150,
    check: (s) => s.trophies.length >= 4
  },
  {
    id: 'silly_gunsmith',
    title: 'Wacky Inventor',
    desc: 'Unlock 3 Silly gun mods.',
    reward: 140,
    check: (s, ctx) => (ctx?.sillyUnlockedCount || 0) >= 3
  },
  {
    id: 'master_outfitter',
    title: 'Master Gunsmith',
    desc: 'Unlock 8 total gun mods.',
    reward: 200,
    check: (s) => s.unlockedMods.length >= 16
  }
];

export function createDefaultSave() {
  return {
    version: 2,
    currentMap: 'valley',
    cash: 150,
    unlockedMods: [
      'optic_iron',
      'muzzle_none',
      'under_none',
      'mag_std',
      'ammo_std',
      'frame_walnut',
      'finish_classic',
      'charm_none'
    ],
    loadout: {
      rifle: { ...DEFAULT_LOADOUT.rifle },
      shotgun: { ...DEFAULT_LOADOUT.shotgun }
    },
    trophies: [],
    stats: {
      harvested: 0,
      sold: 0,
      mounted: 0,
      bison: 0,
      croc: 0,
      duck: 0,
      goose: 0,
      moose: 0,
      bear: 0,
      wildebeest: 0,
      buffalo: 0,
      lion: 0,
      tiger: 0,
      vitalShots: 0,
      moneyEarned: 0,
      shotsFired: 0
    },
    completedChallenges: [],
    muted: false
  };
}

export function loadSave() {
  const base = createDefaultSave();
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      ...base,
      ...parsed,
      currentMap: ['valley', 'safari', 'canada'].includes(parsed.currentMap) ? parsed.currentMap : 'valley',
      unlockedMods: Array.from(new Set([...base.unlockedMods, ...(parsed.unlockedMods || [])])),
      loadout: {
        rifle: { ...base.loadout.rifle, ...(parsed.loadout?.rifle || {}) },
        shotgun: { ...base.loadout.shotgun, ...(parsed.loadout?.shotgun || {}) }
      },
      trophies: Array.isArray(parsed.trophies) ? parsed.trophies.slice(0, 12) : [],
      stats: { ...base.stats, ...(parsed.stats || {}) },
      completedChallenges: Array.isArray(parsed.completedChallenges) ? parsed.completedChallenges : []
    };
  } catch {
    return base;
  }
}

export function writeSave(state) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures
  }
}

export function resetSave() {
  const fresh = createDefaultSave();
  writeSave(fresh);
  return fresh;
}

export function evaluateChallenges(state, sillyUnlockedCount = 0) {
  const newlyCompleted = [];
  for (const ch of CHALLENGES) {
    if (state.completedChallenges.includes(ch.id)) continue;
    if (ch.check(state, { sillyUnlockedCount })) {
      state.completedChallenges.push(ch.id);
      state.cash += ch.reward;
      state.stats.moneyEarned += ch.reward;
      newlyCompleted.push(ch);
    }
  }
  if (newlyCompleted.length > 0) {
    writeSave(state);
  }
  return newlyCompleted;
}
