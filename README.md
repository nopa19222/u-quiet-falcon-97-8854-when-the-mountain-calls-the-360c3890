# When the Mountain Calls — The ASCII Roguelike

[![Live on make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=makefun)
[![Rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/nopa19222/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=makefun)
[![Reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/nopa19222/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=makefun)

An original desktop browser roguelike drawn in ASCII, where the map reads at a glance and the decisions come from the gear you carry. One adventurer, shown as `@`, crosses a seeded mountain pass of nine connected regions, one keyboard turn at a time.

## How to play

Open `game/index.html` (or serve the `game/` folder with any static server — `python3 -m http.server` inside `game/` works), type a seed or press **Enter** to climb with seed `7`.

- **Move:** arrow keys or WASD — one keypress, one turn.
- **Bump a foe** to strike it. **`.` or Space** waits a turn.
- **H** eats a ration (+6 HP). **X** throws a ration to a wolf beside you — it snatches the food and pads away, no fight, no wound.
- **R** climbs again with a new seed after a run ends.
- `?seed=N` in the URL fixes the run; `?shot=start|play|return|end&seed=N` stages a screenshot scene.

## The run

Each seed sets exactly one quest: **recover the Sunken Relic**, **break the curse** (three curse-stones), or **drive out the Mountain Beast**. A standing stone (`?`) in Pinewood, region 2, holds the true clue naming where the quest is settled. Finish the quest, then cross back to Base Camp (`H`) to win — but the pass has changed behind you: rockfall, fresh foes, driving snow. Death ends the run, and the run reports its outcome: seed, region reached, turns, foes slain, gear carried.

## Features

- Seeded mountain pass of **nine connected regions** (Base Camp → Pinewood → Old Quarry → The Chasm → Shrine of Winds → Icefall → White Stair → Storm Shelf → Summit Shrine), the same seed always building the same pass.
- **Five gear types with real effects:** Climbing Rope (cross chasms and the rope bridge), Crampons (no slipping on ice), Storm Lantern (light in the dark high regions), Warm Cloak (no cold damage), Iron Pick (+3 attack). Gear found in the pass gates the dangers ahead.
- **Ordinary encounters with a real choice:** fight a wolf, wait it out, or spend a ration to send it away hungry and unharmed.
- Hazards: ice slips, mountain cold, chasms, rockfall on the return journey.
- HUD on every frame: seed, region (1–9) with its name, quest, clue, gear, HP, turns, kills — plus a full legend and message log.
- All art is original ASCII drawn by this game; no external asset packs are used. Plays fully offline in desktop Chrome with no network request.

## Layout

- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`.
- `game/index.html` — page shell and seed input.
- `game/src/main.js` — boot, seed handling, screenshot scenes.
- `game/src/seededRng.js` — seeded random numbers (one seed, one run).
- `game/src/mountainRegions.js` — the nine-region seeded pass generator.
- `game/src/mountainGear.js` — gear types and their effects.
- `game/src/roguelikeQuest.js` — the seeded quest and its true clue.
- `game/src/mountainWorld.js` — turns, combat, hazards, the changed return, win/lose.
- `game/src/asciiRender.js` — canvas ASCII rendering, HUD, legend, end screens.
- `game/src/keyboardInput.js` — one keypress, one turn.
- `game/src/mountainShots.js` — screenshot autopilot (BFS through the real rules).
- `vendor/makefun-game.ts` — make.fun's dossier library, vendored unchanged.
