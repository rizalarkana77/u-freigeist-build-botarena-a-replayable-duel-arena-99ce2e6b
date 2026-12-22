// BotArena — make.fun entrypoint.
//
// Finisher pass: one static page is still the whole app, but the
// staging step no longer copies blindly. It preflights the exact
// limits the dossier will enforce (game file count/bytes, at most
// four screenshots of at most 262144 bytes each, a real
// game/index.html entry page), stages game/ plus screenshots/ into
// a clean output folder, builds dossier.json with the vendored
// make.fun library, and then reads the dossier back to prove it is
// valid JSON before claiming success. Node 22 runs this file
// as-is; nothing beyond the standard library is imported, so the
// build stays offline and deterministic.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const dest = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier limits, named once so preflight and buildDossier can
// never drift apart.
const LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
} as const;

function fail(message: string): never {
  throw new Error(`BotArena staging: ${message}`);
}

// Every regular file under a folder, recursively, with its size.
// Sorted so the inventory log is identical on every run.
function inventory(folder: string): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  const walk = (dir: string, prefix: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      const rel = prefix ? `${prefix}/${name}` : name;
      if (statSync(full).isDirectory()) walk(full, rel);
      else found.push({ path: rel, bytes: statSync(full).size });
    }
  };
  walk(folder, '');
  return found;
}

function preflight(): void {
  const entryPage = join(root, 'game', 'index.html');
  if (!existsSync(entryPage)) fail('game/index.html is missing');
  if (statSync(entryPage).size === 0) fail('game/index.html is empty');

  const game = inventory(join(root, 'game'));
  const gameBytes = game.reduce((sum, f) => sum + f.bytes, 0);
  if (game.length > LIMITS.game_max_files) {
    fail(`game has ${game.length} files, limit ${LIMITS.game_max_files}`);
  }
  if (gameBytes > LIMITS.game_max_bytes) {
    fail(`game is ${gameBytes} bytes, limit ${LIMITS.game_max_bytes}`);
  }

  const shots = inventory(join(root, 'screenshots'));
  if (shots.length === 0) fail('no screenshots to stage');
  if (shots.length > LIMITS.screenshots.max) {
    fail(`${shots.length} screenshots, limit ${LIMITS.screenshots.max}`);
  }
  for (const shot of shots) {
    if (shot.bytes > LIMITS.screenshots.max_bytes) {
      fail(
        `screenshot ${shot.path} is ${shot.bytes} bytes, ` +
          `limit ${LIMITS.screenshots.max_bytes}`,
      );
    }
  }

  console.log(
    `preflight ok: game ${game.length} file(s)/${gameBytes} bytes, ` +
      `${shots.length} screenshot(s) within limits`,
  );
}

preflight();

mkdirSync(dest, { recursive: true });
for (const stale of readdirSync(dest)) {
  rmSync(join(dest, stale), { recursive: true, force: true });
}

for (const folder of ['game', 'screenshots']) {
  cpSync(join(root, folder), join(dest, folder), { recursive: true });
}

const dossierPath = join(dest, 'dossier.json');
writeFileSync(dossierPath, buildDossier(dest, { ...LIMITS }));

// Read the dossier back: a build that cannot parse its own output
// must fail here, not on the make.fun checker.
const dossier: unknown = JSON.parse(readFileSync(dossierPath, 'utf8'));
if (typeof dossier !== 'object' || dossier === null) {
  fail('dossier.json did not parse to an object');
}

console.log(`BotArena staged at ${dest}`);
