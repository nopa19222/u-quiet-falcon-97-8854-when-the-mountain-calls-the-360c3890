// Screenshot scenes for ?shot=start|play|return|end. Each one plays the real
// rules forward from a fresh seeded world, steered by a simple autopilot that
// walks the pass with BFS — toward gear, the clue-stone, then the quest — and
// strikes foes it bumps into, so every frame is what a short real game looks
// like and the same seed always gives the same frame.
import { MOUNTAIN_WIDTH, MOUNTAIN_HEIGHT } from './mountainRegions.js';
import { mountainTurn, mountainTilePassable, enemyAt, playerRegion } from './mountainWorld.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './asciiRender.js';

/** Breadth-first step from the player toward the nearest goal tile. */
function bfsMountainStep(world, goals) {
  const start = { x: world.player.x, y: world.player.y };
  const key = (x, y) => `${x},${y}`;
  const goalSet = new Set(goals.map((g) => key(g.x, g.y)));
  if (goalSet.has(key(start.x, start.y))) return null;
  const seen = new Set([key(start.x, start.y)]);
  const queue = [{ x: start.x, y: start.y, first: null }];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= MOUNTAIN_WIDTH || ny >= MOUNTAIN_HEIGHT) continue;
      if (seen.has(key(nx, ny))) continue;
      seen.add(key(nx, ny));
      const first = cur.first ?? { dx, dy };
      if (goalSet.has(key(nx, ny))) return first;
      if (enemyAt(world, nx, ny)) continue;
      if (!mountainTilePassable(world, nx, ny).ok) continue;
      queue.push({ x: nx, y: ny, first });
    }
  }
  return null;
}

/** What the autopilot chases right now: gear first, then the clue, then the quest. */
function autopilotMountainTarget(world) {
  if (world.items.length > 0) return world.items.map((i) => ({ x: i.x, y: i.y }));
  if (!world.clueFound && world.clueStone) return [{ x: world.clueStone.x, y: world.clueStone.y }];
  if (world.quest.id === 'curse') {
    const left = world.stones.filter((s) => !s.broken);
    if (left.length > 0) return left.map((s) => ({ x: s.x, y: s.y }));
  }
  if (world.quest.id === 'relic' && !world.relicTaken) {
    const relic = world.items.find((i) => i.kind === 'relic');
    if (relic) return [{ x: relic.x, y: relic.y }];
  }
  if (world.quest.id === 'beast') {
    const beast = world.enemies.find((e) => e.kind === 'beast');
    if (beast) return [{ x: beast.x, y: beast.y }];
  }
  if (!world.questDone) return [{ x: world.rooms[9].cx, y: world.rooms[9].cy }];
  return [{ x: world.rooms[1].cx, y: world.rooms[1].cy }];
}

/** One autopilot turn: heal when hurt, strike a foe beside you, else walk on. */
function autopilotMountainTurn(world) {
  const p = world.player;
  if (p.hp <= 12 && world.rations > 0) { mountainTurn(world, { type: 'eat' }); return; }
  const wolf = world.enemies.find((e) => e.kind === 'wolf' && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) === 1);
  if (wolf && p.hp <= 10 && world.rations > 0) { mountainTurn(world, { type: 'throw' }); return; }
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const foe = enemyAt(world, p.x + dx, p.y + dy);
    if (foe) { mountainTurn(world, { type: 'move', dx, dy }); return; }
  }
  const step = bfsMountainStep(world, autopilotMountainTarget(world));
  if (step) mountainTurn(world, { type: 'move', dx: step.dx, dy: step.dy });
  else mountainTurn(world, { type: 'wait' });
}

/** Play the world forward to the named scene and return the screen to draw. */
export function stageMountainShot(name, world) {
  if (name !== 'play' && name !== 'return' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }
  const limit = name === 'play' ? 70 : 1200;
  for (let i = 0; i < limit && !world.over; i += 1) {
    autopilotMountainTurn(world);
    if (name === 'return' && world.passChanged && playerRegion(world) <= 7) break;
    if (name === 'play' && world.gear.length >= 2) break;
  }
  if (world.over) return { screen: SCREEN_OVER };
  return { screen: SCREEN_PLAY };
}
