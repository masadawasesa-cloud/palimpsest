// PALIMPSEST — The Museum of Missing Moments (Node 22, stdlib only).
//
// Four illustrated dioramas hang in a dark archive, each recorded twice:
// the first memory and its altered twin. A moon is missing, a lantern has
// forgotten its flame, a beam points the other way, a candle has gone
// cold. Circle every seam where the records disagree — red-pencil loops
// with numbered tags on both panels, a ledger that fills as you mend, an
// echo hint that rings one seam at the cost of eight seconds, and a
// counter that always says how many remain before the memory fades.
//
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline, no library and no network request. This program
// hands the entry in: it copies game/ and screenshots/ beside this file
// into the output directory and writes dossier.json with the vendored
// make.fun library.
//
// Play locally: `node serve.ts`, then open http://localhost:8080.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- local refusal report: every cap the hand-in is over, one line each ----
function refusalReport(dir: string, caps: DossierCaps, first: DossierError): string {
  const lines: string[] = [`dossier refused: ${first.message}`];
  const num = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const longPaths: string[] = [];
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop() as string;
    let listing;
    try {
      listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
    } catch {
      lines.push(`dossier: game/${rel} cannot be read`);
      continue;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries++;
      if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
        longPaths.push(`dossier cap: game/${path} path is ${num(Buffer.byteLength(path))} bytes (max ${num(caps.game_path_max_bytes ?? 1000)})`);
      }
      const stat = lstatSync(join(gameDir, path));
      if (stat.isDirectory()) stack.push(path);
      else if (stat.isFile()) bytes += stat.size;
      else lines.push(`dossier: game/${path} is a link or special file (plain files only)`);
    }
  }
  lines.push(...longPaths.slice(0, 5));
  if (caps.game_max_files != null && entries > caps.game_max_files) {
    lines.push(`dossier cap: game/ has ${num(entries)} entries (max ${num(caps.game_max_files)})`);
  }
  if (caps.game_max_bytes != null && bytes > caps.game_max_bytes) {
    lines.push(`dossier cap: game/ is ${num(bytes)} bytes (max ${num(caps.game_max_bytes)})`);
  }
  const shotDir = join(dir, 'screenshots');
  if (existsSync(shotDir)) {
    const shots = readdirSync(shotDir).filter((name) => /\.(jpe?g|png|webp)$/i.test(name));
    if (caps.screenshots && shots.length > caps.screenshots.max) {
      lines.push(`dossier cap: ${shots.length} screenshots (max ${caps.screenshots.max})`);
    }
    for (const name of shots) {
      const size = lstatSync(join(shotDir, name)).size;
      if (caps.screenshots && size > caps.screenshots.max_bytes) {
        lines.push(`dossier cap: screenshots/${name} is ${num(size)} bytes (max ${num(caps.screenshots.max_bytes)})`);
      }
    }
  }
  return lines.join('\n');
}
