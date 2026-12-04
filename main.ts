// Whittle's hand-in program (Node 22, standard library only).
//
// The game itself is the game/ folder: plain static files a desktop browser
// opens offline. This program hands it in — it copies game/ and screenshots/
// from beside this file into the output directory and writes dossier.json,
// the summary the judge reads, with the vendored make.fun library in
// vendor/makefun-game.ts. The gate builds the dossier again with the same
// library and compares the two byte for byte, so this program adds nothing
// of its own to it.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play the game by serving game/ with any static file server, e.g.
//   python3 -m http.server 8080 --directory game
// and opening http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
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

// The gate's own caps, as the kit's starter names them: the dossier's source
// text is capped, screenshots are few and small, and game/ stays a plain
// tree of modest size. buildDossier refuses anything over them.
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
  if (err instanceof DossierError) {
    // Run me locally (above) to read this before submitting: the grader
    // keeps a failed run's output from you.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
