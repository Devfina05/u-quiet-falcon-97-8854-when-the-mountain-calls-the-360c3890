// When the Mountain Calls — hand-in launcher.
//
// This is the program the grader runs as `node main.ts` (Node 22, standard
// library only, no network). It gathers the entry — the game under game/ and
// the screenshots under screenshots/, both sitting beside this file — into
// the output directory, then asks the vendored make.fun library to build the
// dossier the judge reads and writes it as dossier.json.
//
// The output directory is /output inside the grader's container. Outside it,
// set MAKEFUN_OUTPUT_DIR to point somewhere else, for example:
//   MAKEFUN_OUTPUT_DIR=/tmp/mtc-out node main.ts
// Serve the game locally with `node serve.ts` instead; this file only hands
// the entry in, it never serves anything.

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as url from 'node:url';
import * as dossier from './vendor/makefun-game.ts';

// Where this file lives, and where the entry goes.
const repoRoot = path.dirname(url.fileURLToPath(import.meta.url));
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this bounty: the dossier's text is capped at 160 KiB,
// at most 4 screenshots of at most 256 KiB each, game/ at most 993 entries
// and 48 MiB in all, and no path under game/ over 1000 bytes.
const limits: dossier.DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Move one folder from beside this file into the output directory, creating
// the destination first so the copy lands whole. A missing screenshots/
// folder is not fatal here; buildDossier will refuse the entry on its own
// terms if the shots are absent.
function stageFolder(name: string): void {
  const from = path.join(repoRoot, name);
  const to = path.join(targetDir, name);
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  fs.cpSync(from, to, { recursive: true });
}

function handIn(): void {
  fs.mkdirSync(targetDir, { recursive: true });
  stageFolder('game');
  stageFolder('screenshots');

  let bytes: Uint8Array;
  try {
    bytes = dossier.buildDossier(targetDir, limits);
  } catch (err) {
    if (err instanceof dossier.DossierError) {
      const cap = err.limit === null ? '' : ` (cap: ${err.limit})`;
      console.error(`main.ts: no dossier.json written: ${err.message}${cap}`);
      process.exit(1);
    }
    throw err;
  }
  fs.writeFileSync(path.join(targetDir, 'dossier.json'), bytes);
  console.log(`main.ts: wrote ${path.join(targetDir, 'dossier.json')} (${bytes.length} bytes)`);
}

handIn();
