// The ASCII renderer: the whole game is drawn as coloured characters on a
// canvas — the map reads at a glance, and the panels name the seed, the region
// (1 to 9), the quest, the clue and the gear on every frame.
import { MOUNTAIN_WIDTH, MOUNTAIN_HEIGHT, regionName } from './mountainRegions.js';
import { MOUNTAIN_GEAR } from './mountainGear.js';
import { questClueText } from './roguelikeQuest.js';
import { playerRegion, tileAt, enemyAt, itemAt, stoneAt, mountainVision } from './mountainWorld.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const CELL_W = 13;
const CELL_H = 18;
const MAP_X = 10;
const MAP_Y = 132;
const FONT = '15px "DejaVu Sans Mono", "Courier New", monospace';
const BIG_FONT = 'bold 34px "DejaVu Sans Mono", "Courier New", monospace';

const TILE_COLORS = {
  '.': '#9aa5b1', '#': '#565d66', T: '#3fb950', '~': '#79c0ff',
  '^': '#f85149', '=': '#d29922', H: '#ff7b72', '?': '#d2a8ff',
  o: '#ff9bce', '!': '#8b949e',
};

const ITEM_COLORS = { gear: '#ffd700', ration: '#ffa657', relic: '#ffd700' };

function hpBar(world) {
  const filled = Math.round((world.player.hp / world.player.maxHp) * 10);
  return `[${'#'.repeat(filled)}${'-'.repeat(10 - filled)}] ${world.player.hp}/${world.player.maxHp}`;
}

export function createAsciiRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function text(str, x, y, color, font = FONT) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function drawMountainHud(world) {
    const region = playerRegion(world);
    text(`WHEN THE MOUNTAIN CALLS  —  the ASCII roguelike`, 10, 22, '#ffd700', 'bold 17px "DejaVu Sans Mono", monospace');
    text(`Seed ${world.seed}    Region ${region}/9: ${regionName(region)}    Turns ${world.turns}    Kills ${world.kills}`, 10, 46, '#e6edf3');
    text(`HP ${hpBar(world)}    Rations ${world.rations}`, 10, 68, world.player.hp <= 5 ? '#ff7b72' : '#3fb950');
    const gearNames = world.gear.map((g) => `${MOUNTAIN_GEAR[g].glyph}:${MOUNTAIN_GEAR[g].name}`).join('  ') || 'none yet — gear gates the dangers ahead';
    text(`Gear: ${gearNames}`, 10, 90, '#ffd700');
    text(`Quest: ${world.quest.name} — ${world.quest.objective}`, 10, 112, '#79c0ff');
  }

  function drawMountainMap(world) {
    const p = world.player;
    const vision = mountainVision(world);
    ctx.font = FONT;
    for (let y = 0; y < MOUNTAIN_HEIGHT; y += 1) {
      for (let x = 0; x < MOUNTAIN_WIDTH; x += 1) {
        const dist = Math.abs(x - p.x) + Math.abs(y - p.y);
        const seen = dist <= vision;
        const px = MAP_X + x * CELL_W;
        const py = MAP_Y + y * CELL_H;
        let glyph = tileAt(world, x, y);
        let color = TILE_COLORS[glyph] ?? '#9aa5b1';
        const stone = stoneAt(world, x, y);
        if (stone) { glyph = 'o'; color = '#ff9bce'; }
        const item = itemAt(world, x, y);
        if (item) { glyph = item.glyph; color = ITEM_COLORS[item.kind] ?? '#ffd700'; }
        const enemy = enemyAt(world, x, y);
        if (enemy) { glyph = enemy.glyph; color = enemy.kind === 'beast' ? '#ff0000' : '#ff7b72'; }
        if (x === p.x && y === p.y) { glyph = '@'; color = '#ffd700'; }
        if (!seen) {
          ctx.fillStyle = '#161b22';
          ctx.fillRect(px, py - 14, CELL_W, CELL_H);
          if (glyph === '@') { ctx.fillStyle = '#ffd700'; ctx.fillText('@', px + 1, py); }
          continue;
        }
        if (x === p.x && y === p.y) {
          ctx.fillStyle = '#3a2f00';
          ctx.fillRect(px, py - 14, CELL_W, CELL_H);
        }
        ctx.fillStyle = color;
        ctx.fillText(glyph, px + 1, py);
      }
    }
  }

  function drawMountainFooter(world) {
    const y0 = MAP_Y + MOUNTAIN_HEIGHT * CELL_H + 8;
    text('Legend: @ you   . trail   # rock   T pine   ~ ice (slip!)   ^ chasm (needs Rope)   = bridge   H hearth   ? clue   o curse-stone', 10, y0, '#8b949e');
    text('Foes: w wolf   b bandit   s serpent   B Mountain Beast      Gear: R rope  C crampons  L lantern  W cloak  P pick  r ration', 10, y0 + 20, '#8b949e');
    text('Arrows / WASD move — one keypress, one turn. Bump a foe to strike. H eat ration. X throw a ration to a wolf beside you. . wait.', 10, y0 + 40, '#e6edf3');
    const start = Math.max(0, world.log.length - 3);
    world.log.slice(start).forEach((line, i) => {
      text(`> ${line}`, 10, y0 + 64 + i * 18, i === world.log.length - start - 1 ? '#ffd700' : '#8b949e');
    });
    text(questClueText(world.quest, world.clueFound), 10, y0 + 64 + 3 * 18, '#d2a8ff');
    if (world.passChanged) {
      text('THE PASS HAS CHANGED on the way back — rockfall (!), fresh foes, driving snow.', 10, y0 + 64 + 4 * 18, '#ff7b72');
    }
    text('Art: all art is original ASCII drawn by this game — no external asset packs used.  Credits: design & code, the mountain itself.', 10, y0 + 64 + 5 * 18, '#565d66');
  }

  function drawMountainTitle(world) {
    ctx.fillStyle = '#0b0e13';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    text('WHEN THE MOUNTAIN CALLS', 220, 150, '#ffd700', BIG_FONT);
    text('The ASCII Roguelike', 470, 195, '#79c0ff', 'bold 20px "DejaVu Sans Mono", monospace');
    text('Nine regions. One @. One quest per seed. Gear opens the way.', 330, 240, '#e6edf3');
    text(`Seed ${world.seed} — quest: ${world.quest.name}`, 400, 275, '#d2a8ff');
    text(world.quest.objective, 180, 305, '#79c0ff');
    text('Cross the pass, region 1 to 9. Finish the quest. Cross back to Base Camp to win.', 250, 335, '#e6edf3');
    text('Arrows / WASD to move — one keypress, one turn. Bump a foe to strike it.', 270, 365, '#e6edf3');
    text('H eat a ration  •  X throw a ration to a wolf beside you — it pads away, no fight.', 250, 390, '#e6edf3');
    text('Type a seed below, or press ENTER to climb with this one.', 330, 425, '#ffd700');
    const peak = [
      '                        /\\',
      '                       /  \\      /\\',
      '                      /    \\    /  \\',
      '                 /\\  /  @   \\  /    \\',
      '                /  \\/        \\/  ^   \\',
      '               /    \\  ~  ~  /\\       \\',
      '              /  T   \\______/  \\  T    \\',
      '             /____________________________\\',
    ];
    peak.forEach((line, i) => text(line, 380, 480 + i * 20, '#79c0ff'));
    text('1 Base Camp   2 Pinewood   3 Old Quarry   4 The Chasm   5 Shrine of Winds', 300, 680, '#8b949e');
    text('6 Icefall   7 White Stair   8 Storm Shelf   9 Summit Shrine', 380, 705, '#8b949e');
    text('Art: all art is original ASCII drawn by this game — no external asset packs used.', 300, 760, '#565d66');
  }

  function drawMountainEnd(world) {
    drawMountainHud(world);
    drawMountainMap(world);
    ctx.fillStyle = 'rgba(11, 14, 19, 0.82)';
    ctx.fillRect(0, 150, canvas.width, 330);
    if (world.won) {
      text('YOU CROSSED THE MOUNTAIN!', 300, 230, '#3fb950', BIG_FONT);
    } else {
      text('YOU DIED', 480, 230, '#ff7b72', BIG_FONT);
    }
    text(world.outcome, 60, 285, '#e6edf3', '16px "DejaVu Sans Mono", monospace');
    text(`Quest: ${world.quest.name} — ${world.questDone ? 'complete' : 'unfinished'}   •   Region reached: ${playerRegion(world)}/9 ${regionName(playerRegion(world))}`, 60, 320, '#79c0ff');
    text(`Turns ${world.turns}   •   Foes slain ${world.kills}   •   Gear carried: ${world.gear.map((g) => MOUNTAIN_GEAR[g].name).join(', ') || 'none'}`, 60, 350, '#ffd700');
    text('Press R to climb again with a new seed.', 60, 395, '#e6edf3');
    text('Art: all art is original ASCII drawn by this game — no external asset packs used.', 60, 440, '#565d66');
    drawMountainFooter(world);
  }

  return {
    draw(world, screen) {
      ctx.fillStyle = '#0b0e13';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (screen === SCREEN_TITLE) drawMountainTitle(world);
      else if (screen === SCREEN_OVER) drawMountainEnd(world);
      else {
        drawMountainHud(world);
        drawMountainMap(world);
        drawMountainFooter(world);
      }
    },
  };
}
