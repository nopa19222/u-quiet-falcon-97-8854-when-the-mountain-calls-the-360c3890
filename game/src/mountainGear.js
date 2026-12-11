// Mountain gear: five gear types, each with a real effect that gates a danger
// of the pass. Gear is found in the pass itself — the decisions come from what
// you carry, so a bare adventurer cannot simply walk to the summit.
export const MOUNTAIN_GEAR = {
  rope: {
    id: 'rope', glyph: 'R', name: 'Climbing Rope',
    desc: 'Cross chasms and the rope bridge. Without it the chasm stops you.',
  },
  crampons: {
    id: 'crampons', glyph: 'C', name: 'Crampons',
    desc: 'Grip on ice (~). Without them you slip and stumble on frozen ground.',
  },
  lantern: {
    id: 'lantern', glyph: 'L', name: 'Storm Lantern',
    desc: 'Lights the dark high regions (7-9). Without it you see only a few steps.',
  },
  cloak: {
    id: 'cloak', glyph: 'W', name: 'Warm Cloak',
    desc: 'Shrugs off the mountain cold. Without it the high cold bites each turn.',
  },
  pick: {
    id: 'pick', glyph: 'P', name: 'Iron Pick',
    desc: 'A climber’s pick. +3 damage when you strike a foe.',
  },
};

// Where each gear waits in the pass (region -> gear id). Rope comes early on
// purpose: the chasm in region 4 cannot be crossed without it.
export const MOUNTAIN_GEAR_PLACEMENT = {
  2: 'rope',
  3: 'crampons',
  5: 'pick',
  6: 'cloak',
  7: 'lantern',
};

export const RATION_HEAL = 6;

export function gearHas(gear, id) {
  return gear.includes(id);
}

export function gearAttackBonus(gear) {
  return gearHas(gear, 'pick') ? 3 : 0;
}

/** Vision radius: the high regions are dark without a lantern. */
export function mountainVisionRadius(regionId, gear) {
  if (regionId >= 7 && !gearHas(gear, 'lantern')) return 4;
  return 12;
}
