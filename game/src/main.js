// Boot for When the Mountain Calls: one @ adventurer, one keyboard turn at a
// time, across a seeded pass of nine regions. ?seed=N fixes the run (or type a
// seed on the title screen); ?shot=start|play|return|end stages that scene for
// a screenshot instead of running the loop, paints it twice and sets
// window.__shotReady.
import { createMountainWorld, mountainTurn } from './mountainWorld.js';
import { createAsciiRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './asciiRender.js';
import { readKeyboardTurn, isConfirmKey, isRestartKey } from './keyboardInput.js';
import { stageMountainShot } from './mountainShots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = params.get('seed');
const seed = seedParam !== null && seedParam !== '' ? seedParam : '7';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const seedBox = document.getElementById('seedBox');
const seedInput = document.getElementById('seedInput');
const seedGo = document.getElementById('seedGo');
seedInput.value = String(seed);

const renderer = createAsciiRenderer(canvas);
let world = createMountainWorld(seed);
let screen = SCREEN_TITLE;

// Debug/playtest handle: lets a headless driver read the live run state.
window.__mountain = {
  get world() { return world; },
  get screen() { return screen; },
};

function announce() {
  status.textContent = world.over
    ? world.outcome
    : `Seed ${world.seed}. Region ${world.quest.name}. HP ${world.player.hp}. ${world.log[world.log.length - 1] ?? ''}`;
}

function paint() {
  renderer.draw(world, screen);
  announce();
}

function startClimb(newSeed) {
  const s = String(newSeed ?? seedInput.value ?? seed).trim() || '7';
  world = createMountainWorld(s);
  screen = SCREEN_PLAY;
  seedBox.style.display = 'none';
  paint();
}

function runMountainShot(name) {
  const scene = stageMountainShot(name, world);
  screen = scene.screen;
  let painted = 0;
  function paintOnce() {
    renderer.draw(world, screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintOnce);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintOnce);
}

if (shot) {
  runMountainShot(shot);
} else {
  seedBox.style.display = 'flex';
  paint();
  seedGo.addEventListener('click', () => startClimb());
  seedInput.addEventListener('keydown', (event) => {
    if (event.code === 'Enter') startClimb();
    event.stopPropagation();
  });
  window.addEventListener('keydown', (event) => {
    if (screen === SCREEN_TITLE) {
      if (isConfirmKey(event) && document.activeElement !== seedInput) startClimb();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (isRestartKey(event)) {
        const next = String(Number.parseInt(String(world.seed), 10) + 1 || 8);
        seedInput.value = next;
        startClimb(next);
      }
      return;
    }
    const action = readKeyboardTurn(event);
    if (!action) return;
    event.preventDefault();
    mountainTurn(world, action);
    if (world.over) screen = SCREEN_OVER;
    paint();
  });
}
