// The seeded mountain pass: nine connected regions carved into one ASCII map.
// The pass winds like a snake: 1 2 3 / 6 5 4 / 7 8 9, each region a room joined to
// the next by a carved corridor, so every region is reachable and the only way
// across the mountain is through them in order.
import { createSeededRng } from './seededRng.js';

export const MOUNTAIN_WIDTH = 90;
export const MOUNTAIN_HEIGHT = 33;

export const MOUNTAIN_REGIONS = [
  { id: 1, name: 'Base Camp',     zone: [0, 0] },
  { id: 2, name: 'Pinewood',      zone: [1, 0] },
  { id: 3, name: 'Old Quarry',    zone: [2, 0] },
  { id: 4, name: 'The Chasm',     zone: [2, 1] },
  { id: 5, name: 'Shrine of Winds', zone: [1, 1] },
  { id: 6, name: 'Icefall',       zone: [0, 1] },
  { id: 7, name: 'White Stair',   zone: [0, 2] },
  { id: 8, name: 'Storm Shelf',   zone: [1, 2] },
  { id: 9, name: 'Summit Shrine', zone: [2, 2] },
];

// Region order along the pass: region n connects to region n+1.
export const MOUNTAIN_PATH = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const ZONE_W = 30;
const ZONE_H = 11;

export function regionZone(regionId) {
  return MOUNTAIN_REGIONS[regionId - 1].zone;
}

export function regionAt(x, y) {
  const zx = Math.floor(x / ZONE_W);
  const zy = Math.floor(y / ZONE_H);
  for (const r of MOUNTAIN_REGIONS) {
    if (r.zone[0] === zx && r.zone[1] === zy) return r.id;
  }
  return 1;
}

export function regionName(regionId) {
  return MOUNTAIN_REGIONS[regionId - 1].name;
}

/** Carve a room rectangle out of rock. Returns the room {x, y, w, h, cx, cy}. */
function carveMountainRoom(grid, rng, zoneX, zoneY) {
  const ox = zoneX * ZONE_W;
  const oy = zoneY * ZONE_H;
  const w = rng.int(20, 25);
  const h = rng.int(7, 9);
  const x = ox + rng.int(1, ZONE_W - w - 1);
  const y = oy + rng.int(1, ZONE_H - h - 1);
  for (let yy = y; yy < y + h; yy += 1) {
    for (let xx = x; xx < x + w; xx += 1) grid[yy][xx] = '.';
  }
  return { x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) };
}

/** Carve an L-shaped corridor of floor between two points. */
function carveMountainCorridor(grid, x0, y0, x1, y1, rng) {
  let x = x0;
  let y = y0;
  const stepX = x1 > x ? 1 : -1;
  const stepY = y1 > y ? 1 : -1;
  const horizontalFirst = rng.chance(0.5);
  const walkX = () => { while (x !== x1) { grid[y][x] = '.'; x += stepX; } };
  const walkY = () => { while (y !== y1) { grid[y][x] = '.'; y += stepY; } };
  if (horizontalFirst) { walkX(); walkY(); } else { walkY(); walkX(); }
  grid[y][x] = '.';
}

/**
 * Generate the seeded mountain pass. Returns { grid, rooms, seed } where grid is
 * an array of rows of single-character terrain glyphs.
 */
export function generateSeededMountain(seed) {
  const rng = createSeededRng(seed);
  const grid = [];
  for (let y = 0; y < MOUNTAIN_HEIGHT; y += 1) {
    grid.push(new Array(MOUNTAIN_WIDTH).fill('#'));
  }
  const rooms = {};
  for (const region of MOUNTAIN_REGIONS) {
    rooms[region.id] = carveMountainRoom(grid, rng, region.zone[0], region.zone[1]);
  }
  // Join each region to the next along the pass so all nine stay connected.
  for (let i = 0; i < MOUNTAIN_PATH.length - 1; i += 1) {
    const a = rooms[MOUNTAIN_PATH[i]];
    const b = rooms[MOUNTAIN_PATH[i + 1]];
    carveMountainCorridor(grid, a.cx, a.cy, b.cx, b.cy, rng);
  }
  // Scatter terrain that reads at a glance: pines low down, ice high up.
  for (const region of MOUNTAIN_REGIONS) {
    const room = rooms[region.id];
    const trees = region.id <= 3 ? rng.int(4, 8) : region.id <= 5 ? rng.int(1, 3) : 0;
    for (let i = 0; i < trees; i += 1) {
      const x = rng.int(room.x + 1, room.x + room.w - 2);
      const y = rng.int(room.y + 1, room.y + room.h - 2);
      if (grid[y][x] === '.') grid[y][x] = 'T';
    }
    if (region.id >= 6) {
      const ice = rng.int(6, 12);
      for (let i = 0; i < ice; i += 1) {
        const x = rng.int(room.x + 1, room.x + room.w - 2);
        const y = rng.int(room.y + 1, room.y + room.h - 2);
        if (grid[y][x] === '.') grid[y][x] = '~';
      }
    }
  }
  // The Chasm (region 4): a band of chasm across its room, crossed by one bridge.
  const chasmRoom = rooms[4];
  const bandX = chasmRoom.cx;
  for (let y = chasmRoom.y + 1; y < chasmRoom.y + chasmRoom.h - 1; y += 1) {
    if (grid[y][bandX] === '.') grid[y][bandX] = '^';
  }
  const bridgeY = chasmRoom.cy;
  grid[bridgeY][bandX] = '=';
  return { grid, rooms, seed, rng };
}
