// When the Mountain Calls — entrypoint (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and no
// network request). This program hands it in: it copies game/ and screenshots/
// from beside this file to /output and writes /output/dossier.json, the summary
// the judge reads, with the vendored make.fun library (vendor/makefun-game.ts).
// Run locally with:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Plain pre-flight report: what the hand-in is missing, one line each. */
function mountainPreflight(): string[] {
  const found: string[] = [];
  const index = join(here, 'game', 'index.html');
  if (!existsSync(index)) found.push('game/index.html is missing (the page a browser opens)');
  else if (statSync(index).size > 1048576) found.push('game/index.html is over 1 MiB');
  const shots = join(here, 'screenshots');
  if (!existsSync(shots)) found.push('screenshots/ is missing (3 or 4 PNG/JPEG shots, first by name the cover)');
  else {
    const names = readdirSync(shots).filter((n) => !n.startsWith('.')).sort();
    if (names.length < 3 || names.length > 4) found.push(`screenshots/ holds ${names.length} images (needs 3 or 4)`);
    for (const name of names) {
      if (statSync(join(shots, name)).size > 262144) found.push(`screenshots/${name} is over 256 KiB`);
    }
  }
  return found;
}

const problems = mountainPreflight();
if (problems.length > 0) {
  console.error(['main.ts: refusing to hand in:', ...problems.map((p) => `  ${p}`)].join('\n'));
  process.exitCode = 1;
} else {
  handInMountainGame();
}

/** Copy the game and its screenshots to /output and write the dossier. */
function handInMountainGame(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

  // The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse
  // an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB;
  // more than 993 files in game/ or 48 MiB of game files, in all, or a path under
  // game/ over 1000 bytes).
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };

  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}
