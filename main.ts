// BotArena — make.fun entrypoint.
// One static page is the whole app, so the build only stages files:
// game/ plus screenshots/ land in the output folder, and the vendored
// make.fun library turns that folder into dossier.json. Node 22 runs
// this file as-is; nothing beyond the standard library is imported.

import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const dest = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(dest, { recursive: true });
for (const stale of readdirSync(dest)) {
  rmSync(join(dest, stale), { recursive: true, force: true });
}

for (const folder of ['game', 'screenshots']) {
  cpSync(join(root, folder), join(dest, folder), { recursive: true });
}

writeFileSync(
  join(dest, 'dossier.json'),
  buildDossier(dest, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  }),
);

console.log(`BotArena staged at ${dest}`);
