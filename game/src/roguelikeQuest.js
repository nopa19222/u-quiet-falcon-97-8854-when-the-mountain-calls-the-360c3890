// The seeded roguelike quest: each seed sets exactly one quest — recover a
// relic, break a curse, or drive out a beast. A true clue waits on a standing
// stone in region 2 and names where the quest is settled; find it, finish the
// quest, then cross back to Base Camp to win.
import { hashSeededSeed } from './seededRng.js';
export const ROGUELIKE_QUESTS = [
  {
    id: 'relic',
    name: 'Recover the Relic',
    short: 'RELIC',
    objective: 'Find the Sunken Relic ($) at the Summit Shrine, region 9, then return to Base Camp.',
    clue: 'TRUE CLUE — the stone reads: "The Sunken Relic sleeps in the Summit Shrine, region 9."',
    targetRegion: 9,
  },
  {
    id: 'curse',
    name: 'Break the Curse',
    short: 'CURSE',
    objective: 'Shatter the three curse-stones (o) in regions 5, 7 and 9, then return to Base Camp.',
    clue: 'TRUE CLUE — the stone reads: "Three curse-stones hum in regions 5, 7 and 9. Break them all."',
    targetRegion: 9,
  },
  {
    id: 'beast',
    name: 'Drive Out the Beast',
    short: 'BEAST',
    objective: 'Slay the Mountain Beast (B) at the Summit Shrine, region 9, then return to Base Camp.',
    clue: 'TRUE CLUE — the stone reads: "The Mountain Beast dens at the Summit Shrine, region 9."',
    targetRegion: 9,
  },
];

/** Pick the run's one quest from the seed. */
export function pickSeededQuest(seed) {
  const n = typeof seed === 'number' ? seed : hashSeededSeed(seed);
  return ROGUELIKE_QUESTS[((n % 3) + 3) % 3];
}

export function questClueText(quest, found) {
  return found ? quest.clue : 'Clue: ??? — a standing stone (?) in Pinewood, region 2, knows the truth.';
}
