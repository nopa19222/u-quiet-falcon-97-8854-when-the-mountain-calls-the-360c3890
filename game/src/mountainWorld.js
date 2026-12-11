// The mountain world: one @ adventurer, one keyboard turn at a time. Enemies
// move after you do; hazards bite by region; gear gates the dangers; finishing
// the quest stirs the mountain, and the pass you cross back through is changed.
import { generateSeededMountain, regionAt, regionName, MOUNTAIN_WIDTH, MOUNTAIN_HEIGHT } from './mountainRegions.js';
import { MOUNTAIN_GEAR, MOUNTAIN_GEAR_PLACEMENT, RATION_HEAL, gearHas, gearAttackBonus, mountainVisionRadius } from './mountainGear.js';
import { pickSeededQuest } from './roguelikeQuest.js';
import { createSeededRng } from './seededRng.js';

export const PLAYER_GLYPH = '@';
export const MAX_HP = 20;

const ENEMY_KINDS = {
  wolf: { glyph: 'w', name: 'mountain wolf', hp: 6, dmg: 2, speed: 1 },
  bandit: { glyph: 'b', name: 'pass bandit', hp: 8, dmg: 3, speed: 1 },
  serpent: { glyph: 's', name: 'snow serpent', hp: 10, dmg: 3, speed: 1 },
  beast: { glyph: 'B', name: 'Mountain Beast', hp: 18, dmg: 4, speed: 1 },
};

function randomFloorSpot(rng, grid, room) {
  for (let tries = 0; tries < 60; tries += 1) {
    const x = rng.int(room.x + 1, room.x + room.w - 2);
    const y = rng.int(room.y + 1, room.y + room.h - 2);
    if (grid[y][x] === '.') return { x, y };
  }
  return { x: room.cx, y: room.cy };
}

function placeGearInRegion(world, regionId, gearId) {
  const room = world.rooms[regionId];
  const spot = randomFloorSpot(world.rng, world.grid, room);
  world.items.push({ x: spot.x, y: spot.y, kind: 'gear', gearId, glyph: MOUNTAIN_GEAR[gearId].glyph });
}

function placeRation(world, regionId) {
  const room = world.rooms[regionId];
  const spot = randomFloorSpot(world.rng, world.grid, room);
  world.items.push({ x: spot.x, y: spot.y, kind: 'ration', glyph: 'r' });
}

function spawnEnemy(world, kind, regionId) {
  const room = world.rooms[regionId];
  const spot = randomFloorSpot(world.rng, world.grid, room);
  const base = ENEMY_KINDS[kind];
  world.enemies.push({ x: spot.x, y: spot.y, kind, glyph: base.glyph, hp: base.hp, maxHp: base.hp });
}

/** Build one seeded run: the pass, the quest, the gear, the foes. */
export function createMountainWorld(seed) {
  const pass = generateSeededMountain(seed);
  const rng = createSeededRng(`world-${seed}`);
  const quest = pickSeededQuest(seed);
  const world = {
    seed,
    grid: pass.grid,
    rooms: pass.rooms,
    rng,
    quest,
    player: { x: pass.rooms[1].cx, y: pass.rooms[1].cy, hp: MAX_HP, maxHp: MAX_HP },
    gear: [],
    rations: 1,
    items: [],
    enemies: [],
    stones: [],
    clueFound: false,
    clueStone: null,
    questDone: false,
    passChanged: false,
    turns: 0,
    kills: 0,
    stonesBroken: 0,
    relicTaken: false,
    beastSlain: false,
    over: false,
    won: false,
    outcome: '',
    log: [`Seed ${seed} — quest: ${quest.name}. Cross the pass, region 1 to 9.`],
  };
  // Base Camp hearth.
  world.grid[pass.rooms[1].cy][pass.rooms[1].cx] = 'H';
  // The standing stone with the true clue, region 2.
  const clueSpot = randomFloorSpot(rng, world.grid, pass.rooms[2]);
  world.clueStone = { x: clueSpot.x, y: clueSpot.y };
  world.grid[clueSpot.y][clueSpot.x] = '?';
  // Gear waits along the pass.
  for (const [regionId, gearId] of Object.entries(MOUNTAIN_GEAR_PLACEMENT)) {
    placeGearInRegion(world, Number(regionId), gearId);
  }
  // Rations scattered for the hungry climber.
  placeRation(world, 2);
  placeRation(world, 4);
  placeRation(world, 6);
  placeRation(world, 8);
  // Quest objective.
  if (quest.id === 'relic') {
    const spot = randomFloorSpot(rng, world.grid, pass.rooms[9]);
    world.items.push({ x: spot.x, y: spot.y, kind: 'relic', glyph: '$' });
  } else if (quest.id === 'curse') {
    for (const regionId of [5, 7, 9]) {
      const spot = randomFloorSpot(rng, world.grid, pass.rooms[regionId]);
      world.stones.push({ x: spot.x, y: spot.y, broken: false });
      world.grid[spot.y][spot.x] = 'o';
    }
  } else {
    spawnEnemy(world, 'beast', 9);
  }
  // Ordinary foes along the pass.
  spawnEnemy(world, 'wolf', 2);
  spawnEnemy(world, 'wolf', 3);
  spawnEnemy(world, 'bandit', 4);
  spawnEnemy(world, 'wolf', 5);
  spawnEnemy(world, 'serpent', 6);
  spawnEnemy(world, 'bandit', 7);
  spawnEnemy(world, 'serpent', 8);
  spawnEnemy(world, 'wolf', 8);
  if (quest.id === 'relic') { spawnEnemy(world, 'wolf', 9); spawnEnemy(world, 'wolf', 9); }
  return world;
}

export function playerRegion(world) {
  return regionAt(world.player.x, world.player.y);
}

export function tileAt(world, x, y) {
  if (x < 0 || y < 0 || x >= MOUNTAIN_WIDTH || y >= MOUNTAIN_HEIGHT) return '#';
  return world.grid[y][x];
}

export function enemyAt(world, x, y) {
  return world.enemies.find((e) => e.x === x && e.y === y) ?? null;
}

export function itemAt(world, x, y) {
  return world.items.find((i) => i.x === x && i.y === y) ?? null;
}

export function stoneAt(world, x, y) {
  return world.stones.find((s) => s.x === x && s.y === y && !s.broken) ?? null;
}

function log(world, text) {
  world.log.push(text);
  if (world.log.length > 6) world.log.shift();
}

/** Can the adventurer step onto this terrain with the gear carried? */
export function mountainTilePassable(world, x, y) {
  const t = tileAt(world, x, y);
  if (t === '#') return { ok: false, why: 'Solid rock.' };
  if (t === 'T') return { ok: false, why: 'A pine blocks the way.' };
  if (t === '^') {
    return gearHas(world.gear, 'rope')
      ? { ok: true }
      : { ok: false, why: 'A chasm yawns. You need the Climbing Rope (R).' };
  }
  if (t === '=') {
    return gearHas(world.gear, 'rope')
      ? { ok: true }
      : { ok: false, why: 'The rope bridge is gone without a rope. Find the Climbing Rope (R).' };
  }
  if (t === '!') return { ok: false, why: 'Rockfall rubble blocks the way.' };
  return { ok: true };
}

/** Strike a foe: bump to attack. The pick adds damage; a foe at 0 hp falls. */
function mountainAttack(world, enemy) {
  const dmg = 4 + gearAttackBonus(world.gear);
  enemy.hp -= dmg;
  log(world, `You strike the ${ENEMY_KINDS[enemy.kind].name} for ${dmg}.`);
  if (enemy.hp <= 0) {
    world.enemies = world.enemies.filter((e) => e !== enemy);
    world.kills += 1;
    log(world, `The ${ENEMY_KINDS[enemy.kind].name} falls. (${world.kills} slain)`);
    if (enemy.kind === 'beast') {
      world.beastSlain = true;
      completeMountainQuest(world, 'The Mountain Beast is driven out! The pass can breathe again.');
    }
  }
}

/** The mountain stirs once the quest is done: the pass you cross back through
 *  is not the pass you came up. Rockfall litters the rooms, fresh foes prowl,
 *  and driving snow closes in. */
function changeMountainPass(world) {
  world.passChanged = true;
  let rubble = 0;
  for (const region of [2, 3, 4, 5, 6, 7, 8]) {
    const room = world.rooms[region];
    for (let i = 0; i < 3; i += 1) {
      const spot = randomFloorSpot(world.rng, world.grid, room);
      if (world.grid[spot.y][spot.x] === '.' && !(spot.x === world.player.x && spot.y === world.player.y)) {
        world.grid[spot.y][spot.x] = '!';
        rubble += 1;
      }
    }
  }
  spawnEnemy(world, 'wolf', 5);
  spawnEnemy(world, 'wolf', 7);
  spawnEnemy(world, 'wolf', 6);
  log(world, `THE PASS HAS CHANGED — ${rubble} rockfalls, fresh tracks, driving snow. The way back is harder.`);
}

function completeMountainQuest(world, text) {
  world.questDone = true;
  log(world, text);
  world.rations += 1;
  log(world, 'You find a cached ration in your pack (+1 ration).');
  log(world, 'Quest complete! Return to Base Camp (H), region 1, to win.');
  changeMountainPass(world);
}

function checkMountainQuest(world) {
  if (world.questDone) return;
  if (world.quest.id === 'relic' && world.relicTaken) {
    completeMountainQuest(world, 'You lift the Sunken Relic! It hums with old mountain light.');
  } else if (world.quest.id === 'curse' && world.stonesBroken >= 3) {
    completeMountainQuest(world, 'The third curse-stone shatters — the curse breaks like ice in spring!');
  }
}

function endMountainRun(world, won, outcome) {
  world.over = true;
  world.won = won;
  world.outcome = outcome;
  log(world, outcome);
}

/** Step onto a tile: pick up gear, read the clue, take the relic, break stones. */
function stepOntoMountainTile(world, x, y) {
  const tile = tileAt(world, x, y);
  if (tile === '?' && !world.clueFound) {
    world.clueFound = true;
    log(world, world.quest.clue);
  }
  const item = itemAt(world, x, y);
  if (item) {
    if (item.kind === 'gear') {
      world.gear.push(item.gearId);
      world.items = world.items.filter((i) => i !== item);
      log(world, `Picked up: ${MOUNTAIN_GEAR[item.gearId].name} — ${MOUNTAIN_GEAR[item.gearId].desc}`);
    } else if (item.kind === 'ration') {
      world.rations += 1;
      world.items = world.items.filter((i) => i !== item);
      log(world, `Found a ration (r). You carry ${world.rations}. Press H to eat one (+${RATION_HEAL} HP).`);
    } else if (item.kind === 'relic') {
      world.relicTaken = true;
      world.items = world.items.filter((i) => i !== item);
      checkMountainQuest(world);
    }
  }
  const stone = stoneAt(world, x, y);
  if (stone) {
    stone.broken = true;
    world.grid[y][x] = '.';
    world.stonesBroken += 1;
    log(world, `You shatter a curse-stone! (${world.stonesBroken}/3 broken)`);
    checkMountainQuest(world);
  }
  if (tile === 'H' && world.questDone) {
    endMountainRun(world, true, `YOU CROSSED THE MOUNTAIN! Seed ${world.seed}, ${world.turns} turns, ${world.kills} foes slain, gear: ${world.gear.join(', ') || 'none'}.`);
  }
}

/** Hazards after the move: ice slips, mountain cold, the hearth warms. */
function applyMountainHazards(world, fromX, fromY) {
  const p = world.player;
  const region = playerRegion(world);
  const tile = tileAt(world, p.x, p.y);
  if (tile === '~' && !gearHas(world.gear, 'crampons') && world.rng.chance(0.25)) {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const d = world.rng.pick(dirs);
    const nx = p.x + d[0];
    const ny = p.y + d[1];
    if (mountainTilePassable(world, nx, ny).ok && !enemyAt(world, nx, ny)) {
      p.x = nx; p.y = ny;
      log(world, 'You slip on the ice and stumble! (Crampons would hold you.)');
    }
  }
  if (region >= 7 && !gearHas(world.gear, 'cloak')) {
    p.hp -= 1;
    log(world, 'The high cold bites you (-1 HP). A Warm Cloak (W) would stop it.');
  }
  if (tile === 'H' && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + 1);
    log(world, 'The hearth warms you (+1 HP).');
  }
}

/** Foes take their turn: they close in when near, wander when far, strike adjacent. */
function mountainEnemiesTurn(world) {
  const p = world.player;
  for (const enemy of [...world.enemies]) {
    if (world.over) break;
    const base = ENEMY_KINDS[enemy.kind];
    const dist = Math.abs(enemy.x - p.x) + Math.abs(enemy.y - p.y);
    if (dist === 1) {
      p.hp -= base.dmg;
      log(world, `The ${base.name} strikes you for ${base.dmg}!`);
      if (p.hp <= 0) {
        p.hp = 0;
        endMountainRun(world, false, `YOU DIED in region ${playerRegion(world)} (${regionName(playerRegion(world))}) — slain by a ${base.name} on turn ${world.turns}. Seed ${world.seed}.`);
      }
      continue;
    }
    let dx = 0;
    let dy = 0;
    if (dist <= 8) {
      // Chase the adventurer along one axis at a time, chosen at random.
      if (world.rng.chance(0.5)) dx = Math.sign(p.x - enemy.x);
      else dy = Math.sign(p.y - enemy.y);
    } else {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]];
      const d = world.rng.pick(dirs);
      dx = d[0]; dy = d[1];
    }
    const nx = enemy.x + dx;
    const ny = enemy.y + dy;
    // The Mountain Beast dens at the Summit Shrine (region 9) and never leaves it.
    if (enemy.kind === 'beast' && regionAt(nx, ny) !== 9) continue;
    if (mountainTilePassable(world, nx, ny).ok && !enemyAt(world, nx, ny) && !(nx === p.x && ny === p.y)) {
      enemy.x = nx; enemy.y = ny;
    }
  }
}

/**
 * One keyboard turn. action: {type:'move', dx, dy} | {type:'wait'} |
 * {type:'eat'} (ration: heal) | {type:'throw'} (ration: distract an adjacent wolf).
 * Eating heals; throwing a ration at an adjacent wolf is the cunning choice —
 * the wolf takes the food and pads away, no fight, no wound.
 */
export function mountainTurn(world, action) {
  if (world.over) return;
  const p = world.player;
  world.turns += 1;
  if (action.type === 'eat') {
    if (world.rations <= 0) { log(world, 'No rations left.'); }
    else if (p.hp >= p.maxHp) { log(world, 'Already at full health.'); }
    else {
      world.rations -= 1;
      p.hp = Math.min(p.maxHp, p.hp + RATION_HEAL);
      log(world, `You eat a ration (+${RATION_HEAL} HP). ${world.rations} left.`);
    }
  } else if (action.type === 'throw') {
    if (world.rations <= 0) { log(world, 'No rations to throw.'); return; }
    const wolf = world.enemies.find((e) => e.kind === 'wolf' && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) === 1);
    if (!wolf) { log(world, 'No wolf beside you to distract.'); return; }
    world.rations -= 1;
    world.enemies = world.enemies.filter((e) => e !== wolf);
    log(world, 'You toss a ration — the wolf snatches it and pads away. No fight, no wound.');
  } else if (action.type === 'move') {
    const nx = p.x + action.dx;
    const ny = p.y + action.dy;
    const foe = enemyAt(world, nx, ny);
    if (foe) {
      mountainAttack(world, foe);
    } else {
      const pass = mountainTilePassable(world, nx, ny);
      if (!pass.ok) {
        log(world, pass.why);
        world.turns -= 1;
        return;
      }
      p.x = nx; p.y = ny;
      stepOntoMountainTile(world, nx, ny);
      if (world.over) return;
      applyMountainHazards(world, nx, ny);
      if (p.hp <= 0) {
        p.hp = 0;
        endMountainRun(world, false, `YOU DIED in region ${playerRegion(world)} (${regionName(playerRegion(world))}) — the mountain cold took you on turn ${world.turns}. Seed ${world.seed}.`);
        return;
      }
    }
  }
  // Wait is a real turn too: foes close in while you stand still.
  if (!world.over) mountainEnemiesTurn(world);
  if (p.hp <= 0 && !world.over) {
    p.hp = 0;
    endMountainRun(world, false, `YOU DIED in region ${playerRegion(world)} (${regionName(playerRegion(world))}) on turn ${world.turns}. Seed ${world.seed}.`);
  }
}

export function mountainVision(world) {
  return mountainVisionRadius(playerRegion(world), world.gear);
}

export { regionName };
