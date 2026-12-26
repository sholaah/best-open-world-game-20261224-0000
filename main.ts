// WHALEBORNE hand-in (Node 22, standard library only).
// The game is the static site in game/ (open game/index.html in a desktop browser, offline).
// This program copies game/ and screenshots/ beside this file into the output directory
// (/output in the grader, or MAKEFUN_OUTPUT_DIR locally) and writes dossier.json there
// with the vendored make.fun library — the summary the judge reads.
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Scorer caps: refuse locally, with a readable reason, anything the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function preflightProblems(): string[] {
  const problems: string[] = [];
  if (!existsSync(join(here, 'game', 'index.html'))) problems.push('game/index.html is missing');
  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length === 0) problems.push('screenshots/ holds no image (first by name is the cover)');
  if (shots.length > caps.screenshots.max) problems.push(`screenshots/ has ${shots.length} files (max ${caps.screenshots.max})`);
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > caps.screenshots.max_bytes) problems.push(`screenshots/${name} is ${bytes} bytes (max ${caps.screenshots.max_bytes})`);
  }
  return problems;
}

const problems = preflightProblems();
if (problems.length > 0) {
  console.error(`main.ts: entry not handed in:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`WHALEBORNE handed in: game/ + screenshots/ + dossier.json -> ${out}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}
