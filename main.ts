// LAST COURSE hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it) and writes
// dossier.json with the vendored make.fun library, byte for byte as the
// scorer rebuilds it. The output directory itself is never removed: the
// grader may mount it, so only its game/, screenshots/ and dossier.json
// entries are refreshed.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps exactly as the kit starter hands them to buildDossier: dossier text
// 160 KiB, at most 4 screenshots of at most 256 KiB, game/ at most 993
// entries and 48 MiB with paths of at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function refreshTree(name: 'game' | 'screenshots'): void {
  const from = join(here, name);
  const to = join(out, name);
  if (!existsSync(from)) throw new Error(`last-course: ${name}/ is missing beside main.ts`);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function handIn(): void {
  mkdirSync(out, { recursive: true });
  refreshTree('game');
  refreshTree('screenshots');
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  console.log('last-course: game/, screenshots/ and dossier.json written to ' + out);
}

handIn();
