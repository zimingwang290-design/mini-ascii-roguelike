import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });

cpSync(join(process.cwd(), 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(process.cwd(), 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossierBytes = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossierBytes);

console.log(`========================================`);
console.log(`make.fun Hand-In Complete`);
console.log(`Output Directory: ${outDir}`);
console.log(`dossier.json:     Generated successfully (${dossierBytes.length} bytes)`);
console.log(`========================================`);
