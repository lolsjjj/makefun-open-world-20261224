// Author: lolsjjj
// Lanternfall Vale — entry program for the best-open-world-game competition.
//
// The game is the static site under game/ (plain HTML/CSS/JS, no network, no
// build step): an open-world RPG across 9 regions, 18 quests and 24 villagers,
// crossed on foot or by windcart, carrying a living lantern whose light draws
// villagers close after dark and drives gloom-beasts back. This program copies
// game/ and screenshots/ beside it into the output directory and writes
// dossier.json — the summary the judges read — with the vendored make.fun
// library. Standard library only, so it runs in the bare grader image.
//
// Play locally:  node serve.ts        then open http://localhost:8080
// Hand in:       mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// A friendly pre-flight note (the dossier builder enforces the real caps):
// the cover is the first screenshot by name, so 1-cover.jpg leads.
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((name) => !name.startsWith('.')).sort()
  : [];
console.log(`Lanternfall Vale: ${shots.length} screenshot(s) — ${shots.join(', ') || 'none'}`);

// Caps mirror the scorer's own limits: at most 4 screenshots of 256 KiB each,
// a bounded game/ tree, and a text budget for the dossier outline.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Lanternfall Vale: dossier written to', join(out, 'dossier.json'));
} catch (err) {
  if (err instanceof DossierError) {
    console.error('dossier refused:', err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
