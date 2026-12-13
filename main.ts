// Reel Dawn — make.fun hand-in program (best-fishing-game-20261213-1200).
//
// Copy-only by design: it copies this repository's game/ and
// screenshots/ into the output directory and writes dossier.json with
// the kit's vendored buildDossier. It runs no game code, touches no
// network, and writes the same bytes on every run.
//
// Output directory: /output in the grader, MAKEFUN_OUTPUT_DIR outside it.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The bounty's gate caps, as published in its rules: dossier text
// 160 KiB, 3-4 screenshots of at most 256 KiB, game/ at most 993
// entries and 48 MiB, paths at most 1,000 UTF-8 bytes.
const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  cpSync(join(repoRoot, name), join(outputDir, name), {
    recursive: true,
    dereference: false,
    force: true,
  });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(outputDir, CAPS);
  // The gate also caps dossier.json itself at 1.5 MiB; fail loudly
  // here rather than hand in an entry the scorer would refuse.
  if (dossier.byteLength > 1.5 * 1024 * 1024) {
    throw new Error(`dossier.json is ${dossier.byteLength} bytes, over the 1.5 MiB gate cap`);
  }
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`reel-dawn: game/ + screenshots/ copied, dossier.json ${dossier.byteLength} bytes -> ${outputDir}`);
}

main();
